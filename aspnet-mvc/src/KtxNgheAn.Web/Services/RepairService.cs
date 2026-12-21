using KtxNgheAn.Web.Data;
using KtxNgheAn.Web.Infrastructure;
using KtxNgheAn.Web.Models.Entities;
using Microsoft.EntityFrameworkCore;

namespace KtxNgheAn.Web.Services;

/// <summary>Yêu cầu sửa chữa: Mới → Đã phân công → Đang xử lý → Hoàn tất.</summary>
public class RepairService(KtxDbContext db, AuditService audit, IClock clock)
{
    public static readonly string[] Categories = ["Điện", "Nước", "Thiết bị điện", "Đồ dùng phòng", "Cửa, khóa", "Internet", "Khác"];

    public async Task<ServiceResult<RepairRequest>> CreateAsync(string studentId, string title, string category, RepairPriority priority, string description, CancellationToken ct = default)
    {
        var student = await db.Students.AsNoTracking().FirstOrDefaultAsync(s => s.Id == studentId, ct);
        if (student is null || student.Status != ResidencyStatus.Living || student.RoomCode is null)
            return ServiceResult<RepairRequest>.Fail("Chỉ sinh viên đang ở ký túc xá mới gửi được yêu cầu sửa chữa.");
        if (!Categories.Contains(category)) return ServiceResult<RepairRequest>.Fail("Vui lòng chọn loại sự cố.");
        if (!Enum.IsDefined(priority)) return ServiceResult<RepairRequest>.Fail("Mức ưu tiên không hợp lệ.");
        var openCount = await db.RepairRequests.CountAsync(r => r.StudentId == studentId && r.Status != RepairStatus.Completed, ct);
        if (openCount >= 5) return ServiceResult<RepairRequest>.Fail("Bạn đang có 5 yêu cầu chưa hoàn tất. Vui lòng chờ xử lý trước khi gửi thêm.");

        var codes = await db.RepairRequests.Select(r => r.Code).ToListAsync(ct);
        var now = clock.Now;
        var repair = new RepairRequest
        {
            Code = CodeGenerator.Next(codes, CodeGenerator.RepairPrefix, 3),
            StudentId = studentId, RoomCode = student.RoomCode, Title = title.Trim(), Category = category,
            Priority = priority, Description = description.Trim(), Status = RepairStatus.New, CreatedAt = now,
            Updates = [new RepairUpdate { At = now, Author = student.FullName, Message = "Đã gửi yêu cầu: " + description.Trim() }],
        };
        db.RepairRequests.Add(repair);
        await db.SaveChangesAsync(ct);
        return ServiceResult<RepairRequest>.Ok(repair, $"Đã gửi yêu cầu {repair.Code}. Bộ phận kỹ thuật sẽ liên hệ với bạn.");
    }

    public async Task<ServiceResult> AssignAsync(int id, string staff, string schedule, string adminUser, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(staff)) return ServiceResult.Fail("Vui lòng nhập nhân viên được phân công.");
        var r = await db.RepairRequests.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (r is null) return ServiceResult.Fail("Không tìm thấy yêu cầu.");
        if (r.Status is not (RepairStatus.New or RepairStatus.Assigned)) return ServiceResult.Fail("Yêu cầu đang xử lý hoặc đã hoàn tất, không phân công lại được.");
        r.Status = RepairStatus.Assigned;
        r.AssignedStaff = staff.Trim();
        r.Schedule = (schedule ?? "").Trim();
        AddUpdate(r, "Bộ phận quản lý KTX", $"Đã phân công {r.AssignedStaff}" + (r.Schedule.Length > 0 ? $", lịch xử lý: {r.Schedule}." : "."));
        audit.Add(adminUser, "Phân công sửa chữa", $"{r.Code}: {r.AssignedStaff}");
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok($"Đã phân công yêu cầu {r.Code}.");
    }

    public async Task<ServiceResult> StartAsync(int id, string adminUser, CancellationToken ct = default)
    {
        var r = await db.RepairRequests.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (r is null) return ServiceResult.Fail("Không tìm thấy yêu cầu.");
        if (r.Status != RepairStatus.Assigned) return ServiceResult.Fail("Cần phân công nhân viên trước khi bắt đầu xử lý.");
        r.Status = RepairStatus.InProgress;
        AddUpdate(r, r.AssignedStaff, "Kỹ thuật viên bắt đầu xử lý.");
        audit.Add(adminUser, "Bắt đầu sửa chữa", r.Code);
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok($"Yêu cầu {r.Code} chuyển sang đang xử lý.");
    }

    public async Task<ServiceResult> CompleteAsync(int id, string result, string adminUser, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(result)) return ServiceResult.Fail("Vui lòng ghi kết quả xử lý.");
        var r = await db.RepairRequests.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (r is null) return ServiceResult.Fail("Không tìm thấy yêu cầu.");
        if (r.Status != RepairStatus.InProgress) return ServiceResult.Fail("Chỉ hoàn tất được yêu cầu đang xử lý.");
        r.Status = RepairStatus.Completed;
        r.CompletedAt = clock.Now;
        AddUpdate(r, string.IsNullOrEmpty(r.AssignedStaff) ? "Bộ phận kỹ thuật" : r.AssignedStaff, "Hoàn tất: " + result.Trim());
        if (r.StudentId is not null)
        {
            db.Notifications.Add(new Notification
            {
                StudentId = r.StudentId, CreatedAt = clock.Now, Category = "Sửa chữa",
                Title = $"Yêu cầu {r.Code} đã hoàn tất", Summary = result.Trim(), Body = $"{r.Title}: {result.Trim()}",
            });
        }
        audit.Add(adminUser, "Hoàn tất sửa chữa", $"{r.Code}: {result.Trim()}");
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok($"Đã hoàn tất yêu cầu {r.Code}.");
    }

    /// <summary>Trao đổi trên phiếu sửa chữa. Sinh viên chỉ bình luận được phiếu của mình.</summary>
    public async Task<ServiceResult> CommentAsync(int id, string author, string? onlyStudentId, string message, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(message)) return ServiceResult.Fail("Vui lòng nhập nội dung.");
        var r = await db.RepairRequests.FirstOrDefaultAsync(x => x.Id == id && (onlyStudentId == null || x.StudentId == onlyStudentId), ct);
        if (r is null) return ServiceResult.Fail("Không tìm thấy yêu cầu.");
        if (r.Status == RepairStatus.Completed) return ServiceResult.Fail("Yêu cầu đã hoàn tất, không thể trao đổi thêm.");
        AddUpdate(r, author, message.Trim());
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok("Đã gửi trao đổi.");
    }

    private void AddUpdate(RepairRequest r, string author, string message) =>
        db.RepairUpdates.Add(new RepairUpdate
        {
            RepairRequestId = r.Id, At = clock.Now,
            Author = author.Length > 100 ? author[..100] : author,
            Message = message.Length > 1000 ? message[..1000] : message,
        });
}
