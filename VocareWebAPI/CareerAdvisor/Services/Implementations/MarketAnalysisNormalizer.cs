using System.Text.RegularExpressions;
using VocareWebAPI.CareerAdvisor.Models.Dtos.MarketAnalysis;
using VocareWebAPI.Models.Dtos.MarketAnalysis;
using VocareWebAPI.Models.Entities;

namespace VocareWebAPI.CareerAdvisor.Services.Implementations
{
    /// <summary>
    /// Deterministyczne porządkowanie analizy rynku: spójność kart z rekomendowanymi ścieżkami
    /// (frontend łączy dane po nazwie), zakresy liczb i liczniki umiejętności liczone z danych,
    /// a nie zgadywane przez model.
    /// </summary>
    public static class MarketAnalysisNormalizer
    {
        private static readonly string[] DemandLevels =
        {
            "niski",
            "średni",
            "wysoki",
            "bardzo wysoki",
        };

        public static void Normalize(
            MarketAnalysisResponseDto response,
            IReadOnlyList<CareerPath> careerPaths,
            IReadOnlyCollection<string> userSkills
        )
        {
            var details = response.MarketAnalysis;
            if (details == null)
                return;

            foreach (var stat in details.IndustryStatistics)
            {
                var path = MatchPath(stat.Industry, careerPaths);
                if (path != null)
                    stat.Industry = path.CareerName;

                NormalizeProgression(stat.SalaryProgression);
                var level =
                    path == null
                        ? null
                        : stat.SalaryProgression.FirstOrDefault(p =>
                            (p.CareerLevel ?? string.Empty).StartsWith(
                                path.SuggestedSeniority,
                                StringComparison.OrdinalIgnoreCase
                            )
                        );
                if (level != null && level.MinSalary > 0 && level.MaxSalary > 0)
                {
                    // Karta pokazuje widełki dla poziomu, na który celuje ścieżka — te same co w progresji
                    stat.MinSalary = level.MinSalary;
                    stat.MaxSalary = level.MaxSalary;
                }
                else if (stat.MinSalary > stat.MaxSalary)
                {
                    (stat.MinSalary, stat.MaxSalary) = (stat.MaxSalary, stat.MinSalary);
                }

                stat.EmploymentRate = Math.Clamp(stat.EmploymentRate, 0, 100);

                if (stat.WorkAttributes != null)
                {
                    var w = stat.WorkAttributes;
                    w.StressLevel = Math.Clamp(w.StressLevel, 0, 10);
                    w.AnalyticalThinking = Math.Clamp(w.AnalyticalThinking, 0, 10);
                    w.Creativity = Math.Clamp(w.Creativity, 0, 10);
                    w.Teamwork = Math.Clamp(w.Teamwork, 0, 10);
                    w.Independence = Math.Clamp(w.Independence, 0, 10);
                    w.RoutineVsDynamic = Math.Clamp(w.RoutineVsDynamic, 0, 10);
                    w.CustomerFacing = Math.Clamp(w.CustomerFacing, 0, 10);
                    w.TechnicalDepth = Math.Clamp(w.TechnicalDepth, 0, 10);
                }

                if (stat.EntryDifficulty != null)
                {
                    var e = stat.EntryDifficulty;
                    e.DifficultyScore = Math.Clamp(e.DifficultyScore, 0, 100);
                    e.DifficultyLevel = DifficultyLabel(e.DifficultyScore);
                    e.MissingSkills = (e.MissingSkills ?? new List<string>())
                        .Where(s => !string.IsNullOrWhiteSpace(s))
                        .Select(s => s.Trim())
                        .Where(s => !userSkills.Any(u => NormalizeSkill(u) == NormalizeSkill(s)))
                        .Distinct(StringComparer.OrdinalIgnoreCase)
                        .ToList();
                    e.MissingSkillsCount = e.MissingSkills.Count;
                    if (path != null)
                        e.MatchingSkillsCount = path.RequiredSkills.Count(r =>
                            userSkills.Any(u => SkillsOverlap(u, r))
                        );
                }
            }

            foreach (var skill in details.SkillDemand)
            {
                var path = MatchPath(skill.Industry, careerPaths);
                if (path != null)
                    skill.Industry = path.CareerName;
                var demand = (skill.DemandLevel ?? string.Empty).Trim().ToLowerInvariant();
                skill.DemandLevel = DemandLevels.Contains(demand) ? demand : skill.DemandLevel;
            }
        }

        public static string DifficultyLabel(int score) =>
            score switch
            {
                < 35 => "Niskie",
                <= 65 => "Średnie",
                _ => "Wysokie",
            };

        public static string NormalizeSkill(string? skill) =>
            Regex
                .Replace(skill ?? string.Empty, @"\(.*?\)", string.Empty)
                .Trim()
                .ToLowerInvariant();

        /// <summary>
        /// Luźne dopasowanie umiejętności: "Excel" ↔ "Excel zaawansowany", "SQL" ↔ "SQL (podstawy)".
        /// </summary>
        public static bool SkillsOverlap(string? a, string? b)
        {
            var x = NormalizeSkill(a);
            var y = NormalizeSkill(b);
            if (x.Length == 0 || y.Length == 0)
                return false;
            if (x == y)
                return true;
            var (shorter, longer) = x.Length <= y.Length ? (x, y) : (y, x);
            return shorter.Length >= 3
                && Regex.IsMatch(longer, $@"(^|[\s/,-]){Regex.Escape(shorter)}($|[\s/,-])");
        }

        private static CareerPath? MatchPath(string? name, IReadOnlyList<CareerPath> paths)
        {
            var n = (name ?? string.Empty).Trim().Trim('"');
            if (n.Length == 0)
                return null;
            return paths.FirstOrDefault(p =>
                    string.Equals(p.CareerName.Trim(), n, StringComparison.OrdinalIgnoreCase)
                )
                ?? paths.FirstOrDefault(p =>
                    n.Contains(p.CareerName.Trim(), StringComparison.OrdinalIgnoreCase)
                    || p.CareerName.Contains(n, StringComparison.OrdinalIgnoreCase)
                );
        }

        private static void NormalizeProgression(List<SalaryProgressionDto>? progression)
        {
            if (progression == null)
                return;
            foreach (var p in progression)
            {
                if (p.MinSalary > p.MaxSalary)
                    (p.MinSalary, p.MaxSalary) = (p.MaxSalary, p.MinSalary);
                if (p.AverageSalary < p.MinSalary || p.AverageSalary > p.MaxSalary)
                    p.AverageSalary = (p.MinSalary + p.MaxSalary) / 2;
            }
        }
    }
}
