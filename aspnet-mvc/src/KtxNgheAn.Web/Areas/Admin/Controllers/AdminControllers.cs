using System.Text;
using KtxNgheAn.Web.Data;
using KtxNgheAn.Web.Data.Reports;
using KtxNgheAn.Web.Infrastructure;
using KtxNgheAn.Web.Models.Entities;
using KtxNgheAn.Web.Models.ViewModels;
using KtxNgheAn.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KtxNgheAn.Web.Areas.Admin.Controllers;

[Area("Admin"), Authorize(Roles = nameof(UserRole.Admin))]
public abstract class AdminAreaController : AppController;

public class DashboardController(ReportRepository reports, ApplicationService apps, StudentService students, KtxDbContext db, IClock clock) : AdminAreaController
{
    public async Task<IActionResult> Index(CancellationToken ct)
    {
        var model = new AdminDashboardViewModel
        {
            Stats = await reports.GetDashboardAsync(ct),
            Floors = await reports.GetOccupancyByFloorAsync(ct),
            Queue = await apps.Queue(ApplicationStatus.Pending, null).Take(6).ToListAsync(ct),
            Repairs = await db.RepairRequests.AsNoTracking().Where(r => r.Status != RepairStatus.Completed)
                .OrderByDescending(r => r.Priority).ThenBy(r => r.CreatedAt).Take(5).ToListAsync(ct),
            ExpiringResidence = await students.ExpiringResidenceAsync(30, ct),
            ExpiringPolicies = await students.ExpiringPoliciesAsync(45, ct),
            ByStudyYear = await reports.GetByStudyYearAsync(StudentPolicy.AcademicYearStart(clock.Today), ct),
            ByNationality = await reports.GetByNationalityAsync(ct),
        };
        return View(model);
    }
}

public class StudentsController(StudentService students, AccountService accounts, ContractService contracts, KtxDbContext db, IClock clock) : AdminAreaController
{
    public async Task<IActionResult> Index([FromQuery] StudentFilter filter, CancellationToken ct)
    {
        return View(new StudentIndexViewModel
        {
            Filter = filter,
            Result = await students.SearchAsync(filter, ct),
            Faculties = await db.Students.Where(s => s.Faculty != "").Select(s => s.Faculty).Distinct().OrderBy(f => f).ToListAsync(ct),
            Policies = await db.FeePolicies.AsNoTracking().OrderByDescending(p => p.AllocationPriority).ToListAsync(ct),
            Today = clock.Today,
        });
    }

    /// <summary>Xuất danh sách đang lọc ra CSV (mở được bằng Excel), kèm phân loại quốc tịch, năm học, đối tượng.</summary>
    public async Task<IActionResult> Export([FromQuery] StudentFilter filter, CancellationToken ct)
    {
        var today = clock.Today;
        var rows = await students.Filter(filter).OrderBy(s => s.Id)
            .Select(s => new { s.Id, s.FullName, s.Gender, s.Nationality, s.CourseStartYear, s.Faculty, s.ClassName, s.Status, s.RoomCode, s.BedNumber,
                Policy = s.FeePolicy != null ? s.FeePolicy.Name : "", s.PolicyNote, s.Phone })
            .ToListAsync(ct);
        var sb = new StringBuilder("Mã SV,Họ tên,Giới tính,Quốc tịch,Năm học,Khoa,Lớp,Tình trạng,Phòng,Giường,Đối tượng ưu tiên,Căn cứ,Điện thoại\r\n");
        foreach (var r in rows)
            sb.AppendJoin(',', ReportRepository.Csv(r.Id), ReportRepository.Csv(r.FullName), ReportRepository.Csv(r.Gender), ReportRepository.Csv(r.Nationality.Label()),
                ReportRepository.Csv(StudentPolicy.StudyYearLabel(r.CourseStartYear, today)), ReportRepository.Csv(r.Faculty), ReportRepository.Csv(r.ClassName),
                ReportRepository.Csv(r.Status.Label()), ReportRepository.Csv(r.RoomCode ?? ""), r.BedNumber?.ToString() ?? "", ReportRepository.Csv(r.Policy),
                ReportRepository.Csv(r.PolicyNote), ReportRepository.Csv(r.Phone)).Append("\r\n");
        return File([.. Encoding.UTF8.GetPreamble(), .. Encoding.UTF8.GetBytes(sb.ToString())], "text/csv; charset=utf-8", $"sinh-vien-{today:yyyyMMdd}.csv");
    }

