using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace KtxNgheAn.Web.Data.Migrations;

/// <inheritdoc />
public partial class _20261221193946_KhoiTaoCoSoDuLieu : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Amenities",
            columns: table => new
            {
                Code = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                Name = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Amenities", x => x.Code);
            });

        migrationBuilder.CreateTable(
            name: "AuditLogs",
            columns: table => new
            {
                Id = table.Column<long>(type: "bigint", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                AtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                UserName = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                Action = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                Detail = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AuditLogs", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "DormRules",
            columns: table => new
            {
                Code = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                Category = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                Content = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                Level = table.Column<int>(type: "int", nullable: false),
                PenaltyPoints = table.Column<int>(type: "int", nullable: false),
                Fine = table.Column<int>(type: "int", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_DormRules", x => x.Code);
            });

        migrationBuilder.CreateTable(
            name: "FeePolicies",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                Description = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                RoomFeeDiscountPercent = table.Column<int>(type: "int", nullable: false),
                ExemptUtilities = table.Column<bool>(type: "bit", nullable: false),
                AllocationPriority = table.Column<int>(type: "int", nullable: false),
                RequiredEvidence = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                IsActive = table.Column<bool>(type: "bit", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_FeePolicies", x => x.Id);
                table.CheckConstraint("CK_FeePolicies_Discount", "[RoomFeeDiscountPercent] BETWEEN 0 AND 100");
                table.CheckConstraint("CK_FeePolicies_Priority", "[AllocationPriority] BETWEEN 0 AND 10");
            });

        migrationBuilder.CreateTable(
            name: "Rooms",
            columns: table => new
            {
                Code = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                Building = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                Floor = table.Column<int>(type: "int", nullable: false),
                BedCount = table.Column<int>(type: "int", nullable: false),
                MonthlyFee = table.Column<int>(type: "int", nullable: false),
                IsUnderMaintenance = table.Column<bool>(type: "bit", nullable: false),
                ImageName = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Rooms", x => x.Code);
                table.CheckConstraint("CK_Rooms_BedCount", "[BedCount] BETWEEN 1 AND 12");
                table.CheckConstraint("CK_Rooms_Floor", "[Floor] BETWEEN 1 AND 20");
                table.CheckConstraint("CK_Rooms_MonthlyFee", "[MonthlyFee] >= 0");
            });

        migrationBuilder.CreateTable(
            name: "UtilityPrices",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                EffectiveFrom = table.Column<DateOnly>(type: "date", nullable: false),
                ElectricPerKwh = table.Column<int>(type: "int", nullable: false),
                WaterPerM3 = table.Column<int>(type: "int", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_UtilityPrices", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "MeterReadings",
            columns: table => new
            {
                PeriodYear = table.Column<int>(type: "int", nullable: false),
                PeriodMonth = table.Column<int>(type: "int", nullable: false),
                RoomCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                ElectricStart = table.Column<int>(type: "int", nullable: false),
                ElectricEnd = table.Column<int>(type: "int", nullable: true),
                WaterStart = table.Column<int>(type: "int", nullable: false),
                WaterEnd = table.Column<int>(type: "int", nullable: true),
                ReadDate = table.Column<DateOnly>(type: "date", nullable: true),
                IsInvoiced = table.Column<bool>(type: "bit", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_MeterReadings", x => new { x.PeriodYear, x.PeriodMonth, x.RoomCode });
                table.CheckConstraint("CK_Meters_Electric", "[ElectricEnd] IS NULL OR [ElectricEnd] >= [ElectricStart]");
                table.CheckConstraint("CK_Meters_Month", "[PeriodMonth] BETWEEN 1 AND 12");
                table.CheckConstraint("CK_Meters_Water", "[WaterEnd] IS NULL OR [WaterEnd] >= [WaterStart]");
                table.ForeignKey(
                    name: "FK_MeterReadings_Rooms_RoomCode",
                    column: x => x.RoomCode,
                    principalTable: "Rooms",
                    principalColumn: "Code",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "RoomAmenities",
            columns: table => new
            {
                RoomCode = table.Column<string>(type: "nvarchar(10)", nullable: false),
                AmenityCode = table.Column<string>(type: "nvarchar(20)", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_RoomAmenities", x => new { x.RoomCode, x.AmenityCode });
                table.ForeignKey(
                    name: "FK_RoomAmenities_Amenities_AmenityCode",
                    column: x => x.AmenityCode,
                    principalTable: "Amenities",
                    principalColumn: "Code",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_RoomAmenities_Rooms_RoomCode",
                    column: x => x.RoomCode,
                    principalTable: "Rooms",
                    principalColumn: "Code",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Students",
            columns: table => new
            {
                Id = table.Column<string>(type: "nvarchar(12)", maxLength: 12, nullable: false),
                FullName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                Gender = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                DateOfBirth = table.Column<DateOnly>(type: "date", nullable: false),
                IdCardLast4 = table.Column<string>(type: "nvarchar(4)", maxLength: 4, nullable: false),
                Email = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                Phone = table.Column<string>(type: "nvarchar(15)", maxLength: 15, nullable: false),
                Faculty = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                ClassName = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                Course = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                CourseStartYear = table.Column<int>(type: "int", nullable: true),
                Nationality = table.Column<int>(type: "int", nullable: false),
                FeePolicyId = table.Column<int>(type: "int", nullable: true),
                PolicyNote = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                PolicyValidUntil = table.Column<DateOnly>(type: "date", nullable: true),
                ResidenceExpiry = table.Column<DateOnly>(type: "date", nullable: true),
                AdminNote = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                Status = table.Column<int>(type: "int", nullable: false),
                RoomCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: true),
                BedNumber = table.Column<int>(type: "int", nullable: true),
                EmergencyName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                EmergencyRelation = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                EmergencyPhone = table.Column<string>(type: "nvarchar(15)", maxLength: 15, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Students", x => x.Id);
                table.CheckConstraint("CK_Students_RoomBed", "([Status] = 2 AND [RoomCode] IS NOT NULL AND [BedNumber] IS NOT NULL) OR ([Status] <> 2 AND [RoomCode] IS NULL AND [BedNumber] IS NULL)");
                table.ForeignKey(
                    name: "FK_Students_FeePolicies_FeePolicyId",
                    column: x => x.FeePolicyId,
                    principalTable: "FeePolicies",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Students_Rooms_RoomCode",
                    column: x => x.RoomCode,
                    principalTable: "Rooms",
                    principalColumn: "Code",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Contracts",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                Code = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                StudentId = table.Column<string>(type: "nvarchar(12)", maxLength: 12, nullable: false),
                RoomCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                BedNumber = table.Column<int>(type: "int", nullable: false),
                Term = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                StartDate = table.Column<DateOnly>(type: "date", nullable: false),
                EndDate = table.Column<DateOnly>(type: "date", nullable: false),
                MonthlyFee = table.Column<int>(type: "int", nullable: false),
                Status = table.Column<int>(type: "int", nullable: false),
                HandoverDate = table.Column<DateOnly>(type: "date", nullable: true),
                EndedDate = table.Column<DateOnly>(type: "date", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Contracts", x => x.Id);
                table.CheckConstraint("CK_Contracts_Dates", "[EndDate] > [StartDate]");
                table.CheckConstraint("CK_Contracts_Fee", "[MonthlyFee] >= 0");
                table.ForeignKey(
                    name: "FK_Contracts_Rooms_RoomCode",
                    column: x => x.RoomCode,
                    principalTable: "Rooms",
                    principalColumn: "Code",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Contracts_Students_StudentId",
                    column: x => x.StudentId,
                    principalTable: "Students",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Invoices",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                Code = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                StudentId = table.Column<string>(type: "nvarchar(12)", maxLength: 12, nullable: false),
                RoomCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                PeriodYear = table.Column<int>(type: "int", nullable: false),
                PeriodMonth = table.Column<int>(type: "int", nullable: false),
                DueDate = table.Column<DateOnly>(type: "date", nullable: false),
                Status = table.Column<int>(type: "int", nullable: false),
                PaymentMethod = table.Column<int>(type: "int", nullable: true),
                TransactionRef = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: true),
                SubmittedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                PaidAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                AdminNote = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Invoices", x => x.Id);
                table.CheckConstraint("CK_Invoices_Month", "[PeriodMonth] BETWEEN 1 AND 12");
                table.ForeignKey(
                    name: "FK_Invoices_Students_StudentId",
                    column: x => x.StudentId,
                    principalTable: "Students",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Notifications",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                Title = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                Category = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                Summary = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                Body = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                StudentId = table.Column<string>(type: "nvarchar(12)", maxLength: 12, nullable: true),
                CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Notifications", x => x.Id);
                table.ForeignKey(
                    name: "FK_Notifications_Students_StudentId",
                    column: x => x.StudentId,
                    principalTable: "Students",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "RepairRequests",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                Code = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                StudentId = table.Column<string>(type: "nvarchar(12)", maxLength: 12, nullable: true),
                RoomCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                Title = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                Description = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                Category = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                Priority = table.Column<int>(type: "int", nullable: false),
                Status = table.Column<int>(type: "int", nullable: false),
                AssignedStaff = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                Schedule = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                CompletedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_RepairRequests", x => x.Id);
                table.ForeignKey(
                    name: "FK_RepairRequests_Rooms_RoomCode",
                    column: x => x.RoomCode,
                    principalTable: "Rooms",
                    principalColumn: "Code",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_RepairRequests_Students_StudentId",
                    column: x => x.StudentId,
                    principalTable: "Students",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "StayApplications",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                Code = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                StudentId = table.Column<string>(type: "nvarchar(12)", maxLength: 12, nullable: false),
                Type = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                RoomCode = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                BedNumber = table.Column<int>(type: "int", nullable: false),
                Term = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                StudentNote = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                AdminNote = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                SubmittedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                ProcessedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                Status = table.Column<int>(type: "int", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_StayApplications", x => x.Id);
                table.ForeignKey(
                    name: "FK_StayApplications_Rooms_RoomCode",
                    column: x => x.RoomCode,
                    principalTable: "Rooms",
                    principalColumn: "Code",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_StayApplications_Students_StudentId",
                    column: x => x.StudentId,
                    principalTable: "Students",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "UserAccounts",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                UserName = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                DisplayName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                PasswordHash = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: false),
                Role = table.Column<int>(type: "int", nullable: false),
                StudentId = table.Column<string>(type: "nvarchar(12)", maxLength: 12, nullable: true),
                IsActive = table.Column<bool>(type: "bit", nullable: false),
                FailedLoginCount = table.Column<int>(type: "int", nullable: false),
                LockoutEndUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                SecurityStamp = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_UserAccounts", x => x.Id);
                table.ForeignKey(
                    name: "FK_UserAccounts_Students_StudentId",
                    column: x => x.StudentId,
                    principalTable: "Students",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "InvoiceItems",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                InvoiceId = table.Column<int>(type: "int", nullable: false),
                Name = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                Amount = table.Column<int>(type: "int", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_InvoiceItems", x => x.Id);
                table.CheckConstraint("CK_InvoiceItems_Amount", "[Amount] >= 0");
                table.ForeignKey(
                    name: "FK_InvoiceItems_Invoices_InvoiceId",
                    column: x => x.InvoiceId,
                    principalTable: "Invoices",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "RepairUpdates",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                RepairRequestId = table.Column<int>(type: "int", nullable: false),
                At = table.Column<DateTime>(type: "datetime2", nullable: false),
                Author = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                Message = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_RepairUpdates", x => x.Id);
                table.ForeignKey(
                    name: "FK_RepairUpdates_RepairRequests_RepairRequestId",
                    column: x => x.RepairRequestId,
                    principalTable: "RepairRequests",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "ApplicationEvents",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                ApplicationId = table.Column<int>(type: "int", nullable: false),
                At = table.Column<DateTime>(type: "datetime2", nullable: false),
                Title = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                Detail = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ApplicationEvents", x => x.Id);
                table.ForeignKey(
                    name: "FK_ApplicationEvents_StayApplications_ApplicationId",
                    column: x => x.ApplicationId,
                    principalTable: "StayApplications",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_ApplicationEvents_ApplicationId",
            table: "ApplicationEvents",
            column: "ApplicationId");

        migrationBuilder.CreateIndex(
            name: "IX_Contracts_Code",
            table: "Contracts",
            column: "Code",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Contracts_RoomCode",
            table: "Contracts",
            column: "RoomCode");

        migrationBuilder.CreateIndex(
            name: "IX_Contracts_StudentId_Status",
            table: "Contracts",
            columns: new[] { "StudentId", "Status" });

        migrationBuilder.CreateIndex(
            name: "IX_FeePolicies_Name",
            table: "FeePolicies",
            column: "Name",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_InvoiceItems_InvoiceId",
            table: "InvoiceItems",
            column: "InvoiceId");

        migrationBuilder.CreateIndex(
            name: "IX_Invoices_Code",
            table: "Invoices",
            column: "Code",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Invoices_Status",
            table: "Invoices",
            column: "Status");

        migrationBuilder.CreateIndex(
            name: "IX_Invoices_StudentId_PeriodYear_PeriodMonth",
            table: "Invoices",
            columns: new[] { "StudentId", "PeriodYear", "PeriodMonth" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_MeterReadings_RoomCode",
            table: "MeterReadings",
            column: "RoomCode");

        migrationBuilder.CreateIndex(
            name: "IX_Notifications_StudentId_CreatedAt",
            table: "Notifications",
            columns: new[] { "StudentId", "CreatedAt" });

        migrationBuilder.CreateIndex(
            name: "IX_RepairRequests_Code",
            table: "RepairRequests",
            column: "Code",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_RepairRequests_RoomCode",
            table: "RepairRequests",
            column: "RoomCode");

        migrationBuilder.CreateIndex(
            name: "IX_RepairRequests_Status",
            table: "RepairRequests",
            column: "Status");

        migrationBuilder.CreateIndex(
            name: "IX_RepairRequests_StudentId",
            table: "RepairRequests",
            column: "StudentId");

        migrationBuilder.CreateIndex(
            name: "IX_RepairUpdates_RepairRequestId",
            table: "RepairUpdates",
            column: "RepairRequestId");

        migrationBuilder.CreateIndex(
            name: "IX_RoomAmenities_AmenityCode",
            table: "RoomAmenities",
            column: "AmenityCode");

        migrationBuilder.CreateIndex(
            name: "IX_Rooms_Floor",
            table: "Rooms",
            column: "Floor");

        migrationBuilder.CreateIndex(
            name: "IX_StayApplications_Code",
            table: "StayApplications",
            column: "Code",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_StayApplications_StudentId_Status",
            table: "StayApplications",
            columns: new[] { "StudentId", "Status" });

        migrationBuilder.CreateIndex(
            name: "UX_Applications_OpenPerBed",
            table: "StayApplications",
            columns: new[] { "RoomCode", "BedNumber" },
            unique: true,
            filter: "[Status] IN (1, 2)");

        migrationBuilder.CreateIndex(
            name: "UX_Applications_OpenPerStudent",
            table: "StayApplications",
            column: "StudentId",
            unique: true,
            filter: "[Status] IN (1, 2)");

        migrationBuilder.CreateIndex(
            name: "IX_Students_CourseStartYear",
            table: "Students",
            column: "CourseStartYear");

        migrationBuilder.CreateIndex(
            name: "IX_Students_FeePolicyId",
            table: "Students",
            column: "FeePolicyId");

        migrationBuilder.CreateIndex(
            name: "IX_Students_FullName",
            table: "Students",
            column: "FullName");

        migrationBuilder.CreateIndex(
            name: "IX_Students_Nationality",
            table: "Students",
            column: "Nationality");

        migrationBuilder.CreateIndex(
            name: "IX_Students_Status",
            table: "Students",
            column: "Status");

        migrationBuilder.CreateIndex(
            name: "UX_Students_RoomBed",
            table: "Students",
            columns: new[] { "RoomCode", "BedNumber" },
            unique: true,
            filter: "[RoomCode] IS NOT NULL AND [BedNumber] IS NOT NULL");

        migrationBuilder.CreateIndex(
            name: "IX_UserAccounts_StudentId",
            table: "UserAccounts",
            column: "StudentId",
            unique: true,
            filter: "[StudentId] IS NOT NULL");

        migrationBuilder.CreateIndex(
            name: "IX_UserAccounts_UserName",
            table: "UserAccounts",
            column: "UserName",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_UtilityPrices_EffectiveFrom",
            table: "UtilityPrices",
            column: "EffectiveFrom",
            unique: true);
    

        // Thủ tục lưu trữ dùng cho báo cáo ADO.NET: công suất sử dụng giường theo tầng.
        migrationBuilder.Sql(@"
CREATE PROCEDURE dbo.usp_OccupancyByFloor
AS
BEGIN
    SET NOCOUNT ON;
    SELECT r.Floor,
           COUNT(*) AS Rooms,
           SUM(r.BedCount) AS Beds,
           ISNULL(SUM(o.Occupied), 0) AS Occupied,
           SUM(CASE WHEN r.IsUnderMaintenance = 1 THEN 0 ELSE r.BedCount - ISNULL(o.Occupied, 0) END) AS FreeBeds
      FROM dbo.Rooms r
      OUTER APPLY (SELECT COUNT(*) AS Occupied FROM dbo.Students s WHERE s.RoomCode = r.Code AND s.Status = 2) o
     GROUP BY r.Floor
     ORDER BY r.Floor;
END");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("DROP PROCEDURE IF EXISTS dbo.usp_OccupancyByFloor");

        migrationBuilder.DropTable(
            name: "ApplicationEvents");

        migrationBuilder.DropTable(
            name: "AuditLogs");

        migrationBuilder.DropTable(
            name: "Contracts");

        migrationBuilder.DropTable(
            name: "DormRules");

        migrationBuilder.DropTable(
            name: "InvoiceItems");

        migrationBuilder.DropTable(
            name: "MeterReadings");

        migrationBuilder.DropTable(
            name: "Notifications");

        migrationBuilder.DropTable(
            name: "RepairUpdates");

        migrationBuilder.DropTable(
            name: "RoomAmenities");

        migrationBuilder.DropTable(
            name: "UserAccounts");

        migrationBuilder.DropTable(
            name: "UtilityPrices");

        migrationBuilder.DropTable(
            name: "StayApplications");

        migrationBuilder.DropTable(
            name: "Invoices");

        migrationBuilder.DropTable(
            name: "RepairRequests");

        migrationBuilder.DropTable(
            name: "Amenities");

        migrationBuilder.DropTable(
            name: "Students");

        migrationBuilder.DropTable(
            name: "FeePolicies");

        migrationBuilder.DropTable(
            name: "Rooms");
    }
}
