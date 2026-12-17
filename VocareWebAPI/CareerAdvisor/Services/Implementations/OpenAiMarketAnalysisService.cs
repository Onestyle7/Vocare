using System.Text.Json;
using Microsoft.Extensions.Options;
using VocareWebAPI.CareerAdvisor.Exceptions;
using VocareWebAPI.CareerAdvisor.Models.Dtos.MarketAnalysis;
using VocareWebAPI.CareerAdvisor.Models.Entities.MarketAnalysis;
using VocareWebAPI.CareerAdvisor.Repositories.Interfaces;
using VocareWebAPI.Models;
using VocareWebAPI.Models.Dtos.MarketAnalysis;
using VocareWebAPI.Models.Entities.MarketAnalysis;
using VocareWebAPI.Models.OpenAIConfig;
using VocareWebAPI.Repositories;
using VocareWebAPI.Repositories.Interfaces;
using VocareWebAPI.Shared.Exceptions;
using VocareWebAPI.Shared.Prompts;

namespace VocareWebAPI.CareerAdvisor.Services.Implementations
{
    public class OpenAiMarketAnalysisService : IMarketAnalysisService
    {
        private readonly HttpClient _httpClient;
        private readonly OpenAIConfig _config;
        private readonly ICareerStatisticsRepository _careerStatisticsRepository;
        private readonly ISkillDemandRepository _skillDemandRepository;
        private readonly IMarketTrendsRepository _marketTrendsRepository;
        private readonly IAiRecommendationRepository _aiRecommendationRepository;
        private readonly ISalaryProgressionRepository _salaryProgressionRepository;
        private readonly IWorkAttributesRepository _workAttributesRepository;
        private readonly IEntryDifficultyRepository _entryDifficultyRepository;
        private readonly IAiNarratorRepository _aiNarratorRepository;
        private readonly IUserProfileRepository _userProfileRepository;
        private readonly ILogger<OpenAiMarketAnalysisService> _logger;

        public OpenAiMarketAnalysisService(
            HttpClient httpClient,
            IOptions<OpenAIConfig> config,
            ICareerStatisticsRepository careerStatisticsRepository,
            ISkillDemandRepository skillDemandRepository,
            IMarketTrendsRepository marketTrendsRepository,
            IAiRecommendationRepository aiRecommendationRepository,
            ILogger<OpenAiMarketAnalysisService> logger,
            ISalaryProgressionRepository salaryProgressionRepository,
            IWorkAttributesRepository workAttributesRepository,
            IEntryDifficultyRepository entryDifficultyRepository,
            IAiNarratorRepository aiNarratorRepository,
            IUserProfileRepository userProfileRepository
        )
        {
            _httpClient = httpClient;
            _config = config.Value;
            _careerStatisticsRepository = careerStatisticsRepository;
            _skillDemandRepository = skillDemandRepository;
            _marketTrendsRepository = marketTrendsRepository;
            _aiRecommendationRepository = aiRecommendationRepository;
            _salaryProgressionRepository = salaryProgressionRepository;
            _workAttributesRepository = workAttributesRepository;
            _entryDifficultyRepository = entryDifficultyRepository;
            _aiNarratorRepository = aiNarratorRepository;
            _userProfileRepository = userProfileRepository;
            _logger = logger;
        }

