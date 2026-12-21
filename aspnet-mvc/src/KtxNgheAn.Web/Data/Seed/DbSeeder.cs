using System.Globalization;
using System.Text.Json;
using KtxNgheAn.Web.Models.Entities;
using KtxNgheAn.Web.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace KtxNgheAn.Web.Data.Seed;

/// <summary>Nạp dữ liệu mẫu (84 phòng, ~400 sinh viên, hợp đồng, hóa đơn…) khi cơ sở dữ liệu còn trống.</summary>
public class DbSeeder(KtxDbContext db, IPasswordHasher<UserAccount> hasher, IConfiguration config, ILogger<DbSeeder> log)
{
    private static readonly JsonSerializerOptions Json = new() { PropertyNameCaseInsensitive = true };

    private static readonly Dictionary<string, string> AmenityNames = new()
    {
        ["wifi"] = "Wi-Fi", ["desk"] = "Bàn học", ["balcony"] = "Ban công", ["wardrobe"] = "Tủ quần áo",
        ["fan"] = "Quạt trần", ["ac"] = "Điều hòa", ["wc"] = "Vệ sinh khép kín",
    };

    public static readonly (string Key, FeePolicy Policy)[] Policies =
    [
        ("hiepdinh", new FeePolicy { Name = "Lưu học sinh diện Hiệp định", RoomFeeDiscountPercent = 100, ExemptUtilities = true, AllocationPriority = 10,
            Description = "Lưu học sinh Lào, Campuchia học theo Hiệp định, học bổng Chính phủ Việt Nam: miễn toàn bộ phí lưu trú và điện nước.",
            RequiredEvidence = "Quyết định tiếp nhận lưu học sinh của Bộ GD&ĐT" }),
        ("lietsi", new FeePolicy { Name = "Con liệt sĩ, con thương binh", RoomFeeDiscountPercent = 100, ExemptUtilities = false, AllocationPriority = 9,
            Description = "Con của liệt sĩ, thương binh, người hưởng chính sách như thương binh: miễn tiền phòng.",
            RequiredEvidence = "Giấy chứng nhận do Sở LĐ-TB&XH cấp" }),
        ("mocoi", new FeePolicy { Name = "Mồ côi, khuyết tật", RoomFeeDiscountPercent = 100, ExemptUtilities = false, AllocationPriority = 8,
            Description = "Sinh viên mồ côi cả cha lẫn mẹ hoặc khuyết tật có hoàn cảnh khó khăn: miễn tiền phòng.",
            RequiredEvidence = "Giấy xác nhận của UBND xã/phường" }),
        ("hongheo", new FeePolicy { Name = "Hộ nghèo", RoomFeeDiscountPercent = 50, ExemptUtilities = false, AllocationPriority = 7,
            Description = "Sinh viên thuộc hộ nghèo theo chuẩn hiện hành: giảm 50% tiền phòng.",
            RequiredEvidence = "Giấy chứng nhận hộ nghèo năm hiện tại" }),
        ("dantoc", new FeePolicy { Name = "Dân tộc thiểu số vùng ĐBKK", RoomFeeDiscountPercent = 50, ExemptUtilities = false, AllocationPriority = 6,
            Description = "Sinh viên dân tộc thiểu số có hộ khẩu ở xã đặc biệt khó khăn: giảm 50% tiền phòng.",
            RequiredEvidence = "Giấy khai sinh và xác nhận thường trú" }),
        ("canngheo", new FeePolicy { Name = "Hộ cận nghèo", RoomFeeDiscountPercent = 30, ExemptUtilities = false, AllocationPriority = 5,
            Description = "Sinh viên thuộc hộ cận nghèo: giảm 30% tiền phòng.",
            RequiredEvidence = "Giấy chứng nhận hộ cận nghèo năm hiện tại" }),
    ];

