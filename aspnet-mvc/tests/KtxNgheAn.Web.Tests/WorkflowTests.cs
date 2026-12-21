using KtxNgheAn.Web.Data;
using KtxNgheAn.Web.Data.Reports;
using KtxNgheAn.Web.Models.Entities;
using KtxNgheAn.Web.Models.ViewModels;
using KtxNgheAn.Web.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace KtxNgheAn.Web.Tests;

/// <summary>
/// Kiểm thử nghiệp vụ trên SQL Server thật: hàng chờ ưu tiên, duyệt – bàn giao, lập hóa đơn có miễn giảm,
/// thanh toán, điều chuyển phòng, phân loại sinh viên và báo cáo ADO.NET.
/// Các test trong cùng collection chạy tuần tự nên dùng chung một cơ sở dữ liệu.
/// </summary>
[Collection(AppCollection.Name)]
public class WorkflowTests(KtxAppFactory app)
{
    private sealed class Ctx(AsyncServiceScope scope) : IAsyncDisposable
    {
        public T Get<T>() where T : notnull => scope.ServiceProvider.GetRequiredService<T>();
        public KtxDbContext Db => Get<KtxDbContext>();
        public ValueTask DisposeAsync() => scope.DisposeAsync();
    }

    private Ctx Scope() => new(app.Scope());

    [Fact]
    public async Task Hang_cho_xep_dien_uu_tien_truoc_cung_muc_thi_nop_truoc()
    {
        await using var c = Scope();
        var queue = await c.Get<ApplicationService>().Queue(ApplicationStatus.Pending, null).ToListAsync();
        Assert.True(queue.Count >= 3);
        for (var i = 1; i < queue.Count; i++)
        {
            var (prev, cur) = (queue[i - 1], queue[i]);
            Assert.True(prev.Priority >= cur.Priority, $"{prev.Application.Code} ({prev.Priority}) phải đứng trước {cur.Application.Code} ({cur.Priority})");
            if (prev.Priority == cur.Priority) Assert.True(prev.Application.SubmittedAt <= cur.Application.SubmittedAt);
        }
        // Lưu học sinh diện Hiệp định nộp tháng 12 vẫn được xét trước sinh viên thường nộp từ tháng 10.
        Assert.Equal(10, queue[0].Priority);
        var laoCampuchia = queue.FindIndex(r => r.Application.StudentId == "SV260404");
        Assert.Equal(10, queue[laoCampuchia].Priority);
        var normal = queue.FindIndex(r => r.Priority == 0);
        Assert.True(normal > laoCampuchia);
        Assert.True(queue[normal].Application.SubmittedAt < queue[laoCampuchia].Application.SubmittedAt);
    }

    [Fact]
    public async Task Khong_dang_ky_duoc_giuong_da_co_nguoi_hoac_dang_giu_cho()
    {
        await using var c = Scope();
        var occupied = await c.Db.Students.Where(s => s.Status == ResidencyStatus.Living).Select(s => new { s.RoomCode, s.BedNumber }).FirstAsync();
        var held = await c.Db.StayApplications.Where(a => a.Status == ApplicationStatus.Pending).Select(a => new { a.RoomCode, a.BedNumber }).FirstAsync();
        var svc = c.Get<ApplicationService>();
        var newcomer = await c.Db.Students.Where(s => s.Status == ResidencyStatus.MovedOut).Select(s => s.Id).FirstAsync();

        Assert.False((await svc.SubmitAsync(newcomer, occupied.RoomCode!, occupied.BedNumber!.Value, "")).Succeeded);
        Assert.False((await svc.SubmitAsync(newcomer, held.RoomCode, held.BedNumber, "")).Succeeded);
        Assert.False((await svc.SubmitAsync(newcomer, "A101", 99, "")).Succeeded);
    }

