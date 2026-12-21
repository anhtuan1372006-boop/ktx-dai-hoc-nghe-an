using System.Diagnostics;
using KtxNgheAn.Web.Data;
using KtxNgheAn.Web.Infrastructure;
using KtxNgheAn.Web.Models.Entities;
using KtxNgheAn.Web.Models.ViewModels;
using KtxNgheAn.Web.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace KtxNgheAn.Web.Controllers;

public class HomeController(KtxDbContext db, RoomService rooms, IClock clock) : AppController
{
    [HttpGet("/")]
    public async Task<IActionResult> Index(CancellationToken ct)
    {
        var all = await rooms.SearchAsync(new RoomSearch(), ct);
        var today = clock.Today;
        var price = await db.UtilityPrices.AsNoTracking().Where(p => p.EffectiveFrom <= today)
            .OrderByDescending(p => p.EffectiveFrom).FirstOrDefaultAsync(ct);
        var year = StudentPolicy.AcademicYearStart(today);
        var model = new HomeViewModel
        {
            RoomTypes = all.GroupBy(r => r.Room.BedCount).OrderBy(g => g.Key)
                .Select(g => new RoomTypeRow(g.Key, g.Count(), g.Sum(r => r.Free), g.Min(r => r.Room.MonthlyFee))).ToList(),
            Term = $"{year} – {year + 1}",
            ElectricPerKwh = price?.ElectricPerKwh ?? 0,
            WaterPerM3 = price?.WaterPerM3 ?? 0,
            Floors = all.Select(r => r.Room.Floor).Distinct().Count(),
            Rooms = all.Count,
            TotalBeds = all.Where(r => !r.Room.IsUnderMaintenance).Sum(r => r.Room.BedCount),
            FreeBeds = all.Sum(r => r.Free),
            Residents = all.Sum(r => r.Occupied),
            FeaturedRooms = all.Where(r => r.Free > 0).OrderByDescending(r => r.Free).ThenBy(r => r.Room.MonthlyFee).Take(6).ToList(),
            Notifications = await db.Notifications.AsNoTracking().Where(n => n.StudentId == null)
                .OrderByDescending(n => n.CreatedAt).Take(3).ToListAsync(ct),
            Policies = await db.FeePolicies.AsNoTracking().Where(p => p.IsActive)
                .OrderByDescending(p => p.AllocationPriority).Take(3).ToListAsync(ct),
        };
        return View(model);
    }

    /// <summary>Biểu mẫu liên hệ ở trang chủ: lưu lời nhắn vào SQL Server để Ban quản lý phản hồi.</summary>
    [HttpPost("/lien-he"), ValidateAntiForgeryToken, EnableRateLimiting("sensitive")]
    public async Task<IActionResult> Contact(ContactViewModel model, CancellationToken ct)
    {
        if (!ModelState.IsValid)
        {
            TempData["ContactError"] = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage).FirstOrDefault() ?? "Thông tin chưa hợp lệ.";
            return Redirect("/#sec-lien-he");
        }
        db.ContactMessages.Add(new ContactMessage
        {
            Name = model.Name.Trim(), Contact = model.Contact.Trim(), Topic = model.Topic.Trim(), Message = model.Message.Trim(),
            CreatedAt = clock.Now,
        });
        await db.SaveChangesAsync(ct);
        TempData["ContactOk"] = "Đã gửi lời nhắn. Ban quản lý sẽ liên hệ lại với bạn trong giờ hành chính.";
        return Redirect("/#sec-lien-he");
    }

    [HttpGet("/chinh-sach-uu-tien")]
    public async Task<IActionResult> Policies(CancellationToken ct) =>
        View(await db.FeePolicies.AsNoTracking().Where(p => p.IsActive)
            .OrderByDescending(p => p.AllocationPriority).ThenByDescending(p => p.RoomFeeDiscountPercent).ToListAsync(ct));

    [HttpGet("/noi-quy")]
    public async Task<IActionResult> Rules(CancellationToken ct) =>
        View(await db.DormRules.AsNoTracking().OrderBy(r => r.Category).ThenBy(r => r.Level).ThenBy(r => r.Code).ToListAsync(ct));

    [HttpGet("/thong-bao")]
    public async Task<IActionResult> News(int page = 1, CancellationToken ct = default) =>
        View(await db.Notifications.AsNoTracking().Where(n => n.StudentId == null)
            .OrderByDescending(n => n.CreatedAt).ToPagedAsync(page, 10, ct));

    [HttpGet("/thong-bao/{id:int}")]
    public async Task<IActionResult> NewsDetail(int id, CancellationToken ct)
    {
        var n = await db.Notifications.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id && x.StudentId == null, ct);
        return n is null ? NotFound() : View(n);
    }

    // Không giới hạn phương thức: trang lỗi còn được gọi lại (re-execute) từ các yêu cầu POST bị từ chối.
    [Route("/loi/{code:int?}"), IgnoreAntiforgeryToken]
    [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
    public IActionResult Error(int? code)
    {
        var status = code ?? 500;
        var (title, message) = status switch
        {
            404 => ("Không tìm thấy trang", "Đường dẫn không tồn tại hoặc nội dung đã bị gỡ."),
            403 => ("Không có quyền truy cập", "Tài khoản của bạn không được phép xem trang này."),
            400 => ("Yêu cầu không hợp lệ", "Phiên làm việc có thể đã hết hạn. Hãy tải lại trang và thử lại."),
            429 => ("Thao tác quá nhanh", "Bạn đã gửi quá nhiều yêu cầu. Vui lòng đợi một phút rồi thử lại."),
            _ => ("Đã có lỗi xảy ra", "Hệ thống gặp sự cố khi xử lý yêu cầu. Vui lòng thử lại sau ít phút."),
        };
        Response.StatusCode = status;
        return View(new ErrorViewModel
        {
            StatusCode = status, Title = title, Message = message,
            RequestId = status >= 500 ? Activity.Current?.Id ?? HttpContext.TraceIdentifier : null,
        });
    }
}
