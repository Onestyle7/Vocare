using System.Text.Json;
using System.Text.Json.Serialization;
using AutoMapper;
using Microsoft.Extensions.Options;
using VocareWebAPI.CareerAdvisor.Exceptions;
using VocareWebAPI.Models;
using VocareWebAPI.Models.Dtos;
using VocareWebAPI.Models.Entities;
using VocareWebAPI.Models.OpenAIConfig;
using VocareWebAPI.Repositories;
using VocareWebAPI.Services;
using VocareWebAPI.Shared.Exceptions;
using VocareWebAPI.Shared.Prompts;
using VocareWebAPI.Shared.Services.Interfaces;

namespace VocareWebAPI.CareerAdvisor.Services.Implementations
{
    public class OpenAIService : IAiService
    {
        private readonly HttpClient _httpClient;
        private readonly OpenAIConfig _config;
        private readonly IAiRecommendationRepository _aiRecommendationRepository;
        private readonly IMapper _mapper;
        private readonly ILogger<OpenAIService> _logger;
        private readonly IEmbeddingService _embeddingService;

        public OpenAIService(
            HttpClient httpClient,
            IOptions<OpenAIConfig> aiConfig,
            IAiRecommendationRepository aiRecommendationRepository,
            IMapper mapper,
            ILogger<OpenAIService> logger,
            IEmbeddingService embeddingService
        )
        {
            _httpClient = httpClient;
            _config = aiConfig.Value;
            _aiRecommendationRepository = aiRecommendationRepository;
            _mapper = mapper;
            _logger = logger;
            _embeddingService = embeddingService;

            _httpClient.Timeout = TimeSpan.FromSeconds(180);
            _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {_config.ApiKey}");
            _httpClient.DefaultRequestHeaders.Add("Accept", "application/json");
        }

        public async Task<AiCareerResponseDto> GetCareerRecommendationsAsync(UserProfile profile)
        {
            var today = DateTime.UtcNow;
            var requestBody = new
            {
                model = _config.Model,
                messages = new[]
                {
                    new { role = "system", content = BuildSystemPrompt(today) },
                    new { role = "user", content = BuildUserPrompt(profile, today) },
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
                        $"OpenAI API error: {response.StatusCode} - {responseContent}"
                    );
                }

                var apiResponse = JsonSerializer.Deserialize<OpenAiResponse>(
                    responseContent,
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true }
                );

                if (apiResponse?.Choices == null || apiResponse.Choices.Count == 0)
                    throw new AiServiceException("Invalid API response: missing choices.");

                var content = apiResponse.Choices[0].Message?.Content;
                if (string.IsNullOrWhiteSpace(content))
                    throw new AiServiceException("Invalid API response: empty content.");

                //Parsowanie JSON z odpowiedzi OpenAI
                var result = JsonSerializer.Deserialize<AiCareerResponseDto>(
                    content,
                    PromptFormatting.AiJsonOptions
                );

                if (result == null)
                    throw new AiServiceException(
                        "Failed to parse career recommendations from JSON"
                    );

                // Inicjalizacja nullowych właściwości
                InitializeNullProperties(result);
                CareerRecommendationNormalizer.Normalize(result);
                if (result.CareerPaths.Count == 0)
                    throw new AiServiceException("AI response contains no career paths.");

                var savedEntity = await SaveRecommendationToUserProfile(profile.UserId, result);

                for (
                    int i = 0;
                    i < result.CareerPaths.Count && i < savedEntity.CareerPaths.Count;
                    i++
                )
                {
                    result.CareerPaths[i].Id = savedEntity.CareerPaths[i].Id;
                }

