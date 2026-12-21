using KtxNgheAn.Web.Data;
using KtxNgheAn.Web.Infrastructure;
using KtxNgheAn.Web.Models.Entities;
using KtxNgheAn.Web.Models.ViewModels;
using Microsoft.EntityFrameworkCore;

namespace KtxNgheAn.Web.Services;

/// <summary>Quản lý hồ sơ sinh viên: tìm kiếm, phân loại (quốc tịch, năm học, đối tượng ưu tiên) và cập nhật miễn giảm.</summary>
public class StudentService(KtxDbContext db, AuditService audit, IClock clock)
{
    public const int PageSize = 25;

    /// <summary>Lọc sinh viên bằng LINQ to Entities; mọi điều kiện được dịch sang SQL và phân trang tại máy chủ.</summary>
    public IQueryable<Student> Filter(StudentFilter f)
    {
        var today = clock.Today;
        var academicYear = StudentPolicy.AcademicYearStart(today);
        var q = db.Students.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(f.Q))
        {
            var key = f.Q.Trim();
            q = q.Where(s => s.Id.Contains(key) || s.FullName.Contains(key) || s.Phone.Contains(key) || s.ClassName.Contains(key)
                || (s.RoomCode != null && s.RoomCode == key.ToUpper()));
        }
        if (f.Nationality is { } n) q = q.Where(s => s.Nationality == n);
        if (f.Status is { } st) q = q.Where(s => s.Status == st);
        if (!string.IsNullOrWhiteSpace(f.Gender)) q = q.Where(s => s.Gender == f.Gender);
        if (!string.IsNullOrWhiteSpace(f.Faculty)) q = q.Where(s => s.Faculty == f.Faculty);

        switch (f.StudyYear)
        {
            case 0: q = q.Where(s => s.CourseStartYear == null); break;
            case 1: q = q.Where(s => s.CourseStartYear >= academicYear); break;
            case >= 5: q = q.Where(s => s.CourseStartYear <= academicYear - 4); break;
            case { } y: q = q.Where(s => s.CourseStartYear == academicYear - y + 1); break;
        }

