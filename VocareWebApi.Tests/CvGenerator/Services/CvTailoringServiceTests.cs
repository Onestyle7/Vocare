using System;
using System.Net;
using System.Net.Http;
using System.Text.Json;
using System.Threading.Tasks;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;
using VocareWebAPI.CvGenerator.Exceptions;
using VocareWebAPI.CvGenerator.Implementations;
using VocareWebAPI.CvGenerator.Models;
using VocareWebAPI.CvGenerator.Models.Dtos;
using VocareWebAPI.CvGenerator.Repositories.Interfaces;
using VocareWebAPI.CvGenerator.Services.Interfaces;
using VocareWebAPI.Models.Entities;
using VocareWebAPI.Models.OpenAIConfig;
using VocareWebAPI.Repositories;
using VocareWebAPI.Services;
using VocareWebAPI.Shared.Exceptions;
using VocareWebApi.Tests.Common;
using VocareWebAPI.UserManagement.Exceptions;
using VocareWebAPI.Profiles;
using Xunit;

namespace VocareWebApi.Tests.CvGenerator.Services
{
    /// <summary>
    /// Testy jednostkowe <see cref="CvTailoringService"/> – dopasowanie istniejącego CV do oferty
    /// (kontrola właściciela, wywołanie OpenAI, zapis) oraz reguły limitu przy generowaniu z profilu.
    /// </summary>
    public sealed class CvTailoringServiceTests
    {
        private const string UserId = "user-123";

        private readonly Mock<IGeneratedCvRepository> _cvRepository = new();
        private readonly Mock<IUserProfileRepository> _profiles = new();
        private readonly Mock<ICvManagementService> _cvManagement = new();

        private CvTailoringService CreateSut(
            FakeHttpMessageHandler handler,
            UserProfileService? userProfileService = null
        ) =>
            new(
                new HttpClient(handler),
                _cvRepository.Object,
                NullLogger<CvTailoringService>.Instance,
                Options.Create(new OpenAIConfig { ApiKey = "sk-test", Model = "gpt-test" }),
                _profiles.Object,
                _cvManagement.Object,
                userProfileService!
            );

        private static GeneratedCv Cv(Guid id) =>
            new()
            {
                Id = id,
                UserId = UserId,
                Name = "My CV",
                CvJson = JsonSerializer.Serialize(
                    new CvDto
                    {
                        Basics = new CvBasicsDto
                        {
                            FirstName = "Ada",
                            LastName = "Byron",
                            Email = "ada@example.com",
                        },
                    }
                ),
            };

        private static string ChatCompletion(object cvPayload) =>
            JsonSerializer.Serialize(
                new
                {
                    choices = new[]
                    {
                        new { message = new { content = JsonSerializer.Serialize(cvPayload) } },
                    },
                }
            );

        // ---------- TailorCvAsync ----------

        [Fact]
        public async Task TailorCvAsync_WhenCvMissing_ThrowsCvNotFound()
        {
            _cvRepository
                .Setup(r => r.GetByIdAsync(It.IsAny<Guid>()))
                .ReturnsAsync((GeneratedCv?)null);

            await CreateSut(FakeHttpMessageHandler.Returning(HttpStatusCode.OK, "{}"))
                .Invoking(s => s.TailorCvAsync(new TailorCvDto { CvId = Guid.NewGuid() }, UserId))
                .Should()
                .ThrowAsync<CvNotFoundException>();
        }

        [Fact]
        public async Task TailorCvAsync_WhenNotOwner_ThrowsAccessDenied()
        {
            var cvId = Guid.NewGuid();
            _cvRepository.Setup(r => r.GetByIdAsync(cvId)).ReturnsAsync(Cv(cvId));
            _cvRepository.Setup(r => r.BelongsToUserAsync(cvId, UserId)).ReturnsAsync(false);

            await CreateSut(FakeHttpMessageHandler.Returning(HttpStatusCode.OK, "{}"))
                .Invoking(s => s.TailorCvAsync(new TailorCvDto { CvId = cvId }, UserId))
                .Should()
                .ThrowAsync<CvAccessDeniedException>();
        }

        [Fact]
        public async Task TailorCvAsync_WhenApiFails_ThrowsAiServiceException()
        {
            var cvId = Guid.NewGuid();
            _cvRepository.Setup(r => r.GetByIdAsync(cvId)).ReturnsAsync(Cv(cvId));
            _cvRepository.Setup(r => r.BelongsToUserAsync(cvId, UserId)).ReturnsAsync(true);

            await CreateSut(
                    FakeHttpMessageHandler.Returning(HttpStatusCode.InternalServerError, "x")
                )
                .Invoking(s =>
                    s.TailorCvAsync(
                        new TailorCvDto { CvId = cvId, JobDescription = "Backend role" },
                        UserId
                    )
                )
                .Should()
                .ThrowAsync<AiServiceException>();
        }