        public async Task<MarketAnalysisResponseDto> GetMarketAnalysisAsync(string userId)
        {
            var recommendation = await _aiRecommendationRepository.GetLatestByUserIdAsync(userId);
            if (recommendation == null)
                throw new RecommendationNotFoundException(userId);

            if (recommendation.UserProfile == null)
                throw new InvalidOperationException(
                    $"Recommendation {recommendation.Id} has no userprofile loaded"
                ); // Nie obsługujemy customowo bo nigdy nie powinnien się wydarzyć, ale dobrze to zostawić na przyszłość, jeśli zmienimy sposób pobierania rekomendacji

            // Repozytorium rekomendacji ładuje profil bez kolekcji (doświadczenie, edukacja, języki, finanse),
            // a prompt potrzebuje pełnego profilu, żeby ocenić brakujące umiejętności i realne widełki.
            var fullProfile = await _userProfileRepository.GetUserProfileByIdAsync(userId);
            if (fullProfile != null)
                recommendation.UserProfile = fullProfile;

            var today = DateTime.UtcNow;
            var requestBody = new
            {
                model = _config.Model,
                messages = new[]
                {
                    new { role = "system", content = BuildSystemPrompt(today) },
                    new { role = "user", content = BuildUserPrompt(recommendation, today) },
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
                _logger.LogDebug("OpenAI API Response: {responseContent}", responseContent);

                if (!response.IsSuccessStatusCode)
                {
                    if (response.StatusCode == System.Net.HttpStatusCode.TooManyRequests)
                    {
                        if (responseContent.Contains("insufficient_quota"))
                        {
                            throw new AiServiceException(
                                "Not enough money on OpenAI account to perform this operation."
                            );
                        }
                    }
                    throw new AiServiceException(
                        $"API returner error: {response.StatusCode} - {responseContent}"
                    );
                }
                var apiResponse = JsonSerializer.Deserialize<OpenAiResponse>(
                    responseContent,
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true }
                );
                if (
                    apiResponse?.Choices == null
                    || apiResponse.Choices.Count == 0
                    || apiResponse.Choices[0].Message?.Content == null
                )
                {
                    throw new AiServiceException("Invalid AI API response: missing content.");
                }

                var jsonContent = apiResponse.Choices[0].Message.Content;

                var result = JsonSerializer.Deserialize<MarketAnalysisResponseDto>(
                    jsonContent,
                    PromptFormatting.AiJsonOptions
                );

                if (result == null)
                    throw new AiServiceException("Failed to parse market analysis JSON.");

                InitializeNullProperties(result);
                MarketAnalysisNormalizer.Normalize(
                    result,
                    recommendation.CareerPaths,
                    UserProfilePromptFormatter.AllSkills(recommendation.UserProfile)
                );
                await SaveMarketAnalysisToDatabase(result, recommendation.Id);

                return result;
            }
            catch (Exception ex) when (ex is not DomainException)
            {
                _logger.LogError(ex, "Error while calling OpenAI API for market analysis.");
                throw new AiServiceException("Error while generating market analysis.", ex);
            }
        }

        internal static string BuildSystemPrompt(DateTime today) =>
            $"""
                Jesteś analitykiem polskiego rynku pracy. Przekładasz wiedzę o rynku na uczciwe, praktyczne wnioski dla osoby, która wybiera ścieżkę kariery. Nie zawyżasz stawek, nie koloryzujesz szans na zatrudnienie i nie piszesz ogólników. Zwracasz się do użytkownika w 2. osobie ("masz", "możesz"), bez używania imienia. Wszystkie teksty piszesz po polsku.
                {PromptFormatting.TodayLine(today)}
                Odpowiadasz wyłącznie poprawnym JSON-em.
                """;

