using System.Text.RegularExpressions;

namespace VocareWebAPI.CareerAdvisor.Services.Implementations
{
    /// <summary>
    /// Dopasowuje nazwę ścieżki zwróconą przez model do nazw ścieżek, które faktycznie mamy.
    /// Porównuje całe słowa, bo zwykłe Contains łączyło np. "IT" z "Analityk danych".
    /// </summary>
    public static class CareerNameMatcher
    {
        /// <summary>
        /// Najpierw szuka identycznej nazwy, potem nazwy zawartej w drugiej jako całe słowa.
        /// Gdy pasuje kilka ścieżek, zwraca null — lepiej nie dopasować niż dopasować błędnie.
        /// </summary>
        public static T? Find<T>(string? name, IEnumerable<T> items, Func<T, string?> nameOf)
            where T : class
        {
            var searched = Clean(name);
            if (searched.Length == 0)
                return null;

            var candidates = items
                .Select(item => (Item: item, Name: Clean(nameOf(item))))
                .Where(c => c.Name.Length > 0)
                .ToList();

            var exact = candidates.FirstOrDefault(c =>
                string.Equals(c.Name, searched, StringComparison.OrdinalIgnoreCase)
            );
            if (exact.Item != null)
                return exact.Item;

            var partial = candidates
                .Where(c =>
                    ContainsWholeWords(searched, c.Name) || ContainsWholeWords(c.Name, searched)
                )
                .Take(2)
                .ToList();
            return partial.Count == 1 ? partial[0].Item : null;
        }

        /// <summary>Znaki # i + należą do słowa, żeby "C" nie pasowało do "C#" ani "C++".</summary>
        private static bool ContainsWholeWords(string text, string phrase) =>
            Regex.IsMatch(
                text,
                $@"(?<![\p{{L}}\p{{N}}]){Regex.Escape(phrase)}(?![\p{{L}}\p{{N}}#+])",
                RegexOptions.IgnoreCase | RegexOptions.CultureInvariant
            );

        private static string Clean(string? name) => (name ?? string.Empty).Trim().Trim('"').Trim();
    }
}