    public async Task<IActionResult> Details(string id, CancellationToken ct)
    {
        var s = await db.Students.AsNoTracking().Include(x => x.FeePolicy).Include(x => x.Account).FirstOrDefaultAsync(x => x.Id == id, ct);
        if (s is null) return NotFound();
        var today = clock.Today;
        return View(new StudentDetailsViewModel
        {
            Student = s,
            StudyYear = StudentPolicy.StudyYearLabel(s.CourseStartYear, today),
            ActivePolicy = StudentPolicy.ActivePolicy(s, today),
            Account = s.Account,
            Applications = await db.StayApplications.AsNoTracking().Where(a => a.StudentId == id).OrderByDescending(a => a.SubmittedAt).ToListAsync(ct),
            Contracts = await db.Contracts.AsNoTracking().Where(c => c.StudentId == id).OrderByDescending(c => c.StartDate).ToListAsync(ct),
            Invoices = await db.Invoices.AsNoTracking().Include(i => i.Items).Where(i => i.StudentId == id)
                .OrderByDescending(i => i.PeriodYear).ThenByDescending(i => i.PeriodMonth).Take(12).ToListAsync(ct),
            Policies = await db.FeePolicies.AsNoTracking().OrderByDescending(p => p.IsActive).ThenByDescending(p => p.AllocationPriority).ToListAsync(ct),
            Form = new StudentPolicyForm
            {
                StudentId = s.Id, Nationality = s.Nationality, ResidenceExpiry = s.ResidenceExpiry, FeePolicyId = s.FeePolicyId,
                PolicyNote = s.PolicyNote, PolicyValidUntil = s.PolicyValidUntil, AdminNote = s.AdminNote,
            },
            Today = today,
        });
    }

    [HttpPost]
    public async Task<IActionResult> Classify(StudentPolicyForm form, CancellationToken ct)
    {
        if (!ModelState.IsValid) Flash(false, string.Join(" ", ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage)));
        else Notify(await students.UpdateClassificationAsync(form, UserName, ct));
        return RedirectToAction(nameof(Details), new { id = form.StudentId });
    }

    [HttpPost]
    public async Task<IActionResult> Transfer(string id, string room, int bed, DateOnly date, string reason, CancellationToken ct)
    {
        Notify(await contracts.TransferAsync(id, room, bed, date, reason ?? "", UserName, ct));
        return RedirectToAction(nameof(Details), new { id });
    }

    [HttpPost]
    public async Task<IActionResult> SetAccount(string id, bool active, CancellationToken ct)
    {
        Notify(await accounts.SetActiveAsync(id, active, ct));
        return RedirectToAction(nameof(Details), new { id });
    }

    [HttpPost]
    public async Task<IActionResult> ResetAccount(string id, CancellationToken ct)
    {
        Notify(await accounts.ResetStudentAccountAsync(id, ct));
        return RedirectToAction(nameof(Details), new { id });
    }
}