        internal static string BuildUserPrompt(AiRecommendation recommendation, DateTime today)
        {
            var paths = string.Join(
                "\n",
                recommendation.CareerPaths.Select(
                    (cp, i) =>
                        $"{i + 1}. \"{cp.CareerName}\" — poziom: {cp.SuggestedSeniority}; dopasowanie profilu: {cp.Probability}%; wymagane umiejętności: {(cp.RequiredSkills.Any() ? string.Join(", ", cp.RequiredSkills) : "nie podano")}"
                )
            );

            return $$"""
                PROFIL UŻYTKOWNIKA
                {{UserProfilePromptFormatter.Describe(
                    recommendation.UserProfile,
                    today,
                    includeFinances: true
                )}}

                REKOMENDOWANE ŚCIEŻKI KARIERY
                {{paths}}
                Ścieżka główna: {{recommendation.PrimaryPath}}
                Uzasadnienie doradcy: {{recommendation.Justification}}
                Cel długoterminowy: {{recommendation.LongTermGoal}}

                Przygotuj analizę rynku pracy dla powyższych ścieżek. Zwróć JSON w dokładnie tej strukturze:
                {
                    "marketAnalysis": {
                        "industryStatistics": [
                            {
                                "industry": "string",
                                "minSalary": 0,
                                "maxSalary": 0,
                                "employmentRate": 0,
                                "growthForecast": "string",
                                "salaryProgression": [
                                    { "careerLevel": "Junior", "yearsOfExperience": "0-2", "minSalary": 0, "maxSalary": 0, "averageSalary": 0 },
                                    { "careerLevel": "Mid", "yearsOfExperience": "2-5", "minSalary": 0, "maxSalary": 0, "averageSalary": 0 },
                                    { "careerLevel": "Senior", "yearsOfExperience": "5-8", "minSalary": 0, "maxSalary": 0, "averageSalary": 0 },
                                    { "careerLevel": "Lead/Expert", "yearsOfExperience": "8+", "minSalary": 0, "maxSalary": 0, "averageSalary": 0 }
                                ],
                                "workAttributes": {
                                    "stressLevel": 0,
                                    "analyticalThinking": 0,
                                    "creativity": 0,
                                    "teamwork": 0,
                                    "independence": 0,
                                    "routineVsDynamic": 0,
                                    "customerFacing": 0,
                                    "technicalDepth": 0
                                },
                                "entryDifficulty": {
                                    "difficultyScore": 0,
                                    "difficultyLevel": "string",
                                    "missingSkillsCount": 0,
                                    "missingSkills": ["string"],
                                    "matchingSkillsCount": 0,
                                    "estimatedTimeToReady": "string",
                                    "explanation": "string"
                                },
                                "aiNarrator": {
                                    "salaryInsight": "string",
                                    "workStyleInsight": "string",
                                    "entryAdvice": "string",
                                    "motivationalMessage": "string",
                                    "personalizedRecommendation": "string"
                                }
                            }
                        ],
                        "skillDemand": [
                            { "skill": "string", "demandLevel": "string", "industry": "string" }
                        ],
                        "marketTrends": [
                            { "trendName": "string", "description": "string", "impact": "string" }
                        ]
                    }
                }

                ZASADY
                1. industryStatistics: DOKŁADNIE jeden element na każdą rekomendowaną ścieżkę, w tej samej kolejności. Pole "industry" = nazwa ścieżki skopiowana dokładnie (bez cudzysłowów).
                2. salaryProgression: 4 poziomy jak w strukturze; kwoty w PLN brutto miesięcznie (umowa o pracę), realne dla lokalizacji użytkownika; min ≤ average ≤ max i rosnąco między poziomami. Każda ścieżka ma własne, uczciwie oszacowane stawki.
                3. minSalary/maxSalary karty = widełki z salaryProgression dla poziomu tej ścieżki (pole "poziom" powyżej).
                4. employmentRate (0-100) = łatwość wejścia na rynek na poziomie tej ścieżki: 100 = łatwo o pierwszą ofertę, 20 = bardzo duża konkurencja.
                5. growthForecast: jedno proste zdanie, np. "Stabilnie, ale mało nowych rekrutacji".
                6. workAttributes: każdy atrybut w skali 0-10 dla tej konkretnej roli; routineVsDynamic: 0 = rutyna, 10 = duża dynamika.
                7. entryDifficulty:
                   - difficultyScore 0-100, gdzie 100 = bardzo trudno;
                   - missingSkills: umiejętności z wymagań ścieżki (lub typowe dla roli), których użytkownik NIE ma w profilu; krótkie nazwy 1-4 słowa, np. "Power BI", "SQL zaawansowany". Nie wpisuj umiejętności, które użytkownik już ma na wystarczającym poziomie, ani języka, który zna na wymaganym poziomie;
                   - missingSkillsCount i matchingSkillsCount zostaw 0 (liczymy je automatycznie);
                   - estimatedTimeToReady: np. "2-3 miesiące";
                   - explanation: 2-3 zdania odnoszące się do konkretnego doświadczenia użytkownika.
                8. aiNarrator: każde pole 2-4 zdania, konkretnie o tym użytkowniku i tej ścieżce, bez frazesów i obietnic:
                   - salaryInsight: zarobki na starcie w porównaniu z obecnym i oczekiwanym wynagrodzeniem użytkownika oraz tempo progresji;
                   - workStyleInsight: jak wygląda ta praca (odwołaj się do workAttributes) w porównaniu z tym, co użytkownik robi teraz;
                   - entryAdvice: 2-3 najważniejsze działania zwiększające szanse użytkownika. Jeśli podajesz procent dopasowania, użyj wartości "dopasowanie profilu" z listy ścieżek;
                   - motivationalMessage: wspierająco, ale uczciwie; nie pisz, że rynek jest przyjazny, jeśli konkurencja jest duża;
                   - personalizedRecommendation: czy i kiedy wybrać tę ścieżkę na tle pozostałych.
                9. skillDemand: 5-10 umiejętności istotnych dla tych ścieżek; "skill" krótko (1-4 słowa); "demandLevel" dokładnie jedno z: niski, średni, wysoki, bardzo wysoki; "industry" = dokładna nazwa jednej ze ścieżek.
                10. marketTrends: 3-5 trendów rekrutacyjnych (nie tylko technologicznych) istotnych dla tych ścieżek; "impact" mówi wprost, co to oznacza dla użytkownika.
                """;
        }

