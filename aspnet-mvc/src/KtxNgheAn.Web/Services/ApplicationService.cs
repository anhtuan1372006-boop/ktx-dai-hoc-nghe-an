using KtxNgheAn.Web.Data;
using KtxNgheAn.Web.Infrastructure;
using KtxNgheAn.Web.Models.Entities;
using KtxNgheAn.Web.Models.ViewModels;
using Microsoft.EntityFrameworkCore;

namespace KtxNgheAn.Web.Services;

public sealed class ApproveInput
{
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string Note { get; set; } = "";
}

/// <summary>Nghiệp vụ hồ sơ đăng ký lưu trú: nộp, bổ sung, hủy, duyệt, yêu cầu bổ sung, từ chối.</summary>
public class ApplicationService(KtxDbContext db, RoomService rooms, AuditService audit, IClock clock)
{
    public static string TermFor(DateOnly day)
    {
        var start = day.Month >= 7 ? day.Year : day.Year - 1;
        return $"{start} – {start + 1}";
    }

    /// <summary>Hạn hợp đồng mặc định: hết ngày 30/6 của năm học.</summary>
    public static DateOnly DefaultEndDate(DateOnly start) => new(start.Month >= 7 ? start.Year + 1 : start.Year, 6, 30);

    /// <summary>
    /// Hàng đợi xét duyệt: hồ sơ đang chờ được sắp theo mức ưu tiên của đối tượng (lưu học sinh diện Hiệp định,
    /// con liệt sĩ, hộ nghèo…) rồi mới đến thời điểm nộp; các trạng thái khác sắp theo thời gian mới nhất.
    /// </summary>
    public IQueryable<ApplicationRow> Queue(ApplicationStatus? status, string? keyword)
    {
        var today = clock.Today;
        var q = db.StayApplications.AsNoTracking().AsQueryable();
        if (status is { } st) q = q.Where(a => a.Status == st);
        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var key = keyword.Trim();
            q = q.Where(a => a.Code.Contains(key) || a.StudentId.Contains(key) || a.Student!.FullName.Contains(key) || a.RoomCode == key.ToUpper());
        }
        var ranked = q.Select(a => new
        {
            App = a,
            Priority = a.Student!.FeePolicy != null && a.Student.FeePolicy.IsActive
                       && (a.Student.PolicyValidUntil == null || a.Student.PolicyValidUntil >= today)
                ? a.Student.FeePolicy.AllocationPriority : 0,
        });
        ranked = status is null or ApplicationStatus.Pending or ApplicationStatus.NeedsMoreInfo
            ? ranked.OrderBy(x => x.App.Status == ApplicationStatus.Pending ? 0 : x.App.Status == ApplicationStatus.NeedsMoreInfo ? 1 : 2)
                .ThenByDescending(x => x.Priority).ThenBy(x => x.App.SubmittedAt)
            : ranked.OrderByDescending(x => x.App.SubmittedAt);
        return ranked.Select(x => new ApplicationRow(x.App, x.App.Student!.FullName, x.App.Student.Nationality, x.App.Student.CourseStartYear,
            x.App.Student.FeePolicy != null ? x.App.Student.FeePolicy.Name : null, x.Priority));
    }

    /// <summary>Vị trí của hồ sơ trong hàng đợi chờ duyệt (1 = được xét đầu tiên).</summary>
    public async Task<int> QueuePositionAsync(int applicationId, CancellationToken ct = default)
    {
        var ids = await Queue(ApplicationStatus.Pending, null).Select(r => r.Application.Id).ToListAsync(ct);
        return ids.IndexOf(applicationId) + 1;
    }

    public async Task<ServiceResult<StayApplication>> SubmitAsync(string studentId, string roomCode, int bed, string note, CancellationToken ct = default)
    {
        var student = await db.Students.FirstOrDefaultAsync(s => s.Id == studentId, ct);
        if (student is null) return ServiceResult<StayApplication>.Fail("Không tìm thấy sinh viên.");
        if (student.Status == ResidencyStatus.Living)
            return ServiceResult<StayApplication>.Fail("Bạn đang ở ký túc xá nên không thể đăng ký lưu trú mới.");
        if (await db.StayApplications.AnyAsync(a => a.StudentId == studentId && RoomService.OpenApplicationStatuses.Contains(a.Status), ct))
            return ServiceResult<StayApplication>.Fail("Bạn đã có một hồ sơ đang chờ xử lý.");

        var check = await rooms.CheckBedAsync(roomCode, bed, null, ct);
        if (!check.Succeeded) return ServiceResult<StayApplication>.Fail(check.Message);

        var now = clock.Now;
        var prefix = CodeGenerator.ApplicationPrefix(now.Year);
        var codes = await db.StayApplications.Where(a => a.Code.StartsWith(prefix)).Select(a => a.Code).ToListAsync(ct);
        var app = new StayApplication
        {
            Code = CodeGenerator.Next(codes, prefix, 4),
            StudentId = studentId,
            RoomCode = check.Room!.Code,
            BedNumber = bed,
            Term = TermFor(DateOnly.FromDateTime(now)),
            StudentNote = note.Trim(),
            SubmittedAt = now,
            Status = ApplicationStatus.Pending,
            Events = [new ApplicationEvent { At = now, Title = "Sinh viên nộp hồ sơ", Detail = $"Đăng ký giường {bed} phòng {check.Room.Code}." }],
        };
        db.StayApplications.Add(app);
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            // Hai người cùng gửi một lúc: chỉ mục duy nhất trong SQL Server chặn bản gửi sau.
            db.Entry(app).State = EntityState.Detached;
            return ServiceResult<StayApplication>.Fail("Giường này vừa được người khác đăng ký hoặc bạn đã có hồ sơ đang chờ. Vui lòng tải lại và chọn giường khác.");
        }
        return ServiceResult<StayApplication>.Ok(app, $"Đã gửi hồ sơ {app.Code}. Ban quản lý sẽ xét duyệt và thông báo cho bạn.");
    }

    /// <summary>Sinh viên bổ sung thông tin cho hồ sơ bị yêu cầu bổ sung; hồ sơ quay về chờ duyệt.</summary>
    public async Task<ServiceResult> SupplementAsync(string studentId, int applicationId, string note, CancellationToken ct = default)
    {
        var app = await db.StayApplications.FirstOrDefaultAsync(a => a.Id == applicationId && a.StudentId == studentId, ct);
        if (app is null) return ServiceResult.Fail("Không tìm thấy hồ sơ.");
        if (app.Status != ApplicationStatus.NeedsMoreInfo) return ServiceResult.Fail("Hồ sơ này không ở trạng thái cần bổ sung.");
        if (string.IsNullOrWhiteSpace(note)) return ServiceResult.Fail("Vui lòng nhập nội dung bổ sung.");
        app.StudentNote = note.Trim();
        app.Status = ApplicationStatus.Pending;
        app.Events.Add(new ApplicationEvent { At = clock.Now, Title = "Sinh viên bổ sung hồ sơ", Detail = note.Trim() });
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok("Đã gửi nội dung bổ sung. Hồ sơ được chuyển lại trạng thái chờ duyệt.");
    }

    public async Task<ServiceResult> CancelAsync(string studentId, int applicationId, CancellationToken ct = default)
    {
        var app = await db.StayApplications.FirstOrDefaultAsync(a => a.Id == applicationId && a.StudentId == studentId, ct);
        if (app is null) return ServiceResult.Fail("Không tìm thấy hồ sơ.");
        if (!RoomService.OpenApplicationStatuses.Contains(app.Status)) return ServiceResult.Fail("Chỉ hủy được hồ sơ đang chờ xử lý.");
        app.Status = ApplicationStatus.Cancelled;
        app.ProcessedAt = clock.Now;
        app.Events.Add(new ApplicationEvent { At = clock.Now, Title = "Sinh viên hủy hồ sơ", Detail = "" });
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok("Đã hủy hồ sơ " + app.Code + ".");
    }

    /// <summary>Duyệt hồ sơ: xếp giường cho sinh viên và tạo hợp đồng chờ bàn giao, trong một giao dịch.</summary>
    public async Task<ServiceResult> ApproveAsync(int applicationId, ApproveInput input, string adminUser, CancellationToken ct = default)
    {
        if (input.EndDate <= input.StartDate) return ServiceResult.Fail("Ngày kết thúc phải sau ngày bắt đầu.");

        await using var tx = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, ct);
        var app = await db.StayApplications.Include(a => a.Student).FirstOrDefaultAsync(a => a.Id == applicationId, ct);
        if (app is null) return ServiceResult.Fail("Không tìm thấy hồ sơ.");
        if (app.Status != ApplicationStatus.Pending) return ServiceResult.Fail("Chỉ duyệt được hồ sơ đang chờ duyệt.");
        var student = app.Student!;
        if (student.Status == ResidencyStatus.Living) return ServiceResult.Fail("Sinh viên này đã được xếp phòng.");

        var check = await rooms.CheckBedAsync(app.RoomCode, app.BedNumber, app.Id, ct);
        if (!check.Succeeded) return ServiceResult.Fail(check.Message + " Hãy yêu cầu sinh viên chọn giường khác.");

        var now = clock.Now;
        student.Status = ResidencyStatus.Living;
        student.RoomCode = app.RoomCode;
        student.BedNumber = app.BedNumber;

        var prefix = CodeGenerator.ContractPrefix(input.StartDate.Month, input.StartDate.Year);
        var codes = await db.Contracts.Where(c => c.Code.StartsWith(prefix)).Select(c => c.Code).ToListAsync(ct);
        var contract = new Contract
        {
            Code = CodeGenerator.Next(codes, prefix, 3),
            StudentId = student.Id,
            RoomCode = app.RoomCode,
            BedNumber = app.BedNumber,
            Term = app.Term,
            StartDate = input.StartDate,
            EndDate = input.EndDate,
            MonthlyFee = check.Room!.MonthlyFee,
            Status = ContractStatus.AwaitingHandover,
        };
        db.Contracts.Add(contract);

        app.Status = ApplicationStatus.Approved;
        app.ProcessedAt = now;
        app.AdminNote = input.Note.Trim();
        app.Events.Add(new ApplicationEvent { At = now, Title = "Đã duyệt", Detail = $"Xếp giường {app.BedNumber} phòng {app.RoomCode}, hợp đồng {contract.Code}." });
        db.Notifications.Add(new Notification
        {
            StudentId = student.Id, CreatedAt = now, Category = "Hồ sơ lưu trú", Title = "Hồ sơ " + app.Code + " đã được duyệt",
            Summary = $"Bạn được xếp giường {app.BedNumber} phòng {app.RoomCode}. Vui lòng đến Ban quản lý nhận phòng.",
            Body = $"Hồ sơ {app.Code} đã được duyệt. Bạn được xếp giường {app.BedNumber} phòng {app.RoomCode} từ ngày {Format.Date(input.StartDate)}. Hợp đồng {contract.Code} sẽ có hiệu lực sau khi bàn giao phòng.",
        });
        audit.Add(adminUser, "Duyệt hồ sơ", $"{app.Code}: {student.Id} → {app.RoomCode}/{app.BedNumber}, hợp đồng {contract.Code}");

        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return ServiceResult.Ok($"Đã duyệt hồ sơ {app.Code} và tạo hợp đồng {contract.Code}.");
    }

    public Task<ServiceResult> RequestMoreInfoAsync(int applicationId, string note, string adminUser, CancellationToken ct = default) =>
        DecideAsync(applicationId, ApplicationStatus.NeedsMoreInfo, note, adminUser, "Yêu cầu bổ sung", ct);

    public Task<ServiceResult> RejectAsync(int applicationId, string reason, string adminUser, CancellationToken ct = default) =>
        DecideAsync(applicationId, ApplicationStatus.Rejected, reason, adminUser, "Từ chối", ct);

    private async Task<ServiceResult> DecideAsync(int id, ApplicationStatus status, string note, string adminUser, string title, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(note)) return ServiceResult.Fail("Vui lòng ghi rõ lý do để sinh viên biết.");
        var app = await db.StayApplications.FirstOrDefaultAsync(a => a.Id == id, ct);
        if (app is null) return ServiceResult.Fail("Không tìm thấy hồ sơ.");
        if (app.Status != ApplicationStatus.Pending) return ServiceResult.Fail("Chỉ xử lý được hồ sơ đang chờ duyệt.");
        var now = clock.Now;
        app.Status = status;
        app.AdminNote = note.Trim();
        app.ProcessedAt = now;
        app.Events.Add(new ApplicationEvent { At = now, Title = title, Detail = note.Trim() });
        db.Notifications.Add(new Notification
        {
            StudentId = app.StudentId, CreatedAt = now, Category = "Hồ sơ lưu trú",
            Title = $"Hồ sơ {app.Code}: {status.Label()}", Summary = note.Trim(), Body = note.Trim(),
        });
        audit.Add(adminUser, title + " hồ sơ", $"{app.Code}: {note.Trim()}");
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok($"Đã cập nhật hồ sơ {app.Code}: {status.Label()}.");
    }
}