    [Fact]
    public async Task Duyet_ban_giao_lap_hoa_don_ap_dung_mien_giam()
    {
        await using (var c = Scope())
        {
            var apps = c.Get<ApplicationService>();
            foreach (var sid in new[] { "SV260401", "SV260402", "SV260403" })
            {
                var a = await c.Db.StayApplications.SingleAsync(x => x.StudentId == sid && x.Status == ApplicationStatus.Pending);
                var r = await apps.ApproveAsync(a.Id, new ApproveInput { StartDate = new(2026, 12, 1), EndDate = new(2027, 6, 30), Note = "Kiểm thử" }, "admin");
                Assert.True(r.Succeeded, r.Message);
                Assert.False((await apps.ApproveAsync(a.Id, new ApproveInput { StartDate = new(2026, 12, 1), EndDate = new(2027, 6, 30) }, "admin")).Succeeded);
            }
            var contracts = await c.Db.Contracts.Where(x => x.StudentId == "SV260401").ToListAsync();
            var contract = Assert.Single(contracts);
            Assert.Equal(ContractStatus.AwaitingHandover, contract.Status);
            Assert.True((await c.Get<ContractService>().HandOverAsync(contract.Id, new(2026, 12, 2), "admin")).Succeeded);
        }

        await using (var c = Scope())
        {
            var billing = c.Get<BillingService>();
            var readings = await billing.GetOrCreatePeriodAsync(2026, 12);
            var inputs = readings.Select(m => new MeterInput
            {
                RoomCode = m.RoomCode, ElectricStart = m.ElectricStart, ElectricEnd = m.ElectricStart + 120,
                WaterStart = m.WaterStart, WaterEnd = m.WaterStart + 12,
            }).ToList();
            Assert.True((await billing.SaveReadingsAsync(2026, 12, inputs, "admin")).Succeeded);
            var result = await billing.GenerateInvoicesAsync(2026, 12, new(2027, 1, 10), "admin");
            Assert.True(result.Succeeded, result.Message);
            var living = await c.Db.Students.CountAsync(s => s.Status == ResidencyStatus.Living);
            Assert.Equal(living, result.Value!.InvoicesCreated);

            // Chạy lại không tạo trùng.
            var again = await billing.GenerateInvoicesAsync(2026, 12, new(2027, 1, 10), "admin");
            Assert.Equal(0, again.Value!.InvoicesCreated);
        }

        await using (var c = Scope())
        {
            var inv = await c.Db.Invoices.Include(i => i.Items).Where(i => i.PeriodYear == 2026 && i.PeriodMonth == 12).ToDictionaryAsync(i => i.StudentId);
            var fee = await c.Db.Contracts.Where(x => x.StudentId == "SV260402").Select(x => x.MonthlyFee).SingleAsync();

            // Lưu học sinh Lào diện Hiệp định: miễn toàn bộ, tự ghi nhận đã thanh toán.
            var laos = inv["SV260401"];
            Assert.Equal(0, laos.Total);
            Assert.Equal(InvoiceStatus.Paid, laos.Status);
            Assert.Equal(PaymentMethod.Exempt, laos.PaymentMethod);

            // Hộ nghèo: giảm 50% tiền phòng, vẫn đóng điện nước.
            var poor = inv["SV260402"];
            Assert.Equal(fee - fee * 50 / 100, poor.Items.Single(i => i.Name.StartsWith("Tiền phòng")).Amount);
            Assert.True(poor.Items.Single(i => i.Name.StartsWith("Tiền điện")).Amount > 0);
            Assert.Equal(InvoiceStatus.Unpaid, poor.Status);

            // Sinh viên thường: đủ tiền phòng.
            var normal = inv["SV260403"];
            var normalFee = await c.Db.Contracts.Where(x => x.StudentId == "SV260403").Select(x => x.MonthlyFee).SingleAsync();
            Assert.Equal(normalFee, normal.Items.Single(i => i.Name.StartsWith("Tiền phòng")).Amount);

            // Tiền điện nước của mỗi phòng chia đủ, không thừa thiếu đồng nào.
            var price = await c.Get<BillingService>().CurrentPriceAsync(new DateOnly(2026, 12, 31));
            foreach (var room in inv.Values.GroupBy(i => i.RoomCode).Where(g => g.All(i => !i.Items.Any(x => x.Name.Contains("miễn")))).Take(10))
                Assert.Equal(120L * price.ElectricPerKwh, room.Sum(i => (long)i.Items.Single(x => x.Name.StartsWith("Tiền điện")).Amount));

            // Sinh viên được miễn phí không thể "nộp tiền" cho hóa đơn 0đ.
            var pay = await c.Get<PaymentService>().SubmitAsync("SV260401", laos.Id, PaymentMethod.BankTransfer, "FT123");
            Assert.False(pay.Succeeded);
        }
    }