public class ApplicationsController(ApplicationService apps, RoomService rooms, KtxDbContext db, IClock clock) : AdminAreaController
{
    public async Task<IActionResult> Index(ApplicationStatus? status, string? q, int page = 1, CancellationToken ct = default)
    {
        status ??= string.IsNullOrEmpty(q) && !Request.Query.ContainsKey("status") ? ApplicationStatus.Pending : null;
        return View(new ApplicationIndexViewModel
        {
            Status = status, Q = q,
            Result = await apps.Queue(status, q).ToPagedAsync(page, 20, ct),
            Counts = await db.StayApplications.GroupBy(a => a.Status).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N, ct),
            Today = clock.Today,
        });
    }

    public async Task<IActionResult> Details(int id, CancellationToken ct)
    {
        var a = await db.StayApplications.AsNoTracking().Include(x => x.Events).Include(x => x.Student!).ThenInclude(s => s.FeePolicy)
            .FirstOrDefaultAsync(x => x.Id == id, ct);
        if (a is null) return NotFound();
        var today = clock.Today;
        var start = today < new DateOnly(today.Year, 9, 1) && today.Month >= 7 ? new DateOnly(today.Year, 9, 1) : today;
        return View(new ApplicationDetailsViewModel
        {
            Application = a,
            ActivePolicy = StudentPolicy.ActivePolicy(a.Student!, today),
            StudyYear = StudentPolicy.StudyYearLabel(a.Student!.CourseStartYear, today),
            Beds = await rooms.GetBedMapAsync(a.RoomCode, ct),
            QueuePosition = a.Status == ApplicationStatus.Pending ? await apps.QueuePositionAsync(a.Id, ct) : 0,
            Approve = new ApproveInput { StartDate = start, EndDate = ApplicationService.DefaultEndDate(start) },
            Today = today,
        });
    }

    [HttpPost]
    public async Task<IActionResult> Approve(int id, ApproveInput input, CancellationToken ct)
    {
        var r = await apps.ApproveAsync(id, input, UserName, ct);
        Notify(r);
        return r.Succeeded ? RedirectToAction(nameof(Index)) : RedirectToAction(nameof(Details), new { id });
    }

    [HttpPost]
    public async Task<IActionResult> RequestInfo(int id, string note, CancellationToken ct)
    {
        Notify(await apps.RequestMoreInfoAsync(id, note ?? "", UserName, ct));
        return RedirectToAction(nameof(Details), new { id });
    }

    [HttpPost]
    public async Task<IActionResult> Reject(int id, string reason, CancellationToken ct)
    {
        Notify(await apps.RejectAsync(id, reason ?? "", UserName, ct));
        return RedirectToAction(nameof(Details), new { id });
    }
}

public class ContractsController(ContractService contracts, KtxDbContext db, IClock clock) : AdminAreaController
{
    public async Task<IActionResult> Index(ContractStatus? status, string? q, bool expiring = false, int page = 1, CancellationToken ct = default)
    {
        var today = clock.Today;
        var query = db.Contracts.AsNoTracking().Include(c => c.Student).AsQueryable();
        if (status is { } st) query = query.Where(c => c.Status == st);
        else query = query.Where(c => ContractService.LiveStatuses.Contains(c.Status));
        if (expiring) query = query.Where(c => ContractService.LiveStatuses.Contains(c.Status) && c.EndDate <= today.AddDays(30));
        if (!string.IsNullOrWhiteSpace(q))
        {
            var key = q.Trim();
            query = query.Where(c => c.Code.Contains(key) || c.StudentId.Contains(key) || c.Student!.FullName.Contains(key) || c.RoomCode == key.ToUpper());
        }
        return View(new ContractIndexViewModel
        {
            Status = status, Q = q, ExpiringOnly = expiring, Today = today,
            Result = await query.OrderBy(c => c.Status == ContractStatus.AwaitingHandover ? 0 : 1).ThenBy(c => c.EndDate).ThenBy(c => c.RoomCode)
                .ToPagedAsync(page, 25, ct),
        });
    }

    [HttpPost]
    public async Task<IActionResult> HandOver(int id, DateOnly date, string? returnUrl, CancellationToken ct)
    {
        Notify(await contracts.HandOverAsync(id, date, UserName, ct));
        return Back(returnUrl);
    }

    [HttpPost]
    public async Task<IActionResult> Extend(int id, DateOnly newEndDate, string? returnUrl, CancellationToken ct)
    {
        Notify(await contracts.ExtendAsync(id, newEndDate, UserName, ct));
        return Back(returnUrl);
    }

    [HttpPost]
    public async Task<IActionResult> End(int id, DateOnly date, string? returnUrl, CancellationToken ct)
    {
        Notify(await contracts.EndAsync(id, date, UserName, ct));
        return Back(returnUrl);
    }

    private IActionResult Back(string? returnUrl) =>
        !string.IsNullOrEmpty(returnUrl) && Url.IsLocalUrl(returnUrl) ? LocalRedirect(returnUrl) : RedirectToAction(nameof(Index));
}