    public async Task SeedAsync(CancellationToken ct = default)
    {
        if (await db.Rooms.AnyAsync(ct)) return;
        var path = Path.Combine(AppContext.BaseDirectory, "Data", "Seed", "seed-data.json");
        await using var stream = File.OpenRead(path);
        var data = await JsonSerializer.DeserializeAsync<SeedData>(stream, Json, ct) ?? throw new InvalidOperationException("Không đọc được dữ liệu mẫu.");

        await using var tx = await db.Database.BeginTransactionAsync(ct);
        db.ChangeTracker.AutoDetectChangesEnabled = false;

        foreach (var (code, name) in AmenityNames) db.Amenities.Add(new Amenity { Code = code, Name = name });
        db.UtilityPrices.Add(new UtilityPrice { EffectiveFrom = new DateOnly(2026, 1, 1), ElectricPerKwh = data.Prices.Electric, WaterPerM3 = data.Prices.Water });
        var policies = Policies.ToDictionary(p => p.Key, p => new FeePolicy
        {
            Name = p.Policy.Name, Description = p.Policy.Description, RoomFeeDiscountPercent = p.Policy.RoomFeeDiscountPercent,
            ExemptUtilities = p.Policy.ExemptUtilities, AllocationPriority = p.Policy.AllocationPriority, RequiredEvidence = p.Policy.RequiredEvidence,
        });
        db.FeePolicies.AddRange(policies.Values);

        foreach (var r in data.Rooms)
        {
            db.Rooms.Add(new Room
            {
                Code = r.Code, Building = "Khu " + r.Building, Floor = r.Floor, BedCount = r.Beds, MonthlyFee = r.Price,
                IsUnderMaintenance = r.Maintenance, ImageName = r.Image,
                Amenities = r.Amenities.Where(AmenityNames.ContainsKey).Distinct().Select(a => new RoomAmenity { RoomCode = r.Code, AmenityCode = a }).ToList(),
            });
        }

        foreach (var s in data.Students)
        {
            var status = s.Status switch { "dang-o" => ResidencyStatus.Living, "da-tra" => ResidencyStatus.MovedOut, _ => ResidencyStatus.WaitingForRoom };
            var living = status == ResidencyStatus.Living && s.Room is not null && s.Bed is not null;
            db.Students.Add(new Student
            {
                Id = s.Id, FullName = s.Name, Email = s.Email, Phone = s.Phone, Faculty = s.Faculty, ClassName = s.ClassName,
                Course = s.Course, CourseStartYear = StudentPolicy.ParseCourseStartYear(s.Course) ?? YearFromStudentId(s.Id),
                Gender = s.Gender switch { "nam" => "Nam", "nu" => "Nữ", _ => "" },
                DateOfBirth = ParseDate(s.DateOfBirth), IdCardLast4 = s.IdCardLast4,
                Status = living ? ResidencyStatus.Living : (status == ResidencyStatus.Living ? ResidencyStatus.WaitingForRoom : status),
                RoomCode = living ? s.Room : null, BedNumber = living ? s.Bed : null,
                Nationality = s.Nationality switch { 2 => Nationality.Laos, 3 => Nationality.Cambodia, 9 => Nationality.Other, _ => Nationality.Vietnam },
                FeePolicy = s.Policy is not null && policies.TryGetValue(s.Policy, out var fp) ? fp : null,
                PolicyNote = s.PolicyNote ?? "",
                ResidenceExpiry = s.Nationality is 2 or 3 ? ResidenceExpiryFor(s.Id) : null,
                EmergencyName = s.EmergencyName, EmergencyRelation = s.EmergencyRelation, EmergencyPhone = s.EmergencyPhone,
            });
        }
        await SaveAsync(ct);

        var livingBeds = data.Students.Where(s => s.Status == "dang-o" && s.Room is not null)
            .ToDictionary(s => s.Id, s => (s.Room!, s.Bed ?? 0));
        // Giường còn trống để hồ sơ đang chờ giữ chỗ (dữ liệu nguyên mẫu có hồ sơ trỏ vào giường đã có người).
        var taken = livingBeds.Values.ToHashSet();
        var freeBeds = data.Rooms.Where(r => !r.Maintenance)
            .SelectMany(r => Enumerable.Range(1, r.Beds).Select(b => (Room: r.Code, Bed: b)))
            .Where(x => !taken.Contains(x)).ToList();
        (string Room, int Bed) TakeBed(string preferredRoom, int preferredBed)
        {
            var pick = freeBeds.Contains((preferredRoom, preferredBed)) ? (preferredRoom, preferredBed)
                : freeBeds.Where(x => x.Room == preferredRoom).DefaultIfEmpty(freeBeds[0]).First();
            freeBeds.Remove(pick);
            return pick;
        }

        var openStudents = new HashSet<string>();
        foreach (var a in data.Applications)
        {
            var status = a.Status switch
            {
                "da-duyet" => ApplicationStatus.Approved, "can-bo-sung" => ApplicationStatus.NeedsMoreInfo,
                "tu-choi" => ApplicationStatus.Rejected, _ => ApplicationStatus.Pending,
            };
            var room = a.Room; var bed = a.Bed ?? 1;
            if (status is ApplicationStatus.Pending or ApplicationStatus.NeedsMoreInfo)
            {
                // Sinh viên đã được xếp phòng thì hồ sơ cũ coi như đã duyệt.
                if (livingBeds.ContainsKey(a.Student)) status = ApplicationStatus.Approved;
                else
                {
                    (room, bed) = TakeBed(room, bed);
                    openStudents.Add(a.Student);
                }
            }
            var submitted = ParseDateTime(a.Date);
            db.StayApplications.Add(new StayApplication
            {
                Code = a.Id, StudentId = a.Student, Type = a.Type, RoomCode = room, BedNumber = bed, Term = a.Term,
                SubmittedAt = submitted, Status = status,
                ProcessedAt = status is ApplicationStatus.Approved or ApplicationStatus.Rejected ? a.History.Select(h => ParseDateTime(h.Date)).DefaultIfEmpty(submitted).Max() : null,
                AdminNote = status == ApplicationStatus.NeedsMoreInfo ? "Vui lòng bổ sung bản sao giấy xác nhận sinh viên." : "",
                Events = a.History.Select(h => new ApplicationEvent { At = ParseDateTime(h.Date), Title = h.Title, Detail = h.Detail }).ToList(),
            });
        }

        // Sinh viên đang chờ xếp phòng mà chưa có hồ sơ: tạo hồ sơ chờ duyệt, nộp rải rác trong tháng 12.
        var next = data.Applications.Select(a => int.TryParse(a.Id[(a.Id.LastIndexOf('-') + 1)..], out var n) ? n : 0).DefaultIfEmpty(0).Max();
        var k = 0;
        foreach (var st in data.Students.Where(x => x.Status == "cho-phan-phong" && !openStudents.Contains(x.Id) && !livingBeds.ContainsKey(x.Id)))
        {
            var (room, bed) = TakeBed(freeBeds[k * 7 % freeBeds.Count].Room, 0);
            var at = new DateTime(2026, 12, 1, 8, 15, 0).AddHours(k * 29);
            db.StayApplications.Add(new StayApplication
            {
                Code = $"HS2026-{++next:0000}", StudentId = st.Id, RoomCode = room, BedNumber = bed, Term = "2026 – 2027",
                SubmittedAt = at, Status = ApplicationStatus.Pending,
                StudentNote = st.Policy is null ? "" : "Em thuộc diện ưu tiên, đã nộp giấy tờ tại văn phòng Ban quản lý.",
                Events = [new ApplicationEvent { At = at, Title = "Sinh viên nộp hồ sơ", Detail = $"Đăng ký giường {bed} phòng {room}." }],
            });
            k++;
        }

        foreach (var c in data.Contracts)
        {
            var status = c.Status switch
            {
                "cho-ban-giao" => ContractStatus.AwaitingHandover, "gia-han" => ContractStatus.Extended,
                "ket-thuc" => ContractStatus.Ended, _ => ContractStatus.Active,
            };
            // Hợp đồng còn hiệu lực nhưng sinh viên không còn ở giường đó: coi như đã kết thúc.
            if (status != ContractStatus.Ended && livingBeds.GetValueOrDefault(c.Student) != (c.Room, c.Bed ?? 0)) status = ContractStatus.Ended;
            var start = c.From is null ? new DateOnly(2026, 9, 1) : ParseDate(c.From);
            var end = c.To is null ? ApplicationService.DefaultEndDate(start) : ParseDate(c.To);
            if (end <= start) end = ApplicationService.DefaultEndDate(start);
            db.Contracts.Add(new Contract
            {
                Code = c.Id, StudentId = c.Student, RoomCode = c.Room, BedNumber = c.Bed ?? 1, Term = c.Term,
                StartDate = start, EndDate = end, MonthlyFee = c.Fee, Status = status,
                HandoverDate = c.HandoverDate is null ? null : ParseDate(c.HandoverDate),
                EndedDate = status == ContractStatus.Ended ? end : null,
            });
        }

        // Hóa đơn mẫu được áp mức miễn giảm của sinh viên (như khi hệ thống tự lập), để số liệu nhất quán.
        var policyOf = data.Students.Where(x => x.Policy is not null && policies.ContainsKey(x.Policy))
            .ToDictionary(x => x.Id, x => policies[x.Policy!]);
        foreach (var i in data.Invoices)
        {
            var parts = i.Period.Split('/');
            var status = i.Status switch { "da-tt" => InvoiceStatus.Paid, "cho-doi-soat" => InvoiceStatus.AwaitingConfirmation, _ => InvoiceStatus.Unpaid };
            var items = i.Items.Select(x => new InvoiceItem { Name = x.Name, Amount = x.Amount }).ToList();
            var note = "";
            if (policyOf.TryGetValue(i.Student, out var fp))
            {
                foreach (var it in items)
                {
                    if (it.Name.StartsWith("Tiền phòng", StringComparison.Ordinal) && fp.RoomFeeDiscountPercent > 0)
                    {
                        it.Amount -= (int)((long)it.Amount * fp.RoomFeeDiscountPercent / 100);
                        it.Name = Clip120($"{it.Name}, giảm {fp.RoomFeeDiscountPercent}% – {fp.Name}");
                    }
                    else if (fp.ExemptUtilities && (it.Name.StartsWith("Tiền điện", StringComparison.Ordinal) || it.Name.StartsWith("Tiền nước", StringComparison.Ordinal)))
                    {
                        it.Amount = 0;
                        it.Name = Clip120($"{it.Name}, miễn – {fp.Name}");
                    }
                }
                if (items.Sum(x => x.Amount) == 0)
                {
                    status = InvoiceStatus.Paid;
                    note = "Miễn phí theo chính sách: " + fp.Name;
                }
            }
            var exempt = note.Length > 0;
            db.Invoices.Add(new Invoice
            {
                Code = i.Id, StudentId = i.Student, RoomCode = i.Room,
                PeriodMonth = int.Parse(parts[0], CultureInfo.InvariantCulture), PeriodYear = int.Parse(parts[1], CultureInfo.InvariantCulture),
                DueDate = ParseDate(i.Due), Status = status,
                PaymentMethod = exempt ? PaymentMethod.Exempt : status == InvoiceStatus.Unpaid ? null : PaymentMethod.BankTransfer,
                TransactionRef = exempt || status == InvoiceStatus.Unpaid ? null : i.Txn,
                PaidAt = exempt ? ParseDate(i.Due).AddDays(-20).ToDateTime(new TimeOnly(8, 0)) : i.PaidAt is null ? null : ParseDateTime(i.PaidAt),
                SubmittedAt = !exempt && status == InvoiceStatus.AwaitingConfirmation ? ParseDate(i.Due).AddDays(-10).ToDateTime(new TimeOnly(9, 0)) : null,
                AdminNote = note,
                Items = items,
            });
        }

        var invoicedRooms = data.Invoices.Select(i => (i.Period, i.Room)).ToHashSet();
        foreach (var m in data.Meters)
        {
            var parts = m.Period.Split('/');
            db.MeterReadings.Add(new MeterReading
            {
                PeriodMonth = int.Parse(parts[0], CultureInfo.InvariantCulture), PeriodYear = int.Parse(parts[1], CultureInfo.InvariantCulture),
                RoomCode = m.Room, ElectricStart = m.ElectricStart ?? 0, ElectricEnd = m.ElectricEnd, WaterStart = m.WaterStart ?? 0, WaterEnd = m.WaterEnd,
                ReadDate = m.Date is null ? null : ParseDate(m.Date),
                IsInvoiced = invoicedRooms.Contains((m.Period, m.Room)),
            });
        }

        foreach (var r in data.Repairs)
        {
            var created = ParseDateTime(r.Date);
            var status = r.Status switch { "phan-cong" => RepairStatus.Assigned, "dang-xu-ly" => RepairStatus.InProgress, "hoan-tat" => RepairStatus.Completed, _ => RepairStatus.New };
            var updates = r.Steps.Select(s => new RepairUpdate { At = ParseDateTime(s.Date), Author = "Bộ phận quản lý KTX", Message = s.Title + (s.Detail.Length > 0 ? ": " + s.Detail : "") }).ToList();
            if (updates.Count == 0) updates.Add(new RepairUpdate { At = created, Author = "Bộ phận quản lý KTX", Message = "Đã tiếp nhận yêu cầu." });
            db.RepairRequests.Add(new RepairRequest
            {
                Code = r.Id, StudentId = r.Student, RoomCode = r.Room, Title = r.Title, Description = r.Description, Category = MapCategory(r.Category),
                Priority = r.Priority switch { "Cao" => RepairPriority.High, "Thấp" => RepairPriority.Low, _ => RepairPriority.Medium },
                Status = status, AssignedStaff = status == RepairStatus.New ? "" : r.Staff, Schedule = r.Schedule, CreatedAt = created,
                CompletedAt = status == RepairStatus.Completed ? created.AddDays(1) : null, Updates = updates,
            });
        }

        foreach (var r in data.Rules)
        {
            db.DormRules.Add(new DormRule
            {
                Code = r.Id, Category = r.Category, Content = r.Name, PenaltyPoints = r.Points, Fine = r.Fine,
                Level = r.Level switch { "nghiem-trong" => RuleLevel.Serious, "canh-cao" => RuleLevel.Warning, _ => RuleLevel.Reminder },
            });
        }

        foreach (var n in data.Notifications)
            db.Notifications.Add(new Notification { Title = n.Title, Category = n.Category, Summary = n.Summary, Body = n.Body, CreatedAt = ParseDate(n.Date).ToDateTime(new TimeOnly(8, 0)) });

        await SaveAsync(ct);
        await SeedAccountsAsync(ct);
        await tx.CommitAsync(ct);
        db.ChangeTracker.AutoDetectChangesEnabled = true;
        log.LogInformation("Đã nạp dữ liệu mẫu: {Rooms} phòng, {Students} sinh viên, {Invoices} hóa đơn.", data.Rooms.Count, data.Students.Count, data.Invoices.Count);
    }

