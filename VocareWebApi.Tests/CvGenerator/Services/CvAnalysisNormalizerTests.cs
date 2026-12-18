using System.Text.Json.Nodes;
using FluentAssertions;
using VocareWebAPI.CvGenerator.Models.Dtos;
using VocareWebAPI.CvGenerator.Services.Implementation;
using Xunit;

namespace VocareWebApi.Tests.CvGenerator.Services
{
    /// <summary>
    /// Testy <see cref="CvAnalysisNormalizer"/>: kontrakt audytu CV z frontendem (8 sekcji
    /// w stałej kolejności, wyniki 0-100, maks. 3 rekomendacje, 0 bez stanowiska docelowego)
    /// oraz anonimizacja danych kontaktowych przed wysłaniem CV do modelu.
    /// </summary>
    public sealed class CvAnalysisNormalizerTests
    {
        [Fact]
        public void Normalize_CanonicalizesSectionsAndClampsScores()
        {
            var result = new CvAnalysisResultDto
            {
                OverallScore = 120,
                TargetPositionScore = 70,
                SectionScores = new()
                {
                    new SectionScoreDto { SectionName = "Skills", Score = 80 },
                    new SectionScoreDto
                    {
                        SectionName = "Work Experience",
                        Score = -3,
                        Insights = new() { " Dodaj wyniki ", "" },
                    },
                    new SectionScoreDto { SectionName = "Summary", Score = 60 },
                    new SectionScoreDto { SectionName = "Experience", Score = 10 },
                },
                TopImprovements = new() { "a", "b", " ", "c", "d" },
            };

            CvAnalysisNormalizer.Normalize(result, hasTargetPosition: true);

            result.OverallScore.Should().Be(100);
            result.TargetPositionScore.Should().Be(70);
            result
                .SectionScores.Select(s => s.SectionName)
                .Should()
                .Equal("Basics", "Work", "Skills");
            result.SectionScores[1].Score.Should().Be(0);
            result.SectionScores[1].Insights.Should().Equal("Dodaj wyniki");
            result.TopImprovements.Should().Equal("a", "b", "c");
        }

        [Fact]
        public void Normalize_WithoutTargetPosition_ZeroesTargetScore()
        {
            var result = new CvAnalysisResultDto { OverallScore = 70, TargetPositionScore = 55 };

            CvAnalysisNormalizer.Normalize(result, hasTargetPosition: false);

            result.TargetPositionScore.Should().Be(0);
        }

        [Fact]
        public void SanitizeCvJson_MasksContactDataButKeepsContent()
        {
            const string cvJson = """
                {
                  "basics": {
                    "firstName": "Anna",
                    "lastName": "Kowalska",
                    "email": "anna@example.com",
                    "phoneNumber": "",
                    "summary": "Specjalistka obsługi klienta B2B"
                  },
                  "social": [ { "social": "LinkedIn", "link": "https://linkedin.com/in/x" } ],
                  "projects": [ { "name": "Dashboard sprzedaży", "link": "https://github.com/x" } ]
                }
                """;

            var sanitized = CvAnalysisNormalizer.SanitizeCvJson(cvJson);

            sanitized.Should().NotContain("Kowalska").And.NotContain("anna@example.com");
            sanitized.Should().NotContain("linkedin.com/in/x").And.NotContain("github.com/x");
            // polskie znaki bez escapowania \uXXXX — mniej tokenów, czytelniej dla modelu
            sanitized.Should().Contain("Specjalistka obsługi klienta B2B");
            var basics = JsonNode.Parse(sanitized)!["basics"]!;
            basics["firstName"]!.GetValue<string>().Should().Be("[podano]");
            // puste pole zostaje puste — model ma ocenić, że telefonu brakuje
            basics["phoneNumber"]!.GetValue<string>().Should().BeEmpty();
        }

        [Theory]
        [InlineData("C1", "Proficient")]
        [InlineData("b2", "Advanced")]
        [InlineData("ojczysty", "Native speaker")]
        [InlineData("Advanced", "Advanced")]
        [InlineData("coś innego", "Beginner")]
        public void NormalizeFluency_MatchesEditorOptions(string raw, string expected) =>
            CvAnalysisNormalizer.NormalizeFluency(raw).Should().Be(expected);

        [Fact]
        public void SanitizeCvJson_MapsLanguageLevelsToEditorOptions()
        {
            var sanitized = CvAnalysisNormalizer.SanitizeCvJson(
                """{"languages":[{"language":"Angielski","fluency":"C1"},{"language":"Polski","fluency":""}]}"""
            );

            var languages = JsonNode.Parse(sanitized)!["languages"]!.AsArray();
            languages[0]!["fluency"]!.GetValue<string>().Should().Be("Proficient");
            languages[1]!["fluency"]!.GetValue<string>().Should().BeEmpty();
        }

        [Fact]
        public void SanitizeCvJson_WhenInvalidJson_ReturnsInputUnchanged() =>
            CvAnalysisNormalizer.SanitizeCvJson("not json").Should().Be("not json");
    }
}
