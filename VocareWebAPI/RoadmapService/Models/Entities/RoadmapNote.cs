namespace VocareWebAPI.RoadmapService.Models.Entities
{
    public class RoadmapNote
    {
        public Guid RoadmapId { get; set; }
        public Guid Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Summary { get; set; } = string.Empty;
        public int X { get; set; }
        public int Y { get; set; }
        public string Theme { get; set; } = "rose";
        public double Rotation { get; set; }
    }
}