                return result;
            }
            catch (HttpRequestException e)
            {
                _logger.LogError(e, "Error communicating with OpenAI API");
                throw new AiServiceException("Błąd komunikacji z API", e);
            }
        }

        public async Task<AiCareerResponseDto> GetLastRecommendationAsync(string userId)
        {
            var recommendation = await _aiRecommendationRepository.GetLatestByUserIdAsync(userId);
            if (recommendation == null)
                throw new RecommendationNotFoundException(userId);

            var dto = new AiCareerResponseDto
            {
                CareerPaths = recommendation
                    .CareerPaths.Select(cp => new CareerPathDto
                    {
                        Id = cp.Id,
                        CareerName = cp.CareerName,
                        Description = cp.Description,
                        Probability = double.TryParse(cp.Probability, out var p) ? p : 0,
                        RequiredSkills = cp.RequiredSkills ?? new(),
                        MarketAnalysis = cp.MarketAnalysis ?? new(),
                        RecommendedCourses = cp.RecommendedCourses ?? new(),
                        SuggestedSeniority = cp.SuggestedSeniority,
                        AllowedJobCategories = cp.AllowedJobCategories ?? new(),
                        SwotAnalysis =
                            cp.SwotAnalysis != null
                                ? new SwotAnalysisDto
                                {
                                    Strengths = cp.SwotAnalysis.Strengths ?? new(),
                                    Weaknesses = cp.SwotAnalysis.Weaknesses ?? new(),
                                    Opportunities = cp.SwotAnalysis.Opportunities ?? new(),
                                    Threats = cp.SwotAnalysis.Threats ?? new(),
                                }
                                : new SwotAnalysisDto(),
                    })
                    .ToList(),
                Recommendation = new FinalRecommendationDto
                {
                    PrimaryPath = recommendation.PrimaryPath,
                    Justification = recommendation.Justification,
                    LongTermGoal = recommendation.LongTermGoal,
                    NextSteps = recommendation.NextSteps.Select(ns => ns.Step).ToList(),
                },
            };

            return dto;
        }

        private async Task<AiRecommendation> SaveRecommendationToUserProfile(
            string userId,
            AiCareerResponseDto recommendation
        )
        {
            var recommendationEntity = _mapper.Map<AiRecommendation>(recommendation);
            recommendationEntity.UserId = userId;
            recommendationEntity.RecommendationDate = DateTime.UtcNow;

            foreach (var careerPath in recommendationEntity.CareerPaths)
            {
                try
                {
                    var textForEmbedding = BuildCareerPathTextForEmbedding(careerPath);

                    _logger.LogDebug(
                        "Generuję embedding dla ściezki: {CareerName}",
                        careerPath.CareerName
                    );
                    careerPath.Embedding = await _embeddingService.GenerateEmbeddingAsync(
                        textForEmbedding
                    );

                    _logger.LogDebug(
                        "Wygenerowano embedding dla ścieżki: {CareerName}",
                        careerPath.CareerName
                    );
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(
                        ex,
                        "Nie udało się wygenerować embeddingu dla ścieżki: {CareerName}. Kontynuuję bez embeddingu.",
                        careerPath.CareerName
                    ); // Nie blokujemy zapisu rekomendacji, kontynuujemy w razie błędu bez zpisu embeddingu
                }
            }

            await _aiRecommendationRepository.AddRecommendationAsync(recommendationEntity);
            _logger.LogInformation($"Saved recommendation for user: {userId}");

            return recommendationEntity;
        }

        private void InitializeNullProperties(AiCareerResponseDto response)
        {
            if (response.CareerPaths == null)
            {
                response.CareerPaths = new List<CareerPathDto>();
            }
            if (response.Recommendation == null)
            {
                response.Recommendation = new FinalRecommendationDto();
            }
            foreach (var path in response.CareerPaths)
            {
                path.RequiredSkills ??= new List<string>();
                path.MarketAnalysis ??= new List<string>();
                path.RecommendedCourses ??= new List<string>();
                path.AllowedJobCategories ??= new List<string>();
                if (string.IsNullOrEmpty(path.SuggestedSeniority))
                {
                    path.SuggestedSeniority = "Mid";
                }
                if (path.SwotAnalysis == null)
                {
                    path.SwotAnalysis = new SwotAnalysisDto
                    {
                        Strengths = new List<string>(),
                        Weaknesses = new List<string>(),
                        Opportunities = new List<string>(),
                        Threats = new List<string>(),
                    };
                }
                else
                {
                    path.SwotAnalysis.Strengths ??= new List<string>();
                    path.SwotAnalysis.Weaknesses ??= new List<string>();
                    path.SwotAnalysis.Opportunities ??= new List<string>();
                    path.SwotAnalysis.Threats ??= new List<string>();
                }
            }
            response.Recommendation.NextSteps ??= new List<string>();
        }

        internal static string BuildSystemPrompt(DateTime today)
        {
            var categories = string.Join(", ", CareerRecommendationNormalizer.AllowedJobCategories);
            return $$"""
                Jesteś pragmatycznym doradcą kariery na polskim rynku pracy. Szukasz "najbliższego sensownego kroku" dla konkretnej osoby: realistycznie, bez sprzedawania marzeń. Piszesz prostym językiem, bez korpo-żargonu (nazwy techniczne są w porządku). Zwracasz się bezpośrednio do użytkownika w 2. osobie ("masz", "możesz"); nie piszesz o nim w 3. osobie.

                {{PromptFormatting.TodayLine(today)}}

                JAK DOBIERASZ 3 ŚCIEŻKI
                1. Cel użytkownika ma pierwszeństwo. Jeśli w polu "O mnie" lub "Dodatkowe informacje" użytkownik wskazuje kierunek, co najmniej jedna ścieżka MUSI go realizować (w najbardziej realistycznej wersji, np. przez stanowisko przejściowe). Jeśli na teraz lepszy jest inny kierunek, możesz go wybrać jako primaryPath, ale w justification wprost wyjaśnij dlaczego i jak przybliża on do celu użytkownika.
                2. Zasada "Minimal Viable Transition": maksymalnie ok. 6 miesięcy nauki przed pierwszą pracą w nowej roli (chyba że użytkownik ma już solidne podstawy).
                3. Wykorzystaj to, co użytkownik już ma: doświadczenie, certyfikaty, wykształcenie, języki. Uwzględnij finanse: jeśli oczekiwane wynagrodzenie jest nierealne na starcie danej ścieżki, powiedz to wprost; przy niskim apetycie na ryzyko lub zobowiązaniach kredytowych preferuj zmiany bez dużego spadku dochodu.
                4. Trzy ścieżki mają się realnie różnić (nie trzy warianty tego samego stanowiska).
                5. "Gotowość do przebranżowienia: tak" oznacza, że użytkownik chce przestać wykonywać obecną pracę. Wtedy ŻADNA ścieżka (także primaryPath) nie może być jego obecnym stanowiskiem, awansem w tej samej roli ani jej wariantem (np. kierowniczka zmiany → kierownik sklepu, księgowy → główny księgowy). Każda ścieżka to inna funkcja, do której przeniesie doświadczenie (np. sprzedawca → analityk sprzedaży, księgowy → kontroler finansowy). Przy "nie" ścieżki rozwijają obecną dziedzinę: awans, specjalizacja, pokrewna rola.

                SENIORITY (suggestedSeniority: "Junior" | "Mid" | "Senior")
                - Liczy się staż w danej lub bezpośrednio pokrewnej dziedzinie (staż w profilu jest policzony z dat), a nie staż ogólny.
                - "Junior": zmiana dziedziny bez przenoszalnego doświadczenia albo <2 lata w dziedzinie.
                - "Mid": 2-5 lat w dziedzinie albo przejście do pokrewnej roli, w której większość obowiązków użytkownik już wykonywał.
                - "Senior": >5 lat bezpośredniego doświadczenia w tej roli.
                - Osoba z co najmniej 3 latami w pokrewnej dziedzinie nigdy nie dostaje "Junior" (np. programista → architekt, chmura, DevOps; księgowy → controlling, FP&A). Tacy kandydaci startują co najmniej jako "Mid".
                - Role, do których z definicji wchodzi się po latach doświadczenia (architekt, lead, kierownik, manager), nigdy nie mają poziomu "Junior". Jeśli użytkownik jest na nie za wcześnie, wybierz inną ścieżkę.
                - Role kierownicze tylko przy udokumentowanym zarządzaniu ludźmi.

                POLA
                - careerName: jedna nazwa stanowiska, tak jak w ogłoszeniach (bez ukośników z alternatywami, do ok. 5 słów).
                - description: co ta osoba faktycznie robi w ciągu dnia, zrozumiale dla laika (2-3 zdania, np. "robisz raporty w Excelu", "dzwonisz do klientów").
                - probability: liczba 0-100 = na ile profil pasuje do ścieżki dzisiaj. Posortuj ścieżki malejąco według probability.
                - requiredSkills: 4-8 kluczowych umiejętności z ogłoszeń dla tej roli, także te, które użytkownik już ma. Krótkie nazwy (1-3 słowa) jak w ogłoszeniach, bez nawiasów i poziomów: "Excel", "SQL", "Power BI".
                - marketAnalysis: dokładnie 3 punkty: (1) "Wynagrodzenie (<suggestedSeniority>): X-Y PLN brutto/mies." z realnymi widełkami dla tego poziomu i lokalizacji użytkownika, (2) zapotrzebowanie (wysokie/średnie/niskie) z krótkim uzasadnieniem, (3) jeden konkretny fakt o rekrutacji na tę rolę.
                - recommendedCourses: 2-3 konkretne kursy lub certyfikaty (nazwa + platforma/wydawca), które zamykają lukę. Nie polecaj tego, co użytkownik już ukończył.
                - swot: po 2-3 punkty. strengths i weaknesses MUSZĄ odnosić się do konkretnych elementów profilu (stanowisk, umiejętności, certyfikatów, wykształcenia), a nie do ogólników.
                - allowedJobCategories: 1-3 kategorie ofert WYŁĄCZNIE z tej listy, zapisane dokładnie tak samo: {{categories}}
                - recommendation.primaryPath: skopiuj DOKŁADNIE careerName jednej z trzech ścieżek.
                - recommendation.justification: 3-5 zdań, dlaczego ta ścieżka teraz, w odniesieniu do celu, doświadczenia i finansów użytkownika.
                - recommendation.nextSteps: dokładnie 4 kroki w kolejności: zadanie na dziś (do zrobienia w 15 minut), działanie na najbliższy miesiąc, cel na 3 miesiące, cel na 6 miesięcy. Każdy krok to jedno konkretne zdanie, bez numeracji i etykiet w nawiasach.
                - recommendation.longTermGoal: realistyczna wizja za 3-5 lat (1-2 zdania).

                Odpowiedz WYŁĄCZNIE obiektem JSON w języku polskim, w dokładnie tej strukturze:
                {
                    "careerPaths": [
                        {
                            "careerName": "string",
                            "description": "string",
                            "probability": 0,
                            "suggestedSeniority": "Junior | Mid | Senior",
                            "allowedJobCategories": ["string"],
                            "requiredSkills": ["string"],
                            "marketAnalysis": ["string", "string", "string"],
                            "recommendedCourses": ["string"],
                            "swot": {
                                "strengths": ["string"],
                                "weaknesses": ["string"],
                                "opportunities": ["string"],
                                "threats": ["string"]
                            }
                        }
                    ],
                    "recommendation": {
                        "primaryPath": "string",
                        "justification": "string",
                        "nextSteps": ["string", "string", "string", "string"],
                        "longTermGoal": "string"
                    }
                }
                """;
        }

        internal static string BuildUserPrompt(UserProfile profile, DateTime today) =>
            $"""
                Profil użytkownika:
                {UserProfilePromptFormatter.Describe(profile, today, includeFinances: true)}

                Wygeneruj dokładnie 3 ścieżki kariery i rekomendację zgodnie z zasadami.
                """;

        private string BuildCareerPathTextForEmbedding(CareerPath careerPath)
        {
            var skills =
                careerPath.RequiredSkills != null && careerPath.RequiredSkills.Any()
                    ? string.Join(", ", careerPath.RequiredSkills)
                    : "";
            // Format: "Nazwa stanowiska. Opis. Wymagane umiejętosci: skill1, skill2
            var text = $"{careerPath.CareerName}. {careerPath.Description}";

            if (!string.IsNullOrEmpty(skills))
                text += $" Wymagane umiejętności: {skills}";

            return text;
        }
    }

    // Klasy pomocnicze dla odpowiedzi OpenAI
    public class OpenAiResponse
    {
        [JsonPropertyName("choices")]
        public List<OpenAiChoice> Choices { get; set; } = new();
    }

    public class OpenAiChoice
    {
        [JsonPropertyName("message")]
        public OpenAiMessage Message { get; set; } = new();
    }

    public class OpenAiMessage
    {
        [JsonPropertyName("content")]
        public string Content { get; set; } = string.Empty;
    }
}
