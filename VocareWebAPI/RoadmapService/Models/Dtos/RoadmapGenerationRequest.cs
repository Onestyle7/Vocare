using VocareWebAPI.Models.Entities;
using VocareWebAPI.Shared.Prompts;

namespace VocareWebAPI.RoadmapService.Models.Dtos
{
    /// <summary>
    /// Dane wejściowe generatora roadmapy. Zawiera dane z profilu, więc nie może być argumentem
    /// joba Hangfire (argumenty są zapisywane w bazie jawnym tekstem) — buduje go dopiero sam job.
    /// </summary>
    public class RoadmapGenerationRequest
    {
        public string CareerPathName { get; set; }

        /// <summary>Umiejętności wymagane przez ŚCIEŻKĘ KARIERY (nie umiejętności użytkownika).</summary>
        public List<string> RequiredSkills { get; set; }
        public List<string> UserSkills { get; set; }
        public string SuggestedSeniority { get; set; }
        public int TimeHorizonMonths { get; set; }

        public string? CareerPathDescription { get; set; }

        /// <summary>Opis doświadczenia, wykształcenia, certyfikatów i języków użytkownika (bez danych kontaktowych).</summary>
        public string? UserBackground { get; set; }

        public static RoadmapGenerationRequest Create(
            CareerPath careerPath,
            UserProfile userProfile,
            int timeHorizonMonths,
            DateTime today
        ) =>
            new()
            {
                CareerPathName = careerPath.CareerName,
                CareerPathDescription = careerPath.Description,
                RequiredSkills = careerPath.RequiredSkills?.ToList() ?? new List<string>(),
                UserSkills = (userProfile.Skills ?? new List<string>())
                    .Concat(userProfile.SoftSkills ?? new List<string>())
                    .ToList(),
                UserBackground = UserProfilePromptFormatter.Describe(
                    userProfile,
                    today,
                    includeFinances: false
                ),
                SuggestedSeniority = careerPath.SuggestedSeniority,
                TimeHorizonMonths = timeHorizonMonths,
            };
    }
}
