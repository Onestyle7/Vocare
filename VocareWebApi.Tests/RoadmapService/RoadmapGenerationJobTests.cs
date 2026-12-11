using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using FluentAssertions;
using Moq;
using VocareWebAPI.CareerAdvisor.Repositories.Interfaces;
using VocareWebAPI.JobOffers.Exceptions;
using VocareWebAPI.Models.Entities;
using VocareWebAPI.Notifications.Models.Enums;
using VocareWebAPI.Notifications.Services.Interfaces;
using VocareWebAPI.Repositories;
using VocareWebAPI.RoadmapService.Exceptions;
using VocareWebAPI.RoadmapService.Jobs.Implementations;
using VocareWebAPI.RoadmapService.Models.Dtos;
using VocareWebAPI.RoadmapService.Models.Entities;
using VocareWebAPI.RoadmapService.Models.Enums;
using VocareWebAPI.RoadmapService.Repositories.Interfaces;
using VocareWebAPI.RoadmapService.Services.Interfaces;
using VocareWebAPI.Shared.Exceptions;
using VocareWebAPI.UserManagement.Models.Entities;
using Xunit;

namespace VocareWebApi.Tests.RoadmapService
{
    /// <summary>
    /// Testy jednostkowe zadania w tle <see cref="RoadmapGenerationJob"/> – idempotencja,
    /// budowanie grafu roadmapy oraz obsługa niepowodzeń generacji.
    /// </summary>
    public sealed class RoadmapGenerationJobTests
    {
        private const string UserId = "user-123";
        private static readonly Guid CareerPathId = Guid.NewGuid();

        private readonly Mock<IRoadmapRepository> _roadmaps = new();
        private readonly Mock<IRoadmapGeneratorService> _generator = new();
        private readonly Mock<INotificationService> _notifications = new();
        private readonly Mock<ICareerPathRepository> _careerPaths = new();
        private readonly Mock<IUserProfileRepository> _profiles = new();
        private readonly RoadmapGenerationJob _sut;

        public RoadmapGenerationJobTests()
        {
            _sut = new RoadmapGenerationJob(
                _roadmaps.Object,
                _generator.Object,
                _notifications.Object,
                _careerPaths.Object,
                _profiles.Object
            );
            _careerPaths
                .Setup(r => r.GetByIdAsync(CareerPathId))
                .ReturnsAsync(
                    new CareerPath
                    {
                        Id = CareerPathId,
                        CareerName = "Backend Developer",
                        SuggestedSeniority = "Junior",
                        RequiredSkills = new List<string> { "SQL" },
                    }
                );
            _profiles
                .Setup(r => r.GetUserProfileByIdAsync(UserId))
                .ReturnsAsync(
                    new UserProfile
                    {
                        UserId = UserId,
                        Skills = new List<string> { "C#" },
                        Languages = new List<LanguageEntry>
                        {
                            new() { Language = "Angielski", Level = "B2" },
                        },
                    }
                );
        }

        private static Roadmap PendingRoadmap(Guid id) =>
            new()
            {
                Id = id,
                UserId = UserId,
                CareerPathId = CareerPathId,
                TimeHorizonMonths = 12,
                GenerationStatus = GenerationStatus.Pending,
                Phases = new List<RoadmapPhase>(),
            };

        [Fact]
        public async Task GenerateAsync_WhenRoadmapMissing_ThrowsRoadmapNotFound()
        {
            _roadmaps.Setup(r => r.GetByIdAsync(It.IsAny<Guid>())).ReturnsAsync((Roadmap?)null);

            await _sut.Invoking(j => j.GenerateAsync(Guid.NewGuid(), null!))
                .Should()
                .ThrowAsync<RoadmapNotFoundException>();
        }

        [Fact]
        public async Task GenerateAsync_WhenRoadmapAlreadyReady_SkipsGeneration()
        {
            var id = Guid.NewGuid();
            _roadmaps
                .Setup(r => r.GetByIdAsync(id))
                .ReturnsAsync(
                    new Roadmap
                    {
                        Id = id,
                        UserId = UserId,
                        GenerationStatus = GenerationStatus.Ready,
                    }
                );

            await _sut.GenerateAsync(id, null!);

            _generator.Verify(
                g => g.GenerateAsync(It.IsAny<RoadmapGenerationRequest>()),
                Times.Never
            );
        }