public class RoomsController(RoomService rooms, AuditService audit, KtxDbContext db) : AdminAreaController
{
    public async Task<IActionResult> Index([FromQuery] RoomSearch search, CancellationToken ct)
    {
        return View(new RoomIndexViewModel
        {
            Search = search,
            Rooms = await rooms.SearchAsync(search, ct),
            Amenities = await db.Amenities.AsNoTracking().OrderBy(a => a.Name).ToListAsync(ct),
            Floors = await db.Rooms.Select(r => r.Floor).Distinct().OrderBy(f => f).ToListAsync(ct),
            BedSizes = await db.Rooms.Select(r => r.BedCount).Distinct().OrderBy(b => b).ToListAsync(ct),
        });
    }

    public async Task<IActionResult> Details(string id, CancellationToken ct)
    {
        var room = await db.Rooms.AsNoTracking().Include(r => r.Amenities).FirstOrDefaultAsync(r => r.Code == id, ct);
        if (room is null) return NotFound();
        ViewBag.Beds = await rooms.GetBedMapAsync(id, ct);
        ViewBag.AllAmenities = await db.Amenities.AsNoTracking().OrderBy(a => a.Name).ToListAsync(ct);
        ViewBag.Residents = await db.Students.AsNoTracking().Include(s => s.FeePolicy)
            .Where(s => s.RoomCode == id && s.Status == ResidencyStatus.Living).OrderBy(s => s.BedNumber).ToListAsync(ct);
        return View(new RoomEditForm
        {
            Code = room.Code, MonthlyFee = room.MonthlyFee, IsUnderMaintenance = room.IsUnderMaintenance,
            Amenities = room.Amenities.Select(a => a.AmenityCode).ToList(),
        });
    }

    [HttpPost]
    public async Task<IActionResult> Details(RoomEditForm form, CancellationToken ct)
    {
        if (!ModelState.IsValid) Flash(false, string.Join(" ", ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage)));
        else Notify(await rooms.UpdateAsync(form.Code, form.MonthlyFee, form.IsUnderMaintenance, form.Amenities, audit, UserName, ct));
        return RedirectToAction(nameof(Details), new { id = form.Code });
    }
}

public class BillingController(BillingService billing, KtxDbContext db, IClock clock) : AdminAreaController
{
    public async Task<IActionResult> Index(int? year, int? month, CancellationToken ct)
    {
        var today = clock.Today;
        var (y, m) = (year ?? today.Year, month ?? today.Month);
        if (m is < 1 or > 12 || y is < 2000 or > 2100) return BadRequest();
        var readings = await billing.GetOrCreatePeriodAsync(y, m, ct);
        return View(new MeterPageViewModel
        {
            Year = y, Month = m, Readings = readings,
            Residents = await db.Students.Where(s => s.Status == ResidencyStatus.Living && s.RoomCode != null)
                .GroupBy(s => s.RoomCode!).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N, ct),
            Price = await billing.CurrentPriceAsync(new DateOnly(y, m, 1).AddMonths(1).AddDays(-1), ct),
            DueDate = new DateOnly(y, m, 1).AddMonths(1).AddDays(14),
            InvoicesInPeriod = await db.Invoices.CountAsync(i => i.PeriodYear == y && i.PeriodMonth == m, ct),
        });
    }

    [HttpPost]
    public async Task<IActionResult> Save(int year, int month, List<MeterInput> readings, CancellationToken ct)
    {
        Notify(await billing.SaveReadingsAsync(year, month, readings, UserName, ct));
        return RedirectToAction(nameof(Index), new { year, month });
    }

    [HttpPost]
    public async Task<IActionResult> Generate(int year, int month, DateOnly dueDate, CancellationToken ct)
    {
        var r = await billing.GenerateInvoicesAsync(year, month, dueDate, UserName, ct);
        if (r.Succeeded && r.Value is { } s)
            Flash(true, $"Đã lập {s.InvoicesCreated} hóa đơn cho {s.Rooms} phòng, tổng {Format.Money(s.TotalAmount)}."
                + (s.SkippedExisting > 0 ? $" Bỏ qua {s.SkippedExisting} sinh viên đã có hóa đơn." : "")
                + (s.RoomsMissingReadings > 0 ? $" {s.RoomsMissingReadings} phòng chưa đủ chỉ số nên chưa lập." : ""));
        else Notify(r);
        return RedirectToAction(nameof(Index), new { year, month });
    }

    [HttpPost]
    public async Task<IActionResult> Price(int electric, int water, DateOnly effectiveFrom, CancellationToken ct)
    {
        if (electric is < 0 or > 20_000 || water is < 0 or > 100_000) Flash(false, "Đơn giá không hợp lệ.");
        else if (await db.UtilityPrices.AnyAsync(p => p.EffectiveFrom == effectiveFrom, ct)) Flash(false, "Đã có bảng giá áp dụng từ ngày này.");
        else
        {
            db.UtilityPrices.Add(new UtilityPrice { EffectiveFrom = effectiveFrom, ElectricPerKwh = electric, WaterPerM3 = water });
            await db.SaveChangesAsync(ct);
            Flash(true, $"Đã thêm đơn giá áp dụng từ {Format.Date(effectiveFrom)}: điện {Format.Money(electric)}/kWh, nước {Format.Money(water)}/m³.");
        }
        return RedirectToAction(nameof(Index));
    }
}

