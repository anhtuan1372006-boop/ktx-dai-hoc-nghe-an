using System.Net;
using KtxNgheAn.Web.Data;
using KtxNgheAn.Web.Models.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace KtxNgheAn.Web.Tests;

/// <summary>Kiểm thử qua HTTP: trang công khai, đăng nhập, phân quyền, chống giả mạo, bảo mật.</summary>
[Collection(AppCollection.Name)]
public class WebTests(KtxAppFactory app)
{
    [Theory]
    [InlineData("/", "Viết tiếp thanh xuân tại NAU")]
    [InlineData("/", "Bảng giá phòng năm học")]
    [InlineData("/phong", "Phòng ở và giường trống")]
    [InlineData("/phong?onlyAvailable=true&floor=2&sort=price", "Phòng ở và giường trống")]
    [InlineData("/phong/A302", "Sơ đồ giường")]
    [InlineData("/chinh-sach-uu-tien", "Lưu học sinh diện Hiệp định")]
    [InlineData("/noi-quy", "Nội quy ký túc xá")]
    [InlineData("/thong-bao", "Thông báo của Ban quản lý")]
    [InlineData("/tai-khoan/dang-nhap", "Đăng nhập")]
    [InlineData("/tai-khoan/kich-hoat", "Kích hoạt tài khoản sinh viên")]
    public async Task Trang_cong_khai_hien_thi(string url, string text)
    {
        var html = await app.Browser().GetStringAsync(url);
        Assert.Contains(text, html);
    }