    /// <summary>Tài khoản dùng thử: mật khẩu đọc từ cấu hình Seed (xem README), không ghi cứng trong mã.</summary>
    private async Task SeedAccountsAsync(CancellationToken ct)
    {
        var adminPassword = config["Seed:AdminPassword"];
        var studentPassword = config["Seed:StudentPassword"];
        if (string.IsNullOrEmpty(adminPassword) || string.IsNullOrEmpty(studentPassword))
        {
            log.LogWarning("Chưa cấu hình Seed:AdminPassword / Seed:StudentPassword nên không tạo tài khoản dùng thử.");
            return;
        }
        var admin = new UserAccount { UserName = "admin", DisplayName = "Ban quản lý KTX", Role = UserRole.Admin, CreatedAtUtc = DateTime.UtcNow };
        admin.PasswordHash = hasher.HashPassword(admin, adminPassword);
        db.UserAccounts.Add(admin);
        var demoStudents = config.GetSection("Seed:StudentAccounts").Get<string[]>() ?? ["SV260001"];
        foreach (var id in demoStudents)
        {
            var s = await db.Students.FindAsync([id], ct);
            if (s is null) continue;
            var a = new UserAccount { UserName = s.Id, DisplayName = s.FullName, Role = UserRole.Student, StudentId = s.Id, CreatedAtUtc = DateTime.UtcNow };
            a.PasswordHash = hasher.HashPassword(a, studentPassword);
            db.UserAccounts.Add(a);
        }
        await SaveAsync(ct);
    }

