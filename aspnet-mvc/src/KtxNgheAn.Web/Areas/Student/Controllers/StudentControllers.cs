using KtxNgheAn.Web.Data;
using KtxNgheAn.Web.Infrastructure;
using KtxNgheAn.Web.Models.Entities;
using KtxNgheAn.Web.Models.ViewModels;
using KtxNgheAn.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

// Không đặt namespace là "...Areas.Student" để tránh trùng tên với lớp thực thể Student.
namespace KtxNgheAn.Web.Areas.StudentPortal.Controllers;

[Area("Student"), Authorize(Roles = nameof(UserRole.Student))]
public abstract class StudentAreaController : AppController;

public class DashboardController(KtxDbContext db, IClock clock) : StudentAreaController
{
    public async Task<IActionResult> Index(CancellationToken ct)
    {
        var s = await db.Students.AsNoTracking().Include(x => x.FeePolicy).Include(x => x.Room)
            .FirstOrDefaultAsync(x => x.Id == StudentId, ct);
        if (s is null) return NotFound();
        var today = clock.Today;
        var model = new StudentDashboardViewModel
        {
            Student = s,
            StudyYear = StudentPolicy.StudyYearLabel(s.CourseStartYear, today),
            ActivePolicy = StudentPolicy.ActivePolicy(s, today),
            Contract = await db.Contracts.AsNoTracking().Where(c => c.StudentId == s.Id && ContractService.LiveStatuses.Contains(c.Status))
                .OrderByDescending(c => c.StartDate).FirstOrDefaultAsync(ct),
            OpenApplication = await db.StayApplications.AsNoTracking()
                .Where(a => a.StudentId == s.Id && RoomService.OpenApplicationStatuses.Contains(a.Status)).FirstOrDefaultAsync(ct),
            OpenInvoices = await db.Invoices.AsNoTracking().Include(i => i.Items)
                .Where(i => i.StudentId == s.Id && i.Status != InvoiceStatus.Paid).OrderBy(i => i.DueDate).ToListAsync(ct),
            Roommates = s.RoomCode is null ? [] : await db.Students.AsNoTracking()
                .Where(x => x.RoomCode == s.RoomCode && x.Status == ResidencyStatus.Living && x.Id != s.Id).OrderBy(x => x.BedNumber).ToListAsync(ct),
            Notifications = await db.Notifications.AsNoTracking().Where(n => n.StudentId == null || n.StudentId == s.Id)
                .OrderByDescending(n => n.CreatedAt).Take(5).ToListAsync(ct),
            OpenRepairs = await db.RepairRequests.CountAsync(r => r.StudentId == s.Id && r.Status != RepairStatus.Completed, ct),
        };
        return View(model);
    }
}

public class ApplicationsController(KtxDbContext db, ApplicationService apps, RoomService rooms, IClock clock) : StudentAreaController
{
    public async Task<IActionResult> Index(CancellationToken ct)
    {
        var list = await db.StayApplications.AsNoTracking().Include(a => a.Events)
            .Where(a => a.StudentId == StudentId).OrderByDescending(a => a.SubmittedAt).ToListAsync(ct);
        var open = list.FirstOrDefault(a => a.Status == ApplicationStatus.Pending);
        ViewBag.QueuePosition = open is null ? 0 : await apps.QueuePositionAsync(open.Id, ct);
        return View(list);
    }

    [HttpGet]
    public async Task<IActionResult> Create(string? room, CancellationToken ct)
    {
        var model = new ApplyViewModel { RoomCode = (room ?? "").Trim().ToUpperInvariant() };
        return await ApplyView(model, ct);
    }

    [HttpPost]
    public async Task<IActionResult> Create(ApplyViewModel model, CancellationToken ct)
    {
        if (!ModelState.IsValid) return await ApplyView(model, ct);
        var r = await apps.SubmitAsync(StudentId, model.RoomCode.Trim().ToUpperInvariant(), model.BedNumber, model.Note ?? "", ct);
        if (!r.Succeeded)
        {
            ModelState.AddModelError("", r.Message);
            return await ApplyView(model, ct);
        }
        Notify(r);
        return RedirectToAction(nameof(Index));
    }

    [HttpPost]
    public async Task<IActionResult> Supplement(int id, string note, CancellationToken ct)
    {
        Notify(await apps.SupplementAsync(StudentId, id, note ?? "", ct));
        return RedirectToAction(nameof(Index));
    }

    [HttpPost]
    public async Task<IActionResult> Cancel(int id, CancellationToken ct)
    {
        Notify(await apps.CancelAsync(StudentId, id, ct));
        return RedirectToAction(nameof(Index));
    }