    [Theory]
    [InlineData("/phong/KHONGCO")]
    [InlineData("/thong-bao/999999")]
    [InlineData("/duong-dan-khong-ton-tai")]
    public async Task Trang_khong_ton_tai_tra_404_than_thien(string url)
    {
        var r = await app.Browser().GetAsync(url);
        Assert.Equal(HttpStatusCode.NotFound, r.StatusCode);
        Assert.Contains("Không tìm thấy trang", await r.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Trang_chu_giu_giao_dien_cu_va_lay_so_lieu_tu_SQL()
    {
        var html = await app.Browser().GetStringAsync("/");
        foreach (var part in new[] { "class=\"h13\"", "class=\"s13\"", "Sẵn sàng ngày nhập học", "Khoảnh khắc sinh viên",
                     "Bạn hỏi, chúng tôi trả lời", "Cần tư vấn? Nhắn cho chúng tôi", "Sẵn sàng cho hành trình mới?", "/legacy/assets/cinema/room4.webp" })
            Assert.Contains(part, html);
        await using var scope = app.Scope();
        var db = scope.ServiceProvider.GetRequiredService<KtxDbContext>();
        var rooms = await db.Rooms.CountAsync();
        Assert.Contains($"<b class=\"t13\">{rooms}</b>", html);
        Assert.DoesNotContain("data-go=", html);
    }

    [Fact]
    public async Task Bieu_mau_lien_he_luu_vao_SQL_Server()
    {
        var c = app.Browser();
        var key = "Khách " + Guid.NewGuid().ToString("N")[..8];
        var r = await c.PostFormAsync("/lien-he", new() { ["Name"] = key, ["Contact"] = "0912345678", ["Topic"] = "Thủ tục đăng ký", ["Message"] = "Cho em hỏi hồ sơ đăng ký gồm những gì ạ?" }, "/");
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        Assert.Contains("Đã gửi lời nhắn", await c.GetStringAsync("/"));

        var bad = await c.PostFormAsync("/lien-he", new() { ["Name"] = key + "x", ["Contact"] = "", ["Topic"] = "Khác", ["Message"] = "ngắn" }, "/");
        Assert.Equal(HttpStatusCode.Redirect, bad.StatusCode);

        await using var scope = app.Scope();
        var db = scope.ServiceProvider.GetRequiredService<KtxDbContext>();
        var saved = await db.ContactMessages.SingleAsync(m => m.Name == key);
        Assert.False(saved.IsHandled);
        Assert.False(await db.ContactMessages.AnyAsync(m => m.Name == key + "x"));

        var admin = await app.LoginAsync("admin", KtxAppFactory.AdminPassword);
        Assert.Contains(key, await admin.GetStringAsync("/quan-ly/contacts"));
        var done = await admin.PostFormAsync("/quan-ly/contacts/handle/" + saved.Id, new(), "/quan-ly/contacts");
        Assert.Equal(HttpStatusCode.Redirect, done.StatusCode);
        await db.Entry(saved).ReloadAsync();
        Assert.True(saved.IsHandled);

        var anonymous = await app.Browser().PostAsync("/lien-he", new FormUrlEncodedContent(new Dictionary<string, string> { ["Name"] = "x", ["Contact"] = "y", ["Message"] = "khong co ma chong gia mao" }));
        Assert.Equal(HttpStatusCode.BadRequest, anonymous.StatusCode);
    }

    [Fact]
    public async Task Header_bao_mat_duoc_gan()
    {
        var r = await app.Browser().GetAsync("/");
        Assert.Equal("nosniff", r.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("DENY", r.Headers.GetValues("X-Frame-Options").Single());
        Assert.Contains("frame-ancestors 'none'", r.Headers.GetValues("Content-Security-Policy").Single());
    }

    [Theory]
    [InlineData("/quan-ly")]
    [InlineData("/quan-ly/students")]
    [InlineData("/sinh-vien")]
    [InlineData("/sinh-vien/invoices")]
    public async Task Chua_dang_nhap_bi_chuyen_ve_dang_nhap(string url)
    {
        var r = await app.Browser().GetAsync(url);
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        Assert.Contains("/tai-khoan/dang-nhap", r.Headers.Location!.ToString());
    }

    [Fact]
    public async Task Sinh_vien_khong_vao_duoc_trang_quan_ly_va_nguoc_lai()
    {
        var student = await app.LoginAsync("SV260001", KtxAppFactory.StudentPassword);
        var r = await student.GetAsync("/quan-ly/students");
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        Assert.Contains("khong-co-quyen", r.Headers.Location!.ToString());

        var admin = await app.LoginAsync("admin", KtxAppFactory.AdminPassword);
        r = await admin.GetAsync("/sinh-vien/invoices");
        Assert.Contains("khong-co-quyen", r.Headers.Location!.ToString());
    }

    [Fact]
    public async Task Sinh_vien_chi_xem_duoc_hoa_don_cua_minh()
    {
        int foreign;
        await using (var scope = app.Scope())
        {
            var db = scope.ServiceProvider.GetRequiredService<KtxDbContext>();
            foreign = await db.Invoices.Where(i => i.StudentId != "SV260001").Select(i => i.Id).FirstAsync();
        }
        var student = await app.LoginAsync("SV260001", KtxAppFactory.StudentPassword);
        var r = await student.GetAsync("/sinh-vien/invoices/details/" + foreign);
        Assert.Equal(HttpStatusCode.NotFound, r.StatusCode);
    }

    [Fact]
    public async Task Post_thieu_ma_chong_gia_mao_bi_tu_choi()
    {
        var c = app.Browser();
        var r = await c.PostAsync("/tai-khoan/dang-nhap", new FormUrlEncodedContent(new Dictionary<string, string> { ["UserName"] = "admin", ["Password"] = KtxAppFactory.AdminPassword }));
        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
    }

    [Fact]
    public async Task Sai_mat_khau_bao_loi_chung_va_khoa_sau_5_lan()
    {
        var c = app.Browser();
        for (var i = 0; i < 5; i++)
        {
            var r = await c.PostFormAsync("/tai-khoan/dang-nhap", new() { ["UserName"] = "SV260004", ["Password"] = "sai-mat-khau-" + i });
            Assert.Equal(HttpStatusCode.OK, r.StatusCode);
            Assert.Contains("Tên đăng nhập hoặc mật khẩu không đúng.", await r.Content.ReadAsStringAsync());
        }
        var locked = await c.PostFormAsync("/tai-khoan/dang-nhap", new() { ["UserName"] = "SV260004", ["Password"] = KtxAppFactory.StudentPassword });
        Assert.Equal(HttpStatusCode.OK, locked.StatusCode);
        Assert.Contains("thử lại sau", await locked.Content.ReadAsStringAsync());

        // Ban quản lý mở khóa thì đăng nhập lại được.
        var admin = await app.LoginAsync("admin", KtxAppFactory.AdminPassword);
        var unlock = await admin.PostFormAsync("/quan-ly/students/setaccount/SV260004", new() { ["active"] = "true" }, "/quan-ly/students/details/SV260004");
        Assert.Equal(HttpStatusCode.Redirect, unlock.StatusCode);
        await app.LoginAsync("SV260004", KtxAppFactory.StudentPassword);
    }

    [Fact]
    public async Task Ten_dang_nhap_khong_ton_tai_bao_cung_mot_loi()
    {
        var r = await app.Browser().PostFormAsync("/tai-khoan/dang-nhap", new() { ["UserName"] = "khongtontai", ["Password"] = "abcdefgh1" });
        Assert.Contains("Tên đăng nhập hoặc mật khẩu không đúng.", await r.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Mo_ra_lai_returnUrl_ngoai_trang_bi_bo_qua()
    {
        var c = app.Browser();
        var r = await c.PostFormAsync("/tai-khoan/dang-nhap?returnUrl=https://evil.example", new()
        {
            ["UserName"] = "admin", ["Password"] = KtxAppFactory.AdminPassword, ["ReturnUrl"] = "https://evil.example/",
        }, "/tai-khoan/dang-nhap");
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        Assert.StartsWith("/quan-ly", r.Headers.Location!.ToString());
    }

    [Fact]
    public async Task Kich_hoat_tai_khoan_doi_chieu_thong_tin_cua_truong()
    {
        Student s;
        await using (var scope = app.Scope())
        {
            var db = scope.ServiceProvider.GetRequiredService<KtxDbContext>();
            s = await db.Students.AsNoTracking().FirstAsync(x => x.Id == "SV260045");
        }
        var c = app.Browser();
        var wrong = await c.PostFormAsync("/tai-khoan/kich-hoat", new()
        {
            ["StudentId"] = s.Id, ["DateOfBirth"] = s.DateOfBirth.ToString("yyyy-MM-dd"), ["IdCardLast4"] = s.IdCardLast4 == "0000" ? "1111" : "0000",
            ["Password"] = "MatKhau2026", ["ConfirmPassword"] = "MatKhau2026",
        });
        Assert.Contains("Thông tin không khớp", await wrong.Content.ReadAsStringAsync());

        var ok = await c.PostFormAsync("/tai-khoan/kich-hoat", new()
        {
            ["StudentId"] = s.Id.ToLowerInvariant(), ["DateOfBirth"] = s.DateOfBirth.ToString("yyyy-MM-dd"), ["IdCardLast4"] = s.IdCardLast4,
            ["Password"] = "MatKhau2026", ["ConfirmPassword"] = "MatKhau2026",
        });
        Assert.Equal(HttpStatusCode.Redirect, ok.StatusCode);
        await app.LoginAsync(s.Id, "MatKhau2026");

        var again = await app.Browser().PostFormAsync("/tai-khoan/kich-hoat", new()
        {
            ["StudentId"] = s.Id, ["DateOfBirth"] = s.DateOfBirth.ToString("yyyy-MM-dd"), ["IdCardLast4"] = s.IdCardLast4,
            ["Password"] = "MatKhau2027", ["ConfirmPassword"] = "MatKhau2027",
        });
        Assert.Contains("đã được kích hoạt", await again.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Doi_mat_khau_dang_xuat_phien_khac()
    {
        var first = await app.LoginAsync("SV260402", KtxAppFactory.StudentPassword);
        var second = await app.LoginAsync("SV260402", KtxAppFactory.StudentPassword);
        var r = await second.PostFormAsync("/tai-khoan/doi-mat-khau", new()
        {
            ["CurrentPassword"] = KtxAppFactory.StudentPassword, ["NewPassword"] = "DoiMatKhau2026", ["ConfirmPassword"] = "DoiMatKhau2026",
        });
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await second.GetAsync("/sinh-vien")).StatusCode);
        var old = await first.GetAsync("/sinh-vien");
        Assert.Equal(HttpStatusCode.Redirect, old.StatusCode);
        Assert.Contains("/tai-khoan/dang-nhap", old.Headers.Location!.ToString());
    }

    [Theory]
    [InlineData("/quan-ly")]
    [InlineData("/quan-ly/students")]
    [InlineData("/quan-ly/students?nationality=Laos&studyYear=1")]
    [InlineData("/quan-ly/students?policy=-1&status=Living&page=2")]
    [InlineData("/quan-ly/students/details/SV260003")]
    [InlineData("/quan-ly/applications")]
    [InlineData("/quan-ly/applications?status=")]
    [InlineData("/quan-ly/contracts?expiring=true")]
    [InlineData("/quan-ly/rooms")]
    [InlineData("/quan-ly/rooms/details/B204")]
    [InlineData("/quan-ly/billing?year=2026&month=10")]
    [InlineData("/quan-ly/invoices?overdue=true")]
    [InlineData("/quan-ly/invoices?exempt=true")]
    [InlineData("/quan-ly/repairs")]
    [InlineData("/quan-ly/notifications")]
    [InlineData("/quan-ly/feepolicies")]
    [InlineData("/quan-ly/feepolicies/edit/1")]
    [InlineData("/quan-ly/reports")]
    [InlineData("/quan-ly/audit")]
    [InlineData("/quan-ly/contacts")]
    [InlineData("/quan-ly/contacts?all=true")]
    public async Task Moi_trang_quan_ly_mo_duoc(string url)
    {
        var admin = await app.LoginAsync("admin", KtxAppFactory.AdminPassword);
        var r = await admin.GetAsync(url);
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
    }

    [Theory]
    [InlineData("/sinh-vien")]
    [InlineData("/sinh-vien/applications")]
    [InlineData("/sinh-vien/invoices")]
    [InlineData("/sinh-vien/repairs")]
    [InlineData("/sinh-vien/repairs/create")]
    [InlineData("/sinh-vien/notifications")]
    [InlineData("/sinh-vien/profile")]
    public async Task Moi_trang_sinh_vien_mo_duoc(string url)
    {
        var student = await app.LoginAsync("SV260003", KtxAppFactory.StudentPassword);
        var r = await student.GetAsync(url);
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
    }

    [Fact]
    public async Task Gui_form_de_trong_o_tuy_chon_khong_gay_loi()
    {
        int approveId, rejectId, repairId;
        await using (var scope = app.Scope())
        {
            var db = scope.ServiceProvider.GetRequiredService<KtxDbContext>();
            approveId = await db.StayApplications.Where(a => a.StudentId == "SV260406" && a.Status == ApplicationStatus.Pending).Select(a => a.Id).SingleAsync();
            rejectId = await db.StayApplications.Where(a => a.StudentId == "SV260045" && a.Status == ApplicationStatus.Pending).Select(a => a.Id).SingleAsync();
            repairId = await db.RepairRequests.Where(r => r.Status == RepairStatus.New).Select(r => r.Id).FirstAsync();
        }
        var admin = await app.LoginAsync("admin", KtxAppFactory.AdminPassword);
        var page = "/quan-ly/applications/details/" + approveId;

        // Duyệt với ghi chú để trống.
        var r = await admin.PostFormAsync("/quan-ly/applications/approve/" + approveId, new() { ["StartDate"] = "2026-12-22", ["EndDate"] = "2027-06-30", ["Note"] = "" }, page);
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        var html = await admin.GetStringAsync(r.Headers.Location!.ToString());
        Assert.Contains("Đã duyệt hồ sơ", html);

        // Yêu cầu bổ sung / từ chối mà bỏ trống lý do: báo lỗi, không đổi trạng thái.
        var other = "/quan-ly/applications/details/" + rejectId;
        r = await admin.PostFormAsync("/quan-ly/applications/requestinfo/" + rejectId, new() { ["note"] = "" }, other);
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        r = await admin.PostFormAsync("/quan-ly/applications/reject/" + rejectId, new() { ["reason"] = "  " }, other);
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        Assert.Contains("lý do", await admin.GetStringAsync(other));

        // Phân công sửa chữa không ghi lịch.
        r = await admin.PostFormAsync("/quan-ly/repairs/assign/" + repairId, new() { ["staff"] = "Tổ kỹ thuật", ["schedule"] = "" }, "/quan-ly/repairs/details/" + repairId);
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);

        // Sinh viên báo thanh toán tại quầy, không có mã giao dịch.
        var student = await app.LoginAsync("SV260001", KtxAppFactory.StudentPassword);
        int invoiceId;
        await using (var scope = app.Scope())
        {
            var db = scope.ServiceProvider.GetRequiredService<KtxDbContext>();
            invoiceId = await db.Invoices.Where(i => i.StudentId == "SV260001" && i.Status == InvoiceStatus.Unpaid).OrderByDescending(i => i.Id).Select(i => i.Id).FirstAsync();
        }
        r = await student.PostFormAsync("/sinh-vien/invoices/pay/" + invoiceId, new() { ["Method"] = "Counter", ["TransactionRef"] = "" }, "/sinh-vien/invoices/details/" + invoiceId);
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        await using (var scope = app.Scope())
        {
            var db = scope.ServiceProvider.GetRequiredService<KtxDbContext>();
            Assert.Equal(InvoiceStatus.AwaitingConfirmation, (await db.Invoices.FindAsync(invoiceId))!.Status);
        }

        // Báo sự cố thiếu nội dung: hiện lỗi kiểm tra dữ liệu ngay trên form.
        r = await student.PostFormAsync("/sinh-vien/repairs/create", new() { ["Title"] = "", ["Category"] = "", ["Description"] = "" });
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        Assert.Contains("Vui lòng nhập tiêu đề.", await r.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Xuat_csv_co_BOM_va_tieu_de()
    {
        var admin = await app.LoginAsync("admin", KtxAppFactory.AdminPassword);
        foreach (var url in new[] { "/quan-ly/invoices/exportunpaid", "/quan-ly/students/export?nationality=Laos" })
        {
            var r = await admin.GetAsync(url);
            Assert.Equal("text/csv", r.Content.Headers.ContentType!.MediaType);
            var bytes = await r.Content.ReadAsByteArrayAsync();
            Assert.Equal(new byte[] { 0xEF, 0xBB, 0xBF }, bytes[..3]);
            Assert.Contains("Mã SV", System.Text.Encoding.UTF8.GetString(bytes));
        }
    }
}