    [Fact]
    public async Task Thanh_toan_cho_doi_soat_roi_xac_nhan()
    {
        await using var c = Scope();
        var invoice = await c.Db.Invoices.Where(i => i.Status == InvoiceStatus.Unpaid && i.StudentId == "SV260001").FirstAsync();
        var pay = c.Get<PaymentService>();
        Assert.False((await pay.SubmitAsync("SV260002", invoice.Id, PaymentMethod.BankTransfer, "FT1")).Succeeded);
        Assert.False((await pay.SubmitAsync("SV260001", invoice.Id, PaymentMethod.Exempt, "")).Succeeded);
        Assert.True((await pay.SubmitAsync("SV260001", invoice.Id, PaymentMethod.BankTransfer, "FT26122201")).Succeeded);
        Assert.False((await pay.SubmitAsync("SV260001", invoice.Id, PaymentMethod.BankTransfer, "FT26122201")).Succeeded);
        Assert.True((await pay.ConfirmAsync(invoice.Id, "admin")).Succeeded);
        await c.Db.Entry(invoice).ReloadAsync();
        Assert.Equal(InvoiceStatus.Paid, invoice.Status);
        Assert.NotNull(invoice.PaidAt);
    }

    [Fact]
    public async Task Dieu_chuyen_phong_ket_thuc_hop_dong_cu_tao_hop_dong_moi()
    {
        await using var c = Scope();
        var student = await c.Db.Students.AsNoTracking().FirstAsync(s => s.Id == "SV260001");
        var rooms = c.Get<RoomService>();
        var target = (await rooms.SearchAsync(new RoomSearch { OnlyAvailable = true }))
            .Select(r => r.Room).First(r => r.Code != student.RoomCode);
        var beds = await rooms.GetBedMapAsync(target.Code);
        var free = beds.First(b => b.State == BedState.Free).Number;
        var occupiedBed = beds.FirstOrDefault(b => b.State == BedState.Occupied);
        var contracts = c.Get<ContractService>();

        if (occupiedBed is not null)
            Assert.False((await contracts.TransferAsync(student.Id, target.Code, occupiedBed.Number, new(2026, 12, 22), "Thử giường có người", "admin")).Succeeded);
        Assert.False((await contracts.TransferAsync(student.Id, student.RoomCode!, student.BedNumber!.Value, new(2026, 12, 22), "Cùng giường", "admin")).Succeeded);

        var r = await contracts.TransferAsync(student.Id, target.Code, free, new(2026, 12, 22), "Theo nguyện vọng", "admin");
        Assert.True(r.Succeeded, r.Message);
        var after = await c.Db.Students.AsNoTracking().FirstAsync(s => s.Id == student.Id);
        Assert.Equal((target.Code, free), (after.RoomCode!, after.BedNumber!.Value));
        var list = await c.Db.Contracts.Where(x => x.StudentId == student.Id).ToListAsync();
        Assert.Single(list, x => ContractService.LiveStatuses.Contains(x.Status));
        Assert.Contains(list, x => x.Status == ContractStatus.Ended && x.RoomCode == student.RoomCode);
    }