    private async Task SaveAsync(CancellationToken ct)
    {
        db.ChangeTracker.DetectChanges();
        await db.SaveChangesAsync(ct);
    }

    private static string MapCategory(string category) => category switch
    {
        "Thiết bị điện" => "Thiết bị điện",
        var c when c.Contains("nước", StringComparison.OrdinalIgnoreCase) || c.Contains("Vệ sinh", StringComparison.OrdinalIgnoreCase) => "Nước",
        var c when c.Contains("điện", StringComparison.OrdinalIgnoreCase) => "Điện",
        var c when c.Contains("cửa", StringComparison.OrdinalIgnoreCase) || c.Contains("khóa", StringComparison.OrdinalIgnoreCase) => "Cửa, khóa",
        var c when c.Contains("mạng", StringComparison.OrdinalIgnoreCase) || c.Contains("Internet", StringComparison.OrdinalIgnoreCase) => "Internet",
        var c when c.Contains("đồ", StringComparison.OrdinalIgnoreCase) || c.Contains("nội thất", StringComparison.OrdinalIgnoreCase) => "Đồ dùng phòng",
        _ => "Khác",
    };

    /// <summary>Hạn tạm trú mẫu của lưu học sinh: rải từ cuối 12/2026 đến 8/2027 để có trường hợp sắp hết hạn.</summary>
    /// <summary>Mã sinh viên dạng SV + 2 số cuối năm nhập học (SV25xxxx → 2025) khi hồ sơ cũ không ghi khóa học.</summary>
    private static int? YearFromStudentId(string id) =>
        id.Length >= 4 && char.IsDigit(id[2]) && char.IsDigit(id[3]) ? 2000 + (id[2] - '0') * 10 + (id[3] - '0') : null;

