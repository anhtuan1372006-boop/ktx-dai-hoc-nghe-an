using System.Text.RegularExpressions;
using KtxNgheAn.Web.Models.Entities;

namespace KtxNgheAn.Web.Services;

/// <summary>Phân loại sinh viên (năm học, quốc tịch) và xác định chính sách ưu tiên còn hiệu lực.</summary>
public static partial class StudentPolicy
{
    /// <summary>Năm học bắt đầu từ tháng 8: tháng 8/2026 – tháng 7/2027 là năm học 2026 – 2027.</summary>
    public static int AcademicYearStart(DateOnly day) => day.Month >= 8 ? day.Year : day.Year - 1;

    /// <summary>Sinh viên năm mấy (1, 2, 3…); null nếu không rõ khóa học.</summary>
    public static int? StudyYear(int? courseStartYear, DateOnly today)
    {
        if (courseStartYear is null) return null;
        var y = AcademicYearStart(today) - courseStartYear.Value + 1;
        return y < 1 ? 1 : y;
    }

    public static string StudyYearLabel(int? courseStartYear, DateOnly today) =>
        StudyYear(courseStartYear, today) switch
        {
            null => "Chưa rõ",
            > 5 => "Năm 5 trở lên",
            var y => "Năm " + y,
        };

    [GeneratedRegex(@"(19|20)\d{2}")]
    private static partial Regex YearPattern();

    /// <summary>Đọc năm nhập học từ chuỗi khóa học, ví dụ "2026 – 2030" → 2026.</summary>
    public static int? ParseCourseStartYear(string? course)
    {
        var m = YearPattern().Match(course ?? "");
        return m.Success ? int.Parse(m.Value) : null;
    }

    /// <summary>Chính sách miễn giảm còn hiệu lực tại một ngày (đang bật và chưa hết hạn).</summary>
    public static FeePolicy? ActivePolicy(Student s, DateOnly day)
    {
        var p = s.FeePolicy;
        if (p is null || !p.IsActive) return null;
        if (s.PolicyValidUntil is { } until && until < day) return null;
        return p;
    }
}
