using System.ComponentModel.DataAnnotations;

namespace VocareWebAPI.RoadmapService.Models.Dtos
{
    public class RoadmapNoteDto
    {
        public Guid Id { get; set; }

        [Required, MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        [Required(AllowEmptyStrings = true), MaxLength(5000)]
        public string Summary { get; set; } = string.Empty;

        public int X { get; set; }
        public int Y { get; set; }

        [Required, RegularExpression("^(rose|amber|mint|sky)$")]
        public string Theme { get; set; } = "rose";

        [Range(-10, 10)]
        public double Rotation { get; set; }
    }

    public class UpdateRoadmapNotesRequestDto : IValidatableObject
    {
        [Required]
        public List<RoadmapNoteDto> Upsert { get; set; } = new();

        [Required]
        public List<Guid> Delete { get; set; } = new();

        public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            var ids = new HashSet<Guid>();
            foreach (var id in Upsert.Select(note => note?.Id ?? Guid.Empty).Concat(Delete))
            {
                if (id == Guid.Empty || !ids.Add(id))
                {
                    yield return new ValidationResult(
                        "Każda notatka musi mieć unikalny, niepusty identyfikator.",
                        new[] { nameof(Upsert), nameof(Delete) }
                    );
                    yield break;
                }
            }
        }
    }
}
