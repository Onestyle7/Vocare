using System;
using Xunit;

namespace VocareWebApi.Tests.Common
{
    /// <summary>
    /// Test wymagający prawdziwej bazy PostgreSQL z pgvector. Uruchamia się tylko, gdy zmienna
    /// <c>TEST_POSTGRES_CONNECTION</c> wskazuje serwer (ustawia ją CI). Lokalnie:
    /// <c>docker run -d -p 55432:5432 -e POSTGRES_PASSWORD=postgres pgvector/pgvector:pg17</c>
    /// i <c>TEST_POSTGRES_CONNECTION="Host=localhost;Port=55432;Username=postgres;Password=postgres"</c>.
    /// </summary>
    public sealed class PostgresFactAttribute : FactAttribute
    {
        public static string? ConnectionString =>
            Environment.GetEnvironmentVariable("TEST_POSTGRES_CONNECTION");

        public PostgresFactAttribute()
        {
            if (string.IsNullOrWhiteSpace(ConnectionString))
                Skip = "Set TEST_POSTGRES_CONNECTION to run PostgreSQL tests.";
        }
    }
}