        switch (f.Policy)
        {
            case -1: q = q.Where(s => s.FeePolicyId != null); break;
            case 0: q = q.Where(s => s.FeePolicyId == null); break;
            case { } id: q = q.Where(s => s.FeePolicyId == id); break;
        }
        return q;
    }

    public async Task<Paged<StudentRow>> SearchAsync(StudentFilter f, CancellationToken ct = default)
    {
        var today = clock.Today;
        return await Filter(f)
            .OrderBy(s => s.Status == ResidencyStatus.MovedOut).ThenBy(s => s.RoomCode).ThenBy(s => s.BedNumber).ThenBy(s => s.Id)
            .Select(s => new StudentRow(
                s.Id, s.FullName, s.Gender, s.Nationality, s.CourseStartYear, s.Faculty, s.Status, s.RoomCode, s.BedNumber,
                s.FeePolicy != null ? s.FeePolicy.Name : null,
                s.FeePolicy != null ? s.FeePolicy.RoomFeeDiscountPercent : 0,
                s.FeePolicy != null && s.FeePolicy.IsActive && (s.PolicyValidUntil == null || s.PolicyValidUntil >= today),
                s.PolicyValidUntil, s.Account != null))
            .ToPagedAsync(f.Page, PageSize, ct);
    }

    public async Task<ServiceResult> UpdateClassificationAsync(StudentPolicyForm form, string adminUser, CancellationToken ct = default)
    {
        var s = await db.Students.Include(x => x.FeePolicy).FirstOrDefaultAsync(x => x.Id == form.StudentId, ct);
        if (s is null) return ServiceResult.Fail("Không tìm thấy sinh viên.");
        if (!Enum.IsDefined(form.Nationality)) return ServiceResult.Fail("Quốc tịch không hợp lệ.");

        FeePolicy? policy = null;
        if (form.FeePolicyId is { } pid)
        {
            policy = await db.FeePolicies.FirstOrDefaultAsync(p => p.Id == pid, ct);
            if (policy is null) return ServiceResult.Fail("Không tìm thấy đối tượng ưu tiên đã chọn.");
            if (!policy.IsActive && s.FeePolicyId != pid) return ServiceResult.Fail($"Đối tượng \"{policy.Name}\" đang tạm ngừng áp dụng.");
            if (string.IsNullOrWhiteSpace(form.PolicyNote))
                return ServiceResult.Fail("Vui lòng ghi căn cứ miễn giảm (số quyết định, giấy tờ đã nộp) để đối chiếu khi kiểm tra.");
            if (form.PolicyValidUntil is { } until && until < clock.Today)
                return ServiceResult.Fail("Ngày hết hạn ưu đãi không được ở trong quá khứ.");
        }
        if (form.Nationality == Nationality.Vietnam) form.ResidenceExpiry = null;

        var before = $"{s.FeePolicy?.Name ?? "không"} / {s.Nationality.Label()}";
        s.Nationality = form.Nationality;
        s.ResidenceExpiry = form.ResidenceExpiry;
        s.FeePolicyId = policy?.Id;
        s.PolicyNote = policy is null ? "" : form.PolicyNote!.Trim();
        s.PolicyValidUntil = policy is null ? null : form.PolicyValidUntil;
        s.AdminNote = (form.AdminNote ?? "").Trim();
        audit.Add(adminUser, "Cập nhật phân loại sinh viên", $"{s.Id}: {before} → {policy?.Name ?? "không"} / {s.Nationality.Label()}");
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok(policy is null
            ? $"Đã cập nhật hồ sơ {s.Id}. Sinh viên không thuộc diện miễn giảm."
            : $"Đã cập nhật hồ sơ {s.Id}: {policy.Name}. Mức ưu đãi áp dụng từ kỳ hóa đơn tiếp theo.");
    }

    public async Task<ServiceResult> UpdateProfileAsync(string studentId, ProfileViewModel m, CancellationToken ct = default)
    {
        var s = await db.Students.FirstOrDefaultAsync(x => x.Id == studentId, ct);
        if (s is null) return ServiceResult.Fail("Không tìm thấy sinh viên.");
        s.Email = m.Email.Trim();
        s.Phone = m.Phone.Trim();
        s.EmergencyName = (m.EmergencyName ?? "").Trim();
        s.EmergencyRelation = (m.EmergencyRelation ?? "").Trim();
        s.EmergencyPhone = (m.EmergencyPhone ?? "").Trim();
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok("Đã lưu thông tin liên hệ.");
    }

    /// <summary>Lưu học sinh có thị thực / tạm trú hết hạn trong 30 ngày tới (hoặc đã quá hạn) mà vẫn đang ở.</summary>
    public Task<List<Student>> ExpiringResidenceAsync(int days = 30, CancellationToken ct = default)
    {
        var limit = clock.Today.AddDays(days);
        return db.Students.AsNoTracking()
            .Where(s => s.Status == ResidencyStatus.Living && s.Nationality != Nationality.Vietnam && s.ResidenceExpiry != null && s.ResidenceExpiry <= limit)
            .OrderBy(s => s.ResidenceExpiry).ToListAsync(ct);
    }

    /// <summary>Sinh viên sắp hết thời hạn hưởng miễn giảm, cần nộp lại giấy tờ.</summary>
    public Task<List<Student>> ExpiringPoliciesAsync(int days = 45, CancellationToken ct = default)
    {
        var today = clock.Today;
        var limit = today.AddDays(days);
        return db.Students.AsNoTracking().Include(s => s.FeePolicy)
            .Where(s => s.FeePolicyId != null && s.PolicyValidUntil != null && s.PolicyValidUntil <= limit && s.Status != ResidencyStatus.MovedOut)
            .OrderBy(s => s.PolicyValidUntil).ToListAsync(ct);
    }
}

/// <summary>Danh mục đối tượng ưu tiên / miễn giảm phí.</summary>
public class FeePolicyService(KtxDbContext db, AuditService audit)
{
    public Task<List<FeePolicyRow>> ListAsync(CancellationToken ct = default) =>
        db.FeePolicies.AsNoTracking()
            .OrderByDescending(p => p.IsActive).ThenByDescending(p => p.AllocationPriority).ThenBy(p => p.Name)
            .Select(p => new FeePolicyRow(p, p.Students.Count, p.Students.Count(s => s.Status == ResidencyStatus.Living)))
            .ToListAsync(ct);

