using Microsoft.EntityFrameworkCore;
using Npgsql;
using VocareWebAPI.Billing.Exceptions;
using VocareWebAPI.Billing.Models.Entities;
using VocareWebAPI.Billing.Models.Enums;
using VocareWebAPI.Billing.Repositories.Interfaces;
using VocareWebAPI.Data;
using VocareWebAPI.Shared.Exceptions;

namespace VocareWebAPI.Billing.Repositories.Implementations
{
    public class UserBillingRepository : IUserBillingRepository
    {
        private readonly AppDbContext _context;
        private readonly ILogger<UserBillingRepository> _logger;

        public UserBillingRepository(AppDbContext context, ILogger<UserBillingRepository> logger)
        {
            _context = context;
            _logger = logger;
        }

        public async Task<UserBilling> GetByUserIdAsync(string userId)
        {
            if (string.IsNullOrEmpty(userId))
                throw new ArgumentException("User ID cannot be null or empty.", nameof(userId));

            var userBilling = await _context
                .UserBillings.Where(ub => ub.UserId == userId)
                .FirstOrDefaultAsync();

            if (userBilling == null)
                throw new UserBillingNotFoundException(userId);

            return userBilling;
        }

        public async Task<UserBilling> CreateAsync(UserBilling userBilling)
        {
            // Sprawdzamy czy userBilling nie jest null i czy UserId nie jest pusty
            if (userBilling == null)
            {
                throw new ArgumentNullException(
                    nameof(userBilling),
                    "User billing information cannot be null."
                );
            }
            if (string.IsNullOrEmpty(userBilling.UserId))
            {
                throw new ArgumentException(
                    "User ID cannot be null or empty.",
                    nameof(userBilling.UserId)
                );
            }

            // Logowanie przed sprawdzeniem
            _logger.LogInformation(
                "Attempting to create UserBilling for UserId: {UserId}",
                userBilling.UserId
            );

            // Sprawdzamy czy istnieje już billing dla tego użytkownika
            var existingUserBilling = await _context
                .UserBillings.Where(ub => ub.UserId == userBilling.UserId)
                .FirstOrDefaultAsync();

            if (existingUserBilling != null)
            {
                _logger.LogWarning(
                    "UserBilling already exists for UserId: {UserId}, TokenBalance: {TokenBalance}",
                    existingUserBilling.UserId,
                    existingUserBilling.TokenBalance
                );

                throw new UserBillingAlreadyExistsException(userBilling.UserId);
            }

            // Logowanie przed dodaniem
            _logger.LogInformation(
                "Adding UserBilling to context for UserId: {UserId}, TokenBalance: {TokenBalance}",
                userBilling.UserId,
                userBilling.TokenBalance
            );

            // Dodajemy nowy obiekt UserBilling do kontekstu
            _context.UserBillings.Add(userBilling);

            try
            {
                // Zapisujemy w bazie danych
                var savedCount = await _context.SaveChangesAsync();
                _logger.LogInformation(
                    "SaveChangesAsync returned {SavedCount} for UserId: {UserId}",
                    savedCount,
                    userBilling.UserId
                );

                // Weryfikujemy czy zapisało się
                var verifyBilling = await _context.UserBillings.FirstOrDefaultAsync(ub =>
                    ub.UserId == userBilling.UserId
                );

                if (verifyBilling != null)
                {
                    _logger.LogInformation(
                        "Successfully verified UserBilling creation for UserId: {UserId}, TokenBalance: {TokenBalance}",
                        verifyBilling.UserId,
                        verifyBilling.TokenBalance
                    );
                }
                else
                {
                    _logger.LogError(
                        "Failed to verify UserBilling creation for UserId: {UserId}",
                        userBilling.UserId
                    );
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "Error saving UserBilling for UserId: {UserId}. Exception: {ExceptionMessage}",
                    userBilling.UserId,
                    ex.Message
                );
                throw;
            }

            return userBilling;
        }

        public async Task UpdateAsync(UserBilling userBilling)
        {
            if (userBilling == null)
            {
                throw new ArgumentNullException(
                    nameof(userBilling),
                    "User billing information cannot be null."
                );
            }
            if (string.IsNullOrEmpty(userBilling.UserId))
            {
                throw new ArgumentException(
                    "User ID cannot be null or empty.",
                    nameof(userBilling.UserId)
                );
            }

            var existingUserBilling = await _context
                .UserBillings.Where(ub => ub.UserId == userBilling.UserId)
                .FirstOrDefaultAsync();
            if (existingUserBilling == null)
            {
                throw new UserBillingNotFoundException(userBilling.UserId);
            }

            _context.Entry(existingUserBilling).CurrentValues.SetValues(userBilling);

            await _context.SaveChangesAsync();
        }

