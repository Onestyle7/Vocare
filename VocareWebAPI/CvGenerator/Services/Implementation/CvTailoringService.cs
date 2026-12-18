using System.Text.Json;
using Microsoft.Extensions.Options;
using VocareWebAPI.CareerAdvisor.Services.Implementations;
using VocareWebAPI.CvGenerator.Exceptions;
using VocareWebAPI.CvGenerator.Interfaces;
using VocareWebAPI.CvGenerator.Models;
using VocareWebAPI.CvGenerator.Models.Dtos;
using VocareWebAPI.CvGenerator.Repositories.Interfaces;
using VocareWebAPI.CvGenerator.Services.Interfaces;
using VocareWebAPI.Models.OpenAIConfig;
using VocareWebAPI.Repositories;
using VocareWebAPI.Services;
using VocareWebAPI.Shared.Exceptions;
using VocareWebAPI.Shared.Prompts;
using VocareWebAPI.Shared.Results;
using VocareWebAPI.UserManagement.Exceptions;
using static VocareWebAPI.Services.PerplexityAiService;

namespace VocareWebAPI.CvGenerator.Implementations
{
    public class CvTailoringService : ICvTailoringService
    {
        private readonly HttpClient _httpClient;
        private readonly IGeneratedCvRepository _generatedCvRepository;
        private readonly ILogger<CvTailoringService> _logger;
        private readonly OpenAIConfig _config;
        private readonly IUserProfileRepository _userProfileRepository;
        private readonly ICvManagementService _cvManagementService;
        private readonly UserProfileService _userProfileService;

        public CvTailoringService(
            HttpClient httpClient,
            IGeneratedCvRepository generatedCvRepository,
            ILogger<CvTailoringService> logger,
            IOptions<OpenAIConfig> aiConfig,
            IUserProfileRepository userProfileRepository,
            ICvManagementService cvManagementService,
            UserProfileService userProfileService
        )
        {
            _httpClient = httpClient;
            _generatedCvRepository = generatedCvRepository;
            _logger = logger;
            _config = aiConfig.Value;
            _userProfileRepository = userProfileRepository;
            _cvManagementService = cvManagementService;
            _userProfileService = userProfileService;

            _httpClient.Timeout = TimeSpan.FromSeconds(180);
            _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {_config.ApiKey}");
            _httpClient.DefaultRequestHeaders.Add("Accept", "application/json");
        }

        public async Task<CvDetailsDto> TailorCvAsync(TailorCvDto dto, string userId)
        {
            var cv = await _generatedCvRepository.GetByIdAsync(dto.CvId);
            if (cv == null)
                throw new CvNotFoundException(dto.CvId);

            var belongsToUser = await _generatedCvRepository.BelongsToUserAsync(dto.CvId, userId);
            if (!belongsToUser)
                throw new CvAccessDeniedException(dto.CvId);

            var sourceCv =
                JsonSerializer.Deserialize<CvDto>(cv.CvJson, PromptFormatting.AiJsonOptions)
                ?? new CvDto();
            var prompt = BuildPrompt(
                JsonSerializer.Serialize(
                    WithoutContactData(sourceCv),
                    PromptFormatting.PromptJsonOptions
                ),
                dto.JobDescription
            );
            var tailoredCv = await CallOpenAiAsync(prompt);
            RestoreEducationDescriptions(sourceCv, tailoredCv);
            RestoreFacts(sourceCv, tailoredCv);
            cv.CvJson = JsonSerializer.Serialize(
                tailoredCv,
                new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase }
            );

            await _generatedCvRepository.UpdateAsync(cv);
            return new CvDetailsDto
            {
                Id = cv.Id,
                Name = cv.Name,
                TargetPosition = cv.TargetPosition,
                CvData = tailoredCv,
                IsDefault = cv.IsDefault,
                CreatedAt = cv.CreatedAt,
                LastModifiedAt = cv.LastModifiedAt,
                Version = cv.Version,
                Notes = cv.Notes,
            };
        }

        private static bool EducationTextEquals(string? left, string? right) =>
            string.Equals(left?.Trim(), right?.Trim(), StringComparison.OrdinalIgnoreCase);