        [Fact]
        public async Task GenerateAsync_HappyPath_BuildsPhasesMarksReadyAndNotifies()
        {
            var id = Guid.NewGuid();
            var roadmap = PendingRoadmap(id);
            _roadmaps.Setup(r => r.GetByIdAsync(id)).ReturnsAsync(roadmap);
            _roadmaps.Setup(r => r.UpdateAsync(It.IsAny<Roadmap>())).Returns(Task.CompletedTask);
            _generator
                .Setup(g => g.GenerateAsync(It.IsAny<RoadmapGenerationRequest>()))
                .ReturnsAsync(
                    new GeneratedRoadmapDto
                    {
                        Title = "Plan kariery",
                        Phases = new List<GeneratedPhaseDto>
                        {
                            new()
                            {
                                Title = "Faza 1",
                                OrderIndex = 0,
                                StartMonth = 1,
                                EndMonth = 6,
                                Steps = new List<GeneratedStepDto>
                                {
                                    new()
                                    {
                                        TempId = "p1s1",
                                        Title = "C#",
                                        Subtitle = "Podstawy",
                                        Topics = new List<string> { "typy" },
                                        StepType = "required",
                                        OrderIndex = 0,
                                    },
                                },
                            },
                        },
                    }
                );

            await _sut.GenerateAsync(id, null!);

            roadmap.GenerationStatus.Should().Be(GenerationStatus.Ready);
            roadmap.Title.Should().Be("Plan kariery");
            roadmap.Phases.Should().ContainSingle();
            roadmap.Phases[0].Steps.Should().ContainSingle().Which.Title.Should().Be("C#");
            _notifications.Verify(
                n =>
                    n.CreateAsync(
                        UserId,
                        It.IsAny<string>(),
                        It.IsAny<string>(),
                        NotificationType.RoadmapGenerationCompleted,
                        id
                    ),
                Times.Once
            );
        }

        [Fact]
        public async Task GenerateAsync_WhenGeneratorFailsOnNonFinalAttempt_ResetsToPendingAndWraps()
        {
            var id = Guid.NewGuid();
            var roadmap = PendingRoadmap(id);
            _roadmaps.Setup(r => r.GetByIdAsync(id)).ReturnsAsync(roadmap);
            _roadmaps.Setup(r => r.UpdateAsync(It.IsAny<Roadmap>())).Returns(Task.CompletedTask);
            _generator
                .Setup(g => g.GenerateAsync(It.IsAny<RoadmapGenerationRequest>()))
                .ThrowsAsync(new InvalidOperationException("openai down"));

            await _sut.Invoking(j => j.GenerateAsync(id, null!))
                .Should()
                .ThrowAsync<AiServiceException>();

            roadmap.GenerationStatus.Should().Be(GenerationStatus.Pending);
            _notifications.Verify(
                n =>
                    n.CreateAsync(
                        It.IsAny<string>(),
                        It.IsAny<string>(),
                        It.IsAny<string>(),
                        NotificationType.RoadmapGenerationFailed,
                        It.IsAny<Guid?>()
                    ),
                Times.Never
            );
        }

        [Theory]
        [InlineData(false)]
        [InlineData(true)] // job zakolejkowany przed wdrożeniem, ze starą sygnaturą
        public async Task GenerateAsync_BuildsRequestFromCurrentDatabaseData(bool legacySignature)
        {
            var id = Guid.NewGuid();
            _roadmaps.Setup(r => r.GetByIdAsync(id)).ReturnsAsync(PendingRoadmap(id));
            RoadmapGenerationRequest? sent = null;
            _generator
                .Setup(g => g.GenerateAsync(It.IsAny<RoadmapGenerationRequest>()))
                .Callback<RoadmapGenerationRequest>(r => sent = r)
                .ReturnsAsync(
                    new GeneratedRoadmapDto
                    {
                        Title = "Plan",
                        Phases = new List<GeneratedPhaseDto>(),
                    }
                );

            if (legacySignature)
                await _sut.GenerateAsync(id, new RoadmapGenerationRequest(), null!);
            else
                await _sut.GenerateAsync(id, null!);

            sent!.CareerPathName.Should().Be("Backend Developer");
            sent.RequiredSkills.Should().Equal("SQL");
            sent.UserSkills.Should().Equal("C#");
            sent.UserBackground.Should().Contain("Angielski (B2)");
            sent.TimeHorizonMonths.Should().Be(12);
        }

        [Fact]
        public async Task GenerateAsync_WhenCareerPathMissing_DoesNotLeaveRoadmapGenerating()
        {
            var id = Guid.NewGuid();
            var roadmap = PendingRoadmap(id);
            _roadmaps.Setup(r => r.GetByIdAsync(id)).ReturnsAsync(roadmap);
            _careerPaths.Setup(r => r.GetByIdAsync(CareerPathId)).ReturnsAsync((CareerPath?)null);

            await _sut.Invoking(j => j.GenerateAsync(id, null!))
                .Should()
                .ThrowAsync<CareerPathNotFoundException>();

            roadmap.GenerationStatus.Should().NotBe(GenerationStatus.Generating);
        }
    }
}
