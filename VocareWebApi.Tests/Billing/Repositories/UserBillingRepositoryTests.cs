using System;
using System.Linq;
using System.Threading.Tasks;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using VocareWebAPI.Billing.Exceptions;
using VocareWebAPI.Billing.Models.Entities;
using VocareWebAPI.Billing.Models.Enums;
using VocareWebAPI.Billing.Repositories.Implementations;
using VocareWebAPI.Data;
using VocareWebApi.Tests.Common;
using Xunit;

namespace VocareWebApi.Tests.Billing.Repositories
{
    /// <summary>
    /// Testy jednostkowe <see cref="UserBillingRepository"/> na dostawcy EF Core InMemory.
    /// Atomowość zmian salda przy równoległych żądaniach sprawdza
    /// <see cref="Services.TokenBalanceConcurrencyTests"/> na prawdziwej bazie PostgreSQL.
    /// </summary>
    public sealed class UserBillingRepositoryTests : IDisposable
    {
        private const string UserId = "user-123";

        private readonly AppDbContext _context;
        private readonly UserBillingRepository _sut;

        public UserBillingRepositoryTests()
        {
            _context = TestDbContextFactory.CreateContext();
            _sut = new UserBillingRepository(_context, NullLogger<UserBillingRepository>.Instance);
        }

        public void Dispose() => _context.Dispose();

        private async Task<UserBilling> SeedBillingAsync(
            int balance = 100,
            string? customerId = null,
            SubscriptionStatus status = SubscriptionStatus.None
        )
        {
            var billing = new UserBilling
            {
                UserId = UserId,
                TokenBalance = balance,
                StripeCustomerId = customerId,
                SubscriptionStatus = status,
            };
            _context.UserBillings.Add(billing);
            await _context.SaveChangesAsync();
            _context.ChangeTracker.Clear();
            return billing;
        }

        // ---------- GetByUserIdAsync ----------

        [Fact]
        public async Task GetByUserIdAsync_WhenRecordExists_ReturnsRecord()
        {
            await SeedBillingAsync(balance: 250);

            var result = await _sut.GetByUserIdAsync(UserId);

            result.TokenBalance.Should().Be(250);
        }

