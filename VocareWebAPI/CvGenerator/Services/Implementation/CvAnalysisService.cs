using System.Text.Json;
using Microsoft.Extensions.Options;
using VocareWebAPI.CareerAdvisor.Services.Implementations;
using VocareWebAPI.CvGenerator.Exceptions;
using VocareWebAPI.CvGenerator.Models.Dtos;
using VocareWebAPI.CvGenerator.Models.Entities;
using VocareWebAPI.CvGenerator.Repositories.Interfaces;
using VocareWebAPI.CvGenerator.Services.Interfaces;
using VocareWebAPI.Models.OpenAIConfig;
using VocareWebAPI.Shared.Exceptions;
using VocareWebAPI.Shared.Prompts;
using static VocareWebAPI.Services.PerplexityAiService;

namespace VocareWebAPI.CvGenerator.Services.Implementation
{
    public class CvAnalysisService : ICvAnalysisService
    {
        private readonly HttpClient _httpClient;
        private readonly OpenAIConfig _config;
        private readonly ICvAnalysisRepository _cvAnalysisRepository;
        private readonly IGeneratedCvRepository _generatedCvRepository;
        private readonly ILogger<CvAnalysisService> _logger;

        public CvAnalysisService(
            HttpClient httpClient,
            IOptions<OpenAIConfig> aiConfig,
            ICvAnalysisRepository cvAnalysisRepository,
            ILogger<CvAnalysisService> logger,
            IGeneratedCvRepository generatedCvRepository
        )
        {
            _httpClient = httpClient;
            _config = aiConfig.Value;
            _cvAnalysisRepository = cvAnalysisRepository;
            _logger = logger;
            _generatedCvRepository = generatedCvRepository;

            _httpClient.Timeout = TimeSpan.FromSeconds(180);
            _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {_config.ApiKey}");
            _httpClient.DefaultRequestHeaders.Add("Accept", "application/json");
        }

