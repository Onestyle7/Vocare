using System.Text.Json.Nodes;
using VocareWebAPI.CvGenerator.Models.Dtos;

namespace VocareWebAPI.CvGenerator.Services.Implementation
{
    /// <summary>
    /// Porządkuje wynik audytu CV (kontrakt z frontendem: 8 kanonicznych sekcji, wyniki 0-100,
    /// maks. 3 rekomendacje, targetPositionScore = 0 bez stanowiska docelowego) oraz
    /// anonimizuje dane kontaktowe CV przed wysłaniem do modelu.
    /// </summary>
    public static class CvAnalysisNormalizer
    {
        public static readonly IReadOnlyList<string> CanonicalSections = new[]
        {
            "Basics",
            "Work",
            "Education",
            "Certificates",
            "Skills",
            "Languages",
            "Projects",
            "Social",
        };

        private static readonly Dictionary<string, string> SectionAliases = new(
            StringComparer.OrdinalIgnoreCase
        )
        {
            ["Basics"] = "Basics",
            ["Basic"] = "Basics",
            ["Profile"] = "Basics",
            ["Summary"] = "Basics",
            ["Contact"] = "Basics",
            ["Work"] = "Work",
            ["Experience"] = "Work",
            ["WorkExperience"] = "Work",
            ["Education"] = "Education",
            ["Certificates"] = "Certificates",
            ["Certifications"] = "Certificates",
            ["Skills"] = "Skills",
            ["Languages"] = "Languages",
            ["Projects"] = "Projects",
            ["Social"] = "Social",
            ["Links"] = "Social",
        };

        public static void Normalize(CvAnalysisResultDto result, bool hasTargetPosition)
        {
            result.OverallScore = Math.Clamp(result.OverallScore, 0, 100);
            result.TargetPositionScore = hasTargetPosition
                ? Math.Clamp(result.TargetPositionScore, 0, 100)
                : 0;

            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var sections = new List<SectionScoreDto>();
            foreach (var section in result.SectionScores ?? new List<SectionScoreDto>())
            {
                var name = (section.SectionName ?? string.Empty).Trim();
                if (SectionAliases.TryGetValue(name.Replace(" ", string.Empty), out var canonical))
                    name = canonical;
                if (name.Length == 0 || !seen.Add(name))
                    continue;
                section.SectionName = name;
                section.Score = Math.Clamp(section.Score, 0, 100);
                section.Insights = (section.Insights ?? new List<string>())
                    .Where(i => !string.IsNullOrWhiteSpace(i))
                    .Select(i => i.Trim())
                    .ToList();
                sections.Add(section);
            }
            result.SectionScores = sections
                .OrderBy(s =>
                {
                    var idx = CanonicalSections
                        .Select((n, i) => (n, i))
                        .FirstOrDefault(x => x.n == s.SectionName);
                    return idx.n == null ? int.MaxValue : idx.i;
                })
                .ToList();

            result.TopImprovements = (result.TopImprovements ?? new List<string>())
                .Where(i => !string.IsNullOrWhiteSpace(i))
                .Select(i => i.Trim())
                .Take(3)
                .ToList();
        }

        /// <summary>
        /// Zastępuje imię, nazwisko, e-mail, telefon i linki znacznikiem "[podano]" — model ocenia
        /// kompletność danych, nie ich treść, więc nie musi ich znać (minimalizacja danych).
        /// </summary>
        public static string SanitizeCvJson(string cvJson)
        {
            JsonNode? root;
            try
            {
                root = JsonNode.Parse(cvJson);
            }
            catch (System.Text.Json.JsonException)
            {
                return cvJson;
            }
            if (root is not JsonObject obj)
                return cvJson;

            if (GetProperty(obj, "basics") is JsonObject basics)
                foreach (var key in new[] { "firstName", "lastName", "email", "phoneNumber" })
                    Mask(basics, key);

            if (GetProperty(obj, "languages") is JsonArray languages)
                foreach (var language in languages.OfType<JsonObject>())
                {
                    var key = language
                        .Select(kv => kv.Key)
                        .FirstOrDefault(k =>
                            string.Equals(k, "fluency", StringComparison.OrdinalIgnoreCase)
                        );
                    var raw = key == null ? null : language[key]?.ToString();
                    if (key != null && !string.IsNullOrWhiteSpace(raw))
                        language[key] = NormalizeFluency(raw);
                }

            foreach (var listKey in new[] { "social", "projects" })
                if (GetProperty(obj, listKey) is JsonArray items)
                    foreach (var item in items.OfType<JsonObject>())
                        Mask(item, "link");

            return obj.ToJsonString(VocareWebAPI.Shared.Prompts.PromptFormatting.PromptJsonOptions);
        }

        public static readonly IReadOnlyList<string> FluencyOptions = new[]
        {
            "Beginner",
            "Conversational",
            "Advanced",
            "Proficient",
            "Native speaker",
        };

        // Te same aliasy co frontend (lib/utils/normalizeFluency.ts) — model widzi poziom tak, jak edytor CV.
        private static readonly Dictionary<string, string> FluencyAliases = new(
            StringComparer.OrdinalIgnoreCase
        )
        {
            ["basic"] = "Beginner",
            ["elementary"] = "Beginner",
            ["a1"] = "Beginner",
            ["a2"] = "Beginner",
            ["początkujący"] = "Beginner",
            ["poczatkujacy"] = "Beginner",
            ["podstawowy"] = "Beginner",
            ["intermediate"] = "Conversational",
            ["b1"] = "Conversational",
            ["średnio zaawansowany"] = "Conversational",
            ["srednio zaawansowany"] = "Conversational",
            ["komunikatywny"] = "Conversational",
            ["b2"] = "Advanced",
            ["upper-intermediate"] = "Advanced",
            ["zaawansowany"] = "Advanced",
            ["fluent"] = "Proficient",
            ["c1"] = "Proficient",
            ["c2"] = "Proficient",
            ["biegły"] = "Proficient",
            ["biegly"] = "Proficient",
            ["native"] = "Native speaker",
            ["native speaker"] = "Native speaker",
            ["mother tongue"] = "Native speaker",
            ["ojczysty"] = "Native speaker",
            ["język ojczysty"] = "Native speaker",
            ["jezyk ojczysty"] = "Native speaker",
        };

        /// <summary>Poziom języka tak, jak pokaże go edytor CV (fallback "Beginner" jak we frontendzie).</summary>
        public static string NormalizeFluency(string raw)
        {
            var value = raw.Trim();
            var exact = FluencyOptions.FirstOrDefault(o =>
                string.Equals(o, value, StringComparison.OrdinalIgnoreCase)
            );
            if (exact != null)
                return exact;
            return FluencyAliases.TryGetValue(value, out var alias) ? alias : "Beginner";
        }

        private static JsonNode? GetProperty(JsonObject obj, string name) =>
            obj.FirstOrDefault(kv =>
                string.Equals(kv.Key, name, StringComparison.OrdinalIgnoreCase)
            ).Value;

        private static void Mask(JsonObject obj, string name)
        {
            var key = obj.Select(kv => kv.Key)
                .FirstOrDefault(k => string.Equals(k, name, StringComparison.OrdinalIgnoreCase));
            if (key == null)
                return;
            var value = obj[key]?.ToString();
            obj[key] = string.IsNullOrWhiteSpace(value) ? string.Empty : "[podano]";
        }
    }
}
