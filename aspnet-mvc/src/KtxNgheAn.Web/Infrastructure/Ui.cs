using System.Text.Encodings.Web;
using KtxNgheAn.Web.Models.Entities;
using Microsoft.AspNetCore.Html;
using Microsoft.AspNetCore.Http.Extensions;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.AspNetCore.Mvc.Rendering;

namespace KtxNgheAn.Web.Infrastructure;

/// <summary>Các thành phần giao diện dùng chung trong View: nhãn trạng thái, tiền tệ, danh sách chọn.</summary>
public static class Ui
{
    public static IHtmlContent Badge(string text, string tone) =>
        new HtmlString($"<span class=\"badge-status tone-{tone}\">{HtmlEncoder.Default.Encode(text)}</span>");

    public static IHtmlContent Status(ResidencyStatus s) => Badge(s.Label(), s switch
    {
        ResidencyStatus.Living => "green", ResidencyStatus.WaitingForRoom => "amber", _ => "gray",
    });

    public static IHtmlContent Status(ApplicationStatus s) => Badge(s.Label(), s switch
    {
        ApplicationStatus.Pending => "amber", ApplicationStatus.NeedsMoreInfo => "blue", ApplicationStatus.Approved => "green",
        ApplicationStatus.Rejected => "red", _ => "gray",
    });

    public static IHtmlContent Status(ContractStatus s) => Badge(s.Label(), s switch
    {
        ContractStatus.AwaitingHandover => "amber", ContractStatus.Active => "green", ContractStatus.Extended => "blue", _ => "gray",
    });

    public static IHtmlContent Status(Invoice i, DateOnly today)
    {
        if (i.Status == InvoiceStatus.Paid && i.PaymentMethod == PaymentMethod.Exempt) return Badge("Miễn phí", "violet");
        if (i.Status == InvoiceStatus.Unpaid && i.DueDate < today) return Badge("Quá hạn", "red");
        return Badge(i.Status.Label(), i.Status switch
        {
            InvoiceStatus.Paid => "green", InvoiceStatus.AwaitingConfirmation => "blue", _ => "amber",
        });
    }

    public static IHtmlContent Status(RepairStatus s) => Badge(s.Label(), s switch
    {
        RepairStatus.New => "amber", RepairStatus.Assigned => "blue", RepairStatus.InProgress => "violet", _ => "green",
    });

    public static IHtmlContent Priority(RepairPriority p) => Badge(p.Label(), p switch
    {
        RepairPriority.High => "red", RepairPriority.Medium => "amber", _ => "gray",
    });

    public static IHtmlContent Level(RuleLevel l) => Badge(l.Label(), l switch
    {
        RuleLevel.Serious => "red", RuleLevel.Warning => "amber", _ => "blue",
    });

    public static IHtmlContent Nationality(Nationality n) => Badge(n.Label(), n switch
    {
        Models.Entities.Nationality.Laos => "violet", Models.Entities.Nationality.Cambodia => "blue",
        Models.Entities.Nationality.Vietnam => "gray", _ => "gray",
    });

    public static IHtmlContent PolicyBadge(FeePolicy? p) =>
        p is null ? HtmlString.Empty : Badge(p.Name + (p.RoomFeeDiscountPercent > 0 ? $" · giảm {p.RoomFeeDiscountPercent}%" : ""), p.IsActive ? "violet" : "gray");

    public static IHtmlContent PriorityFlag(FeePolicy? p) =>
        p is { IsActive: true, AllocationPriority: > 0 } ? Badge("Ưu tiên", "red") : HtmlString.Empty;

    public static IEnumerable<SelectListItem> EnumOptions<TEnum>(TEnum? selected = null, string? emptyText = null) where TEnum : struct, Enum
    {
        if (emptyText is not null) yield return new SelectListItem(emptyText, "", selected is null);
        foreach (var v in Enum.GetValues<TEnum>())
            yield return new SelectListItem(v.Label(), Convert.ToInt32(v).ToString(), selected.HasValue && selected.Value.Equals(v));
    }

    /// <summary>Đường dẫn tới trang khác, giữ nguyên các tham số lọc hiện tại.</summary>
    public static string PageUrl(HttpRequest request, int page)
    {
        var query = QueryHelpers.ParseQuery(request.QueryString.Value);
        var qb = new QueryBuilder();
        foreach (var (k, v) in query)
            if (!k.Equals("page", StringComparison.OrdinalIgnoreCase))
                foreach (var item in v) if (!string.IsNullOrEmpty(item)) qb.Add(k, item);
        if (page > 1) qb.Add("page", page.ToString());
        return request.PathBase + request.Path + qb.ToQueryString();
    }

    /// <summary>Các số trang cần hiện (0 = dấu …).</summary>
    public static IEnumerable<int> PageWindow(int page, int pages)
    {
        var set = new SortedSet<int> { 1, pages };
        for (var p = page - 2; p <= page + 2; p++) if (p >= 1 && p <= pages) set.Add(p);
        var prev = 0;
        foreach (var p in set)
        {
            if (prev != 0 && p - prev > 1) yield return 0;
            yield return p;
            prev = p;
        }
    }

    public static PagerInfo Pager<T>(Paged<T> p) => new(p.Page, p.Pages, p.From, p.To, p.Total);

    /// <summary>Lớp "active" cho mục điều hướng đang mở.</summary>
    public static string Active(Microsoft.AspNetCore.Mvc.Rendering.ViewContext ctx, string controller, string? action = null)
    {
        var c = ctx.RouteData.Values["controller"] as string;
        var a = ctx.RouteData.Values["action"] as string;
        return string.Equals(c, controller, StringComparison.OrdinalIgnoreCase)
            && (action is null || string.Equals(a, action, StringComparison.OrdinalIgnoreCase)) ? "active" : "";
    }

    /// <summary>Địa chỉ nút "Cổng sinh viên" trên đầu trang: trang quản lý, trang sinh viên hoặc trang đăng nhập.</summary>
    public static string PortalUrl(System.Security.Claims.ClaimsPrincipal user) =>
        user.Identity?.IsAuthenticated != true ? "/tai-khoan/dang-nhap" : user.IsInRole("Admin") ? "/quan-ly" : "/sinh-vien";

    public static string PortalLabel(System.Security.Claims.ClaimsPrincipal user) =>
        user.Identity?.IsAuthenticated != true ? "Cổng sinh viên" : user.IsInRole("Admin") ? "Trang quản lý" : "Trang sinh viên";

    public static string Money(int v) => Format.Money(v);
    public static string Money(long v) => Format.Money(v);
}

public sealed record PagerInfo(int Page, int Pages, int From, int To, int Total);