        public async Task<CvAnalysisResultDto> AnalyzeCvAsync(Guid cvId, string userId)
        {
            var cv = await _generatedCvRepository.GetByIdAsync(cvId);
            if (cv == null || string.IsNullOrEmpty(cv.CvJson))
            {
                throw new CvNotFoundException(cvId);
            }
            var cvBelongsTouser = await _generatedCvRepository.BelongsToUserAsync(cvId, userId);
            if (!cvBelongsTouser)
            {
                throw new CvAccessDeniedException(cvId);
            }
            var prompt = BuildPrompt(
                CvAnalysisNormalizer.SanitizeCvJson(cv.CvJson),
                cv.TargetPosition
            );
            var requestBody = new
            {
                model = _config.Model,
                messages = new[]
                {
                    new
                    {
                        role = "system",
                        content = "Jesteś doświadczoną rekruterką i doradczynią kariery na polskim rynku pracy. "
                            + "Oceniasz treść CV tak, jak zrobiłby to rekruter dla danego stanowiska: uczciwie, konsekwentnie i konkretnie. "
                            + PromptFormatting.TodayLine(DateTime.UtcNow)
                            + " Odpowiadasz wyłącznie poprawnym JSON-em.",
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
                    throw new AiServiceException("Invalid API reponse: missing choices");

                var content = apiResponse.Choices[0].Message?.Content;

                if (string.IsNullOrWhiteSpace(content))
                    throw new AiServiceException("Invalid API reponse: empty content");

                var result = JsonSerializer.Deserialize<CvAnalysisResultDto>(
                    content,
                    PromptFormatting.AiJsonOptions
                );
                if (result == null)
                {
                    throw new AiServiceException("Failed to parse CV analysis from JSON");
                }
                CvAnalysisNormalizer.Normalize(
                    result,
                    hasTargetPosition: !string.IsNullOrWhiteSpace(cv.TargetPosition)
                );

                // Only the stored CV and server clock supply the context of this score.
                var analyzedAt = DateTime.UtcNow;
                result.AnalyzedAt = analyzedAt;
                result.AnalyzedTargetPosition = cv.TargetPosition?.Trim() ?? string.Empty;
                var analysis = new CvAnalysis
                {
                    Id = Guid.NewGuid(),
                    CvId = cvId,
                    ResultJson = JsonSerializer.Serialize(
                        result,
                        new JsonSerializerOptions
                        {
                            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
                        }
                    ),
                    CvVersionAtAnalysis = cv.Version,
                    AnalyzedAt = analyzedAt,
                };
                await _cvAnalysisRepository.SaveAsync(analysis);
                return result;
            }
            catch (HttpRequestException ex)
            {
                _logger.LogError(ex, "Error comunicating with OpenAI API");
                throw new AiServiceException("Błąd komunikacji z API", ex);
            }
        }

        public async Task<CvAnalysisResultDto> GetAnalysisAsync(Guid cvId, string userId)
        {
            var cv = await _generatedCvRepository.GetByIdAsync(cvId);
            if (cv == null)
                throw new CvNotFoundException(cvId);

            var cvBelongsToUser = await _generatedCvRepository.BelongsToUserAsync(cvId, userId);
            if (!cvBelongsToUser)
                throw new CvAccessDeniedException(cvId);

            var analysis = await _cvAnalysisRepository.GetByCvIdAsync(cvId);
            if (analysis == null)
                throw new CvAnalysisNotFoundException(cvId);

            var result =
                JsonSerializer.Deserialize<CvAnalysisResultDto>(
                    analysis.ResultJson,
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true }
                ) ?? throw new AiServiceException("Failed to deserialize CV analysis");
            result.AnalyzedAt = analysis.AnalyzedAt;
            return result;
        }

        internal static string BuildPrompt(string cvJson, string? targetPosition)
        {
            var hasTarget = !string.IsNullOrWhiteSpace(targetPosition);
            var positionContext = hasTarget
                ? $"STANOWISKO DOCELOWE: {targetPosition}\nOceniaj sekcje, wynik ogólny i rekomendacje pod kątem tego stanowiska."
                : "STANOWISKO DOCELOWE: brak. Ustaw targetPositionScore na 0 i oceniaj CV pod kątem zawodu wynikającego z doświadczenia.";

            return $$"""
                Przeanalizuj poniższe CV i oceń jakość jego treści. Odpowiedz WYŁĄCZNIE poprawnym JSON-em po polsku.

                {{positionContext}}

                SKALA OCEN (dla sekcji i wyniku ogólnego):
                - 90-100: wzorcowo — kompletne, konkretne, z mierzalnymi efektami, dopasowane do stanowiska
                - 70-89: dobrze — drobne braki
                - 40-69: przeciętnie — ogólnikowe opisy, brak konkretów lub istotne braki
                - 1-39: słabo — szczątkowe lub mało wiarygodne informacje
                - 0: sekcja pusta (wtedy jeden insight: "Sekcja pusta — uzupełnij dane" lub krótka informacja, czy w tym zawodzie warto ją uzupełnić)

                ZASADY OCENY:
                1. sectionScores: dokładnie 8 sekcji w kolejności: Basics, Work, Education, Certificates, Skills, Languages, Projects, Social (nazwy dokładnie takie).
                2. overallScore (0-100): ocena całości z perspektywy rekrutera. Największą wagę mają Work, Skills i podsumowanie w Basics. Puste sekcje opcjonalne (Projects, Certificates, Social) obniżają wynik ogólny tylko wtedy, gdy w tym zawodzie są typowo oczekiwane (np. projekty/portfolio dla juniorów IT, analityków i ról kreatywnych; LinkedIn praktycznie zawsze).
                3. targetPositionScore (0-100): jaki odsetek kluczowych wymagań typowych dla stanowiska docelowego CV wiarygodnie pokazuje (umiejętności, doświadczenie, poziom).
                4. Kryteria sekcji:
                   - Basics: kompletność danych kontaktowych i lokalizacji (wartości oznaczone "[podano]" są wypełnione — ich treść ukryto ze względów prywatności), jakość podsumowania zawodowego.
                   - Work: konkretne obowiązki i osiągnięcia (najlepiej mierzalne), daty, progresja.
                   - Education: uczelnia, kierunek, stopień, daty.
                   - Certificates: trafność dla stanowiska, rozpoznawalność wydawcy, aktualność.
                   - Skills: liczba, konkret, dopasowanie do stanowiska.
                   - Languages: czy podano języki ważne dla stanowiska i czy każdy ma poziom. Poziom wybiera się z listy: Beginner, Conversational, Advanced, Proficient, Native speaker. Język z wybranym poziomem jest kompletny. Nie proponuj skali CEFR ani innego opisu poziomu, bo edytor tego nie pozwala; możesz zaproponować inny poziom z tej listy lub dodanie języka.
                   - Projects: opisy, linki, powiązanie z kompetencjami.
                   - Social: LinkedIn; GitHub lub portfolio tylko dla ról technicznych, analitycznych i kreatywnych.
                   Sekcji hobbies nie oceniaj.
                5. Daty z bieżącego miesiąca lub wcześniejsze oraz "Present" są poprawne — nie zgłaszaj ich jako błędu.

                ZASADY REKOMENDACJI (insights i topImprovements):
                - Każda rekomendacja ma być konkretna i wykonalna; gdy to możliwe, odwołuj się do konkretnej pozycji CV (np. stanowiska lub firmy) i podaj przykład lepszego sformułowania.
                - Proponuj wyłącznie zmiany możliwe w edytorze CV, który ma tylko te pola: basics (imię, nazwisko, e-mail, telefon, podsumowanie, miasto, kraj), work (firma, stanowisko, daty, lista obowiązków), education (uczelnia, stopień, kierunek, daty, opis), certificates (nazwa, data), skills (lista nazw), languages (język, poziom wybierany z listy: Beginner, Conversational, Advanced, Proficient, Native speaker), projects (nazwa, opis, link), social (nazwa serwisu, link), hobbies. Np. wydawcę certyfikatu można dopisać w jego nazwie, a poziom umiejętności w nazwie umiejętności.
                - Nie zachęcaj do wpisywania umiejętności ani doświadczenia, których CV nie potwierdza. Brakującą kompetencję opisz jako lukę do uzupełnienia (np. "Jeśli znasz Power BI, dopisz go; jeśli nie, to najważniejsza luka do nadrobienia").
                - insights: 1-4 na sekcję.
                - topImprovements: dokładnie 3 zmiany o największym wpływie na ocenę, od najważniejszej; każda zaczyna się od czasownika w trybie rozkazującym.

                WYMAGANY FORMAT JSON:
                {
                    "overallScore": 0,
                    "targetPositionScore": 0,
                    "sectionScores": [
                        { "sectionName": "Basics", "score": 0, "insights": ["string"] }
                    ],
                    "topImprovements": ["string", "string", "string"]
                }

                CV DO ANALIZY:
                {{cvJson}}
                """;
        }
    }
}
