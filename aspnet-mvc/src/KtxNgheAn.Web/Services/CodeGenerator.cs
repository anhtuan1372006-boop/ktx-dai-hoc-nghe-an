using System.Globalization;

namespace KtxNgheAn.Web.Services;

/// <summary>Sinh mã nghiệp vụ nối tiếp: HS2026-0032, HD1126-001, HĐ1126-001, SC-032.</summary>
public static class CodeGenerator
{
    /// <summary>Trả về mã kế tiếp sau số lớn nhất đang có với cùng tiền tố.</summary>
    public static string Next(IEnumerable<string> existingCodes, string prefix, int width)
    {
        var max = 0;
        foreach (var code in existingCodes)
        {
            if (!code.StartsWith(prefix, StringComparison.Ordinal)) continue;
            if (int.TryParse(code.AsSpan(prefix.Length), NumberStyles.None, CultureInfo.InvariantCulture, out var n) && n > max)
                max = n;
        }
        return prefix + (max + 1).ToString(new string('0', width), CultureInfo.InvariantCulture);
    }

    public static string ApplicationPrefix(int year) => $"HS{year}-";
    public static string ContractPrefix(int month, int year) => $"HD{month:00}{year % 100:00}-";
    public static string InvoicePrefix(int month, int year) => $"HĐ{month:00}{year % 100:00}-";
    public const string RepairPrefix = "SC-";
}
