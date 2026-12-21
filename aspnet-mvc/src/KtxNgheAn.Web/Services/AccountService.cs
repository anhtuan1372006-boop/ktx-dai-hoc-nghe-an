using KtxNgheAn.Web.Data;
using KtxNgheAn.Web.Infrastructure;
using KtxNgheAn.Web.Models.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace KtxNgheAn.Web.Services;

/// <summary>Đăng nhập, kích hoạt tài khoản sinh viên, đổi mật khẩu. Mật khẩu băm bằng PBKDF2 (PasswordHasher).</summary>
public class AccountService(KtxDbContext db, IPasswordHasher<UserAccount> hasher, IClock clock)
{
    public const int MaxFailedLogins = 5;
    public static readonly TimeSpan LockoutTime = TimeSpan.FromMinutes(15);
    public const int MinPasswordLength = 8;

    public static string? CheckPasswordStrength(string password)
    {
        if (string.IsNullOrEmpty(password) || password.Length < MinPasswordLength) return $"Mật khẩu phải có ít nhất {MinPasswordLength} ký tự.";
        if (password.Length > 100) return "Mật khẩu tối đa 100 ký tự.";
        if (!password.Any(char.IsLetter) || !password.Any(char.IsDigit)) return "Mật khẩu phải có cả chữ và số.";
        return null;
    }

    public async Task<ServiceResult<UserAccount>> SignInAsync(string userName, string password, CancellationToken ct = default)
    {
        const string generic = "Tên đăng nhập hoặc mật khẩu không đúng.";
        userName = (userName ?? "").Trim();
        var account = await db.UserAccounts.FirstOrDefaultAsync(a => a.UserName == userName, ct);
        if (account is null)
        {
            // Vẫn băm một lần để thời gian phản hồi giống trường hợp có tài khoản.
            hasher.VerifyHashedPassword(new UserAccount(), DummyHash, password ?? "");
            return ServiceResult<UserAccount>.Fail(generic);
        }
        if (!account.IsActive) return ServiceResult<UserAccount>.Fail("Tài khoản đã bị khóa. Vui lòng liên hệ Ban quản lý.");
        if (account.LockoutEndUtc is { } end && end > clock.UtcNow)
        {
            var minutes = Math.Max(1, (int)Math.Ceiling((end - clock.UtcNow).TotalMinutes));
            return ServiceResult<UserAccount>.Fail($"Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau {minutes} phút.");
        }

        var result = hasher.VerifyHashedPassword(account, account.PasswordHash, password ?? "");
        if (result == PasswordVerificationResult.Failed)
        {
            account.FailedLoginCount++;
            if (account.FailedLoginCount >= MaxFailedLogins)
            {
                account.LockoutEndUtc = clock.UtcNow.Add(LockoutTime);
                account.FailedLoginCount = 0;
            }
            await db.SaveChangesAsync(ct);
            return ServiceResult<UserAccount>.Fail(generic);
        }

        if (result == PasswordVerificationResult.SuccessRehashNeeded) account.PasswordHash = hasher.HashPassword(account, password!);
        account.FailedLoginCount = 0;
        account.LockoutEndUtc = null;
        await db.SaveChangesAsync(ct);
        return ServiceResult<UserAccount>.Ok(account);
    }

    /// <summary>Kích hoạt tài khoản: đối chiếu mã SV, ngày sinh và 4 số cuối CCCD với danh sách của trường.</summary>
    public async Task<ServiceResult> ActivateAsync(string studentId, DateOnly dateOfBirth, string idCardLast4, string password, CancellationToken ct = default)
    {
        const string mismatch = "Thông tin không khớp với danh sách sinh viên của trường.";
        studentId = (studentId ?? "").Trim().ToUpperInvariant();
        var student = await db.Students.Include(s => s.Account).FirstOrDefaultAsync(s => s.Id == studentId, ct);
        if (student is null || student.DateOfBirth != dateOfBirth || student.IdCardLast4 != (idCardLast4 ?? "").Trim())
            return ServiceResult.Fail(mismatch);
        if (student.Account is not null) return ServiceResult.Fail("Tài khoản của mã sinh viên này đã được kích hoạt. Hãy đăng nhập hoặc liên hệ Ban quản lý.");
        if (CheckPasswordStrength(password) is { } weak) return ServiceResult.Fail(weak);

        var account = new UserAccount
        {
            UserName = student.Id, DisplayName = student.FullName, Role = UserRole.Student, StudentId = student.Id,
            CreatedAtUtc = clock.UtcNow, IsActive = true,
        };
        account.PasswordHash = hasher.HashPassword(account, password);
        db.UserAccounts.Add(account);
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            return ServiceResult.Fail("Tài khoản của mã sinh viên này đã được kích hoạt.");
        }
        return ServiceResult.Ok("Kích hoạt thành công. Bạn có thể đăng nhập bằng mã sinh viên và mật khẩu vừa đặt.");
    }

    public async Task<ServiceResult> ChangePasswordAsync(int accountId, string currentPassword, string newPassword, CancellationToken ct = default)
    {
        var account = await db.UserAccounts.FirstOrDefaultAsync(a => a.Id == accountId, ct);
        if (account is null) return ServiceResult.Fail("Không tìm thấy tài khoản.");
        if (hasher.VerifyHashedPassword(account, account.PasswordHash, currentPassword ?? "") == PasswordVerificationResult.Failed)
            return ServiceResult.Fail("Mật khẩu hiện tại không đúng.");
        if (CheckPasswordStrength(newPassword) is { } weak) return ServiceResult.Fail(weak);
        if (newPassword == currentPassword) return ServiceResult.Fail("Mật khẩu mới phải khác mật khẩu hiện tại.");
        account.PasswordHash = hasher.HashPassword(account, newPassword);
        account.SecurityStamp = Guid.NewGuid().ToString("N");
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok("Đã đổi mật khẩu. Các phiên đăng nhập khác đã bị đăng xuất.");
    }

    /// <summary>Ban quản lý mở khóa tài khoản bị khóa do nhập sai, hoặc khóa/mở tài khoản.</summary>
    public async Task<ServiceResult> SetActiveAsync(string studentId, bool active, CancellationToken ct = default)
    {
        var account = await db.UserAccounts.FirstOrDefaultAsync(a => a.StudentId == studentId, ct);
        if (account is null) return ServiceResult.Fail("Sinh viên chưa kích hoạt tài khoản.");
        account.IsActive = active;
        account.FailedLoginCount = 0;
        account.LockoutEndUtc = null;
        account.SecurityStamp = Guid.NewGuid().ToString("N");
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok(active ? "Đã mở khóa tài khoản." : "Đã khóa tài khoản, sinh viên không đăng nhập được nữa.");
    }

    /// <summary>Quên mật khẩu: Ban quản lý xóa tài khoản để sinh viên kích hoạt lại bằng thông tin của trường.</summary>
    public async Task<ServiceResult> ResetStudentAccountAsync(string studentId, CancellationToken ct = default)
    {
        var account = await db.UserAccounts.FirstOrDefaultAsync(a => a.StudentId == studentId, ct);
        if (account is null) return ServiceResult.Fail("Sinh viên chưa kích hoạt tài khoản.");
        db.UserAccounts.Remove(account);
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok("Đã đặt lại tài khoản. Sinh viên kích hoạt lại bằng mã SV, ngày sinh và 4 số cuối CCCD.");
    }

    private static readonly string DummyHash = new PasswordHasher<UserAccount>().HashPassword(new UserAccount(), "placeholder-for-timing-only");
}
