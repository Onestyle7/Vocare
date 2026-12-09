using System.Text.RegularExpressions;
using VocareWebAPI.Models.Dtos;

namespace VocareWebAPI.CareerAdvisor.Services.Implementations
{
    /// <summary>
    /// Deterministyczna walidacja i naprawa odpowiedzi doradcy kariery, zanim trafi do bazy.
    /// Chroni dalsze moduły (dopasowanie ofert filtruje po AllowedJobCategories, roadmapa
    /// korzysta z SuggestedSeniority i RequiredSkills) przed literówkami i formatami spoza kontraktu.
    /// </summary>
    public static class CareerRecommendationNormalizer
    {
        /// <summary>Jedyne źródło prawdy dla kategorii ofert (zgodne z kategoriami z JobOffers).</summary>
        public static readonly IReadOnlyList<string> AllowedJobCategories = new[]
        {
            "agile",
            "architecture",
            "artificialIntelligence",
            "automation",
            "backend",
            "businessAnalyst",
            "businessIntelligence",
            "consulting",
            "customerService",
            "data",
            "devops",
            "electricalEng",
            "electronics",
            "embedded",
            "erp",
            "finance",
            "frontend",
            "fullstack",
            "gameDev",
            "hr",
            "law",
            "logistics",
            "marketing",
            "mechanics",
            "mobile",
            "officeAdministration",
            "other",
            "productManagement",
            "projectManager",
            "sales",
            "security",
            "support",
            "sysAdministrator",
            "telecommunication",
            "testing",
            "ux",
        };

        private static readonly Dictionary<string, string> CategoryLookup =
            AllowedJobCategories.ToDictionary(c => c, c => c, StringComparer.OrdinalIgnoreCase);

        public static void Normalize(AiCareerResponseDto response)
        {
            response.CareerPaths ??= new List<CareerPathDto>();
            response.Recommendation ??= new FinalRecommendationDto();

            foreach (var path in response.CareerPaths)
            {
                path.CareerName = (path.CareerName ?? string.Empty).Trim();
                path.Description = (path.Description ?? string.Empty).Trim();
                path.Probability = NormalizeProbability(path.Probability);
                path.SuggestedSeniority = NormalizeSeniority(path.SuggestedSeniority);
                path.AllowedJobCategories = NormalizeCategories(path.AllowedJobCategories);
                path.RequiredSkills = NormalizeSkills(path.RequiredSkills);
                path.MarketAnalysis = CleanList(path.MarketAnalysis);
                path.RecommendedCourses = CleanList(path.RecommendedCourses);
                path.SwotAnalysis ??= new SwotAnalysisDto();
                path.SwotAnalysis.Strengths = CleanList(path.SwotAnalysis.Strengths);
                path.SwotAnalysis.Weaknesses = CleanList(path.SwotAnalysis.Weaknesses);
                path.SwotAnalysis.Opportunities = CleanList(path.SwotAnalysis.Opportunities);
                path.SwotAnalysis.Threats = CleanList(path.SwotAnalysis.Threats);
            }

            response.CareerPaths = response
                .CareerPaths.Where(p => !string.IsNullOrWhiteSpace(p.CareerName))
                .ToList();

            response.Recommendation.PrimaryPath = ResolvePrimaryPath(
                response.Recommendation.PrimaryPath,
                response.CareerPaths
            );
            response.Recommendation.NextSteps = CleanList(response.Recommendation.NextSteps)
                .Select(s => Regex.Replace(s, @"^\s*(\d+[\.\)]|[-•*])\s*", string.Empty))
                .ToList();
        }

        public static double NormalizeProbability(double value)
        {
            if (double.IsNaN(value))
                return 0;
            if (value > 0 && value <= 1)
                value *= 100; // model zwrócił ułamek
            return Math.Round(Math.Clamp(value, 0, 100));
        }

        public static string NormalizeSeniority(string? value)
        {
            var v = (value ?? string.Empty).Trim().ToLowerInvariant();
            if (
                v.StartsWith("junior")
                || v.StartsWith("entry")
                || v.StartsWith("intern")
                || v.StartsWith("staż")
                || v.StartsWith("młodszy")
            )
                return "Junior";
            if (
                v.StartsWith("senior")
                || v.StartsWith("lead")
                || v.StartsWith("expert")
                || v.StartsWith("starszy")
                || v.StartsWith("principal")
            )
                return "Senior";
            return "Mid";
        }

        public static List<string> NormalizeCategories(IEnumerable<string>? categories) =>
            (categories ?? Enumerable.Empty<string>())
                .Select(c => (c ?? string.Empty).Trim())
                .Select(c => CategoryLookup.TryGetValue(c, out var canonical) ? canonical : null)
                .Where(c => c != null)
                .Select(c => c!)
                .Distinct()
                .Take(3)
                .ToList();

        public static List<string> NormalizeSkills(IEnumerable<string>? skills) =>
            (skills ?? Enumerable.Empty<string>())
                .Select(s => Regex.Replace(s ?? string.Empty, @"\s*\(.*?\)\s*", " ").Trim())
                .Where(s => s.Length > 0)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

        private static string ResolvePrimaryPath(string? primary, List<CareerPathDto> paths)
        {
            if (paths.Count == 0)
                return primary?.Trim() ?? string.Empty;
            var p = (primary ?? string.Empty).Trim();
            var exact = paths.FirstOrDefault(c =>
                string.Equals(c.CareerName, p, StringComparison.OrdinalIgnoreCase)
            );
            if (exact != null)
                return exact.CareerName;
            if (p.Length > 0)
            {
                var partial = paths.FirstOrDefault(c =>
                    p.Contains(c.CareerName, StringComparison.OrdinalIgnoreCase)
                    || c.CareerName.Contains(p, StringComparison.OrdinalIgnoreCase)
                );
                if (partial != null)
                    return partial.CareerName;
            }
            return paths.OrderByDescending(c => c.Probability).First().CareerName;
        }

        private static List<string> CleanList(IEnumerable<string>? items) =>
            (items ?? Enumerable.Empty<string>())
                .Where(s => !string.IsNullOrWhiteSpace(s))
                .Select(s => s.Trim())
                .ToList();
    }
}