        [Fact]
        public async Task TailorCvAsync_HappyPath_PersistsTailoredCvAndReturnsDetails()
        {
            var cvId = Guid.NewGuid();
            _cvRepository.Setup(r => r.GetByIdAsync(cvId)).ReturnsAsync(Cv(cvId));
            _cvRepository.Setup(r => r.BelongsToUserAsync(cvId, UserId)).ReturnsAsync(true);
            _cvRepository
                .Setup(r => r.UpdateAsync(It.IsAny<GeneratedCv>()))
                .ReturnsAsync((GeneratedCv c) => c);
            // model zwraca puste pola kontaktowe (tak każe prompt) — serwis przywraca je ze źródła
            var tailored = new
            {
                basics = new { firstName = "", lastName = "" },
                skills = new[] { "C#" },
            };
            var handler = FakeHttpMessageHandler.Returning(
                HttpStatusCode.OK,
                ChatCompletion(tailored)
            );

            var result = await CreateSut(handler)
                .TailorCvAsync(
                    new TailorCvDto { CvId = cvId, JobDescription = "Backend role" },
                    UserId
                );

            result.Id.Should().Be(cvId);
            result.CvData.Basics.FirstName.Should().Be("Ada");
            result.CvData.Basics.Email.Should().Be("ada@example.com");
            result.CvData.Skills.Should().Equal("C#");
            _cvRepository.Verify(r => r.UpdateAsync(It.IsAny<GeneratedCv>()), Times.Once);
        }

        [Fact]
        public async Task TailorCvAsync_DoesNotSendContactDataToModel()
        {
            var cvId = Guid.NewGuid();
            _cvRepository.Setup(r => r.GetByIdAsync(cvId)).ReturnsAsync(Cv(cvId));
            _cvRepository.Setup(r => r.BelongsToUserAsync(cvId, UserId)).ReturnsAsync(true);
            _cvRepository
                .Setup(r => r.UpdateAsync(It.IsAny<GeneratedCv>()))
                .ReturnsAsync((GeneratedCv c) => c);
            var handler = FakeHttpMessageHandler.Returning(
                HttpStatusCode.OK,
                ChatCompletion(new { skills = new[] { "C#" } })
            );

            await CreateSut(handler)
                .TailorCvAsync(
                    new TailorCvDto { CvId = cvId, JobDescription = "Backend role" },
                    UserId
                );

            handler.LastRequestBody.Should().NotContain("Byron");
            handler.LastRequestBody.Should().NotContain("ada@example.com");
        }

        // ---------- RestoreFacts / WithoutContactData ----------

        [Fact]
        public void WithoutContactData_BlanksContactFieldsWithoutTouchingSource()
        {
            var source = new CvDto
            {
                Basics = new CvBasicsDto
                {
                    FirstName = "Ada",
                    LastName = "Byron",
                    Email = "ada@example.com",
                    PhoneNumber = "+48 600 000 000",
                    Summary = "Analityczka danych",
                },
                Social =
                {
                    new CvSocialDto { Social = "LinkedIn", Link = "https://x" },
                },
            };

            var clone = CvTailoringService.WithoutContactData(source);

            clone.Basics.FirstName.Should().BeEmpty();
            clone.Basics.LastName.Should().BeEmpty();
            clone.Basics.Email.Should().BeEmpty();
            clone.Basics.PhoneNumber.Should().BeEmpty();
            clone.Basics.Summary.Should().Be("Analityczka danych");
            clone.Social.Should().BeEmpty();
            source.Basics.LastName.Should().Be("Byron");
            source.Social.Should().HaveCount(1);
        }

