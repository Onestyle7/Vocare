using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using VocareWebAPI.Billing.Models.Entities;
using VocareWebAPI.CareerAdvisor.Models.Entities.MarketAnalysis;
using VocareWebAPI.CvGenerator.Models;
using VocareWebAPI.CvGenerator.Models.Entities;
using VocareWebAPI.JobOffers.Models.Entities;
using VocareWebAPI.Legal.Models.Entities;
using VocareWebAPI.MarketNews.Models.Entities;
using VocareWebAPI.Models;
using VocareWebAPI.Models.Entities;
using VocareWebAPI.Models.Entities.MarketAnalysis;
using VocareWebAPI.Notifications.Models.Entities;
using VocareWebAPI.RoadmapService.Models.Entities;
using VocareWebAPI.UserManagement.Models.Entities;

namespace VocareWebAPI.Data
{
    /// <summary>
    /// Kontekst bazy danych aplikacji VocareWebAPI, obsługujący encje i relacje.
    /// </summary>
    public class AppDbContext : IdentityDbContext<User>
    {
        /// <summary>
        /// Inicjalizuje nową instancję kontekstu bazy danych AppDbContext.
        /// </summary>
        /// <param name="options">Opcje konfiguracyjne dla kontekstu bazy danych.</param>
        public AppDbContext(DbContextOptions<AppDbContext> options)
            : base(options) { }

        /// <summary>
        /// Zbiór profili użytkowników w bazie danych.
        /// </summary>
        public DbSet<UserProfile> UserProfiles { get; set; }

        /// <summary>
        /// Zbiór rekomendacji AI w bazie danych.
        /// </summary>
        public DbSet<AiRecommendation> AiRecommendations { get; set; }

        /// <summary>
        /// Zbiór ścieżek kariery w bazie danych.
        /// </summary>
        public DbSet<CareerStatistics> CareerStatistics { get; set; }

        /// <summary>
        /// Zbiór trendów rynkowych w bazie danych.
        /// </summary>
        public DbSet<MarketTrends> MarketTrends { get; set; }

        /// <summary>
        /// Zbiór zapotrzebowania na umiejętności w bazie danych.
        /// </summary>
        public DbSet<SkillDemand> SkillDemand { get; set; }

        /// <summary>
        /// Zbiór danych rozliczeniowych użytkowników w bazie danych.
        /// </summary>
        public DbSet<UserBilling> UserBillings { get; set; }

        /// <summary>
        /// Zbiór transakcji tokenów w bazie danych.
        /// </summary>
        public DbSet<TokenTransaction> TokenTransactions { get; set; }

        /// <summary>
        /// Eventy Stripe przyjęte do obsługi – chronią przed podwójnym przetworzeniem webhooka.
        /// </summary>
        public DbSet<ProcessedStripeEvent> ProcessedStripeEvents { get; set; }

        /// <summary>
        /// Zbiór kosztów usług w bazie danych.
        /// </summary>
        public DbSet<ServiceCost> ServiceCosts { get; set; }

        /// <summary>
        /// Zbiór wygenerowanych CV w bazie danych.
        /// </summary>
        public DbSet<GeneratedCv> GeneratedCvs { get; set; }
        public DbSet<FinancialSurvey> FinancialSurveys { get; set; }
        public DbSet<MarketNewsEntity> MarketNews { get; set; }
        public DbSet<SubscriptionPackage> SubscriptionPackages { get; set; }
        public DbSet<MarketingConsent> MarketingConsents { get; set; }
        public DbSet<SalaryProgression> SalaryProgressions { get; set; }
        public DbSet<WorkAttributes> WorkAttributes { get; set; }
        public DbSet<EntryDifficulty> EntryDifficulties { get; set; }
        public DbSet<AiNarrator> AiNarrators { get; set; }
        public DbSet<CvParseHistory> CvParseHistories { get; set; }
        public DbSet<JobOffer> JobOffers { get; set; }
        public DbSet<JobOfferLocation> JobOfferLocations { get; set; }
        public DbSet<JobOfferSkill> JobOfferSkills { get; set; }
        public DbSet<SkillEmbedding> SkillEmbeddings { get; set; }
        public DbSet<Roadmap> Roadmaps { get; set; }
        public DbSet<RoadmapNote> RoadmapNotes { get; set; }
        public DbSet<RoadmapPhase> RoadmapPhases { get; set; }
        public DbSet<RoadmapStep> RoadmapSteps { get; set; }
        public DbSet<CareerPath> CareerPaths { get; set; }
        public DbSet<CvAnalysis> CvAnalyses { get; set; }
        public DbSet<Notification> Notifications { get; set; }
        public DbSet<ProfileAttributes> ProfileAttributes { get; set; }
        public DbSet<UserConsent> UserConsents { get; set; }
        public DbSet<LegalDocument> LegalDocuments { get; set; }
        public DbSet<AccountAntiAbuseRegistry> AccountAntiAbuseRegistries { get; set; }
        public DbSet<CookieConsentRecord> CookieConsentRecords { get; set; }

