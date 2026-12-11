using FluentAssertions;
using VocareWebAPI.CareerAdvisor.Services.Implementations;
using VocareWebAPI.Models.Dtos;
using Xunit;

namespace VocareWebApi.Tests.CareerAdvisor.Services
{
    /// <summary>
    /// Testy <see cref="CareerRecommendationNormalizer"/>: odpowiedź modelu musi spełniać kontrakt
    /// z dopasowaniem ofert (kategorie, seniority) i z frontendem (prawdopodobieństwo 0-100, primaryPath).
    /// </summary>
    public sealed class CareerRecommendationNormalizerTests
    {
        [Theory]
        [InlineData(0.78, 78)]
        [InlineData(78, 78)]
        [InlineData(140, 100)]
        [InlineData(-5, 0)]
        [InlineData(0, 0)]
        public void NormalizeProbability_ConvertsFractionsAndClamps(
            double input,
            double expected
        ) => CareerRecommendationNormalizer.NormalizeProbability(input).Should().Be(expected);

        [Theory]
        [InlineData("junior", "Junior")]
        [InlineData("Entry level", "Junior")]
        [InlineData("Młodszy specjalista", "Junior")]
        [InlineData("Senior", "Senior")]
        [InlineData("Lead", "Senior")]
        [InlineData("Regular", "Mid")]
        [InlineData(null, "Mid")]
        public void NormalizeSeniority_MapsToThreeLevels(string? input, string expected) =>
            CareerRecommendationNormalizer.NormalizeSeniority(input).Should().Be(expected);

        [Fact]
        public void NormalizeCategories_KeepsOnlyCanonicalNamesAndAtMostThree()
        {
            var result = CareerRecommendationNormalizer.NormalizeCategories(
                new[] { "Data", " ANALYTICS ", "Blockchain-ish", "data", "Finance", "Testing" }
            );

            // "ANALYTICS" nie istnieje w kategoriach ofert — odrzucone, zamiast filtrować oferty do zera
            result.Should().Equal("data", "finance", "testing");
        }

        [Fact]
        public void NormalizeSkills_StripsParenthesesAndDuplicates()
        {
            var result = CareerRecommendationNormalizer.NormalizeSkills(
                new[] { "SQL (podstawy)", "sql", "Power BI", " ", null! }
            );

            result.Should().Equal("SQL", "Power BI");
        }

        [Fact]
        public void Normalize_ResolvesPrimaryPathAndCleansNextSteps()
        {
            var response = new AiCareerResponseDto
            {
                CareerPaths =
                {
                    new CareerPathDto { CareerName = " Analityk danych ", Probability = 0.8 },
                    new CareerPathDto
                    {
                        CareerName = "Specjalista ds. controllingu",
                        Probability = 60,
                    },
                    new CareerPathDto { CareerName = "  ", Probability = 90 },
                },
                Recommendation = new FinalRecommendationDto
                {
                    PrimaryPath = "Junior Analityk danych w e-commerce",
                    NextSteps = { "1. Zapisz się na kurs SQL", "- Zbuduj portfolio", "" },
                },
            };

            CareerRecommendationNormalizer.Normalize(response);

            response.CareerPaths.Should().HaveCount(2);
            response.CareerPaths[0].CareerName.Should().Be("Analityk danych");
            response.CareerPaths[0].Probability.Should().Be(80);
            response.Recommendation.PrimaryPath.Should().Be("Analityk danych");
            response
                .Recommendation.NextSteps.Should()
                .Equal("Zapisz się na kurs SQL", "Zbuduj portfolio");
        }

        [Fact]
        public void Normalize_WhenPrimaryPathUnknown_FallsBackToMostProbablePath()
        {
            var response = new AiCareerResponseDto
            {
                CareerPaths =
                {
                    new CareerPathDto { CareerName = "Tester", Probability = 40 },
                    new CareerPathDto { CareerName = "Analityk", Probability = 70 },
                },
                Recommendation = new FinalRecommendationDto { PrimaryPath = "Coś zupełnie innego" },
            };

            CareerRecommendationNormalizer.Normalize(response);

            response.Recommendation.PrimaryPath.Should().Be("Analityk");
        }

        [Theory]
        [InlineData("IT")] // litery wewnątrz "Analityk", a nie osobne słowo
        [InlineData("Analityk danych lub Tester")] // pasują dwie ścieżki — nie zgadujemy
        public void Normalize_WhenPrimaryPathAmbiguous_FallsBackToMostProbablePath(string primary)
        {
            var response = new AiCareerResponseDto
            {
                CareerPaths =
                {
                    new CareerPathDto { CareerName = "Analityk danych", Probability = 40 },
                    new CareerPathDto { CareerName = "Tester", Probability = 50 },
                    new CareerPathDto { CareerName = "Księgowy", Probability = 70 },
                },
                Recommendation = new FinalRecommendationDto { PrimaryPath = primary },
            };

            CareerRecommendationNormalizer.Normalize(response);

            response.Recommendation.PrimaryPath.Should().Be("Księgowy");
        }
    }
}