        private void RestoreEducationDescriptions(CvDto sourceCv, CvDto tailoredCv)
        {
            var sourceEducationEntries =
                sourceCv.Education?.ToList() ?? new List<CvEducationEntryDto>();

            foreach (
                var tailoredEducation in tailoredCv.Education ?? new List<CvEducationEntryDto>()
            )
            {
                var sourceEducationIndex = sourceEducationEntries.FindIndex(source =>
                    EducationTextEquals(source.Institution, tailoredEducation.Institution)
                    && EducationTextEquals(source.Degree, tailoredEducation.Degree)
                    && EducationTextEquals(source.Field, tailoredEducation.Field)
                    && source.StartDate == tailoredEducation.StartDate
                    && source.EndDate == tailoredEducation.EndDate
                );

                if (sourceEducationIndex < 0)
                {
                    sourceEducationIndex = sourceEducationEntries.FindIndex(source =>
                        EducationTextEquals(source.Institution, tailoredEducation.Institution)
                        && source.StartDate == tailoredEducation.StartDate
                        && source.EndDate == tailoredEducation.EndDate
                    );
                }

                if (sourceEducationIndex >= 0)
                {
                    var sourceEducation = sourceEducationEntries[sourceEducationIndex];

                    tailoredEducation.Description = sourceEducation.Description;

                    sourceEducationEntries.RemoveAt(sourceEducationIndex);
                }
            }
        }

