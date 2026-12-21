using KtxNgheAn.Web.Infrastructure;
using KtxNgheAn.Web.Models.Entities;
using KtxNgheAn.Web.Models.ViewModels;
using KtxNgheAn.Web.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace KtxNgheAn.Web.Controllers;

[Route("tai-khoan")]
public class AccountController(AccountService accounts, Data.KtxDbContext db) : AppController
{
    [HttpGet("dang-nhap")]
    public IActionResult Login(string? returnUrl)
    {
        if (User.Identity?.IsAuthenticated == true) return RedirectToHome();
        return View(new LoginViewModel { ReturnUrl = returnUrl });
    }

    [HttpPost("dang-nhap"), EnableRateLimiting("sensitive")]
    public async Task<IActionResult> Login(LoginViewModel model, CancellationToken ct)
    {
        if (!ModelState.IsValid) return View(model);
        var result = await accounts.SignInAsync(model.UserName, model.Password, ct);
        if (!result.Succeeded)
        {
            ModelState.AddModelError("", result.Message);
            model.Password = "";
            return View(model);
        }
        var account = result.Value!;
        await HttpContext.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme,
            AuthClaims.Create(account, CookieAuthenticationDefaults.AuthenticationScheme));
        if (!string.IsNullOrEmpty(model.ReturnUrl) && Url.IsLocalUrl(model.ReturnUrl)) return LocalRedirect(model.ReturnUrl);
        return account.Role == UserRole.Admin
            ? RedirectToAction("Index", "Dashboard", new { area = "Admin" })
            : RedirectToAction("Index", "Dashboard", new { area = "Student" });
    }

    [HttpPost("dang-xuat")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        Flash(true, "Bạn đã đăng xuất.");
        return RedirectToAction(nameof(Login));
    }

    [HttpGet("kich-hoat")]
    public IActionResult Activate() => User.Identity?.IsAuthenticated == true ? RedirectToHome() : View(new ActivateViewModel());

    [HttpPost("kich-hoat"), EnableRateLimiting("sensitive")]
    public async Task<IActionResult> Activate(ActivateViewModel model, CancellationToken ct)
    {
        if (!ModelState.IsValid) return View(model);
        var r = await accounts.ActivateAsync(model.StudentId, model.DateOfBirth!.Value, model.IdCardLast4, model.Password, ct);
        if (!r.Succeeded)
        {
            ModelState.AddModelError("", r.Message);
            model.Password = model.ConfirmPassword = "";
            return View(model);
        }
        Flash(true, r.Message);
        return RedirectToAction(nameof(Login));
    }

    [Authorize, HttpGet("doi-mat-khau")]
    public IActionResult ChangePassword() => View(new ChangePasswordViewModel());

    [Authorize, HttpPost("doi-mat-khau"), EnableRateLimiting("sensitive")]
    public async Task<IActionResult> ChangePassword(ChangePasswordViewModel model, CancellationToken ct)
    {
        if (!ModelState.IsValid) return View(model);
        var r = await accounts.ChangePasswordAsync(AccountId, model.CurrentPassword, model.NewPassword, ct);
        if (!r.Succeeded)
        {
            ModelState.AddModelError("", r.Message);
            return View(new ChangePasswordViewModel());
        }
        // Đăng nhập lại phiên hiện tại với dấu bảo mật mới; các phiên khác bị đăng xuất.
        var account = await db.UserAccounts.AsNoTracking().FirstAsync(a => a.Id == AccountId, ct);
        await HttpContext.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme,
            AuthClaims.Create(account, CookieAuthenticationDefaults.AuthenticationScheme));
        Flash(true, r.Message);
        return RedirectToHome();
    }

    [HttpGet("khong-co-quyen")]
    public IActionResult AccessDenied()
    {
        Response.StatusCode = StatusCodes.Status403Forbidden;
        return View("~/Views/Home/Error.cshtml", new ErrorViewModel
        {
            StatusCode = 403, Title = "Không có quyền truy cập", Message = "Tài khoản của bạn không được phép xem trang này.",
        });
    }

    private IActionResult RedirectToHome() => User.IsInRole(nameof(UserRole.Admin))
        ? RedirectToAction("Index", "Dashboard", new { area = "Admin" })
        : User.IsInRole(nameof(UserRole.Student))
            ? RedirectToAction("Index", "Dashboard", new { area = "Student" })
            : RedirectToAction("Index", "Home");
}
