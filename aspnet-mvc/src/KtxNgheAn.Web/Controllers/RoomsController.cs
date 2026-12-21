using KtxNgheAn.Web.Data;
using KtxNgheAn.Web.Infrastructure;
using KtxNgheAn.Web.Models.Entities;
using KtxNgheAn.Web.Models.ViewModels;
using KtxNgheAn.Web.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KtxNgheAn.Web.Controllers;

[Route("phong")]
public class RoomsController(KtxDbContext db, RoomService rooms) : AppController
{
    [HttpGet("")]
    public async Task<IActionResult> Index([FromQuery] RoomSearch search, CancellationToken ct)
    {
        var model = new RoomIndexViewModel
        {
            Search = search,
            Rooms = await rooms.SearchAsync(search, ct),
            Amenities = await db.Amenities.AsNoTracking().OrderBy(a => a.Name).ToListAsync(ct),
            Floors = await db.Rooms.Select(r => r.Floor).Distinct().OrderBy(f => f).ToListAsync(ct),
            BedSizes = await db.Rooms.Select(r => r.BedCount).Distinct().OrderBy(b => b).ToListAsync(ct),
        };
        return View(model);
    }

    [HttpGet("{code}")]
    public async Task<IActionResult> Details(string code, CancellationToken ct)
    {
        code = (code ?? "").Trim().ToUpperInvariant();
        var room = await db.Rooms.AsNoTracking().Include(r => r.Amenities).ThenInclude(a => a.Amenity).FirstOrDefaultAsync(r => r.Code == code, ct);
        if (room is null) return NotFound();

        bool canApply = false;
        string? note = null;
        if (User.IsInRole(nameof(UserRole.Student)))
        {
            var s = await db.Students.AsNoTracking().FirstOrDefaultAsync(x => x.Id == StudentId, ct);
            var hasOpen = await db.StayApplications.AnyAsync(a => a.StudentId == StudentId && RoomService.OpenApplicationStatuses.Contains(a.Status), ct);
            if (s is null) note = "Không tìm thấy hồ sơ sinh viên.";
            else if (s.Status == ResidencyStatus.Living) note = $"Bạn đang ở giường {s.BedNumber} phòng {s.RoomCode}.";
            else if (hasOpen) note = "Bạn đã có một hồ sơ đang chờ xử lý.";
            else if (room.IsUnderMaintenance) note = "Phòng đang bảo trì.";
            else canApply = true;
        }
        else if (!User.Identity!.IsAuthenticated)
        {
            note = "Đăng nhập bằng tài khoản sinh viên để đăng ký giường.";
        }

        return View(new RoomDetailsViewModel
        {
            Room = room,
            Beds = await rooms.GetBedMapAsync(code, ct),
            CanApply = canApply,
            ApplyNote = note,
            ShowResidentNames = User.IsInRole(nameof(UserRole.Admin)),
        });
    }
}
