using FluentAssertions;
using VocareWebAPI.CareerAdvisor.Services.Implementations;
using VocareWebAPI.Models.Entities;
using VocareWebAPI.Shared.Prompts;
using VocareWebAPI.UserManagement.Models.Entities;
using VocareWebAPI.UserManagement.Models.Enums;
using Xunit;

namespace VocareWebApi.Tests.Shared
{
    /// <summary>
    /// Testy wspólnego formatowania promptów AI: staż liczony deterministycznie z dat
    /// (model mylił się w rachunkach) i minimalizacja danych osobowych w promptach.
    /// </summary>
    public sealed class PromptFormattingTests
    {
        private static readonly DateTime Today = new(2026, 12, 9);

        [Fact]
        public void TotalExperienceMonths_MergesOverlappingPeriodsAndCountsOngoingJob()
        {
            var ranges = new (DateTime?, DateTime?)[]
            {
                (new DateTime(2020, 1, 1), new DateTime(2021, 12, 31)), // 24 mies.
                (new DateTime(2021, 6, 1), new DateTime(2022, 5, 31)), // nakłada się, +5 mies.
                (new DateTime(2024, 1, 1), null), // obecnie: 2024-01..2026-12 = 36 mies.
                (null, new DateTime(2019, 1, 1)), // bez daty startu — pomijane
            };

            PromptFormatting.TotalExperienceMonths(ranges, Today).Should().Be(24 + 5 + 36);
        }

        [Theory]
        [InlineData(0, "brak")]
        [InlineData(11, "11 mies.")]
        [InlineData(12, "1 rok")]
        [InlineData(27, "2 lata 3 mies.")]
        [InlineData(60, "5 lat")]
        [InlineData(144, "12 lat")]
        [InlineData(264, "22 lata")]
        public void FormatDuration_UsesPolishPlurals(int months, string expected) =>
            PromptFormatting.FormatDuration(months).Should().Be(expected);

        [Theory]
        [InlineData("Kraków", "Kraków")]
        [InlineData("ul. Długa 5, 31-147 Kraków", "Kraków")]
        [InlineData("Warszawa, mazowieckie", "Warszawa, mazowieckie")]
        [InlineData("Długa 5", "")]
        [InlineData(null, "")]
        public void CityFromAddress_DropsStreetAndPostalCode(string? address, string expected) =>
            UserProfilePromptFormatter.CityFromAddress(address).Should().Be(expected);

        private static UserProfile Profile() =>
            new()
            {
                UserId = "u1",
                FirstName = "Anna",
                LastName = "Kowalska",
                PhoneNumber = "+48 600 100 200",
                Address = "ul. Długa 5, 31-147 Kraków",
                Country = "Polska",
                AboutMe = "Chcę przejść do analizy danych",
                Skills = new() { "Excel", "SQL" },
                Languages = new()
                {
                    new LanguageEntry { Language = "Angielski", Level = "B2" },
                },
                WorkExperience = new()
                {
                    new WorkExperienceEntry
                    {
                        Company = "Firma A",
                        Position = "Specjalistka obsługi klienta",
                        StartDate = new DateTime(2021, 3, 1),
                    },
                },
                FinancialSurvey = new FinancialSurvey
                {
                    CurrentSalary = 7000,
                    DesiredSalary = 9000,
                    HasLoans = true,
                    LoanDetails = "kredyt hipoteczny 400 tys.",
                    RiskAppetite = Risk.Low,
                },
            };

        [Fact]
        public void Describe_IncludesFactsButNoPersonalData()
        {
            var text = UserProfilePromptFormatter.Describe(Profile(), Today, includeFinances: true);

            text.Should().Contain("Kraków").And.Contain("Angielski (B2)");
            text.Should().Contain("Chcę przejść do analizy danych");
            text.Should().Contain("5 lat 10 mies."); // 2021-03..2026-12
            text.Should().NotContain("Anna").And.NotContain("Kowalska");
            text.Should().NotContain("600 100 200").And.NotContain("Długa");
            text.Should().NotContain("hipoteczny");
        }

        [Fact]
        public void Describe_WithoutFinances_OmitsSalaries()
        {
            var text = UserProfilePromptFormatter.Describe(
                Profile(),
                Today,
                includeFinances: false
            );

            text.Should().NotContain("7000").And.NotContain("9000");
        }

        [Fact]
        public void CareerAdvisorPrompts_ContainDateAndNoName()
        {
            OpenAIService.BuildSystemPrompt(Today).Should().Contain("2026-12-09");
            OpenAIService.BuildUserPrompt(Profile(), Today).Should().NotContain("Kowalska");
        }
    }
}
