using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VocareWebAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddStripeSessionIdToTokenTransactions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "StripeSessionId",
                schema: "public",
                table: "TokenTransactions",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_TokenTransactions_StripeSessionId",
                schema: "public",
                table: "TokenTransactions",
                column: "StripeSessionId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_TokenTransactions_StripeSessionId",
                schema: "public",
                table: "TokenTransactions");

            migrationBuilder.DropColumn(
                name: "StripeSessionId",
                schema: "public",
                table: "TokenTransactions");
        }
    }
}
