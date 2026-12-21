using System.Security.Claims;
using KtxNgheAn.Web.Models.Entities;
using Microsoft.AspNetCore.Mvc;

namespace KtxNgheAn.Web.Infrastructure;

public static class AuthClaims
{
    public const string StudentId = "ktx:student";
    public const string SecurityStamp = "ktx:stamp";

    public static ClaimsPrincipal Create(UserAccount a, string scheme)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, a.Id.ToString()),
            new(ClaimTypes.Name, a.UserName),
            new(ClaimTypes.GivenName, a.DisplayName),
            new(ClaimTypes.Role, a.Role.ToString()),
            new(SecurityStamp, a.SecurityStamp),
        };
        if (a.StudentId is not null) claims.Add(new Claim(StudentId, a.StudentId));
        return new ClaimsPrincipal(new ClaimsIdentity(claims, scheme));
    }
}

/// <summary>Lớp cơ sở cho các Controller: thông báo kết quả qua TempData và thông tin người dùng.</summary>
public abstract class AppController : Controller
{
    protected string UserName => User.Identity?.Name ?? "";
    protected string DisplayName => User.FindFirstValue(ClaimTypes.GivenName) ?? UserName;
    protected int AccountId => int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : 0;
    protected string StudentId => User.FindFirstValue(AuthClaims.StudentId) ?? "";

    protected void Notify(ServiceResult r) => Flash(r.Succeeded, r.Message);
    protected void Notify<T>(ServiceResult<T> r) => Flash(r.Succeeded, r.Message);

    protected void Flash(bool ok, string message)
    {
        if (string.IsNullOrEmpty(message)) return;
        TempData[ok ? "Success" : "Error"] = message;
    }
}