        public async Task<MarketAnalysisResponseDto> GetLatestMarketAnalysisAsync(string userId)
        {
            var recommendation = await _aiRecommendationRepository.GetLatestByUserIdAsync(userId);
            if (recommendation == null)
                throw new MarketAnalysisNotFoundException(userId);

            var careerStats = await _careerStatisticsRepository.GetByAiRecommendationIdAsync(
                recommendation.Id
            );
            var skillDemands = await _skillDemandRepository.GetByAiRecommendationIdAsync(
                recommendation.Id
            );
            var marketTrends = await _marketTrendsRepository.GetByAiRecommendationIdAsync(
                recommendation.Id
            );

            var result = new MarketAnalysisResponseDto
            {
                MarketAnalysis = new MarketAnalysisDetailsDto
                {
                    // Older reports saved each part separately, starting with the industry data.
                    AnalyzedAt = careerStats
                        .Select(stat => stat.LastUpdated)
                        .Concat(skillDemands.Select(skill => skill.LastUpdated))
                        .Concat(marketTrends.Select(trend => trend.StartDate))
                        .Where(date => date != default)
                        .Min(date => (DateTime?)date),
                    IndustryStatistics = new List<IndustryStatisticsDto>(),
                    SkillDemand = skillDemands
                        .Select(sd => new SkillDemandDto
                        {
                            Skill = sd.SkillName,
                            DemandLevel = sd.DemandLevel,
                            Industry = sd.Industry,
                        })
                        .ToList(),
                    MarketTrends = marketTrends
                        .Select(mt => new MarketTrendsDto
                        {
                            TrendName = mt.TrendName,
                            Description = mt.Description,
                            Impact = mt.Impact,
                        })
                        .ToList(),
                },
            };

            foreach (var careerStat in careerStats)
            {
                var salaryProgressions =
                    await _salaryProgressionRepository.GetByCareerStatisticsIdAsync(careerStat.Id);
                var workAttributes = await _workAttributesRepository.GetByCareerStatisticsIdAsync(
                    careerStat.Id
                );
                var entryDifficulty = await _entryDifficultyRepository.GetByCareerStatisticsIdAsync(
                    careerStat.Id
                );
                var aiNarrator = await _aiNarratorRepository.GetByCareerStatisticsIdAsync(
                    careerStat.Id
                );

                var industryStat = new IndustryStatisticsDto
                {
                    Industry = careerStat.CareerName,
                    MinSalary = (int)careerStat.AverageSalaryMin,
                    MaxSalary = (int)careerStat.AverageSalaryMax,
                    EmploymentRate = careerStat.EmploymentRate,
                    GrowthForecast = careerStat.GrowthForecast,

                    // ✅ DODANE - Nowe dane
                    SalaryProgression = salaryProgressions
                        .Select(sp => new SalaryProgressionDto
                        {
                            CareerLevel = sp.CareerLevel,
                            YearsOfExperience = sp.YearsOfExperience,
                            MinSalary = sp.MinSalary,
                            MaxSalary = sp.MaxSalary,
                            AverageSalary = sp.AverageSalary,
                        })
                        .ToList(),

                    WorkAttributes =
                        workAttributes != null
                            ? new WorkAttributesDto
                            {
                                StressLevel = workAttributes.StressLevel,
                                AnalyticalThinking = workAttributes.AnalyticalThinking,
                                Creativity = workAttributes.Creativity,
                                Teamwork = workAttributes.Teamwork,
                                Independence = workAttributes.Independence,
                                RoutineVsDynamic = workAttributes.RoutineVsDynamic,
                                CustomerFacing = workAttributes.CustomerFacing,
                                TechnicalDepth = workAttributes.TechnicalDepth,
                            }
                            : new WorkAttributesDto(),

                    EntryDifficulty =
                        entryDifficulty != null
                            ? new EntryDifficultyDto
                            {
                                DifficultyScore = entryDifficulty.DifficultyScore,
                                DifficultyLevel = entryDifficulty.DifficultyLevel,
                                MissingSkillsCount = entryDifficulty.MissingSkillsCount,
                                MissingSkills = entryDifficulty.MissingSkills,
                                MatchingSkillsCount = entryDifficulty.MatchingSkillsCount,
                                EstimatedTimeToReady = entryDifficulty.EstimatedTimeToReady,
                                Explanation = entryDifficulty.Explanation,
                            }
                            : new EntryDifficultyDto(),

                    AiNarrator =
                        aiNarrator != null
                            ? new AiNarratorDto
                            {
                                SalaryInsight = aiNarrator.SalaryInsight,
                                WorkStyleInsight = aiNarrator.WorkStyleInsight,
                                EntryAdvice = aiNarrator.EntryAdvice,
                                MotivationalMessage = aiNarrator.MotivationalMessage,
                                PersonalizedRecommendation = aiNarrator.PersonalizedRecommendation,
                            }
                            : new AiNarratorDto(),
                };

                result.MarketAnalysis.IndustryStatistics.Add(industryStat);
            }

            InitializeNullProperties(result);
            return result;
        }