    public async Task<ServiceResult<FeePolicy>> SaveAsync(FeePolicyForm f, string adminUser, CancellationToken ct = default)
    {
        var name = f.Name.Trim();
        if (name.Length == 0) return ServiceResult<FeePolicy>.Fail("Vui lòng nhập tên đối tượng.");
        if (f.RoomFeeDiscountPercent is < 0 or > 100) return ServiceResult<FeePolicy>.Fail("Mức giảm từ 0 đến 100%.");
        if (f.AllocationPriority is < 0 or > 10) return ServiceResult<FeePolicy>.Fail("Mức ưu tiên từ 0 đến 10.");
        if (await db.FeePolicies.AnyAsync(p => p.Name == name && p.Id != f.Id, ct)) return ServiceResult<FeePolicy>.Fail("Đã có đối tượng cùng tên.");

        FeePolicy? p;
        if (f.Id == 0)
        {
            p = new FeePolicy();
            db.FeePolicies.Add(p);
        }
        else
        {
            p = await db.FeePolicies.FirstOrDefaultAsync(x => x.Id == f.Id, ct);
            if (p is null) return ServiceResult<FeePolicy>.Fail("Không tìm thấy đối tượng.");
        }
        p.Name = name;
        p.Description = (f.Description ?? "").Trim();
        p.RoomFeeDiscountPercent = f.RoomFeeDiscountPercent;
        p.ExemptUtilities = f.ExemptUtilities;
        p.AllocationPriority = f.AllocationPriority;
        p.RequiredEvidence = (f.RequiredEvidence ?? "").Trim();
        p.IsActive = f.IsActive;
        audit.Add(adminUser, f.Id == 0 ? "Thêm đối tượng ưu tiên" : "Sửa đối tượng ưu tiên",
            $"{name}: giảm {p.RoomFeeDiscountPercent}%, miễn điện nước: {(p.ExemptUtilities ? "có" : "không")}, ưu tiên {p.AllocationPriority}");
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            return ServiceResult<FeePolicy>.Fail("Đã có đối tượng cùng tên.");
        }
        return ServiceResult<FeePolicy>.Ok(p, f.Id == 0 ? $"Đã thêm đối tượng \"{name}\"." : $"Đã lưu đối tượng \"{name}\".");
    }

    public async Task<ServiceResult> DeleteAsync(int id, string adminUser, CancellationToken ct = default)
    {
        var p = await db.FeePolicies.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (p is null) return ServiceResult.Fail("Không tìm thấy đối tượng.");
        if (await db.Students.AnyAsync(s => s.FeePolicyId == id, ct))
            return ServiceResult.Fail("Đối tượng đang được gán cho sinh viên. Hãy chuyển sang \"tạm ngừng\" thay vì xóa để giữ lịch sử.");
        db.FeePolicies.Remove(p);
        audit.Add(adminUser, "Xóa đối tượng ưu tiên", p.Name);
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok($"Đã xóa đối tượng \"{p.Name}\".");
    }
}

/// <summary>Gửi thông báo tới tất cả, một sinh viên hoặc một nhóm (quốc tịch, năm học, đối tượng ưu tiên).</summary>
public class NotificationService(KtxDbContext db, AuditService audit, IClock clock)
{
    public async Task<ServiceResult<int>> SendAsync(NotificationForm f, string adminUser, CancellationToken ct = default)
    {
        var now = clock.Now;
        Notification Make(string? studentId) => new()
        {
            Title = f.Title.Trim(), Category = f.Category.Trim(), Summary = f.Summary.Trim(), Body = f.Body.Trim(),
            StudentId = studentId, CreatedAt = now,
        };

        List<string> recipients;
        string target;
        switch (f.Audience)
        {
            case "all":
                db.Notifications.Add(Make(null));
                audit.Add(adminUser, "Gửi thông báo", $"Tất cả: {f.Title}");
                await db.SaveChangesAsync(ct);
                return ServiceResult<int>.Ok(1, "Đã đăng thông báo chung cho tất cả sinh viên.");
            case "student":
                var id = (f.StudentId ?? "").Trim().ToUpperInvariant();
                if (!await db.Students.AnyAsync(s => s.Id == id, ct)) return ServiceResult<int>.Fail("Không tìm thấy mã sinh viên " + id + ".");
                recipients = [id];
                target = id;
                break;
            case "nationality" when f.Nationality is { } n:
                recipients = await db.Students.Where(s => s.Status == ResidencyStatus.Living && s.Nationality == n).Select(s => s.Id).ToListAsync(ct);
                target = "Sinh viên " + n.Label();
                break;
            case "studyYear" when f.StudyYear is { } y:
                var start = StudentPolicy.AcademicYearStart(clock.Today) - y + 1;
                recipients = await db.Students.Where(s => s.Status == ResidencyStatus.Living && s.CourseStartYear == start).Select(s => s.Id).ToListAsync(ct);
                target = "Sinh viên năm " + y;
                break;
            case "policy" when f.PolicyId is { } pid:
                recipients = await db.Students.Where(s => s.Status == ResidencyStatus.Living && s.FeePolicyId == pid).Select(s => s.Id).ToListAsync(ct);
                target = "Đối tượng ưu tiên #" + pid;
                break;
            default:
                return ServiceResult<int>.Fail("Vui lòng chọn nhóm nhận thông báo.");
        }
        if (recipients.Count == 0) return ServiceResult<int>.Fail("Không có sinh viên đang ở nào thuộc nhóm đã chọn.");
        db.Notifications.AddRange(recipients.Select(Make));
        audit.Add(adminUser, "Gửi thông báo", $"{target} ({recipients.Count} SV): {f.Title}");
        await db.SaveChangesAsync(ct);
        return ServiceResult<int>.Ok(recipients.Count, $"Đã gửi thông báo tới {recipients.Count} sinh viên.");
    }
}
