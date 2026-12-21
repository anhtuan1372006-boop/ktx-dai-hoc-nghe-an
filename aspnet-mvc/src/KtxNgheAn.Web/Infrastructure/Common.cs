using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Reflection;

namespace KtxNgheAn.Web.Infrastructure;

/// <summary>Đồng hồ của hệ thống (giờ Việt Nam). Tách ra để kiểm thử được các mốc thời gian.</summary>
public interface IClock
{
    DateTime UtcNow { get; }
    DateTime Now { get; }
    DateOnly Today => DateOnly.FromDateTime(Now);
}

public sealed class VietnamClock : IClock
{
    private static readonly TimeZoneInfo Zone = FindZone();

    public DateTime UtcNow => DateTime.UtcNow;
    public DateTime Now => TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, Zone);

    private static TimeZoneInfo FindZone()
    {
        foreach (var id in new[] { "Asia/Ho_Chi_Minh", "SE Asia Standard Time" })
        {
            try { return TimeZoneInfo.FindSystemTimeZoneById(id); }
            catch (TimeZoneNotFoundException) { }
        }
        return TimeZoneInfo.CreateCustomTimeZone("ICT", TimeSpan.FromHours(7), "ICT", "ICT");
    }
}

/// <summary>Kết quả của một nghiệp vụ: thành công hoặc thông báo lỗi bằng tiếng Việt.</summary>
public sealed record ServiceResult(bool Succeeded, string Message)
{
    public static ServiceResult Ok(string message = "") => new(true, message);
    public static ServiceResult Fail(string message) => new(false, message);
}

public sealed record ServiceResult<T>(bool Succeeded, string Message, T? Value)
{
    public static ServiceResult<T> Ok(T value, string message = "") => new(true, message, value);
    public static ServiceResult<T> Fail(string message) => new(false, message, default);
}

public static class Format
{
    public static readonly CultureInfo Vi = CultureInfo.GetCultureInfo("vi-VN");

    public static string Money(int amount) => amount.ToString("#,##0", Vi) + " đ";
    public static string Money(long amount) => amount.ToString("#,##0", Vi) + " đ";
    public static string Date(DateOnly d) => d.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture);
    public static string Date(DateOnly? d) => d.HasValue ? Date(d.Value) : "—";
    public static string Date(DateTime d) => d.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture);
    public static string DateTime(DateTime d) => d.ToString("dd/MM/yyyy HH:mm", CultureInfo.InvariantCulture);
    public static string DateTime(DateTime? d) => d.HasValue ? DateTime(d.Value) : "—";

    public static string Label<TEnum>(this TEnum value) where TEnum : struct, Enum
    {
        var member = typeof(TEnum).GetMember(value.ToString()).FirstOrDefault();
        return member?.GetCustomAttribute<DisplayAttribute>()?.GetName() ?? value.ToString();
    }

    /// <summary>Che bớt họ tên khi tra cứu công khai, ví dụ "Nguyễn Văn An" → "N*** V** An".</summary>
    public static string MaskName(string fullName)
    {
        var parts = fullName.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length <= 1) return fullName.Length <= 1 ? fullName : fullName[0] + new string('*', fullName.Length - 1);
        return string.Join(' ', parts.Select((p, i) => i == parts.Length - 1 ? p : p[0] + new string('*', Math.Max(1, p.Length - 1))));
    }
}
