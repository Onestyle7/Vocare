using FluentAssertions;
using VocareWebAPI.CareerAdvisor.Models.Dtos.MarketAnalysis;
using VocareWebAPI.CareerAdvisor.Services.Implementations;
using VocareWebAPI.Models.Dtos.MarketAnalysis;
using VocareWebAPI.Models.Entities;
using Xunit;

namespace VocareWebApi.Tests.CareerAdvisor.Services
{
    /// <summary>
    /// Testy <see cref="MarketAnalysisNormalizer"/>: karty analizy rynku muszą być spójne
    /// z rekomendowanymi ścieżkami (frontend łączy je po nazwie) i z progresją wynagrodzeń.
    /// </summary>
    public sealed class MarketAnalysisNormalizerTests
    {
        private static readonly CareerPath Analyst = new()
        {
            CareerName = "Analityk danych",
            SuggestedSeniority = "Junior",
            RequiredSkills = new() { "SQL", "Excel", "Power BI", "Python" },
        };

        private static IndustryStatisticsDto Card(string industry) =>
            new()
            {
                Industry = industry,
                MinSalary = 15000,
                MaxSalary = 9000,
                EmploymentRate = 140,
                SalaryProgression = new()
                {
                    new SalaryProgressionDto
                    {
                        CareerLevel = "Junior",
                        MinSalary = 6500,
                        MaxSalary = 9000,
                        AverageSalary = 20000,
                    },
                    new SalaryProgressionDto
                    {
                        CareerLevel = "Mid",
                        MinSalary = 14000,
                        MaxSalary = 10000,
                        AverageSalary = 12000,
                    },
                },
                WorkAttributes = new WorkAttributesDto { StressLevel = 12, Creativity = -1 },
                EntryDifficulty = new EntryDifficultyDto
                {
                    DifficultyScore = 30,
                    DifficultyLevel = "Wysokie",
                    MissingSkills = new() { "Python", "Excel", "excel", " " },
                    MissingSkillsCount = 9,
                    MatchingSkillsCount = 0,
                },
            };

        private static MarketAnalysisResponseDto Response(params IndustryStatisticsDto[] cards) =>
            new()
            {
                MarketAnalysis = new MarketAnalysisDetailsDto
                {
                    IndustryStatistics = cards.ToList(),
                    SkillDemand = new()
                    {
                        new SkillDemandDto
                        {
                            Skill = "SQL",
                            DemandLevel = "Wysoki",
                            Industry = "analityk danych (junior)",
                        },
                    },
                },
            };

        [Fact]
        public void Normalize_AlignsCardWithCareerPathAndProgression()
        {
            var response = Response(Card("Junior Analityk danych"));

            MarketAnalysisNormalizer.Normalize(
                response,
                new[] { Analyst },
                new[] { "Excel (zaawansowany)", "SQL podstawy", "Komunikacja" }
            );

            var card = response.MarketAnalysis.IndustryStatistics[0];
            card.Industry.Should().Be("Analityk danych");
            // widełki karty = poziom Junior z progresji, a nie sprzeczne liczby z modelu
            card.MinSalary.Should().Be(6500);
            card.MaxSalary.Should().Be(9000);
            card.EmploymentRate.Should().Be(100);
            card.SalaryProgression[0].AverageSalary.Should().Be(7750);
            card.SalaryProgression[1].MinSalary.Should().Be(10000);
            card.SalaryProgression[1].MaxSalary.Should().Be(14000);
            card.WorkAttributes.StressLevel.Should().Be(10);
            card.WorkAttributes.Creativity.Should().Be(0);
        }

        [Fact]
        public void Normalize_RecountsSkillsFromData()
        {
            var response = Response(Card("Analityk danych"));

            MarketAnalysisNormalizer.Normalize(
                response,
                new[] { Analyst },
                new[] { "Excel (zaawansowany)", "SQL podstawy", "Komunikacja" }
            );

            var difficulty = response.MarketAnalysis.IndustryStatistics[0].EntryDifficulty;
            difficulty.DifficultyLevel.Should().Be("Niskie");
            // "Excel" użytkownik już ma — nie może być brakującą umiejętnością
            difficulty.MissingSkills.Should().Equal("Python");
            difficulty.MissingSkillsCount.Should().Be(1);
            // SQL i Excel ze ścieżki pokrywają się z umiejętnościami użytkownika
            difficulty.MatchingSkillsCount.Should().Be(2);
        }

        [Fact]
        public void Normalize_MapsSkillDemandIndustryToPathName()
        {
            var response = Response(Card("Analityk danych"));

            MarketAnalysisNormalizer.Normalize(response, new[] { Analyst }, Array.Empty<string>());

            var demand = response.MarketAnalysis.SkillDemand[0];
            demand.Industry.Should().Be("Analityk danych");
            demand.DemandLevel.Should().Be("wysoki");
        }

        [Fact]
        public void Normalize_DoesNotMapShortIndustryToPathContainingItsLetters()
        {
            var response = Response(Card("Analityk danych"));
            response.MarketAnalysis.SkillDemand[0].Industry = "IT";

            MarketAnalysisNormalizer.Normalize(response, new[] { Analyst }, Array.Empty<string>());

            // "IT" to nie "AnalITyk danych"
            response.MarketAnalysis.SkillDemand[0].Industry.Should().Be("IT");
        }

        [Theory]
        [InlineData("Excel", "Excel zaawansowany", true)]
        [InlineData("SQL", "SQL (podstawy)", true)]
        [InlineData("Java", "JavaScript", false)]
        [InlineData("R", "Power BI", false)]
        [InlineData("", "SQL", false)]
        public void SkillsOverlap_MatchesWholeWordsOnly(string a, string b, bool expected) =>
            MarketAnalysisNormalizer.SkillsOverlap(a, b).Should().Be(expected);

        [Theory]
        [InlineData(10, "Niskie")]
        [InlineData(35, "Średnie")]
        [InlineData(65, "Średnie")]
        [InlineData(66, "Wysokie")]
        public void DifficultyLabel_FollowsScore(int score, string expected) =>
            MarketAnalysisNormalizer.DifficultyLabel(score).Should().Be(expected);
    }
}