    private async Task<IActionResult> ApplyView(ApplyViewModel model, CancellationToken ct)
    {
        var s = await db.Students.AsNoTracking().Include(x => x.FeePolicy).FirstAsync(x => x.Id == StudentId, ct);
        if (s.Status == ResidencyStatus.Living)
        {
            Flash(false, $"Bạn đang ở giường {s.BedNumber} phòng {s.RoomCode}, không cần đăng ký mới.");
            return RedirectToAction(nameof(Index));
        }
        if (await db.StayApplications.AnyAsync(a => a.StudentId == StudentId && RoomService.OpenApplicationStatuses.Contains(a.Status), ct))
        {
            Flash(false, "Bạn đã có một hồ sơ đang chờ xử lý. Hãy hủy hồ sơ đó nếu muốn đổi phòng.");
            return RedirectToAction(nameof(Index));
        }
        model.Room = string.IsNullOrEmpty(model.RoomCode) ? null : await db.Rooms.AsNoTracking().FirstOrDefaultAsync(r => r.Code == model.RoomCode, ct);
        if (model.Room is null)
        {
            Flash(false, "Hãy chọn một phòng còn giường trống trước khi đăng ký.");
            return RedirectToAction("Index", "Rooms", new { area = "", onlyAvailable = true });
        }
        model.Beds = await rooms.GetBedMapAsync(model.Room.Code, ct);
        model.Policy = StudentPolicy.ActivePolicy(s, clock.Today);
        return View("Create", model);
    }
}

public class InvoicesController(KtxDbContext db, PaymentService payments) : StudentAreaController
{
    public async Task<IActionResult> Index(CancellationToken ct) =>
        View(await db.Invoices.AsNoTracking().Include(i => i.Items).Where(i => i.StudentId == StudentId)
            .OrderByDescending(i => i.PeriodYear).ThenByDescending(i => i.PeriodMonth).ToListAsync(ct));

    public async Task<IActionResult> Details(int id, CancellationToken ct)
    {
        var inv = await db.Invoices.AsNoTracking().Include(i => i.Items).Include(i => i.Student)
            .FirstOrDefaultAsync(i => i.Id == id && i.StudentId == StudentId, ct);
        return inv is null ? NotFound() : View(inv);
    }

    [HttpPost]
    public async Task<IActionResult> Pay(int id, PayViewModel model, CancellationToken ct)
    {
        Notify(await payments.SubmitAsync(StudentId, id, model.Method, model.TransactionRef ?? "", ct));
        return RedirectToAction(nameof(Details), new { id });
    }
}

public class RepairsController(KtxDbContext db, RepairService repairs) : StudentAreaController
{
    public async Task<IActionResult> Index(CancellationToken ct)
    {
        ViewBag.CanCreate = await db.Students.AnyAsync(s => s.Id == StudentId && s.Status == ResidencyStatus.Living, ct);
        return View(await db.RepairRequests.AsNoTracking().Where(r => r.StudentId == StudentId).OrderByDescending(r => r.CreatedAt).ToListAsync(ct));
    }

    [HttpGet]
    public IActionResult Create() => View(new RepairCreateViewModel());

    [HttpPost]
    public async Task<IActionResult> Create(RepairCreateViewModel model, CancellationToken ct)
    {
        if (!ModelState.IsValid) return View(model);
        var r = await repairs.CreateAsync(StudentId, model.Title, model.Category, model.Priority, model.Description, ct);
        if (!r.Succeeded)
        {
            ModelState.AddModelError("", r.Message);
            return View(model);
        }
        Notify(r);
        return RedirectToAction(nameof(Details), new { id = r.Value!.Id });
    }

    public async Task<IActionResult> Details(int id, CancellationToken ct)
    {
        var r = await db.RepairRequests.AsNoTracking().Include(x => x.Updates.OrderBy(u => u.At))
            .FirstOrDefaultAsync(x => x.Id == id && x.StudentId == StudentId, ct);
        return r is null ? NotFound() : View(r);
    }

    [HttpPost]
    public async Task<IActionResult> Comment(int id, string message, CancellationToken ct)
    {
        Notify(await repairs.CommentAsync(id, DisplayName, StudentId, message ?? "", ct));
        return RedirectToAction(nameof(Details), new { id });
    }
}

public class NotificationsController(KtxDbContext db) : StudentAreaController
{
    public async Task<IActionResult> Index(int page = 1, CancellationToken ct = default) =>
        View(await db.Notifications.AsNoTracking().Where(n => n.StudentId == null || n.StudentId == StudentId)
            .OrderByDescending(n => n.CreatedAt).ToPagedAsync(page, 15, ct));
}

public class ProfileController(KtxDbContext db, StudentService students, IClock clock) : StudentAreaController
{
    [HttpGet]
    public async Task<IActionResult> Index(CancellationToken ct)
    {
        var s = await LoadAsync(ct);
        if (s is null) return NotFound();
        return View(new ProfileViewModel
        {
            Email = s.Email, Phone = s.Phone, EmergencyName = s.EmergencyName, EmergencyRelation = s.EmergencyRelation, EmergencyPhone = s.EmergencyPhone,
        });
    }

    [HttpPost]
    public async Task<IActionResult> Index(ProfileViewModel model, CancellationToken ct)
    {
        if (!ModelState.IsValid)
        {
            await LoadAsync(ct);
            return View(model);
        }
        Notify(await students.UpdateProfileAsync(StudentId, model, ct));
        return RedirectToAction(nameof(Index));
    }

    private async Task<Student?> LoadAsync(CancellationToken ct)
    {
        var s = await db.Students.AsNoTracking().Include(x => x.FeePolicy).FirstOrDefaultAsync(x => x.Id == StudentId, ct);
        ViewBag.Student = s;
        ViewBag.StudyYear = s is null ? "" : StudentPolicy.StudyYearLabel(s.CourseStartYear, clock.Today);
        ViewBag.ActivePolicy = s is null ? null : StudentPolicy.ActivePolicy(s, clock.Today);
        return s;
    }
}
