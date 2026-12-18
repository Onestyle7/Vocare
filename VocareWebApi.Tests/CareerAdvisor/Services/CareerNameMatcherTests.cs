using FluentAssertions;
using VocareWebAPI.CareerAdvisor.Services.Implementations;
using Xunit;

namespace VocareWebApi.Tests.CareerAdvisor.Services
{
    /// <summary>
    /// Testy <see cref="CareerNameMatcher"/>: dopasowanie nazwy ścieżki po całych słowach.
    /// </summary>
    public sealed class CareerNameMatcherTests
    {
        private static string? Find(string? name, params string[] paths) =>
            CareerNameMatcher.Find(name, paths, p => p);

        [Theory]
        [InlineData("analityk danych", "Analityk danych", true)]
        [InlineData("\"Analityk danych\"", "Analityk danych", true)]
        [InlineData("Junior Analityk danych (e-commerce)", "Analityk danych", true)]
        [InlineData("Analityk", "Analityk danych", true)]
        [InlineData("IT", "Kierownik projektów IT", true)]
        [InlineData("IT", "Analityk danych", false)]
        [InlineData("danych", "Inżynier ddanych", false)]
        [InlineData("księg", "Księgowość", false)]
        [InlineData("Programista C", "Programista C#", false)]
        [InlineData("Programista C++ (embedded)", "Programista C++", true)]
        [InlineData("", "Analityk danych", false)]
        [InlineData(null, "Analityk danych", false)]
        public void Find_MatchesWholeWordsOnly(string? name, string path, bool expected) =>
            Find(name, path).Should().Be(expected ? path : null);

        [Fact]
        public void Find_PrefersExactNameOverPartialMatch() =>
            Find("Analityk", "Analityk danych", "Analityk").Should().Be("Analityk");

        [Fact]
        public void Find_WhenSeveralPathsMatch_ReturnsNull() =>
            Find("Analityk", "Analityk danych", "Analityk finansowy").Should().BeNull();
    }
}