public class InvoicesController(PaymentService payments, ReportRepository reports, KtxDbContext db, IClock clock) : AdminAreaController
{
    public async Task<IActionResult> Index(InvoiceStatus? status, string? q, string? period, bool overdue = false, bool exempt = false, int page = 1, CancellationToken ct = default)
    {
        var today = clock.Today;
        var query = db.Invoices.AsNoTracking().Include(i => i.Items).Include(i => i.Student).AsQueryable();
        if (status is { } st) query = query.Where(i => i.Status == st);
        if (overdue) query = query.Where(i => i.Status == InvoiceStatus.Unpaid && i.DueDate < today);
        if (exempt) query = query.Where(i => i.PaymentMethod == PaymentMethod.Exempt);
        if (!string.IsNullOrWhiteSpace(period) && period.Split('/') is [var mm, var yy] && int.TryParse(mm, out var pm) && int.TryParse(yy, out var py))
            query = query.Where(i => i.PeriodMonth == pm && i.PeriodYear == py);
        if (!string.IsNullOrWhiteSpace(q))
        {
            var key = q.Trim();
            query = query.Where(i => i.Code.Contains(key) || i.StudentId.Contains(key) || i.Student!.FullName.Contains(key) || i.RoomCode == key.ToUpper());
        }
        var periods = await db.Invoices.Select(i => new { i.PeriodYear, i.PeriodMonth }).Distinct()
            .OrderByDescending(p => p.PeriodYear).ThenByDescending(p => p.PeriodMonth).ToListAsync(ct);
        return View(new InvoiceIndexViewModel
        {
            Status = status, Q = q, Period = period, OverdueOnly = overdue, ExemptOnly = exempt, Today = today,
            Periods = periods.Select(p => $"{p.PeriodMonth:00}/{p.PeriodYear}").ToList(),
            Result = await query.OrderBy(i => i.Status == InvoiceStatus.AwaitingConfirmation ? 0 : i.Status == InvoiceStatus.Unpaid ? 1 : 2)
                .ThenByDescending(i => i.PeriodYear).ThenByDescending(i => i.PeriodMonth).ThenBy(i => i.RoomCode).ThenBy(i => i.StudentId)
                .ToPagedAsync(page, 25, ct),
        });
    }

    public async Task<IActionResult> Details(int id, CancellationToken ct)
    {
        var inv = await db.Invoices.AsNoTracking().Include(i => i.Items).Include(i => i.Student!).ThenInclude(s => s.FeePolicy)
            .FirstOrDefaultAsync(i => i.Id == id, ct);
        return inv is null ? NotFound() : View(inv);
    }

    [HttpPost]
    public async Task<IActionResult> Confirm(int id, string? returnUrl, CancellationToken ct)
    {
        Notify(await payments.ConfirmAsync(id, UserName, ct));
        return !string.IsNullOrEmpty(returnUrl) && Url.IsLocalUrl(returnUrl) ? LocalRedirect(returnUrl) : RedirectToAction(nameof(Details), new { id });
    }