        [Fact]
        public async Task GetByUserIdAsync_WhenRecordMissing_ThrowsUserBillingNotFound()
        {
            await _sut.Invoking(r => r.GetByUserIdAsync("ghost"))
                .Should()
                .ThrowAsync<UserBillingNotFoundException>();
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        public async Task GetByUserIdAsync_WithInvalidUserId_ThrowsArgumentException(string? userId)
        {
            await _sut.Invoking(r => r.GetByUserIdAsync(userId!))
                .Should()
                .ThrowAsync<ArgumentException>();
        }

        // ---------- CreateAsync ----------

        [Fact]
        public async Task CreateAsync_WithNewRecord_PersistsAndReturnsIt()
        {
            var billing = new UserBilling { UserId = UserId, TokenBalance = 30 };

            var result = await _sut.CreateAsync(billing);

            result.UserId.Should().Be(UserId);
            _context.ChangeTracker.Clear();
            (await _context.UserBillings.AsNoTracking().SingleAsync()).TokenBalance.Should().Be(30);
        }

        [Fact]
        public async Task CreateAsync_WithNull_ThrowsArgumentNullException()
        {
            await _sut.Invoking(r => r.CreateAsync(null!))
                .Should()
                .ThrowAsync<ArgumentNullException>();
        }

        [Fact]
        public async Task CreateAsync_WithEmptyUserId_ThrowsArgumentException()
        {
            await _sut.Invoking(r => r.CreateAsync(new UserBilling { UserId = "" }))
                .Should()
                .ThrowAsync<ArgumentException>();
        }

        [Fact]
        public async Task CreateAsync_WhenRecordAlreadyExists_ThrowsAlreadyExists()
        {
            await SeedBillingAsync();

            await _sut.Invoking(r => r.CreateAsync(new UserBilling { UserId = UserId }))
                .Should()
                .ThrowAsync<UserBillingAlreadyExistsException>();
        }

        // ---------- UpdateAsync ----------

        [Fact]
        public async Task UpdateAsync_WithExistingRecord_PersistsChangedValues()
        {
            await SeedBillingAsync(balance: 10);

            await _sut.UpdateAsync(
                new UserBilling
                {
                    UserId = UserId,
                    TokenBalance = 999,
                    SubscriptionStatus = SubscriptionStatus.Active,
                }
            );

            var reloaded = await _context.UserBillings.AsNoTracking().SingleAsync();
            reloaded.TokenBalance.Should().Be(999);
            reloaded.SubscriptionStatus.Should().Be(SubscriptionStatus.Active);
        }

        [Fact]
        public async Task UpdateAsync_WithNull_ThrowsArgumentNullException()
        {
            await _sut.Invoking(r => r.UpdateAsync(null!))
                .Should()
                .ThrowAsync<ArgumentNullException>();
        }

        [Fact]
        public async Task UpdateAsync_WhenRecordMissing_ThrowsUserBillingNotFound()
        {
            await _sut.Invoking(r => r.UpdateAsync(new UserBilling { UserId = "ghost" }))
                .Should()
                .ThrowAsync<UserBillingNotFoundException>();
        }

        // ---------- HasEnoughTokensAsync ----------

        [Theory]
        [InlineData(100, 100, true)]
        [InlineData(100, 101, false)]
        [InlineData(100, 1, true)]
        public async Task HasEnoughTokensAsync_ComparesBalanceAgainstRequirement(
            int balance,
            int required,
            bool expected
        )
        {
            await SeedBillingAsync(balance);

            (await _sut.HasEnoughTokensAsync(UserId, required)).Should().Be(expected);
        }

        [Fact]
        public async Task HasEnoughTokensAsync_WhenRecordMissing_ThrowsUserBillingNotFound()
        {
            await _sut.Invoking(r => r.HasEnoughTokensAsync("ghost", 1))
                .Should()
                .ThrowAsync<UserBillingNotFoundException>();
        }

        [Theory]
        [InlineData("", 10)]
        [InlineData(UserId, 0)]
        [InlineData(UserId, -5)]
        public async Task HasEnoughTokensAsync_WithInvalidArguments_ThrowsArgumentException(
            string userId,
            int required
        )
        {
            await _sut.Invoking(r => r.HasEnoughTokensAsync(userId, required))
                .Should()
                .ThrowAsync<ArgumentException>();
        }

        // ---------- AddTokensAsync ----------

        [Fact]
        public async Task AddTokensAsync_IncrementsBalanceAndStampsPurchaseDate()
        {
            await SeedBillingAsync(balance: 40);

            await _sut.AddTokensAsync(UserId, 60);

            var reloaded = await _context.UserBillings.AsNoTracking().SingleAsync();
            reloaded.TokenBalance.Should().Be(100);
            reloaded
                .LastTokenPurchaseDate.Should()
                .BeCloseTo(DateTime.UtcNow, TimeSpan.FromSeconds(5));
        }

        [Theory]
        [InlineData("", 10)]
        [InlineData(UserId, 0)]
        public async Task AddTokensAsync_WithInvalidArguments_ThrowsArgumentException(
            string userId,
            int amount
        )
        {
            await _sut.Invoking(r => r.AddTokensAsync(userId, amount))
                .Should()
                .ThrowAsync<ArgumentException>();
        }

        [Fact]
        public async Task AddTokensAsync_WhenRecordMissing_ThrowsUserBillingNotFound()
        {
            await _sut.Invoking(r => r.AddTokensAsync("ghost", 10))
                .Should()
                .ThrowAsync<UserBillingNotFoundException>();
        }

        // ---------- AddTokensWithTransactionAsync ----------
        // Translacja naruszenia unikalnego indeksu (PostgresException 23505) na
        // WelcomeBonusAlreadyGrantedException wymaga PostgreSQL – InMemory nie wymusza indeksów.

        [Fact]
        public async Task AddTokensWithTransactionAsync_IncrementsBalanceAndRecordsTransaction()
        {
            await SeedBillingAsync(balance: 10);

            await _sut.AddTokensWithTransactionAsync(
                UserId,
                120,
                TransactionType.WelcomeBonus,
                "WelcomeBonus-MarketingConsent"
            );

            _context.ChangeTracker.Clear();
            var billing = await _context.UserBillings.AsNoTracking().SingleAsync();
            billing.TokenBalance.Should().Be(130);
            var transaction = await _context.TokenTransactions.AsNoTracking().SingleAsync();
            transaction.UserId.Should().Be(UserId);
            transaction.Amount.Should().Be(120);
            transaction.Type.Should().Be(TransactionType.WelcomeBonus);
            transaction.ServiceName.Should().Be("WelcomeBonus-MarketingConsent");
        }

        [Theory]
        [InlineData("", 10)]
        [InlineData("   ", 10)]
        [InlineData(UserId, 0)]
        [InlineData(UserId, -1)]
        public async Task AddTokensWithTransactionAsync_WithInvalidArguments_ThrowsArgumentException(
            string userId,
            int amount
        )
        {
            await _sut.Invoking(r =>
                    r.AddTokensWithTransactionAsync(
                        userId,
                        amount,
                        TransactionType.WelcomeBonus,
                        "x"
                    )
                )
                .Should()
                .ThrowAsync<ArgumentException>();
        }

        [Fact]
        public async Task AddTokensWithTransactionAsync_WhenRecordMissing_ThrowsWithoutRecordingTransaction()
        {
            await _sut.Invoking(r =>
                    r.AddTokensWithTransactionAsync("ghost", 10, TransactionType.WelcomeBonus, "x")
                )
                .Should()
                .ThrowAsync<UserBillingNotFoundException>();

            (await _context.TokenTransactions.AnyAsync()).Should().BeFalse();
        }

        // ---------- GetUserIdByCustomerIdAsync ----------

        [Fact]
        public async Task GetUserIdByCustomerIdAsync_WhenCustomerKnown_ReturnsUserId()
        {
            await SeedBillingAsync(customerId: "cus_1");

            (await _sut.GetUserIdByCustomerIdAsync("cus_1")).Should().Be(UserId);
        }

        [Fact]
        public async Task GetUserIdByCustomerIdAsync_WhenCustomerUnknown_ReturnsNull()
        {
            (await _sut.GetUserIdByCustomerIdAsync("cus_missing")).Should().BeNull();
        }

        // ---------- DeductTokensAsync ----------

        [Fact]
        public async Task DeductTokensAsync_WithSufficientBalance_DecrementsBalance()
        {
            await SeedBillingAsync(balance: 50);

            await _sut.DeductTokensAsync(UserId, 50);

            (await _context.UserBillings.AsNoTracking().SingleAsync()).TokenBalance.Should().Be(0);
        }

        [Fact]
        public async Task DeductTokensAsync_WithInsufficientBalance_ThrowsAndKeepsBalance()
        {
            await SeedBillingAsync(balance: 19);

            await _sut.Invoking(r => r.DeductTokensAsync(UserId, 20))
                .Should()
                .ThrowAsync<InsufficientTokensException>();

            (await _context.UserBillings.AsNoTracking().SingleAsync()).TokenBalance.Should().Be(19);
        }

        [Fact]
        public async Task DeductTokensAsync_WhenRecordMissing_ThrowsUserBillingNotFound()
        {
            await _sut.Invoking(r => r.DeductTokensAsync("ghost", 10))
                .Should()
                .ThrowAsync<UserBillingNotFoundException>();
        }

        [Theory]
        [InlineData("", 10)]
        [InlineData(UserId, 0)]
        [InlineData(UserId, -1)]
        public async Task DeductTokensAsync_WithInvalidArguments_ThrowsArgumentException(
            string userId,
            int amount
        )
        {
            await _sut.Invoking(r => r.DeductTokensAsync(userId, amount))
                .Should()
                .ThrowAsync<ArgumentException>();
        }
    }
}
