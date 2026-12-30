using System;
using System.Linq;
using System.Threading.Tasks;
using FluentAssertions;
using Hangfire;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Npgsql;
using VocareWebAPI.Billing.Exceptions;
using VocareWebAPI.Billing.Models.Entities;
using VocareWebAPI.Billing.Repositories.Implementations;
using VocareWebAPI.Billing.Services.Implementations;
using VocareWebAPI.Billing.Services.Interfaces;
using VocareWebAPI.Data;
using VocareWebAPI.Models.Entities;
using VocareWebApi.Tests.Common;
using Xunit;

namespace VocareWebApi.Tests.Billing.Services
{
    /// <summary>
    /// Równoległe zmiany salda na prawdziwym PostgreSQL: każda operacja ma własny
    /// <see cref="AppDbContext"/>, tak jak osobne żądania HTTP. Dostawca InMemory nie wymusza
    /// unikalnych indeksów ani transakcji, więc tych błędów nie wykryje.
    /// </summary>
    public sealed class TokenBalanceConcurrencyTests : IAsyncLifetime
    {
        private const string WebhookSecret = "whsec_test_secret";
        private const string Completed = "checkout.session.completed";
        private const string AsyncSucceeded = "checkout.session.async_payment_succeeded";

        // Wyścig nie zdarza się za każdym razem – powtarzamy go dla kolejnych użytkowników
        private const int Rounds = 20;

        private string _connectionString = "";

        public async Task InitializeAsync()
        {
            if (PostgresFactAttribute.ConnectionString is not { Length: > 0 } server)
                return;

            _connectionString = new NpgsqlConnectionStringBuilder(server)
            {
                Database = $"vocare_test_{Guid.NewGuid():N}",
            }.ConnectionString;
            await using var context = CreateContext();
            await context.Database.MigrateAsync();
        }

        public async Task DisposeAsync()
        {
            if (_connectionString.Length == 0)
                return;

            await using var context = CreateContext();
            await context.Database.EnsureDeletedAsync();
        }

        [PostgresFact]
        public async Task TwoEventsOfOneSession_InParallel_CreditTokensOnce()
        {
            for (var i = 0; i < Rounds; i++)
            {
                var userId = await SeedUserAsync(balance: 0);

                await Task.WhenAll(
                    DeliverPaidSessionAsync(userId, $"cs_{userId}", Completed),
                    DeliverPaidSessionAsync(userId, $"cs_{userId}", AsyncSucceeded)
                );

                (await GetBalanceAsync(userId)).Should().Be(500);
                (await GetSessionIdsAsync(userId)).Should().Equal($"cs_{userId}");
            }
        }

        [PostgresFact]
        public async Task TwoSessionsOfOneUser_InParallel_CreditBoth()
        {
            for (var i = 0; i < Rounds; i++)
            {
                var userId = await SeedUserAsync(balance: 0);

                await Task.WhenAll(
                    DeliverPaidSessionAsync(userId, $"cs_a_{userId}", Completed),
                    DeliverPaidSessionAsync(userId, $"cs_b_{userId}", Completed)
                );

                (await GetBalanceAsync(userId)).Should().Be(1000);
                (await GetSessionIdsAsync(userId))
                    .Should()
                    .BeEquivalentTo($"cs_a_{userId}", $"cs_b_{userId}");
            }
        }

        [PostgresFact]
        public async Task PurchaseDuringAiRequest_IsNotOverwrittenByDeduction()
        {
            var userId = await SeedUserAsync(balance: 100);
            await using var aiRequest = CreateContext();
            var billing = CreateService(aiRequest);

            await billing.CanAccessServiceAsync(userId, "TailorCv");
            await DeliverPaidSessionAsync(userId, "cs_during_ai", Completed);
            await billing.DeductTokensForServiceAsync(userId, "TailorCv");

            (await GetBalanceAsync(userId)).Should().Be(580);
            (await billing.GetUserBillingAsync(userId)).TokenBalance.Should().Be(580);
        }

        [PostgresFact]
        public async Task ParallelDeductions_WithTokensForOne_ChargeOnlyOnce()
        {
            var userId = await SeedUserAsync(balance: 20);
            await using var first = CreateContext();
            await using var second = CreateContext();
            var services = new[] { CreateService(first), CreateService(second) };
            foreach (var service in services)
                await service.CanAccessServiceAsync(userId, "TailorCv");

            var results = await Task.WhenAll(
                services.Select(s =>
                    Record.ExceptionAsync(() => s.DeductTokensForServiceAsync(userId, "TailorCv"))
                )
            );

            results.Should().ContainSingle(e => e == null);
            results.Should().ContainSingle(e => e is InsufficientTokensException);
            (await GetBalanceAsync(userId)).Should().Be(0);
            await using var context = CreateContext();
            (await context.TokenTransactions.CountAsync(t => t.UserId == userId)).Should().Be(1);
        }

        [PostgresFact]
        public async Task PurchaseForUnknownUser_RollsBackAndLeavesEventForRetry()
        {
            var deliver = () => DeliverPaidSessionAsync("ghost", "cs_ghost", Completed);

            await deliver.Should().ThrowAsync<UserBillingNotFoundException>();

            await using var context = CreateContext();
            (await context.TokenTransactions.AnyAsync(t => t.UserId == "ghost")).Should().BeFalse();
            (await context.ProcessedStripeEvents.AnyAsync()).Should().BeFalse();
        }

        private AppDbContext CreateContext() =>
            new(
                new DbContextOptionsBuilder<AppDbContext>()
                    .UseNpgsql(_connectionString, o => o.UseVector())
                    .Options
            );

        private static BillingService CreateService(AppDbContext context) =>
            new(
                context,
                new ServiceCostRepository(context),
                new UserBillingRepository(context, NullLogger<UserBillingRepository>.Instance),
                new TokenTransactionRepository(context),
                Mock.Of<IBackgroundJobClient>(),
                Mock.Of<IConsentDiscountService>(),
                new Mock<Stripe.SubscriptionService>().Object,
                TestConfiguration.FromValues(("Stripe:WebhookSecret", WebhookSecret)),
                NullLogger<BillingService>.Instance
            );

        private async Task<string> SeedUserAsync(int balance)
        {
            var userId = Guid.NewGuid().ToString();
            await using var context = CreateContext();
            context.Users.Add(new User { Id = userId, UserName = userId });
            context.UserBillings.Add(new UserBilling { UserId = userId, TokenBalance = balance });
            await context.SaveChangesAsync();
            return userId;
        }

        private async Task DeliverPaidSessionAsync(
            string userId,
            string sessionId,
            string eventType
        )
        {
            var payload = StripeWebhookFactory.CheckoutSessionCompleted(
                metadata: new[]
                {
                    ("userId", userId),
                    ("tokenAmount", "500"),
                    ("packageName", "Personal"),
                },
                sessionId: sessionId,
                eventType: eventType
            );
            await using var context = CreateContext();
            await CreateService(context)
                .HandleWebhookAsync(
                    payload,
                    StripeWebhookFactory.SignPayload(payload, WebhookSecret)
                );
        }

        private async Task<int> GetBalanceAsync(string userId)
        {
            await using var context = CreateContext();
            return (await context.UserBillings.SingleAsync(b => b.UserId == userId)).TokenBalance;
        }

        private async Task<string?[]> GetSessionIdsAsync(string userId)
        {
            await using var context = CreateContext();
            return await context
                .TokenTransactions.Where(t => t.UserId == userId)
                .Select(t => t.StripeSessionId)
                .ToArrayAsync();
        }
    }
}
