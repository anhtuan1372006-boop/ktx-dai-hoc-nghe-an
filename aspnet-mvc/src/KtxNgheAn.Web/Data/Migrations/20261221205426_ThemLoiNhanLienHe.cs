using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace KtxNgheAn.Web.Data.Migrations;

/// <inheritdoc />
public partial class _20261221205426_ThemLoiNhanLienHe : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "ContactMessages",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                Name = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                Contact = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                Topic = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                Message = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                IsHandled = table.Column<bool>(type: "bit", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ContactMessages", x => x.Id);
            });

        migrationBuilder.CreateIndex(
            name: "IX_ContactMessages_IsHandled_CreatedAt",
            table: "ContactMessages",
            columns: new[] { "IsHandled", "CreatedAt" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "ContactMessages");
    }
}
