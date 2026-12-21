using System.Globalization;
using System.Text.Encodings.Web;
using System.Text.Unicode;
using System.Security.Claims;
using System.Threading.RateLimiting;
using KtxNgheAn.Web.Data;
using KtxNgheAn.Web.Data.Reports;
using KtxNgheAn.Web.Data.Seed;
using KtxNgheAn.Web.Infrastructure;
using KtxNgheAn.Web.Models.Entities;
using KtxNgheAn.Web.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Localization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<KtxDbContext>(o =>
    o.UseSqlServer(builder.Configuration.GetConnectionString("KtxDb")));

builder.Services.AddSingleton<IClock, VietnamClock>();
builder.Services.AddSingleton<IPasswordHasher<UserAccount>, PasswordHasher<UserAccount>>();
builder.Services.AddScoped<AuditService>();
builder.Services.AddScoped<RoomService>();
builder.Services.AddScoped<ApplicationService>();
builder.Services.AddScoped<ContractService>();
builder.Services.AddScoped<BillingService>();
builder.Services.AddScoped<PaymentService>();
builder.Services.AddScoped<RepairService>();
builder.Services.AddScoped<AccountService>();
builder.Services.AddScoped<StudentService>();
builder.Services.AddScoped<FeePolicyService>();
builder.Services.AddScoped<NotificationService>();
builder.Services.AddScoped<ReportRepository>();
builder.Services.AddScoped<DbSeeder>();

builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(o =>
    {
        o.LoginPath = "/tai-khoan/dang-nhap";
        o.LogoutPath = "/tai-khoan/dang-xuat";
        o.AccessDeniedPath = "/tai-khoan/khong-co-quyen";
        o.Cookie.Name = "ktx.auth";
        o.Cookie.HttpOnly = true;
        o.Cookie.SameSite = SameSiteMode.Lax;
        o.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
        o.ExpireTimeSpan = TimeSpan.FromHours(8);
        o.SlidingExpiration = true;
        o.Events.OnValidatePrincipal = async ctx =>
        {
            // Đổi mật khẩu hoặc bị khóa tài khoản thì phiên cũ hết hiệu lực ngay.
            var id = ctx.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
            var stamp = ctx.Principal?.FindFirstValue(AuthClaims.SecurityStamp);
            var db = ctx.HttpContext.RequestServices.GetRequiredService<KtxDbContext>();
            var ok = int.TryParse(id, out var accountId) && await db.UserAccounts.AsNoTracking()
                .AnyAsync(a => a.Id == accountId && a.IsActive && a.SecurityStamp == stamp);
            if (!ok)
            {
                ctx.RejectPrincipal();
                await ctx.HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            }
        };
    });
builder.Services.AddAuthorization();

builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("sensitive", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = builder.Configuration.GetValue("RateLimit:PerMinute", 20), Window = TimeSpan.FromMinutes(1) }));
});

// Xuất tiếng Việt nguyên dạng trong HTML (không mã hóa thành &#x...;) – vẫn mã hóa các ký tự nguy hiểm.
builder.Services.AddSingleton(HtmlEncoder.Create(UnicodeRanges.All));

builder.Services.AddControllersWithViews(o =>
{
    // Mọi form POST đều phải có mã chống giả mạo (CSRF).
    o.Filters.Add(new AutoValidateAntiforgeryTokenAttribute());
    o.ModelMetadataDetailsProviders.Add(new EmptyStringMetadataProvider());
    o.ModelBindingMessageProvider.SetValueMustNotBeNullAccessor(_ => "Vui lòng nhập thông tin này.");
    o.ModelBindingMessageProvider.SetAttemptedValueIsInvalidAccessor((v, f) => $"Giá trị \"{v}\" không hợp lệ.");
    o.ModelBindingMessageProvider.SetValueIsInvalidAccessor(v => $"Giá trị \"{v}\" không hợp lệ.");
    o.ModelBindingMessageProvider.SetMissingBindRequiredValueAccessor(f => "Vui lòng nhập thông tin này.");
    o.ModelBindingMessageProvider.SetNonPropertyAttemptedValueIsInvalidAccessor(v => $"Giá trị \"{v}\" không hợp lệ.");
    o.ModelBindingMessageProvider.SetUnknownValueIsInvalidAccessor(f => "Giá trị không hợp lệ.");
    o.ModelBindingMessageProvider.SetValueMustBeANumberAccessor(f => "Vui lòng nhập một số.");
});
builder.Services.AddRouting(o => o.LowercaseUrls = true);
builder.Services.AddAntiforgery(o => o.Cookie.Name = "ktx.af");

var app = builder.Build();

var vi = new CultureInfo("vi-VN");
app.UseRequestLocalization(new RequestLocalizationOptions
{
    DefaultRequestCulture = new RequestCulture(vi),
    SupportedCultures = [vi],
    SupportedUICultures = [vi],
});

if (app.Configuration.GetValue("Database:MigrateOnStartup", true))
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<KtxDbContext>();
    await db.Database.MigrateAsync();
    if (app.Configuration.GetValue("Database:SeedDemoData", true))
        await scope.ServiceProvider.GetRequiredService<DbSeeder>().SeedAsync();
}

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/loi");
    app.UseHsts();
    app.UseHttpsRedirection();
}
app.UseStatusCodePagesWithReExecute("/loi/{0}");

app.Use(async (ctx, next) =>
{
    var h = ctx.Response.Headers;
    h["X-Content-Type-Options"] = "nosniff";
    h["X-Frame-Options"] = "DENY";
    h["Referrer-Policy"] = "strict-origin-when-cross-origin";
    h["Content-Security-Policy"] = "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'self'";
    await next();
});

app.UseStaticFiles();
app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapAreaControllerRoute("admin", "Admin", "quan-ly/{controller=Dashboard}/{action=Index}/{id?}");
app.MapAreaControllerRoute("student", "Student", "sinh-vien/{controller=Dashboard}/{action=Index}/{id?}");
app.MapControllers();

app.Run();

public partial class Program;