    [HttpPost]
    public async Task<IActionResult> Reject(int id, string reason, CancellationToken ct)
    {
        Notify(await payments.RejectAsync(id, reason ?? "", UserName, ct));
        return RedirectToAction(nameof(Details), new { id });
    }

    /// <summary>Danh sách công nợ xuất bằng ADO.NET (SqlDataReader) ra CSV.</summary>
    public async Task<IActionResult> ExportUnpaid(CancellationToken ct) =>
        File(await reports.ExportUnpaidCsvAsync(ct), "text/csv; charset=utf-8", $"cong-no-{clock.Today:yyyyMMdd}.csv");
}

public class RepairsController(RepairService repairs, KtxDbContext db) : AdminAreaController
{
    public async Task<IActionResult> Index(RepairStatus? status, int page = 1, CancellationToken ct = default)
    {
        var q = db.RepairRequests.AsNoTracking().Include(r => r.Student).AsQueryable();
        q = status is { } st ? q.Where(r => r.Status == st) : q.Where(r => r.Status != RepairStatus.Completed);
        ViewBag.Status = status;
        ViewBag.Counts = await db.RepairRequests.GroupBy(r => r.Status).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N, ct);
        return View(await q.OrderByDescending(r => r.Priority).ThenBy(r => r.CreatedAt).ToPagedAsync(page, 25, ct));
    }

    public async Task<IActionResult> Details(int id, CancellationToken ct)
    {
        var r = await db.RepairRequests.AsNoTracking().Include(x => x.Student).Include(x => x.Updates.OrderBy(u => u.At)).FirstOrDefaultAsync(x => x.Id == id, ct);
        return r is null ? NotFound() : View(r);
    }

    [HttpPost]
    public async Task<IActionResult> Assign(int id, string staff, string schedule, CancellationToken ct)
    {
        Notify(await repairs.AssignAsync(id, staff ?? "", schedule ?? "", UserName, ct));
        return RedirectToAction(nameof(Details), new { id });
    }

    [HttpPost]
    public async Task<IActionResult> Start(int id, CancellationToken ct)
    {
        Notify(await repairs.StartAsync(id, UserName, ct));
        return RedirectToAction(nameof(Details), new { id });
    }

    [HttpPost]
    public async Task<IActionResult> Complete(int id, string result, CancellationToken ct)
    {
        Notify(await repairs.CompleteAsync(id, result ?? "", UserName, ct));
        return RedirectToAction(nameof(Details), new { id });
    }

    [HttpPost]
    public async Task<IActionResult> Comment(int id, string message, CancellationToken ct)
    {
        Notify(await repairs.CommentAsync(id, "Ban quản lý (" + DisplayName + ")", null, message ?? "", ct));
        return RedirectToAction(nameof(Details), new { id });
    }
}

public class NotificationsController(NotificationService notifications, KtxDbContext db) : AdminAreaController
{
    public async Task<IActionResult> Index(int page = 1, CancellationToken ct = default)
    {
        ViewBag.Policies = await db.FeePolicies.AsNoTracking().Where(p => p.IsActive).OrderBy(p => p.Name).ToListAsync(ct);
        ViewBag.Recent = await db.Notifications.AsNoTracking().Include(n => n.Student)
            .OrderByDescending(n => n.CreatedAt).ThenByDescending(n => n.Id).ToPagedAsync(page, 15, ct);
        return View(new NotificationForm());
    }

    [HttpPost]
    public async Task<IActionResult> Index(NotificationForm form, CancellationToken ct)
    {
        if (!ModelState.IsValid)
        {
            ViewBag.Policies = await db.FeePolicies.AsNoTracking().Where(p => p.IsActive).OrderBy(p => p.Name).ToListAsync(ct);
            ViewBag.Recent = await db.Notifications.AsNoTracking().Include(n => n.Student)
                .OrderByDescending(n => n.CreatedAt).ThenByDescending(n => n.Id).ToPagedAsync(1, 15, ct);
            return View(form);
        }
        Notify(await notifications.SendAsync(form, UserName, ct));
        return RedirectToAction(nameof(Index));
    }
}

