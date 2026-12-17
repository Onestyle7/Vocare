using System.Data;
using Hangfire;
using Microsoft.EntityFrameworkCore;
using VocareWebAPI.Billing.Models.Enums;
using VocareWebAPI.Billing.Repositories.Interfaces;
using VocareWebAPI.CareerAdvisor.Repositories.Interfaces;
using VocareWebAPI.Data;
using VocareWebAPI.JobOffers.Exceptions;
using VocareWebAPI.Repositories;
using VocareWebAPI.RoadmapService.Exceptions;
using VocareWebAPI.RoadmapService.Jobs.Interfaces;
using VocareWebAPI.RoadmapService.Models.Dtos;
using VocareWebAPI.RoadmapService.Models.Entities;
using VocareWebAPI.RoadmapService.Models.Enums;
using VocareWebAPI.RoadmapService.Repositories.Interfaces;
using VocareWebAPI.RoadmapService.Services.Interfaces;
using VocareWebAPI.UserManagement.Exceptions;

namespace VocareWebAPI.RoadmapService.Services.Implementations
{
    public class CareerRoadmapService : ICareerRoadmapService
    {
        private readonly IRoadmapRepository _roadmapRepository;
        private readonly AppDbContext _context;
        private readonly IBackgroundJobClient _backgroundJobClient;
        private readonly IUserProfileRepository _userProfileRepository;
        private readonly ICareerPathRepository _careerPathRepository;
        private readonly IUserBillingRepository _userBillingsRepository;

        public CareerRoadmapService(
            IRoadmapRepository roadmapRepository,
            AppDbContext context,
            IBackgroundJobClient backgroundJobClient,
            IUserProfileRepository userProfileRepository,
            ICareerPathRepository careerPathRepository,
            IUserBillingRepository userBillingsRepository
        )
        {
            _roadmapRepository = roadmapRepository;
            _context = context;
            _backgroundJobClient = backgroundJobClient;
            _userProfileRepository = userProfileRepository;
            _careerPathRepository = careerPathRepository;
            _userBillingsRepository = userBillingsRepository;
        }

        public async Task<Roadmap> GenerateRoadmapAsync(
            string userId,
            Guid careerPathId,
            int timeHorizonMonths
        )
        {
            var billing = await _userBillingsRepository.GetByUserIdAsync(userId);
            var isPremium = billing.HasPremiumAccess;
            var maxRoadmaps = isPremium ? 10 : 1;
            var limit = await _roadmapRepository.CountActiveRoadmapsAsync(userId);

            if (limit >= maxRoadmaps)
                throw new RoadmapLimitReachedException(userId, maxRoadmaps);

            var duplicate = await _roadmapRepository.GetByCareerPathIdAsync(careerPathId);

            if (duplicate != null)
                throw new DuplicateRoadmapException(userId, careerPathId);

            if (timeHorizonMonths < 3 || timeHorizonMonths > 24)
                throw new InvalidRoadmapTimeHorizonException(userId, timeHorizonMonths);

            var ownsCareerPath = await _context.AiRecommendations.AnyAsync(r =>
                r.UserId == userId && r.CareerPaths.Any(cp => cp.Id == careerPathId)
            );

            if (!ownsCareerPath)
                throw new RoadmapAccessDeniedException(careerPathId, userId);

            // Przenieść do repository
            var careerPath = await _careerPathRepository.GetByIdAsync(careerPathId);
            var userProfile = await _userProfileRepository.GetUserProfileByIdAsync(userId);

            if (careerPath == null)
                throw new CareerPathNotFoundException(careerPathId);

            if (userProfile == null)
                throw new UserProfileNotFoundException(userId);

            var roadmap = new Roadmap
            {
                GenerationStatus = GenerationStatus.Pending,
                LifecycleStatus = LifecycleStatus.Draft,
                Title = "Generowanie...",
                Phases = [],
                UserId = userId,
                CareerPathId = careerPathId,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
                TimeHorizonMonths = timeHorizonMonths,
            };

            await _roadmapRepository.AddAsync(roadmap);

            var jobId = _backgroundJobClient.Enqueue<IRoadmapGenerationJob>(job =>
                job.GenerateAsync(roadmap.Id, null!) // Ustawiam null bo Hangfire go napisze kolejkując joba
            );

            roadmap.HangfireJobId = jobId;
            await _roadmapRepository.UpdateAsync(roadmap);

            return roadmap;
        }

        public async Task<Roadmap?> GetByIdAsync(Guid roadmapId, string userId)
        {
            if (string.IsNullOrEmpty(userId))
                throw new ArgumentException("User ID cannot be null or empty.");

            var roadmap = await _roadmapRepository.GetByIdAsync(roadmapId);

            if (roadmap == null)
                throw new RoadmapNotFoundException(roadmapId);

            if (roadmap.UserId != userId)
                throw new RoadmapAccessDeniedException(roadmapId, userId);

            return roadmap;
        }