        /// <summary>
        /// Konfiguruje model bazy danych, definiując schemat i relacje między encjami.
        /// </summary>
        /// <param name="builder">Builder modelu.</param>
        protected override void OnModelCreating(ModelBuilder builder)
        {
            builder.HasPostgresExtension("vector");
            base.OnModelCreating(builder);
            builder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);

            // Konwersja DateTime na UTC dla wszystkich właściwości DateTime i DateTime?
            var dateTimeConverter = new ValueConverter<DateTime, DateTime>(
                v => v.Kind == DateTimeKind.Unspecified ? v.ToUniversalTime() : v,
                v => DateTime.SpecifyKind(v, DateTimeKind.Utc)
            );

            var nullableDateTimeConverter = new ValueConverter<DateTime?, DateTime?>(
                v =>
                    v.HasValue
                        ? (
                            v.Value.Kind == DateTimeKind.Unspecified
                                ? v.Value.ToUniversalTime()
                                : v.Value
                        )
                        : v,
                v => v.HasValue ? DateTime.SpecifyKind(v.Value, DateTimeKind.Utc) : v
            );

            foreach (var entityType in builder.Model.GetEntityTypes())
            {
                foreach (var property in entityType.GetProperties())
                {
                    if (property.ClrType == typeof(DateTime))
                    {
                        builder
                            .Entity(entityType.Name)
                            .Property(property.Name)
                            .HasConversion(dateTimeConverter);
                    }
                    else if (property.ClrType == typeof(DateTime?))
                    {
                        builder
                            .Entity(entityType.Name)
                            .Property(property.Name)
                            .HasConversion(nullableDateTimeConverter);
                    }
                }
            }
            builder.Entity<FinancialSurvey>().HasKey(f => f.UserId);
            builder
                .Entity<FinancialSurvey>()
                .HasOne(f => f.UserProfile)
                .WithOne()
                .HasForeignKey<FinancialSurvey>(f => f.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            builder
                .Entity<UserProfile>()
                .HasOne(up => up.FinancialSurvey)
                .WithOne(fs => fs.UserProfile)
                .HasForeignKey<FinancialSurvey>(fs => fs.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            builder
                .Entity<AiRecommendation>()
                .HasOne(ar => ar.UserProfile)
                .WithMany(up => up.Recommendations)
                .HasForeignKey(ar => ar.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            builder
                .Entity<AiRecommendation>()
                .HasMany(ar => ar.CareerPaths)
                .WithOne()
                .HasForeignKey("AiRecommendationId")
                .OnDelete(DeleteBehavior.Cascade);

            builder
                .Entity<AiRecommendation>()
                .HasMany(ar => ar.NextSteps)
                .WithOne()
                .HasForeignKey("AiRecommendationId")
                .OnDelete(DeleteBehavior.Cascade);

            builder
                .Entity<CareerPath>()
                .HasOne(cp => cp.CareerStatistics)
                .WithMany()
                .HasForeignKey(cp => cp.CareerStatisticsId)
                .OnDelete(DeleteBehavior.Cascade);

            builder
                .Entity<MarketTrends>()
                .HasOne(m => m.AiRecommendation)
                .WithMany(a => a.MarketTrends)
                .HasForeignKey(m => m.AiRecommendationId)
                .OnDelete(DeleteBehavior.Cascade);

            // Konfiguracja kaskadowego usuwania dla kolekcji UserProfile
            builder
                .Entity<UserProfile>()
                .HasMany(p => p.Education)
                .WithOne()
                .HasForeignKey("UserProfileUserId") // Dostosuj nazwę klucza obcego, jeśli jest inna
                .OnDelete(DeleteBehavior.Cascade);

            builder
                .Entity<UserProfile>()
                .HasMany(p => p.WorkExperience)
                .WithOne()
                .HasForeignKey("UserProfileUserId")
                .OnDelete(DeleteBehavior.Cascade);

            builder
                .Entity<UserProfile>()
                .HasMany(p => p.Certificates)
                .WithOne()
                .HasForeignKey("UserProfileUserId")
                .OnDelete(DeleteBehavior.Cascade);

            builder
                .Entity<UserProfile>()
                .HasMany(p => p.Languages)
                .WithOne()
                .HasForeignKey("UserProfileUserId")
                .OnDelete(DeleteBehavior.Cascade);

            builder.HasDefaultSchema("public");

            builder
                .Entity<User>()
                .HasOne(u => u.UserProfile)
                .WithOne(u => u.User)
                .HasForeignKey<UserProfile>(u => u.UserId);

            builder.Entity<User>().HasIndex(u => u.IsDeleted);

            // Relacja 1:1 między User a UserBilling
            builder
                .Entity<User>()
                .HasOne(u => u.Billing)
                .WithOne()
                .HasForeignKey<UserBilling>(ub => ub.UserId);

            // Klucz główny dla UserBilling
            builder.Entity<UserBilling>().HasKey(ub => ub.UserId);

            builder.Entity<UserBilling>().Property(ub => ub.StripeCustomerId).IsRequired(false);
            builder.Entity<UserBilling>().Property(ub => ub.StripeSubscriptionId).IsRequired(false);

            // Konfiguracja TokenTransaction
            builder.Entity<TokenTransaction>().HasKey(tt => tt.Id);
            builder
                .Entity<TokenTransaction>()
                .HasIndex(tt => tt.UserId)
                .IsUnique()
                .HasFilter("\"Type\" = 2")
                .HasDatabaseName("IX_TokenTransactions_UserId_WelcomeBonus");

            // Konfiguracja ProcessedStripeEvent
            builder.Entity<ProcessedStripeEvent>().HasKey(e => e.Id);
            builder.Entity<ProcessedStripeEvent>().Property(e => e.Id).HasMaxLength(255);
            builder.Entity<ProcessedStripeEvent>().Property(e => e.Type).HasMaxLength(255);
            // Przejęcie porzuconej rezerwacji zapisuje się tylko, jeśli nikt jej w międzyczasie
            // nie przejął (WHERE ProcessedAt = wartość odczytana)
            builder
                .Entity<ProcessedStripeEvent>()
                .Property(e => e.ProcessedAt)
                .IsConcurrencyToken();

            // Konfiguracja ServiceCost
            builder.Entity<ServiceCost>().HasKey(sc => sc.Id);

            // Konfiguracja GeneratedCv
            builder.Entity<GeneratedCv>(entity =>
            {
                entity.HasKey(e => e.Id);

                entity.Property(e => e.UserId).IsRequired();

                entity.Property(e => e.Name).IsRequired().HasMaxLength(100);

                entity.Property(e => e.TargetPosition).HasMaxLength(100);

                entity.Property(e => e.CvJson).IsRequired();

                entity.Property(e => e.IsActive).IsRequired().HasDefaultValue(true);

                entity.Property(e => e.IsDefault).IsRequired().HasDefaultValue(false);

                entity.Property(e => e.CreatedAt).IsRequired();

                entity.Property(e => e.LastModifiedAt).IsRequired();

                entity.Property(e => e.Version).IsRequired().HasDefaultValue(1);

                entity.Property(e => e.Notes).HasMaxLength(500);

                // Relacja do User
                entity
                    .HasOne(e => e.User)
                    .WithMany()
                    .HasForeignKey(e => e.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                // Indeks dla szybszego wyszukiwania
                entity.HasIndex(e => new { e.UserId, e.IsActive });

                builder.Entity<SubscriptionPackage>().HasKey(sp => sp.PriceId);
            });

            // Seedowanie kosztów usług
            builder
                .Entity<ServiceCost>()
                .HasData(
                    new ServiceCost
                    {
                        Id = 1,
                        ServiceName = "AnalyzeProfile",
                        TokenCost = 60,
                    },
                    new ServiceCost
                    {
                        Id = 2,
                        ServiceName = "GenerateCvFromProfile",
                        TokenCost = 20,
                    },
                    new ServiceCost
                    {
                        Id = 3,
                        ServiceName = "MarketAnalysis",
                        TokenCost = 50,
                    },
                    new ServiceCost
                    {
                        Id = 4,
                        ServiceName = "TailorCv",
                        TokenCost = 20,
                    },
                    new ServiceCost
                    {
                        Id = 5,
                        ServiceName = "AnalyzeCv",
                        TokenCost = 10,
                    }
                );
            builder.Entity<MarketNewsEntity>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Title).IsRequired().HasMaxLength(100);
                entity.Property(e => e.Content).IsRequired().HasMaxLength(10000);
                entity.Property(e => e.Summary).IsRequired().HasMaxLength(150);
                entity.Property(e => e.CreatedAt).IsRequired();
                entity.HasIndex(e => e.CreatedAt);
            });
            builder.Entity<SalaryProgression>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity
                    .HasOne(e => e.CareerStatistics)
                    .WithMany(cs => cs.SalaryProgressions)
                    .HasForeignKey(e => e.CareerStatisticsId)
                    .OnDelete(DeleteBehavior.Cascade);
            });
            builder.Entity<WorkAttributes>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity
                    .HasOne(e => e.CareerStatistics)
                    .WithOne(cs => cs.workAttributes)
                    .HasForeignKey<WorkAttributes>(e => e.CareerStatisticsId)
                    .OnDelete(DeleteBehavior.Cascade);
            });
            builder.Entity<EntryDifficulty>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity
                    .HasOne(e => e.CareerStatistics)
                    .WithOne(cs => cs.EntryDifficulty)
                    .HasForeignKey<EntryDifficulty>(e => e.CareerStatisticsId)
                    .OnDelete(DeleteBehavior.Cascade);
                entity
                    .Property(e => e.MissingSkills)
                    .HasConversion(
                        v => string.Join(";", v),
                        v => v.Split(";", StringSplitOptions.RemoveEmptyEntries).ToList()
                    );
            });
            builder.Entity<CareerPath>(entity =>
            {
                entity.HasKey(e => e.Id);

                entity.Property(e => e.Embedding).HasColumnType("vector(1536)");
            });
            builder.Entity<CareerPath>(e =>
            {
                e.HasKey(e => e.Id);
                e.Property(e => e.Embedding).HasColumnType("vector(1536)");

                e.Property(e => e.AllowedJobCategories)
                    .HasConversion(
                        v => string.Join(";", v),
                        v => v.Split(";", StringSplitOptions.RemoveEmptyEntries).ToList()
                    );
            });
            builder.Entity<AiNarrator>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity
                    .HasOne(e => e.CareerStatistics)
                    .WithOne(cs => cs.AiNarrator)
                    .HasForeignKey<AiNarrator>(e => e.CareerStatisticsId)
                    .OnDelete(DeleteBehavior.Cascade);
            });
            builder.Entity<JobOffer>(entity =>
            {
                entity.HasKey(e => e.Id);

                // Unikalny indeks na ReferenceNumber - kluczowe dla upsert
                entity.HasIndex(e => e.ReferenceNumber).IsUnique();
                entity.HasIndex(e => new { e.IsActive, e.DeactivatedAt });
                entity.Property(e => e.Embedding).HasColumnType("vector(1536)");
                // Relacja do kaskadowego usuwnia
                entity
                    .HasMany(e => e.Locations)
                    .WithOne(l => l.JobOffer)
                    .HasForeignKey(l => l.JobOfferId)
                    .OnDelete(DeleteBehavior.Cascade);

                entity
                    .HasMany(e => e.Skills)
                    .WithOne(s => s.JobOffer)
                    .HasForeignKey(s => s.JobOfferId)
                    .OnDelete(DeleteBehavior.Cascade);
            });
            builder.Entity<JobOfferLocation>(entity =>
            {
                entity.HasKey(e => e.Id);
                // Indeks przyśpiesza filtrowanie po lokalizacji - city
                entity.HasIndex(e => e.City);
            });
            builder.Entity<JobOfferSkill>(entity =>
            {
                entity.HasKey(e => e.Id);

                //Indeks na nazwę umięjeność - przyśpieszy wyszukiwanie po umiejętności
                entity.HasIndex(e => e.Name);
            });

            builder.Entity<SkillEmbedding>(e =>
            {
                e.HasKey(e => e.Id);
                e.HasIndex(e => e.NormalizedSkillName).IsUnique();
            });
            builder.Entity<RoadmapNote>(e =>
            {
                e.HasKey(n => new { n.RoadmapId, n.Id });
                e.HasOne<Roadmap>()
                    .WithMany(r => r.Notes)
                    .HasForeignKey(n => n.RoadmapId)
                    .OnDelete(DeleteBehavior.Cascade);
                e.Property(n => n.Title).HasMaxLength(200);
                e.Property(n => n.Summary).HasMaxLength(5000);
                e.Property(n => n.Theme).HasMaxLength(16);
            });
            builder.Entity<RoadmapStep>(e =>
            {
                e.HasOne(ps => ps.ParentStep)
                    .WithMany(ps => ps.ChildSteps)
                    .HasForeignKey(ps => ps.ParentStepId)
                    .OnDelete(DeleteBehavior.Restrict);

                e.Property(s => s.OrderIndex).IsConcurrencyToken();
                e.Property(r => r.Topics).HasColumnType("jsonb");
            });
            builder.Entity<Roadmap>(e =>
            {
                e.HasIndex(r => r.UserId);
                e.HasIndex(r => r.CareerPathId);
            });

            builder.Entity<Notification>(e =>
            {
                e.HasIndex(n => new
                    {
                        n.UserId,
                        n.IsRead,
                        n.CreatedAt,
                    })
                    .IsDescending(false, false, true);
            });

            builder.Entity<ProfileAttributes>().HasIndex(p => p.UserId).IsUnique();
        }
    }
}
