using System.Text.Json;
using System.Text.Json.Serialization;

namespace VocareWebAPI.Shared.Prompts
{
    /// <summary>
    /// Wspólne narzędzia do budowania promptów i parsowania odpowiedzi LLM.
    /// Daty i staż liczymy deterministycznie w kodzie — model nie zna dzisiejszej daty
    /// i bez niej źle liczy doświadczenie albo uznaje bieżące daty za "przyszłe".
    /// </summary>
    public static class PromptFormatting
    {
        /// <summary>
        /// Opcje deserializacji odpowiedzi modeli: tolerują liczby zwrócone jako string ("85")
        /// i różnice wielkości liter w nazwach pól.
        /// </summary>
        public static readonly JsonSerializerOptions AiJsonOptions = new()
        {
            PropertyNameCaseInsensitive = true,
            NumberHandling = JsonNumberHandling.AllowReadingFromString,
        };

        /// <summary>
        /// Serializacja danych wklejanych do promptu: camelCase i bez escapowania polskich znaków
        /// ("\u0142" zamiast "ł" zwiększa liczbę tokenów i utrudnia modelowi czytanie treści).
        /// Wynik trafia wyłącznie do API modelu, nigdy do HTML.
        /// </summary>
        public static readonly JsonSerializerOptions PromptJsonOptions = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        };

        public static string TodayLine(DateTime today) =>
            $"Dzisiejsza data: {today:yyyy-MM-dd}. Traktuj ją jako punkt odniesienia dla wszystkich dat i stażu.";

        public static int MonthsBetween(DateTime start, DateTime end)
        {
            if (end < start)
                return 0;
            var months = (end.Year - start.Year) * 12 + end.Month - start.Month;
            return Math.Max(1, months + 1); // miesiąc rozpoczęcia liczymy jako przepracowany
        }

        /// <summary>
        /// Łączny staż w miesiącach z uwzględnieniem nakładających się okresów.
        /// Pozycje bez daty rozpoczęcia są pomijane, brak daty końca = "obecnie".
        /// </summary>
        public static int TotalExperienceMonths(
            IEnumerable<(DateTime? Start, DateTime? End)> ranges,
            DateTime today
        )
        {
            var intervals = ranges
                .Where(r => r.Start.HasValue)
                .Select(r =>
                    (
                        Start: MonthStart(r.Start!.Value),
                        End: MonthStart(r.End.HasValue && r.End.Value < today ? r.End.Value : today)
                    )
                )
                .Where(r => r.End >= r.Start)
                .OrderBy(r => r.Start)
                .ToList();

            var total = 0;
            DateTime? curStart = null;
            DateTime? curEnd = null;
            foreach (var (start, end) in intervals)
            {
                if (curStart == null)
                {
                    (curStart, curEnd) = (start, end);
                    continue;
                }
                if (start <= curEnd!.Value.AddMonths(1))
                {
                    if (end > curEnd)
                        curEnd = end;
                    continue;
                }
                total += MonthsBetween(curStart.Value, curEnd.Value);
                (curStart, curEnd) = (start, end);
            }
            if (curStart != null)
                total += MonthsBetween(curStart.Value, curEnd!.Value);
            return total;
        }

        /// <summary>Np. "2 lata 3 mies.", "11 mies.", "5 lat".</summary>
        public static string FormatDuration(int totalMonths)
        {
            if (totalMonths <= 0)
                return "brak";
            var years = totalMonths / 12;
            var months = totalMonths % 12;
            var parts = new List<string>();
            if (years > 0)
                parts.Add($"{years} {YearsWord(years)}");
            if (months > 0)
                parts.Add($"{months} mies.");
            return string.Join(" ", parts);
        }

        public static string YearsWord(int n)
        {
            if (n == 1)
                return "rok";
            var lastTwo = n % 100;
            var last = n % 10;
            return last is >= 2 and <= 4 && lastTwo is < 12 or > 14 ? "lata" : "lat";
        }

        public static string YesNo(bool value) => value ? "tak" : "nie";

        private static DateTime MonthStart(DateTime d) => new(d.Year, d.Month, 1);
    }
}