    [Fact]
    public async Task Phan_loai_mien_giam_bat_buoc_ghi_chu_can_cu()
    {
        await using var c = Scope();
        var svc = c.Get<StudentService>();
        var policy = await c.Db.FeePolicies.FirstAsync(p => p.RoomFeeDiscountPercent == 30);
        var form = new StudentPolicyForm { StudentId = "SV260002", Nationality = Nationality.Vietnam, FeePolicyId = policy.Id, PolicyNote = " " };
        Assert.False((await svc.UpdateClassificationAsync(form, "admin")).Succeeded);

        form.PolicyNote = "Giấy chứng nhận hộ cận nghèo số 12/UBND";
        form.PolicyValidUntil = new DateOnly(2026, 1, 1);
        Assert.False((await svc.UpdateClassificationAsync(form, "admin")).Succeeded);

        form.PolicyValidUntil = new DateOnly(2027, 6, 30);
        form.AdminNote = "Đã kiểm tra bản gốc";
        Assert.True((await svc.UpdateClassificationAsync(form, "admin")).Succeeded);
        var s = await c.Db.Students.AsNoTracking().FirstAsync(x => x.Id == "SV260002");
        Assert.Equal(policy.Id, s.FeePolicyId);
        Assert.Equal("Giấy chứng nhận hộ cận nghèo số 12/UBND", s.PolicyNote);
        Assert.True(await c.Db.AuditLogs.AnyAsync(a => a.Detail.Contains("SV260002")));

        // Đối tượng đang có sinh viên hưởng thì không xóa được.
        Assert.False((await c.Get<FeePolicyService>().DeleteAsync(policy.Id, "admin")).Succeeded);
    }

    [Fact]
    public async Task Loc_sinh_vien_theo_quoc_tich_nam_hoc_va_dien_uu_tien()
    {
        await using var c = Scope();
        var svc = c.Get<StudentService>();
        var laos = await svc.SearchAsync(new StudentFilter { Nationality = Nationality.Laos, Page = 1 });
        Assert.True(laos.Total > 0);
        Assert.All(laos.Items, r => Assert.Equal(Nationality.Laos, r.Nationality));
        Assert.Equal(await c.Db.Students.CountAsync(s => s.Nationality == Nationality.Laos), laos.Total);

        var first = await svc.SearchAsync(new StudentFilter { StudyYear = 1, Page = 1 });
        Assert.All(first.Items, r => Assert.Equal(2026, r.CourseStartYear));

        var anyPolicy = await svc.SearchAsync(new StudentFilter { Policy = -1, Page = 1 });
        Assert.Equal(await c.Db.Students.CountAsync(s => s.FeePolicyId != null), anyPolicy.Total);
        var none = await svc.SearchAsync(new StudentFilter { Policy = 0, Page = 1 });
        Assert.Equal(await c.Db.Students.CountAsync(), anyPolicy.Total + none.Total);
    }

    [Fact]
    public async Task Bao_cao_ADO_NET_khop_voi_truy_van_LINQ()
    {
        await using var c = Scope();
        var reports = c.Get<ReportRepository>();
        var db = c.Db;

        var floors = await reports.GetOccupancyByFloorAsync();
        Assert.Equal(await db.Students.CountAsync(s => s.Status == ResidencyStatus.Living), floors.Sum(f => f.Occupied));
        Assert.Equal(await db.Rooms.SumAsync(r => r.BedCount), floors.Sum(f => f.Beds));

        var dash = await reports.GetDashboardAsync();
        Assert.Equal(await db.Rooms.SumAsync(r => r.BedCount), dash.TotalBeds);

        var nat = await reports.GetByNationalityAsync();
        Assert.Equal(await db.Students.CountAsync(), nat.Sum(g => g.Total));

        var years = await reports.GetByStudyYearAsync(2026);
        Assert.Equal(await db.Students.CountAsync(), years.Sum(g => g.Total));

        var revenue = await reports.GetRevenueAsync(2026);
        var billed = await db.InvoiceItems.Where(i => i.Invoice!.PeriodYear == 2026).SumAsync(i => (long)i.Amount);
        Assert.Equal(billed, revenue.Sum(r => r.Billed));
        var collected = await db.InvoiceItems.Where(i => i.Invoice!.PeriodYear == 2026 && i.Invoice.Status == InvoiceStatus.Paid).SumAsync(i => (long)i.Amount);
        Assert.Equal(collected, revenue.Sum(r => r.Collected));

        var csv = await reports.ExportUnpaidCsvAsync();
        Assert.Equal(await db.Invoices.CountAsync(i => i.Status != InvoiceStatus.Paid) + 1,
            System.Text.Encoding.UTF8.GetString(csv).Split('\n', StringSplitOptions.RemoveEmptyEntries).Length);
    }
}