        private async Task SaveMarketAnalysisToDatabase(
            MarketAnalysisResponseDto analysis,
            Guid aiRecommendationId
        )
        {
            var analyzedAt = DateTime.UtcNow;
            analysis.MarketAnalysis.AnalyzedAt = analyzedAt;

            await _careerStatisticsRepository.DeleteByAiRecommendationIdAsync(aiRecommendationId);
            await _skillDemandRepository.DeleteByAiRecommendationIdAsync(aiRecommendationId);
            await _marketTrendsRepository.DeleteByAiRecommendationIdAsync(aiRecommendationId);

            foreach (var industryStat in analysis.MarketAnalysis.IndustryStatistics)
            {
                var careerStatId = Guid.NewGuid();

                var careerStat = new CareerStatistics
                {
                    Id = careerStatId,
                    CareerName = industryStat.Industry,
                    AverageSalaryMin = industryStat.MinSalary,
                    AverageSalaryMax = industryStat.MaxSalary,
                    EmploymentRate = industryStat.EmploymentRate,
                    GrowthForecast = industryStat.GrowthForecast,
                    LastUpdated = analyzedAt,
                    AiRecommendationId = aiRecommendationId,
                };
                await _careerStatisticsRepository.AddAsync(careerStat);

                foreach (var progression in industryStat.SalaryProgression)
                {
                    var salaryProg = new SalaryProgression
                    {
                        Id = Guid.NewGuid(),
                        CareerLevel = progression.CareerLevel,
                        YearsOfExperience = progression.YearsOfExperience,
                        MinSalary = progression.MinSalary,
                        MaxSalary = progression.MaxSalary,
                        AverageSalary = progression.AverageSalary,
                        CareerStatisticsId = careerStatId,
                    };
                    await _salaryProgressionRepository.AddAsync(salaryProg);
                }

                if (industryStat.WorkAttributes != null)
                {
                    var workAttr = new WorkAttributes
                    {
                        Id = Guid.NewGuid(),
                        StressLevel = industryStat.WorkAttributes.StressLevel,
                        AnalyticalThinking = industryStat.WorkAttributes.AnalyticalThinking,
                        Creativity = industryStat.WorkAttributes.Creativity,
                        Teamwork = industryStat.WorkAttributes.Teamwork,
                        Independence = industryStat.WorkAttributes.Independence,
                        RoutineVsDynamic = industryStat.WorkAttributes.RoutineVsDynamic,
                        CustomerFacing = industryStat.WorkAttributes.CustomerFacing,
                        TechnicalDepth = industryStat.WorkAttributes.TechnicalDepth,
                        CareerStatisticsId = careerStatId,
                    };
                    await _workAttributesRepository.AddAsync(workAttr);
                }

                if (industryStat.EntryDifficulty != null)
                {
                    var entryDiff = new EntryDifficulty
                    {
                        Id = Guid.NewGuid(),
                        DifficultyScore = industryStat.EntryDifficulty.DifficultyScore,
                        DifficultyLevel = industryStat.EntryDifficulty.DifficultyLevel,
                        MissingSkillsCount = industryStat.EntryDifficulty.MissingSkillsCount,
                        MissingSkills = industryStat.EntryDifficulty.MissingSkills,
                        MatchingSkillsCount = industryStat.EntryDifficulty.MatchingSkillsCount,
                        EstimatedTimeToReady = industryStat.EntryDifficulty.EstimatedTimeToReady,
                        Explanation = industryStat.EntryDifficulty.Explanation,
                        CareerStatisticsId = careerStatId,
                    };
                    await _entryDifficultyRepository.AddAsync(entryDiff);
                }

                if (industryStat.AiNarrator != null)
                {
                    var narrator = new AiNarrator
                    {
                        Id = Guid.NewGuid(),
                        SalaryInsight = industryStat.AiNarrator.SalaryInsight,
                        WorkStyleInsight = industryStat.AiNarrator.WorkStyleInsight,
                        EntryAdvice = industryStat.AiNarrator.EntryAdvice,
                        MotivationalMessage = industryStat.AiNarrator.MotivationalMessage,
                        PersonalizedRecommendation = industryStat
                            .AiNarrator
                            .PersonalizedRecommendation,
                        CareerStatisticsId = careerStatId,
                    };
                    await _aiNarratorRepository.AddAsync(narrator);
                }
            }

            // ✅ SkillDemand i MarketTrends pozostają BEZ ZMIAN
            foreach (var skill in analysis.MarketAnalysis.SkillDemand)
            {
                var skillDemand = new SkillDemand
                {
                    Id = Guid.NewGuid(),
                    SkillName = skill.Skill,
                    Industry = skill.Industry,
                    DemandLevel = skill.DemandLevel,
                    LastUpdated = analyzedAt,
                    AiRecommendationId = aiRecommendationId,
                };
                await _skillDemandRepository.AddAsync(skillDemand);
            }

            foreach (var trend in analysis.MarketAnalysis.MarketTrends)
            {
                var marketTrend = new MarketTrends
                {
                    Id = Guid.NewGuid(),
                    TrendName = trend.TrendName,
                    Description = trend.Description,
                    Impact = trend.Impact,
                    StartDate = analyzedAt,
                    EndDate = null,
                    AiRecommendationId = aiRecommendationId,
                };
                await _marketTrendsRepository.AddAsync(marketTrend);
            }
            await _aiRecommendationRepository.IncrementMarketAnalysisCountAsync(aiRecommendationId);
        }

        private void InitializeNullProperties(MarketAnalysisResponseDto response)
        {
            response.MarketAnalysis ??= new MarketAnalysisDetailsDto();
            response.MarketAnalysis.IndustryStatistics ??= new List<IndustryStatisticsDto>();
            response.MarketAnalysis.SkillDemand ??= new List<SkillDemandDto>();
            response.MarketAnalysis.MarketTrends ??= new List<MarketTrendsDto>();

            foreach (var stat in response.MarketAnalysis.IndustryStatistics)
            {
                stat.SalaryProgression ??= new List<SalaryProgressionDto>();
                stat.WorkAttributes ??= new WorkAttributesDto();
                stat.EntryDifficulty ??= new EntryDifficultyDto();
                stat.AiNarrator ??= new AiNarratorDto();

                if (stat.EntryDifficulty.MissingSkills == null)
                {
                    stat.EntryDifficulty.MissingSkills = new List<string>();
                }
            }
        }
    }
}