        private static readonly JsonSerializerOptions CamelCaseOptions = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        };

        /// <summary>Kopia CV bez imienia, nazwiska, e-maila, telefonu i linków social — model ich nie potrzebuje.</summary>
        internal static CvDto WithoutContactData(CvDto source)
        {
            var clone =
                JsonSerializer.Deserialize<CvDto>(
                    JsonSerializer.Serialize(source, CamelCaseOptions),
                    PromptFormatting.AiJsonOptions
                ) ?? new CvDto();
            clone.Basics ??= new CvBasicsDto();
            clone.Basics.FirstName = string.Empty;
            clone.Basics.LastName = string.Empty;
            clone.Basics.Email = string.Empty;
            clone.Basics.PhoneNumber = string.Empty;
            clone.Social = new List<CvSocialDto>();
            return clone;
        }

        /// <summary>
        /// Przywraca fakty, których model nie może zmieniać: dane kontaktowe, linki social,
        /// nazwy firm i daty zatrudnienia, a także pozycje i sekcje, które model pominął
        /// (usunięta pozycja to luka w CV, której użytkownik może nie zauważyć).
        /// </summary>
        internal static void RestoreFacts(CvDto source, CvDto tailored)
        {
            source.Basics ??= new CvBasicsDto();
            tailored.Basics ??= new CvBasicsDto();
            tailored.Basics.FirstName = source.Basics.FirstName ?? string.Empty;
            tailored.Basics.LastName = source.Basics.LastName ?? string.Empty;
            tailored.Basics.Email = source.Basics.Email ?? string.Empty;
            tailored.Basics.PhoneNumber = source.Basics.PhoneNumber ?? string.Empty;
            tailored.Basics.Location ??= new CvLocationDto();
            if (string.IsNullOrWhiteSpace(tailored.Basics.Location.City))
                tailored.Basics.Location = source.Basics.Location ?? new CvLocationDto();

            tailored.Social = source.Social?.ToList() ?? new List<CvSocialDto>();

            tailored.Work ??= new List<CvWorkEntryDto>();
            var unmatched = (source.Work ?? new List<CvWorkEntryDto>()).ToList();
            foreach (var work in tailored.Work)
            {
                var match =
                    unmatched.FirstOrDefault(s =>
                        EducationTextEquals(s.Company, work.Company)
                        && s.StartDate == work.StartDate
                    )
                    ?? unmatched.FirstOrDefault(s => EducationTextEquals(s.Company, work.Company))
                    // model przetłumaczył lub zmienił nazwę firmy — dopasuj po datach i przywróć oryginał
                    ?? unmatched.FirstOrDefault(s =>
                        s.StartDate == work.StartDate && s.EndDate == work.EndDate
                    );
                if (match == null)
                    continue;
                work.Company = match.Company;
                work.StartDate = match.StartDate;
                work.EndDate = match.EndDate;
                unmatched.Remove(match);
            }
            if (unmatched.Count > 0)
            {
                tailored.Work.AddRange(unmatched);
                tailored.Work = tailored
                    .Work.OrderByDescending(w =>
                        string.Equals(w.EndDate, "Present", StringComparison.OrdinalIgnoreCase)
                    )
                    .ThenByDescending(w => w.StartDate ?? string.Empty)
                    .ToList();
            }

            tailored.Education ??= new List<CvEducationEntryDto>();
            foreach (var edu in source.Education ?? new List<CvEducationEntryDto>())
                if (
                    !tailored.Education.Any(t =>
                        EducationTextEquals(t.Institution, edu.Institution)
                    )
                )
                    tailored.Education.Add(edu);

            tailored.Certificates = KeepLonger(tailored.Certificates, source.Certificates);
            tailored.Projects = KeepLonger(tailored.Projects, source.Projects);
            tailored.Languages = KeepLonger(tailored.Languages, source.Languages);
            tailored.Hobbies = KeepLonger(tailored.Hobbies, source.Hobbies);
        }

        private static List<T> KeepLonger<T>(List<T>? tailored, List<T>? source) =>
            (tailored?.Count ?? 0) >= (source?.Count ?? 0)
                ? tailored ?? new List<T>()
                : source!.ToList();

        public async Task<Result<CvDetailsDto>> GenerateCvFromProfileAsync(
            GenerateCvFromProfileDto dto,
            string userId
        )
        {
            var userProfile = await _userProfileRepository.GetUserProfileByIdAsync(userId);
            if (userProfile == null)
                throw new UserProfileNotFoundException(userId);

            var canCreate = await _cvManagementService.CanCreateNewCvAsync(userId);
            if (!canCreate)
            {
                return Result<CvDetailsDto>.Fail(
                    new Error(
                        "CV_LIMIT_REACHED",
                        $"CV limit reached for user {userId}. Cannot create more CVs."
                    )
                );
            }

            var userProfileDto = await _userProfileService.GetUserProfileAsync(userId);
            // Do modelu trafia tylko to, co jest potrzebne do CV — bez danych kontaktowych,
            // ankiety finansowej i typu osobowości (minimalizacja danych osobowych).
            var sourceData = JsonSerializer.Serialize(
                new
                {
                    location = new
                    {
                        city = UserProfilePromptFormatter.CityFromAddress(userProfileDto.Address),
                        country = userProfileDto.Country,
                    },
                    aboutMe = userProfileDto.AboutMe,
                    additionalInformation = userProfileDto.AdditionalInformation,
                    workExperience = userProfileDto.WorkExperience,
                    education = userProfileDto.Education,
                    certificates = userProfileDto.Certificates,
                    skills = userProfileDto.Skills,
                    softSkills = userProfileDto.SoftSkills,
                    languages = userProfileDto.Languages,
                },
                PromptFormatting.PromptJsonOptions
            );

            var prompt = BuildPrompt(sourceData, dto.JobDescription);
            var generatedCv = await CallOpenAiAsync(prompt);
            generatedCv.Basics ??= new CvBasicsDto();
            generatedCv.Basics.FirstName = userProfileDto.FirstName ?? string.Empty;
            generatedCv.Basics.LastName = userProfileDto.LastName ?? string.Empty;
            generatedCv.Basics.Email = userProfileDto.Email ?? string.Empty;
            generatedCv.Basics.PhoneNumber = userProfileDto.PhoneNumber ?? string.Empty;
            generatedCv.Basics.Location ??= new CvLocationDto();
            if (string.IsNullOrWhiteSpace(generatedCv.Basics.Location.City))
                generatedCv.Basics.Location.City = UserProfilePromptFormatter.CityFromAddress(
                    userProfileDto.Address
                );
            if (string.IsNullOrWhiteSpace(generatedCv.Basics.Location.Country))
                generatedCv.Basics.Location.Country = userProfileDto.Country ?? string.Empty;
            generatedCv.Social ??= new List<CvSocialDto>();

            var newCv = new GeneratedCv
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                Name = dto.Name ?? "Targeted CV",
                TargetPosition = dto.Name ?? "Targeted CV",
                CvJson = JsonSerializer.Serialize(
                    generatedCv,
                    new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase }
                ),
                IsDefault = false,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                LastModifiedAt = DateTime.UtcNow,
                Version = 1,
            };
            await _generatedCvRepository.AddAsync(newCv);
            return Result<CvDetailsDto>.Ok(
                new CvDetailsDto
                {
                    Id = newCv.Id,
                    Name = newCv.Name,
                    TargetPosition = newCv.TargetPosition,
                    CvData = generatedCv,
                    IsDefault = newCv.IsDefault,
                    CreatedAt = newCv.CreatedAt,
                    LastModifiedAt = newCv.LastModifiedAt,
                    Version = newCv.Version,
                }
            );
        }

        private async Task<CvDto> CallOpenAiAsync(string prompt)
        {
            var requestBody = new
            {
                model = _config.Model,
                messages = new[]
                {
                    new
                    {
                        role = "system",
                        content = "Jesteś ekspertem doradztwa zawodowego z wieloletnim doświadczeniem. "
                            + "Doskonale znasz realia rynku pracy i wiesz, jak dostosować CV do konkretnej oferty pracy, aby zwiększyć szanse na zatrudnienie. "
                            + "Zawsze odpowiadasz w formacie JSON.",
                    },
                    new { role = "user", content = prompt },
                },
                response_format = new { type = "json_object" },
            };
            try
            {
                var response = await _httpClient.PostAsJsonAsync(
                    "https://api.openai.com/v1/chat/completions",
                    requestBody
                );

                var responseContent = await response.Content.ReadAsStringAsync();
                if (!response.IsSuccessStatusCode)
                {
                    _logger.LogError(
                        $"OpenAI API error: {response.StatusCode} - {responseContent}"
                    );
                    throw new AiServiceException(
                        $"OpenAi API error: {response.StatusCode} - {responseContent}"
                    );
                }
                var apiResponse = JsonSerializer.Deserialize<OpenAiResponse>(
                    responseContent,
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true }
                );
                if (apiResponse?.Choices == null || apiResponse.Choices.Count == 0)
                {
                    throw new AiServiceException("Invalid API reponse: missing choices");
                }
                var content = apiResponse.Choices[0].Message?.Content;
                if (string.IsNullOrWhiteSpace(content))
                {
                    throw new AiServiceException("Invalid API reponse: empty content");
                }

                var result = JsonSerializer.Deserialize<CvDto>(
                    content,
                    PromptFormatting.AiJsonOptions
                );
                if (result == null)
                {
                    throw new AiServiceException("Failed to parse tailored CV from JSON");
                }
                return result;
            }
            catch (HttpRequestException ex)
            {
                _logger.LogError(ex, "Error comunicating with OpenAI API");
                throw new AiServiceException("Błąd komunikacji z API", ex);
            }
        }

        private string BuildPrompt(string sourceData, string jobDescription)
        {
            return $$"""
                Na podstawie poniższych danych źródłowych wygeneruj CV zoptymalizowane pod podaną ofertę pracy.
                Odpowiedz WYŁĄCZNIE poprawnym JSONem — bez komentarzy, bez markdown, bez tekstu przed/po JSON.
                {{PromptFormatting.TodayLine(DateTime.UtcNow)}}

                ZASADY KRYTYCZNE (naruszenie którejkolwiek dyskwalifikuje odpowiedź):
                1. ZAKAZ FABRYKACJI: Używaj wyłącznie faktów obecnych w danych źródłowych. Nie dodawaj doświadczenia, firm, projektów, certyfikatów ani umiejętności, których tam nie ma. Jeśli oferta wymaga umiejętności, której kandydat nie posiada — NIE dodawaj jej. Lepsze jest CV bez danej umiejętności niż CV z kłamstwem.
                2. ZAKAZ ZMYŚLONYCH LICZB: nie dodawaj liczb, procentów, kwot, wielkości zespołów ani wyników, których nie ma w źródle. Nie podawaj w podsumowaniu liczby lat doświadczenia większej niż wynika z dat.
                3. FAKTY SĄ NIEZMIENNE: Daty i nazwy firm, uczelni i certyfikatów przepisz dokładnie tak, jak występują w źródle.
                4. KOMPLETNOŚĆ: Zachowaj WSZYSTKIE pozycje doświadczenia i wykształcenia — usunięcie pozycji tworzy lukę w CV. Mniej istotne dla oferty pozycje skróć do 1-2 punktów. Projekty, certyfikaty, języki i hobby przepisz wszystkie (możesz zmienić kolejność według istotności).
                5. DANE KONTAKTOWE: w basics zwróć firstName, lastName, phoneNumber i email jako puste stringi "" — uzupełnimy je automatycznie. Sekcję social zwróć jako pustą listę [] — również uzupełnimy ją automatycznie.

                ZASADY OPTYMALIZACJI (w ramach powyższych ograniczeń):
                6. PRZEFORMUŁUJ opisy doświadczenia tak, aby podkreślały aspekty najbardziej istotne dla oferty, używając słownictwa z ogłoszenia tam, gdzie zgadza się ze źródłem. Przeformułowanie = zmiana sformułowań i akcentów, NIE zmiana treści merytorycznej.
                7. ROZBIJ obowiązki na punkty: pole "responsibilities" to tablica stringów, gdzie każdy element to JEDEN konkretny obowiązek lub osiągnięcie. Jeśli źródło opisuje doświadczenie ciągłym tekstem, podziel go na logiczne, samodzielne punkty. Zwięźle: 1 zdanie na punkt, bez kropki na końcu, zaczynając od czasownika lub rzeczownika odczasownikowego.
                8. PRIORYTETYZUJ: umiejętności najważniejsze dla oferty umieść na początku listy "skills"; analogicznie uporządkuj "responsibilities" w każdej pozycji — od najbardziej istotnych dla oferty.
                9. PODSUMOWANIE ("summary"): 2-4 zdania w stylu CV — bez zaimków, bez imienia i bez pisania o sobie w 3. osobie (nie "Kandydat/Kandydatka posiada…"). Zacznij od tożsamości zawodowej, potem najmocniejsze dowody dopasowania do oferty ze źródła (doświadczenie, certyfikaty, wykształcenie, projekty).

                ZASADY STRUKTURY:
                10. Zwróć WSZYSTKIE sekcje ze schematu. Sekcje bez danych w źródle zwróć jako puste listy [].
                11. Język CV: taki sam jak język OPISU OFERTY PRACY. Jeśli dane źródłowe są w innym języku niż oferta — przetłumacz treści na język oferty, zachowując merytoryczną dokładność. Nie tłumacz nazw własnych (nazwy firm, uczelni, certyfikatów).
                12. Odpowiedź musi być poprawnym JSONem zgodnym ze schematem poniżej — bez dodatkowych pól, bez zmian nazw kluczy.
                13. HOBBIES: Zwróć wyłącznie hobby obecne w danych źródłowych. Nie dodawaj nowych hobby. Jeśli w źródle ich nie ma, zwróć pustą listę [].

                OPIS OFERTY PRACY:
                {{jobDescription}}

                DANE ŹRÓDŁOWE (profil użytkownika lub istniejące CV):
                {{sourceData}}

                WYMAGANY FORMAT JSON:
                {
                    "basics": {
                        "firstName": "",
                        "lastName": "",
                        "phoneNumber": "",
                        "email": "",
                        "summary": "string — 2-4 zdania dostosowane do oferty",
                        "location": {
                            "city": "string",
                            "country": "string"
                        }
                    },
                    "work": [
                        {
                            "company": "string — dokładnie ze źródła",
                            "position": "string — dokładnie ze źródła",
                            "startDate": "YYYY-MM-DD",
                            "endDate": "YYYY-MM-DD lub Present",
                            "responsibilities": [
                                "string — jeden konkretny obowiązek lub osiągnięcie",
                                "string — kolejny obowiązek, posortowane od najistotniejszych dla oferty"
                            ]
                        }
                    ],
                    "education": [
                        {
                            "institution": "string",
                            "degree": "string",
                            "field": "string",
                            "startDate": "YYYY-MM-DD",
                            "endDate": "YYYY-MM-DD",
                            "description": "string — opis ze źródła; pusty string, jeśli go brak"
                        }
                    ],
                    "certificates": [
                        {
                            "name": "string",
                            "date": "YYYY-MM-DD"
                        }
                    ],
                    "skills": ["string — posortowane od najważniejszych dla oferty"],
                    "languages": [
                        {
                            "language": "string",
                            "fluency": "string"
                        }
                    ],
                    "projects": [
                        {
                            "name": "string",
                            "description": "string",
                            "link": "string"
                        }
                    ],
                    "social": [],
                    "hobbies": [
                        "string - hobby wyłącznie z danych źródłowych"
                    ]
                }
                """;
        }
    }
}