public class FeePoliciesController(FeePolicyService policies, KtxDbContext db) : AdminAreaController
{
    public async Task<IActionResult> Index(CancellationToken ct) => View(await policies.ListAsync(ct));

    [HttpGet]
    public IActionResult Create() => View("Edit", new FeePolicyForm());

    [HttpGet]
    public async Task<IActionResult> Edit(int id, CancellationToken ct)
    {
        var p = await db.FeePolicies.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct);
        if (p is null) return NotFound();
        return View(new FeePolicyForm
        {
            Id = p.Id, Name = p.Name, Description = p.Description, RoomFeeDiscountPercent = p.RoomFeeDiscountPercent,
            ExemptUtilities = p.ExemptUtilities, AllocationPriority = p.AllocationPriority, RequiredEvidence = p.RequiredEvidence, IsActive = p.IsActive,
        });
    }

    [HttpPost]
    public async Task<IActionResult> Edit(FeePolicyForm form, CancellationToken ct)
    {
        if (!ModelState.IsValid) return View("Edit", form);
        var r = await policies.SaveAsync(form, UserName, ct);
        if (!r.Succeeded)
        {
            ModelState.AddModelError("", r.Message);
            return View("Edit", form);
        }
        Notify(r);
        return RedirectToAction(nameof(Index));
    }

    [HttpPost]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        Notify(await policies.DeleteAsync(id, UserName, ct));
        return RedirectToAction(nameof(Index));
    }
}

public class ReportsController(ReportRepository reports, KtxDbContext db, IClock clock) : AdminAreaController
{
    public async Task<IActionResult> Index(int? year, CancellationToken ct)
    {
        var years = await db.Invoices.Select(i => i.PeriodYear).Distinct().OrderByDescending(y => y).ToListAsync(ct);
        var y = year ?? (years.Count > 0 ? years[0] : clock.Today.Year);
        return View(new ReportsViewModel
        {
            Year = y, Years = years,
            Revenue = await reports.GetRevenueAsync(y, ct),
            ByNationality = await reports.GetByNationalityAsync(ct),
            ByStudyYear = await reports.GetByStudyYearAsync(StudentPolicy.AcademicYearStart(clock.Today), ct),
            ByPolicy = await reports.GetByPolicyAsync(ct),
            Floors = await reports.GetOccupancyByFloorAsync(ct),
        });
    }
}

public class AuditController(KtxDbContext db) : AdminAreaController
{
    public async Task<IActionResult> Index(string? q, int page = 1, CancellationToken ct = default)
    {
        var query = db.AuditLogs.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(q))
        {
            var key = q.Trim();
            query = query.Where(a => a.Action.Contains(key) || a.Detail.Contains(key) || a.UserName.Contains(key));
        }
        ViewBag.Q = q;
        return View(await query.OrderByDescending(a => a.Id).ToPagedAsync(page, 30, ct));
    }
}

/// <summary>Lời nhắn khách gửi từ biểu mẫu liên hệ ở trang chủ.</summary>
public class ContactsController(KtxDbContext db, AuditService audit) : AdminAreaController
{
    public async Task<IActionResult> Index(bool all = false, int page = 1, CancellationToken ct = default)
    {
        var query = db.ContactMessages.AsNoTracking().AsQueryable();
        if (!all) query = query.Where(m => !m.IsHandled);
        ViewBag.All = all;
        return View(await query.OrderByDescending(m => m.CreatedAt).ThenByDescending(m => m.Id).ToPagedAsync(page, 20, ct));
    }

    [HttpPost]
    public async Task<IActionResult> Handle(int id, CancellationToken ct)
    {
        var m = await db.ContactMessages.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (m is null) return NotFound();
        if (!m.IsHandled)
        {
            m.IsHandled = true;
            audit.Add(UserName, "Xử lý lời nhắn", $"#{m.Id} của {m.Name} ({m.Topic})");
            await db.SaveChangesAsync(ct);
        }
        Flash(true, $"Đã đánh dấu đã phản hồi lời nhắn của {m.Name}.");
        return RedirectToAction(nameof(Index));
    }
}
