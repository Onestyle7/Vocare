using System.Text;
using System.Text.RegularExpressions;
using VocareWebAPI.Models.Entities;
using VocareWebAPI.UserManagement.Models.Enums;

namespace VocareWebAPI.Shared.Prompts
{
    /// <summary>
    /// Opisuje profil użytkownika na potrzeby promptów AI.
    /// Celowo NIE wysyła imienia, nazwiska, telefonu, e-maila ani szczegółów zadłużenia —
    /// nie są potrzebne do porady (minimalizacja danych, RODO), a imię w prompcie
    /// powodowało pisanie o użytkowniku w 3. osobie.
    /// </summary>
    public static class UserProfilePromptFormatter
    {
        public static int TotalExperienceMonths(UserProfile profile, DateTime today) =>
            PromptFormatting.TotalExperienceMonths(
                (profile.WorkExperience ?? new()).Select(w => (w.StartDate, w.EndDate)),
                today
            );

        /// <summary>Krótka lista umiejętności twardych, miękkich i języków (z poziomami).</summary>
        public static List<string> AllSkills(UserProfile profile) =>
            (profile.Skills ?? new())
                .Concat(profile.SoftSkills ?? new())
                .Concat(
                    (profile.Languages ?? new())
                        .Where(l => !string.IsNullOrWhiteSpace(l.Language))
                        .Select(l => $"{l.Language} {l.Level}".Trim())
                )
                .Where(s => !string.IsNullOrWhiteSpace(s))
                .ToList();

        /// <summary>
        /// Pole "Adres" bywa wypełniane pełnym adresem. Model potrzebuje tylko miasta (rynek pracy,
        /// widełki), więc ulica, numer i kod pocztowy nie trafiają do promptu.
        /// </summary>
        public static string CityFromAddress(string? address)
        {
            if (string.IsNullOrWhiteSpace(address))
                return string.Empty;
            var segments = address
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Select(s => Regex.Replace(s, @"\b\d{2}-\d{3}\b", string.Empty).Trim())
                .Where(s =>
                    s.Length > 0
                    && !s.Any(char.IsDigit)
                    && !Regex.IsMatch(s, @"^(ul|al|os|pl)\.?\s", RegexOptions.IgnoreCase)
                );
            return string.Join(", ", segments);
        }

