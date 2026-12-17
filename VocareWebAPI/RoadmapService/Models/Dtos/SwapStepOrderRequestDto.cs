namespace VocareWebAPI.RoadmapService.Models.Dtos
{
    // The pair is sent in its current order so a replay cannot undo a successful move.
    public sealed record SwapStepOrderRequestDto(Guid EarlierStepId, Guid LaterStepId);
}