        public async Task<bool> HasEnoughTokensAsync(string userId, int requiredTokens)
        {
            if (string.IsNullOrEmpty(userId))
            {
                throw new ArgumentException("User ID cannot be null or empty.", nameof(userId));
            }
            if (requiredTokens <= 0)
            {
                throw new ArgumentException(
                    "Required tokens must be greater than zero.",
                    nameof(requiredTokens)
                );
            }

            var userBilling = await _context
                .UserBillings.Where(ub => ub.UserId == userId)
                .Select(ub => new { ub.TokenBalance })
                .FirstOrDefaultAsync();

            if (userBilling == null)
            {
                throw new UserBillingNotFoundException(userId);
            }

            var hasEnoughTokens = userBilling.TokenBalance >= requiredTokens;
            return hasEnoughTokens;
        }

        public async Task DeductTokensAsync(string userId, int amount)
        {
            if (string.IsNullOrEmpty(userId))
            {
                throw new ArgumentException("User ID cannot be null or empty.", nameof(userId));
            }
            if (amount <= 0)
            {
                throw new ArgumentException("Amount must be greater than zero.", nameof(amount));
            }

            if (!await TryChangeBalanceAsync(userId, -amount))
            {
                var balance = await _context
                    .UserBillings.AsNoTracking()
                    .Where(ub => ub.UserId == userId)
                    .Select(ub => (int?)ub.TokenBalance)
                    .FirstOrDefaultAsync();

                throw balance is null
                    ? new UserBillingNotFoundException(userId)
                    : new InsufficientTokensException(userId, balance.Value, amount);
            }

            _logger.LogInformation("Deducted {Amount} tokens from {UserId}", amount, userId);
        }

        public async Task AddTokensAsync(string userId, int amount)
        {
            if (string.IsNullOrWhiteSpace(userId))
                throw new ArgumentException("User ID cannot be null or empty.", nameof(userId));

            if (amount <= 0)
                throw new ArgumentException("Amount must be greater than zero.", nameof(amount));

            if (!await TryChangeBalanceAsync(userId, amount))
                throw new UserBillingNotFoundException(userId);
        }

        /// <summary>
        /// Zmienia saldo jednym poleceniem UPDATE liczonym w bazie, w ramach bieżącej transakcji.
        /// Równoległe zakupy i zużycia nie nadpisują się wtedy wartością odczytaną wcześniej (np.
        /// na początku długiego żądania AI). Zwraca false, gdy użytkownik nie istnieje albo saldo
        /// spadłoby poniżej zera.
        /// </summary>
        private async Task<bool> TryChangeBalanceAsync(string userId, int delta)
        {
            var now = DateTime.UtcNow;
            var billing = _context.UserBillings.Where(ub =>
                ub.UserId == userId && (delta > 0 || ub.TokenBalance + delta >= 0)
            );

            // Dostawca InMemory (testy jednostkowe) nie obsługuje ExecuteUpdate
            if (!_context.Database.IsRelational())
            {
                var entity = await billing.FirstOrDefaultAsync();
                if (entity is null)
                    return false;

                entity.TokenBalance += delta;
                entity.LastTokenPurchaseDate = now;
                await _context.SaveChangesAsync();
                return true;
            }

            var updated = await billing.ExecuteUpdateAsync(setters =>
                setters
                    .SetProperty(ub => ub.TokenBalance, ub => ub.TokenBalance + delta)
                    .SetProperty(ub => ub.LastTokenPurchaseDate, now)
            );
            if (updated == 0)
                return false;

            // ExecuteUpdate omija śledzone encje – odświeżamy, żeby nie zwracały starego salda
            var tracked = _context
                .ChangeTracker.Entries<UserBilling>()
                .FirstOrDefault(e => e.Entity.UserId == userId);
            if (tracked is not null)
                await tracked.ReloadAsync();

            return true;
        }

        /// <summary>
        /// Pomocnicza metoda do znalezienia userId na podstawie Stripe customerId
        /// </summary>
        public async Task<string?> GetUserIdByCustomerIdAsync(string customerId)
        {
            return await _context
                .UserBillings.Where(ub => ub.StripeCustomerId == customerId)
                .Select(ub => ub.UserId)
                .FirstOrDefaultAsync();
        }

        public async Task AddTokensWithTransactionAsync(
            string userId,
            int amount,
            TransactionType type,
            string serviceName
        )
        {
            if (string.IsNullOrWhiteSpace(userId))
                throw new ArgumentException("User ID cannot be null or empty.", nameof(userId));

            if (amount <= 0)
                throw new ArgumentException("Amount must be greater than zero.", nameof(amount));

            var userBilling = await _context.UserBillings.FirstOrDefaultAsync(u =>
                u.UserId == userId
            );

            if (userBilling == null)
                throw new UserBillingNotFoundException(userId);

            userBilling.TokenBalance += amount;

            var tokenTransaction = new TokenTransaction
            {
                UserId = userId,
                ServiceName = serviceName,
                Amount = amount,
                Type = type,
                CreatedAt = DateTime.UtcNow,
            };

            await _context.TokenTransactions.AddAsync(tokenTransaction);
            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateException ex)
                when (ex.InnerException is PostgresException pg
                    && pg.SqlState == PostgresErrorCodes.UniqueViolation
                    && pg.ConstraintName == "IX_TokenTransactions_UserId_WelcomeBonus"
                )
            {
                _context.ChangeTracker.Clear();
                throw new WelcomeBonusAlreadyGrantedException(userId);
            }
        }
    }
}
