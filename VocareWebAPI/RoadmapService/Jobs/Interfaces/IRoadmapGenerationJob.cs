using Hangfire.Server;
using VocareWebAPI.RoadmapService.Models.Dtos;

namespace VocareWebAPI.RoadmapService.Jobs.Interfaces
{
    public interface IRoadmapGenerationJob
    {
        /// <summary>
        /// Argumenty joba są zapisywane w bazie Hangfire jawnym tekstem, dlatego przekazujemy
        /// samo id, a dane z profilu job pobiera dopiero podczas wykonania.
        /// </summary>
        Task GenerateAsync(Guid roadmapId, PerformContext context);

        /// <summary>
        /// Stara sygnatura — tylko dla jobów zakolejkowanych przed wdrożeniem wersji z samym id.
        /// Nie używać w nowym kodzie.
        /// </summary>
        Task GenerateAsync(
            Guid roadmapId,
            RoadmapGenerationRequest request,
            PerformContext context
        );
    }
}