    private static string Clip120(string s) => s.Length <= 120 ? s : s[..120];

    private static DateOnly ResidenceExpiryFor(string id)
    {
        var hash = id.Aggregate(17, (h, c) => unchecked(h * 31 + c)) & int.MaxValue;
        return new DateOnly(2026, 12, 25).AddDays(hash % 240);
    }

    private static DateOnly ParseDate(string value) =>
        DateOnly.ParseExact(value.Trim()[..10], "dd/MM/yyyy", CultureInfo.InvariantCulture);

    private static DateTime ParseDateTime(string value)
    {
        value = value.Trim();
        return value.Length > 10
            ? DateTime.ParseExact(value, "dd/MM/yyyy HH:mm", CultureInfo.InvariantCulture)
            : ParseDate(value).ToDateTime(new TimeOnly(8, 0));
    }
}

#pragma warning disable CS8618 // Lớp đọc JSON: giá trị do bộ giải mã gán.
public sealed class SeedData
{
    public SeedPrices Prices { get; set; }
    public List<SeedRoom> Rooms { get; set; } = [];
    public List<SeedStudent> Students { get; set; } = [];
    public List<SeedApplication> Applications { get; set; } = [];
    public List<SeedContract> Contracts { get; set; } = [];
    public List<SeedInvoice> Invoices { get; set; } = [];
    public List<SeedMeter> Meters { get; set; } = [];
    public List<SeedRepair> Repairs { get; set; } = [];
    public List<SeedRule> Rules { get; set; } = [];
    public List<SeedNotification> Notifications { get; set; } = [];
}