        public static string Describe(UserProfile profile, DateTime today, bool includeFinances)
        {
            var sb = new StringBuilder();
            var location = string.Join(
                ", ",
                new[] { CityFromAddress(profile.Address), profile.Country }.Where(s =>
                    !string.IsNullOrWhiteSpace(s)
                )
            );
            sb.AppendLine($"- Lokalizacja: {(location.Length > 0 ? location : "nie podano")}");

            var work = (profile.WorkExperience ?? new())
                .OrderByDescending(w => w.EndDate ?? DateTime.MaxValue)
                .ThenByDescending(w => w.StartDate)
                .ToList();
            var totalMonths = TotalExperienceMonths(profile, today);
            sb.AppendLine(
                $"- Łączny staż zawodowy (policzony z dat): {PromptFormatting.FormatDuration(totalMonths)}"
            );
            if (work.Count == 0)
            {
                sb.AppendLine("- Doświadczenie zawodowe: brak");
            }
            else
            {
                sb.AppendLine("- Doświadczenie zawodowe (od najnowszego):");
                foreach (var w in work)
                {
                    var end = w.EndDate.HasValue ? w.EndDate.Value.ToString("yyyy-MM") : "obecnie";
                    var start = w.StartDate?.ToString("yyyy-MM") ?? "brak daty";
                    var duration = w.StartDate.HasValue
                        ? PromptFormatting.FormatDuration(
                            PromptFormatting.MonthsBetween(
                                w.StartDate.Value,
                                w.EndDate.HasValue && w.EndDate.Value < today
                                    ? w.EndDate.Value
                                    : today
                            )
                        )
                        : "staż nieznany";
                    var details =
                        w.Responsibilities?.Any(r => !string.IsNullOrWhiteSpace(r)) == true
                            ? string.Join(
                                "; ",
                                w.Responsibilities.Where(r => !string.IsNullOrWhiteSpace(r))
                            )
                            : w.Description;
                    sb.AppendLine(
                        $"  - {w.Position} — {w.Company}, {start} – {end} ({duration})"
                            + (string.IsNullOrWhiteSpace(details) ? "" : $": {details}")
                    );
                }
            }

            var education = profile.Education ?? new();
            if (education.Count == 0)
            {
                sb.AppendLine("- Wykształcenie: nie podano");
            }
            else
            {
                sb.AppendLine("- Wykształcenie:");
                foreach (var e in education.OrderByDescending(e => e.EndDate ?? DateTime.MaxValue))
                {
                    var period =
                        e.StartDate.HasValue || e.EndDate.HasValue
                            ? $" ({e.StartDate?.ToString("yyyy") ?? "?"}–{(e.EndDate.HasValue ? e.EndDate.Value.ToString("yyyy") : "w trakcie")})"
                            : "";
                    sb.AppendLine($"  - {e.Degree}, {e.Field} — {e.Institution}{period}");
                }
            }

            var certificates = profile.Certificates ?? new();
            sb.AppendLine(
                certificates.Count == 0
                    ? "- Certyfikaty: brak"
                    : "- Certyfikaty: "
                        + string.Join(
                            "; ",
                            certificates.Select(c =>
                                c.Name
                                + (
                                    c.Issuer != null || c.Date.HasValue
                                        ? $" ({string.Join(", ", new[] { c.Issuer, c.Date?.ToString("yyyy-MM") }.Where(x => !string.IsNullOrWhiteSpace(x)))})"
                                        : ""
                                )
                            )
                        )
            );

            sb.AppendLine($"- Umiejętności twarde: {JoinOrNone(profile.Skills)}");
            sb.AppendLine($"- Umiejętności miękkie: {JoinOrNone(profile.SoftSkills)}");
            sb.AppendLine(
                $"- Języki: {JoinOrNone((profile.Languages ?? new()).Where(l => !string.IsNullOrWhiteSpace(l.Language)).Select(l => string.IsNullOrWhiteSpace(l.Level) ? l.Language! : $"{l.Language} ({l.Level})"))}"
            );

            if (!string.IsNullOrWhiteSpace(profile.AboutMe))
                sb.AppendLine(
                    $"- \"O mnie\" (cele i preferencje własnymi słowami): {profile.AboutMe.Trim()}"
                );
            if (!string.IsNullOrWhiteSpace(profile.AdditionalInformation))
                sb.AppendLine($"- Dodatkowe informacje: {profile.AdditionalInformation.Trim()}");
            if (profile.PersonalityType != PersonalityType.Unknown)
                sb.AppendLine($"- Typ osobowości (16 typów): {profile.PersonalityType}");
            sb.AppendLine(
                $"- Gotowość do przebranżowienia: {PromptFormatting.YesNo(profile.WillingToRebrand)}"
            );

            if (includeFinances)
            {
                var f = profile.FinancialSurvey;
                if (f == null)
                {
                    sb.AppendLine("- Finanse: nie podano");
                }
                else
                {
                    var parts = new List<string>();
                    if (f.CurrentSalary.HasValue)
                        parts.Add($"obecne wynagrodzenie {f.CurrentSalary.Value:0} PLN/mies.");
                    if (f.DesiredSalary.HasValue)
                        parts.Add($"oczekiwane wynagrodzenie {f.DesiredSalary.Value:0} PLN/mies.");
                    if (f.RiskAppetite != Risk.Unknown)
                        parts.Add($"apetyt na ryzyko zmiany: {RiskLabel(f.RiskAppetite)}");
                    parts.Add(
                        $"gotowość do relokacji: {PromptFormatting.YesNo(f.WillingToRelocate)}"
                    );
                    if (f.HasLoans)
                        parts.Add("ma zobowiązania kredytowe (potrzebuje stabilnego dochodu)");
                    sb.AppendLine($"- Finanse: {string.Join(", ", parts)}");
                }
            }

            return sb.ToString().TrimEnd();
        }

        private static string RiskLabel(Risk risk) =>
            risk switch
            {
                Risk.Low => "niski",
                Risk.Medium => "średni",
                Risk.High => "wysoki",
                Risk.Critical => "bardzo wysoki",
                _ => "nie podano",
            };

        private static string JoinOrNone(IEnumerable<string>? items)
        {
            var list = (items ?? Enumerable.Empty<string>())
                .Where(s => !string.IsNullOrWhiteSpace(s))
                .ToList();
            return list.Count == 0 ? "brak" : string.Join(", ", list);
        }
    }
}
