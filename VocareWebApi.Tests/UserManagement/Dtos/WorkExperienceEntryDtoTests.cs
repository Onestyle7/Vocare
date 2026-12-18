using System.Reflection;
using FluentAssertions;
using VocareWebAPI.UserManagement.Models.Dtos;
using Xunit;

namespace VocareWebApi.Tests.UserManagement.Dtos
{
    /// <summary>
    /// Regresja: przy włączonym Nullable ASP.NET Core traktuje każde nie-nullowalne pole string
    /// jako [Required]. Formularz profilu wysyła tylko "responsibilities" (bez "description"),
    /// więc nie-nullowalne Description blokowało zapis profilu błędem 400.
    /// </summary>
    public sealed class WorkExperienceEntryDtoTests
    {
        [Theory]
        [InlineData(nameof(WorkExperienceEntryDto.Description))]
        [InlineData(nameof(WorkExperienceEntryDto.Responsibilities))]
        [InlineData(nameof(WorkExperienceEntryDto.StartDate))]
        [InlineData(nameof(WorkExperienceEntryDto.EndDate))]
        public void OptionalFields_AreNullable_SoMvcDoesNotRequireThem(string property)
        {
            var info = new NullabilityInfoContext().Create(
                typeof(WorkExperienceEntryDto).GetProperty(property)!
            );

            info.WriteState.Should().Be(NullabilityState.Nullable);
        }
    }
}