public sealed class SeedPrices { public int Electric { get; set; } public int Water { get; set; } }
public sealed class SeedRoom { public string Code { get; set; } public string Building { get; set; } public int Floor { get; set; } public int Beds { get; set; } public int Price { get; set; } public List<string> Amenities { get; set; } = []; public bool Maintenance { get; set; } public string Image { get; set; } }
public sealed class SeedStudent
{
    public string Id { get; set; } public string Name { get; set; } public string Email { get; set; } public string Phone { get; set; }
    public string Faculty { get; set; } public string ClassName { get; set; } public string Course { get; set; } public string Gender { get; set; }
    public string Status { get; set; } public string? Room { get; set; } public int? Bed { get; set; } public string DateOfBirth { get; set; }
    public string IdCardLast4 { get; set; } public string EmergencyName { get; set; } public string EmergencyRelation { get; set; } public string EmergencyPhone { get; set; }
    public int Nationality { get; set; } public string? Policy { get; set; } public string? PolicyNote { get; set; }
}
public sealed class SeedEvent { public string Title { get; set; } public string Date { get; set; } public string Detail { get; set; } = ""; }
public sealed class SeedApplication { public string Id { get; set; } public string Student { get; set; } public string Type { get; set; } public string Room { get; set; } public int? Bed { get; set; } public string Term { get; set; } public string Date { get; set; } public string Status { get; set; } public List<SeedEvent> History { get; set; } = []; }
public sealed class SeedContract { public string Id { get; set; } public string Student { get; set; } public string Room { get; set; } public int? Bed { get; set; } public string Term { get; set; } public string Status { get; set; } public int Fee { get; set; } public string? From { get; set; } public string? To { get; set; } public string? HandoverDate { get; set; } }
public sealed class SeedItem { public string Name { get; set; } public int Amount { get; set; } }
public sealed class SeedInvoice { public string Id { get; set; } public string Student { get; set; } public string Period { get; set; } public string Room { get; set; } public string Due { get; set; } public string Status { get; set; } public List<SeedItem> Items { get; set; } = []; public string? Txn { get; set; } public string? PaidAt { get; set; } }
public sealed class SeedMeter { public string Period { get; set; } public string Room { get; set; } public int? ElectricStart { get; set; } public int? ElectricEnd { get; set; } public int? WaterStart { get; set; } public int? WaterEnd { get; set; } public string? Date { get; set; } }
public sealed class SeedRepair { public string Id { get; set; } public string? Student { get; set; } public string Room { get; set; } public string Title { get; set; } public string Description { get; set; } public string Category { get; set; } public string Priority { get; set; } public string Status { get; set; } public string Date { get; set; } public string Staff { get; set; } = ""; public string Schedule { get; set; } = ""; public List<SeedEvent> Steps { get; set; } = []; }
public sealed class SeedRule { public string Id { get; set; } public string Category { get; set; } public string Name { get; set; } public string Level { get; set; } public int Points { get; set; } public int Fine { get; set; } }
public sealed class SeedNotification { public string Title { get; set; } public string Category { get; set; } public string Summary { get; set; } public string Body { get; set; } public string Date { get; set; } }
#pragma warning restore CS8618