        [Fact]
        public void RestoreFacts_RestoresCompanyAndDatesAndAppendsDroppedEntries()
        {
            var source = new CvDto
            {
                Basics = new CvBasicsDto
                {
                    FirstName = "Ada",
                    Location = new CvLocationDto { City = "Kraków", Country = "Polska" },
                },
                Work =
                {
                    new CvWorkEntryDto
                    {
                        Company = "Firma A",
                        Position = "Analityk",
                        StartDate = "2022-01-01",
                        EndDate = "Present",
                    },
                    new CvWorkEntryDto
                    {
                        Company = "Firma B",
                        Position = "Asystent",
                        StartDate = "2019-03-01",
                        EndDate = "2021-12-31",
                    },
                },
                Education = { new CvEducationEntryDto { Institution = "UJ" } },
                Languages =
                {
                    new CvLanguageEntryDto { Language = "Angielski", Fluency = "B2" },
                },
            };
            var tailored = new CvDto
            {
                Work =
                {
                    // model zmienił nazwę firmy i datę — dopasowanie po firmie przywraca fakty
                    new CvWorkEntryDto
                    {
                        Company = "firma a",
                        Position = "Data Analyst",
                        StartDate = "2021-01-01",
                        EndDate = "Present",
                    },
                },
            };

            CvTailoringService.RestoreFacts(source, tailored);

            tailored.Basics.FirstName.Should().Be("Ada");
            tailored.Basics.Location.City.Should().Be("Kraków");
            tailored.Work.Should().HaveCount(2);
            tailored.Work[0].Company.Should().Be("Firma A");
            tailored.Work[0].StartDate.Should().Be("2022-01-01");
            tailored.Work[0].Position.Should().Be("Data Analyst");
            tailored.Work[1].Company.Should().Be("Firma B");
            tailored.Education.Should().ContainSingle(e => e.Institution == "UJ");
            tailored.Languages.Should().HaveCount(1);
        }

        // ---------- GenerateCvFromProfileAsync ----------

        [Fact]
        public async Task GenerateCvFromProfileAsync_WhenProfileMissing_ThrowsUserProfileNotFound()
        {
            _profiles
                .Setup(p => p.GetUserProfileByIdAsync(UserId))
                .ReturnsAsync((UserProfile)null!);

            await CreateSut(FakeHttpMessageHandler.Returning(HttpStatusCode.OK, "{}"))
                .Invoking(s =>
                    s.GenerateCvFromProfileAsync(
                        new GenerateCvFromProfileDto { JobDescription = "role" },
                        UserId
                    )
                )
                .Should()
                .ThrowAsync<UserProfileNotFoundException>();
        }

        [Fact]
        public async Task GenerateCvFromProfileAsync_WhenLimitReached_ReturnsFailure()
        {
            _profiles
                .Setup(p => p.GetUserProfileByIdAsync(UserId))
                .ReturnsAsync(new UserProfile { UserId = UserId });
            _cvManagement.Setup(m => m.CanCreateNewCvAsync(UserId)).ReturnsAsync(false);

            var result = await CreateSut(FakeHttpMessageHandler.Returning(HttpStatusCode.OK, "{}"))
                .GenerateCvFromProfileAsync(
                    new GenerateCvFromProfileDto { JobDescription = "role" },
                    UserId
                );

            result.IsSuccess.Should().BeFalse();
            result.Error!.Code.Should().Be("CV_LIMIT_REACHED");
            _cvRepository.Verify(r => r.AddAsync(It.IsAny<GeneratedCv>()), Times.Never);
        }

        [Theory]
        [InlineData("ul. Długa 5, 31-147 Kraków", "Kraków")]
        [InlineData("Długa 5", "")]
        public async Task GenerateCvFromProfileAsync_WhenModelOmitsCity_NeverPutsStreetIntoCv(
            string address,
            string expectedCity
        )
        {
            _profiles
                .Setup(p => p.GetUserProfileByIdAsync(UserId))
                .ReturnsAsync(
                    new UserProfile
                    {
                        UserId = UserId,
                        FirstName = "Ada",
                        LastName = "Byron",
                        Address = address,
                        Country = "Polska",
                    }
                );
            _cvManagement.Setup(m => m.CanCreateNewCvAsync(UserId)).ReturnsAsync(true);
            _cvRepository
                .Setup(r => r.AddAsync(It.IsAny<GeneratedCv>()))
                .ReturnsAsync((GeneratedCv c) => c);
            using var context = TestDbContextFactory.CreateContext();
            var profileService = new UserProfileService(
                context,
                MapperFactory.Create(typeof(UserProfileMappingProfile)),
                NullLogger<UserProfileService>.Instance,
                _profiles.Object
            );
            var handler = FakeHttpMessageHandler.Returning(
                HttpStatusCode.OK,
                ChatCompletion(new { basics = new { summary = "Analityczka" } })
            );

            var result = await CreateSut(handler, profileService)
                .GenerateCvFromProfileAsync(
                    new GenerateCvFromProfileDto { JobDescription = "role" },
                    UserId
                );

            result.Value!.CvData.Basics.Location.City.Should().Be(expectedCity);
            result.Value.CvData.Basics.Location.Country.Should().Be("Polska");
            handler.LastRequestBody.Should().NotContain("31-147");
        }
    }
}