        public async Task<List<Roadmap>> GetUserRoadmapsAsync(string userId)
        {
            if (string.IsNullOrEmpty(userId))
                throw new ArgumentException("User ID cannot be null or empty.");

            return await _roadmapRepository.GetByUserIdAsync(userId);
        }

        public async Task UpdateNotesAsync(
            Guid roadmapId,
            string userId,
            UpdateRoadmapNotesRequestDto changes
        )
        {
            var roadmap = await GetByIdAsync(roadmapId, userId);
            if (roadmap == null || roadmap.LifecycleStatus == LifecycleStatus.Archived)
                throw new RoadmapNotFoundException(roadmapId);

            var deleted = changes.Delete.ToHashSet();
            roadmap.Notes.RemoveAll(note => deleted.Contains(note.Id));
            var existing = roadmap.Notes.ToDictionary(note => note.Id);
            foreach (var input in changes.Upsert)
            {
                if (!existing.TryGetValue(input.Id, out var note))
                {
                    note = new RoadmapNote { RoadmapId = roadmapId, Id = input.Id };
                    roadmap.Notes.Add(note);
                }
                note.Title = input.Title.Trim();
                note.Summary = input.Summary;
                note.X = input.X;
                note.Y = input.Y;
                note.Theme = input.Theme;
                note.Rotation = input.Rotation;
            }

            roadmap.UpdatedAt = DateTime.UtcNow;
            await _roadmapRepository.UpdateAsync(roadmap);
        }

        public async Task UpdateStatusAsync(Guid roadmapId, string userId, LifecycleStatus status)
        {
            if (string.IsNullOrEmpty(userId))
                throw new ArgumentException("User ID cannot be null or empty.");

            var roadmap = await _roadmapRepository.GetByIdAsync(roadmapId);

            if (roadmap == null)
                throw new RoadmapNotFoundException(roadmapId);

            if (roadmap.UserId != userId)
                throw new RoadmapAccessDeniedException(roadmapId, userId);

            roadmap.LifecycleStatus = status;
            roadmap.UpdatedAt = DateTime.UtcNow;

            await _roadmapRepository.UpdateAsync(roadmap);
        }

        public async Task ArchiveAsync(Guid roadmapId, string userId)
        {
            if (string.IsNullOrEmpty(userId))
                throw new ArgumentException("User ID cannot be null or empty.");

            var roadmap = await _roadmapRepository.GetByIdAsync(roadmapId);

            if (roadmap == null)
                throw new RoadmapNotFoundException(roadmapId);

            if (roadmap.UserId != userId)
                throw new RoadmapAccessDeniedException(roadmapId, userId);

            await _roadmapRepository.DeleteAsync(roadmapId);
        }

        public async Task<double> CalculateProgressAsync(Guid roadmapId, string userId)
        {
            if (string.IsNullOrEmpty(userId))
                throw new ArgumentException("User ID cannot be null or empty.");

            var roadmap = await _roadmapRepository.GetByIdAsync(roadmapId);

            if (roadmap == null)
                throw new RoadmapNotFoundException(roadmapId);

            if (roadmap.UserId != userId)
                throw new RoadmapAccessDeniedException(roadmapId, userId);

            var requiredSteps = roadmap
                .Phases.SelectMany(p => p.Steps)
                .Where(s => s.StepType == StepType.Required)
                .ToList();

            var totalSteps = requiredSteps.Count;
            if (totalSteps == 0)
                return 100.0;

            var completedSteps = requiredSteps.Count(s => s.Status == StepStatus.Completed);
            return (double)completedSteps / totalSteps * 100.0;
        }

        public async Task<Roadmap> RetryGenerationAsync(Guid roadmapId, string userId)
        {
            var roadmap = await _roadmapRepository.GetByIdAsync(roadmapId);
            if (roadmap == null)
                throw new RoadmapNotFoundException(roadmapId);

            if (userId != roadmap.UserId)
                throw new RoadmapAccessDeniedException(roadmapId, userId);

            if (roadmap.GenerationStatus != GenerationStatus.Failed)
                throw new InvalidRoadmapStateException(
                    roadmapId,
                    roadmap.GenerationStatus.ToString()
                );

            roadmap.GenerationStatus = GenerationStatus.Pending;
            roadmap.FailureReason = null;
            roadmap.UpdatedAt = DateTime.UtcNow;

            var jobId = _backgroundJobClient.Enqueue<IRoadmapGenerationJob>(job =>
                job.GenerateAsync(roadmap.Id, null!)
            );

            roadmap.HangfireJobId = jobId;
            await _roadmapRepository.UpdateAsync(roadmap);

            return roadmap;
        }
    }
}
