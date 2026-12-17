using VocareWebAPI.Shared.Exceptions;

namespace VocareWebAPI.RoadmapService.Exceptions
{
    public sealed class RoadmapStepOrderConflictException : ConflictException
    {
        public RoadmapStepOrderConflictException()
            : base(
                "The steps are no longer adjacent siblings in the expected order.",
                "ROADMAP_STEP_ORDER_CONFLICT"
            ) { }
    }
}
