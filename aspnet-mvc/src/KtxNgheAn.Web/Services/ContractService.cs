using KtxNgheAn.Web.Data;
using KtxNgheAn.Web.Infrastructure;
using KtxNgheAn.Web.Models.Entities;
using Microsoft.EntityFrameworkCore;

namespace KtxNgheAn.Web.Services;

/// <summary>Ghi nhật ký thao tác của Ban quản lý (lưu cùng lần SaveChanges của nghiệp vụ).</summary>
public class AuditService(KtxDbContext db, IClock clock)
{
    public void Add(string userName, string action, string detail) =>
        db.AuditLogs.Add(new AuditLog
        {
            AtUtc = clock.UtcNow,
            UserName = Truncate(userName, 50),
            Action = Truncate(action, 60),
            Detail = Truncate(detail, 500),
        });

    private static string Truncate(string s, int max) => s.Length <= max ? s : s[..max];
}

/// <summary>Hợp đồng lưu trú: bàn giao phòng, gia hạn, kết thúc (trả phòng).</summary>
public class ContractService(KtxDbContext db, RoomService rooms, AuditService audit, IClock clock)
{
    public static readonly ContractStatus[] LiveStatuses = [ContractStatus.AwaitingHandover, ContractStatus.Active, ContractStatus.Extended];

    public async Task<ServiceResult> HandOverAsync(int contractId, DateOnly date, string adminUser, CancellationToken ct = default)
    {
        var c = await db.Contracts.FirstOrDefaultAsync(x => x.Id == contractId, ct);
        if (c is null) return ServiceResult.Fail("Không tìm thấy hợp đồng.");
        if (c.Status != ContractStatus.AwaitingHandover) return ServiceResult.Fail("Hợp đồng này đã được bàn giao hoặc đã kết thúc.");
        if (date < c.StartDate.AddDays(-30) || date > c.EndDate) return ServiceResult.Fail("Ngày bàn giao phải nằm trong thời hạn hợp đồng.");
        c.Status = ContractStatus.Active;
        c.HandoverDate = date;
        audit.Add(adminUser, "Bàn giao phòng", $"{c.Code}: {c.StudentId} nhận {c.RoomCode}/{c.BedNumber} ngày {Format.Date(date)}");
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok($"Đã bàn giao phòng, hợp đồng {c.Code} có hiệu lực.");
    }

    public async Task<ServiceResult> ExtendAsync(int contractId, DateOnly newEndDate, string adminUser, CancellationToken ct = default)
    {
        var c = await db.Contracts.FirstOrDefaultAsync(x => x.Id == contractId, ct);
        if (c is null) return ServiceResult.Fail("Không tìm thấy hợp đồng.");
        if (c.Status is not (ContractStatus.Active or ContractStatus.Extended)) return ServiceResult.Fail("Chỉ gia hạn được hợp đồng đang hiệu lực.");
        if (newEndDate <= c.EndDate) return ServiceResult.Fail("Ngày kết thúc mới phải sau ngày kết thúc hiện tại (" + Format.Date(c.EndDate) + ").");
        if (newEndDate > c.EndDate.AddYears(1)) return ServiceResult.Fail("Mỗi lần gia hạn tối đa 1 năm.");
        var old = c.EndDate;
        c.EndDate = newEndDate;
        c.Status = ContractStatus.Extended;
        audit.Add(adminUser, "Gia hạn hợp đồng", $"{c.Code}: {Format.Date(old)} → {Format.Date(newEndDate)}");
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok($"Đã gia hạn hợp đồng {c.Code} đến {Format.Date(newEndDate)}.");
    }

    /// <summary>Kết thúc hợp đồng và trả giường. Không cho kết thúc khi sinh viên còn hóa đơn chưa đối soát xong.</summary>
    public async Task<ServiceResult> EndAsync(int contractId, DateOnly date, string adminUser, CancellationToken ct = default)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var c = await db.Contracts.Include(x => x.Student).FirstOrDefaultAsync(x => x.Id == contractId, ct);
        if (c is null) return ServiceResult.Fail("Không tìm thấy hợp đồng.");
        if (!LiveStatuses.Contains(c.Status)) return ServiceResult.Fail("Hợp đồng này đã kết thúc.");
        if (date < c.StartDate) return ServiceResult.Fail("Ngày trả phòng không được trước ngày bắt đầu hợp đồng.");
        var unpaid = await db.Invoices.CountAsync(i => i.StudentId == c.StudentId && i.Status != InvoiceStatus.Paid, ct);
        if (unpaid > 0) return ServiceResult.Fail($"Sinh viên còn {unpaid} hóa đơn chưa thanh toán hoặc chưa đối soát. Cần thu đủ trước khi trả phòng.");

