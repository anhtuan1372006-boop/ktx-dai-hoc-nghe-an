using KtxNgheAn.Web.Data.Reports;
using KtxNgheAn.Web.Infrastructure;
using KtxNgheAn.Web.Models.Entities;
using KtxNgheAn.Web.Services;

namespace KtxNgheAn.Web.Tests;

/// <summary>Kiểm thử đơn vị cho các quy tắc nghiệp vụ thuần (không cần cơ sở dữ liệu).</summary>
public class BillingRuleTests
{
    [Theory]
    [InlineData(100, 3)]
    [InlineData(0, 4)]
    [InlineData(99_999, 6)]
    [InlineData(5, 8)]
    public void Split_chia_deu_khong_lech_dong_nao(int amount, int people)
    {
        var parts = BillingService.Split(amount, people);
        Assert.Equal(people, parts.Length);
        Assert.Equal(amount, parts.Sum());
        Assert.True(parts.Max() - parts.Min() <= 1);
        Assert.Equal(parts.OrderByDescending(x => x), parts);
    }

    [Fact]
    public void ApplyPolicy_khong_uu_dai_giu_nguyen()
    {
        var c = BillingService.ApplyPolicy(500_000, 40_000, 20_000, null);
        Assert.Equal((500_000, 40_000, 20_000, true), (c.Room, c.Electric, c.Water, c.Utilities));
    }

    [Fact]
    public void ApplyPolicy_giam_50_phan_tram_tien_phong_van_dong_dien_nuoc()
    {
        var c = BillingService.ApplyPolicy(550_000, 40_000, 20_000, new FeePolicy { RoomFeeDiscountPercent = 50 });
        Assert.Equal(275_000, c.Room);
        Assert.Equal(40_000, c.Electric);
        Assert.Equal(20_000, c.Water);
    }

    [Fact]
    public void ApplyPolicy_hiep_dinh_mien_toan_bo()
    {
        var c = BillingService.ApplyPolicy(550_000, 40_000, 20_000, new FeePolicy { RoomFeeDiscountPercent = 100, ExemptUtilities = true });
        Assert.Equal(0, c.Room + c.Electric + c.Water);
        Assert.False(c.Utilities);
    }

    [Fact]
    public void ApplyPolicy_lam_tron_ve_phia_sinh_vien()
    {
        // 30% của 333.333 = 99.999,9 → giảm 99.999, còn 233.334 (không thu thừa quá 1 đồng).
        var c = BillingService.ApplyPolicy(333_333, 0, 0, new FeePolicy { RoomFeeDiscountPercent = 30 });
        Assert.Equal(233_334, c.Room);
    }
}

public class StudentPolicyTests
{
    [Theory]
    [InlineData(2026, 12, 22, 2026)]
    [InlineData(2027, 7, 31, 2026)]
    [InlineData(2027, 8, 1, 2027)]
    public void Nam_hoc_bat_dau_tu_thang_8(int y, int m, int d, int expected) =>
        Assert.Equal(expected, StudentPolicy.AcademicYearStart(new DateOnly(y, m, d)));

    [Theory]
    [InlineData(2026, "Năm 1")]
    [InlineData(2025, "Năm 2")]
    [InlineData(2024, "Năm 3")]
    [InlineData(2023, "Năm 4")]
    [InlineData(2021, "Năm 5 trở lên")]
    [InlineData(2027, "Năm 1")]
    [InlineData(null, "Chưa rõ")]
    public void Phan_loai_sinh_vien_nam_may(int? start, string label) =>
        Assert.Equal(label, StudentPolicy.StudyYearLabel(start, new DateOnly(2026, 12, 22)));

    [Theory]
    [InlineData("2026 – 2030", 2026)]
    [InlineData("K66 (2025-2029)", 2025)]
    [InlineData("", null)]
    [InlineData(null, null)]
    public void Doc_nam_nhap_hoc_tu_khoa(string? course, int? expected) =>
        Assert.Equal(expected, StudentPolicy.ParseCourseStartYear(course));

    [Fact]
    public void Uu_dai_het_han_hoac_tam_ngung_thi_khong_ap_dung()
    {
        var p = new FeePolicy { Name = "Hộ nghèo", RoomFeeDiscountPercent = 50, IsActive = true };
        var s = new Student { FeePolicy = p, PolicyValidUntil = new DateOnly(2026, 12, 31) };
        Assert.Same(p, StudentPolicy.ActivePolicy(s, new DateOnly(2026, 12, 31)));
        Assert.Null(StudentPolicy.ActivePolicy(s, new DateOnly(2027, 1, 1)));
        s.PolicyValidUntil = null;
        p.IsActive = false;
        Assert.Null(StudentPolicy.ActivePolicy(s, new DateOnly(2026, 12, 1)));
    }
}

public class HelperTests
{
    [Fact]
    public void CodeGenerator_lay_so_tiep_theo_va_bo_qua_ma_la()
    {
        Assert.Equal("SC-011", CodeGenerator.Next(["SC-009", "SC-010", "SC-abc", "HS-999"], "SC-", 3));
        Assert.Equal("HS2026-0001", CodeGenerator.Next([], "HS2026-", 4));
    }

    [Theory]
    [InlineData("=1+1", "\"'=1+1\"")]
    [InlineData("+84912", "\"'+84912\"")]
    [InlineData("@SUM(A1)", "\"'@SUM(A1)\"")]
    [InlineData("Nguyễn \"Văn\" A, B", "\"Nguyễn \"\"Văn\"\" A, B\"")]
    public void Csv_chong_chen_cong_thuc_va_thoat_ky_tu(string input, string expected) =>
        Assert.Equal(expected, ReportRepository.Csv(input));

    [Theory]
    [InlineData("abc", false)]
    [InlineData("abcdefgh", false)]
    [InlineData("12345678", false)]
    [InlineData("matkhau2026", true)]
    public void Kiem_tra_do_manh_mat_khau(string password, bool ok) =>
        Assert.Equal(ok, AccountService.CheckPasswordStrength(password) is null);

    [Fact]
    public void Phan_trang_hien_dau_ba_cham()
    {
        Assert.Equal([1, 0, 4, 5, 6, 7, 8, 0, 20], Ui.PageWindow(6, 20).ToArray());
        Assert.Equal([1, 2, 3], Ui.PageWindow(1, 3).ToArray());
    }

    [Fact]
    public void Nhan_tieng_viet_cho_enum()
    {
        Assert.Equal("Lào", Nationality.Laos.Label());
        Assert.Equal("Chờ duyệt", ApplicationStatus.Pending.Label());
    }
}
