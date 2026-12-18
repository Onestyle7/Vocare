using FluentAssertions;
using VocareWebAPI.Models.Entities;
using VocareWebAPI.RoadmapService.Models.Dtos;
using VocareWebAPI.RoadmapService.Services.Prompts;
using VocareWebAPI.UserManagement.Models.Entities;
using Xunit;

namespace VocareWebApi.Tests.RoadmapService
{
    /// <summary>
    /// Testy <see cref="RoadmapGenerationRequest.Create"/>. Regresja: wcześniej pole RequiredSkills
    /// zawierało umiejętności UŻYTKOWNIKA, więc model nie znał wymagań ścieżki, a języki i
    /// doświadczenie w ogóle nie trafiały do promptu roadmapy.
    /// </summary>
    public sealed class RoadmapGenerationRequestTests
    {
        private static readonly CareerPath Path = new()
        {
            CareerName = "Analityk danych",
            Description = "Analiza danych sprzedażowych",
            SuggestedSeniority = "Junior",
            RequiredSkills = new() { "SQL", "Power BI", "Python" },
        };

        private static readonly UserProfile Profile = new()
        {
            UserId = "u1",
            FirstName = "Anna",
            LastName = "Kowalska",
            Skills = new() { "Excel" },
            SoftSkills = new() { "Komunikacja" },
            Languages = new()
            {
                new LanguageEntry { Language = "Angielski", Level = "B2" },
            },
        };

        [Fact]
        public void Create_TakesRequiredSkillsFromCareerPathAndUserSkillsFromProfile()
        {
            var request = RoadmapGenerationRequest.Create(
                Path,
                Profile,
                12,
                new DateTime(2026, 12, 9)
            );

            request.RequiredSkills.Should().Equal("SQL", "Power BI", "Python");
            request.UserSkills.Should().Equal("Excel", "Komunikacja");
            request.CareerPathDescription.Should().Be("Analiza danych sprzedażowych");
            request.UserBackground.Should().Contain("Angielski (B2)").And.NotContain("Kowalska");
            request.TimeHorizonMonths.Should().Be(12);
        }

        [Fact]
        public void UserPrompt_ContainsPathRequirementsAndUserBackground()
        {
            var request = RoadmapGenerationRequest.Create(
                Path,
                Profile,
                12,
                new DateTime(2026, 12, 9)
            );

            var prompt = RoadmapPromptBuilder.BuildUserPrompt(request);

            prompt.Should().Contain("Power BI").And.Contain("Angielski (B2)");
            prompt.Should().Contain("Analiza danych sprzedażowych");
        }
    }
}