        c.Status = ContractStatus.Ended;
        c.EndedDate = date;
        var s = c.Student!;
        if (s.RoomCode == c.RoomCode && s.BedNumber == c.BedNumber)
        {
            s.Status = ResidencyStatus.MovedOut;
            s.RoomCode = null;
            s.BedNumber = null;
        }
        db.Notifications.Add(new Notification
        {
            StudentId = s.Id, CreatedAt = clock.Now, Category = "Hợp đồng", Title = "Hợp đồng " + c.Code + " đã kết thúc",
            Summary = $"Đã hoàn tất trả phòng {c.RoomCode} ngày {Format.Date(date)}.",
            Body = $"Hợp đồng {c.Code} kết thúc ngày {Format.Date(date)}. Cảm ơn bạn đã ở ký túc xá.",
        });
        audit.Add(adminUser, "Kết thúc hợp đồng", $"{c.Code}: {s.Id} trả {c.RoomCode}/{c.BedNumber} ngày {Format.Date(date)}");
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return ServiceResult.Ok($"Đã kết thúc hợp đồng {c.Code}, giường {c.BedNumber} phòng {c.RoomCode} đã trống.");
    }

    /// <summary>
    /// Điều chuyển phòng: kết thúc hợp đồng cũ, tạo hợp đồng mới ở giường mới (đã bàn giao, phí theo phòng mới)
    /// và chuyển sinh viên — tất cả trong một giao dịch Serializable để không ai chiếm giường giữa chừng.
    /// </summary>
    public async Task<ServiceResult> TransferAsync(string studentId, string newRoom, int newBed, DateOnly date, string reason, string adminUser, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(reason)) return ServiceResult.Fail("Vui lòng ghi lý do điều chuyển.");
        await using var tx = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, ct);
        var s = await db.Students.FirstOrDefaultAsync(x => x.Id == studentId, ct);
        if (s is null || s.Status != ResidencyStatus.Living) return ServiceResult.Fail("Chỉ điều chuyển được sinh viên đang ở.");
        newRoom = (newRoom ?? "").Trim().ToUpperInvariant();
        if (s.RoomCode == newRoom && s.BedNumber == newBed) return ServiceResult.Fail("Sinh viên đang ở đúng giường này.");
        var check = await rooms.CheckBedAsync(newRoom, newBed, null, ct);
        if (!check.Succeeded) return ServiceResult.Fail(check.Message);

        var old = await db.Contracts.Where(c => c.StudentId == studentId && LiveStatuses.Contains(c.Status)).OrderByDescending(c => c.StartDate).FirstOrDefaultAsync(ct);
        if (old is not null && date < old.StartDate) return ServiceResult.Fail("Ngày chuyển không được trước ngày bắt đầu hợp đồng hiện tại.");
        var end = old?.EndDate ?? ApplicationService.DefaultEndDate(date);
        if (date >= end) return ServiceResult.Fail("Ngày chuyển phải trước ngày hết hạn hợp đồng (" + Format.Date(end) + ").");
        var fromRoom = s.RoomCode; var fromBed = s.BedNumber;

        if (old is not null)
        {
            old.Status = ContractStatus.Ended;
            old.EndedDate = date;
        }
        // Giải phóng giường cũ trước để chỉ mục duy nhất (phòng, giường) không chặn khi lưu.
        s.RoomCode = null; s.BedNumber = null; s.Status = ResidencyStatus.WaitingForRoom;
        await db.SaveChangesAsync(ct);

        s.RoomCode = newRoom; s.BedNumber = newBed; s.Status = ResidencyStatus.Living;
        var prefix = CodeGenerator.ContractPrefix(date.Month, date.Year);
        var codes = await db.Contracts.Where(c => c.Code.StartsWith(prefix)).Select(c => c.Code).ToListAsync(ct);
        var contract = new Contract
        {
            Code = CodeGenerator.Next(codes, prefix, 3), StudentId = s.Id, RoomCode = newRoom, BedNumber = newBed,
            Term = old?.Term ?? ApplicationService.TermFor(date), StartDate = date, EndDate = end,
            MonthlyFee = check.Room!.MonthlyFee, Status = ContractStatus.Active, HandoverDate = date,
        };
        db.Contracts.Add(contract);
        db.Notifications.Add(new Notification
        {
            StudentId = s.Id, CreatedAt = clock.Now, Category = "Hợp đồng", Title = $"Điều chuyển sang phòng {newRoom}",
            Summary = $"Bạn được chuyển từ {fromRoom}/{fromBed} sang giường {newBed} phòng {newRoom} từ ngày {Format.Date(date)}.",
            Body = $"Lý do: {reason.Trim()}. Hợp đồng mới {contract.Code}, phí {Format.Money(contract.MonthlyFee)}/tháng.",
        });
        audit.Add(adminUser, "Điều chuyển phòng", $"{s.Id}: {fromRoom}/{fromBed} → {newRoom}/{newBed}, HĐ {contract.Code}. Lý do: {reason.Trim()}");
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return ServiceResult.Ok($"Đã chuyển {s.FullName} sang giường {newBed} phòng {newRoom} (hợp đồng {contract.Code}).");
    }
}
