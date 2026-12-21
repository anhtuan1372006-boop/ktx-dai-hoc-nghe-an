using System.Security.Claims;
using KtxNgheAn.Web.Data;
using KtxNgheAn.Web.Infrastructure;
using KtxNgheAn.Web.Models.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KtxNgheAn.Web.ViewComponents;

public sealed record PortalNavModel(bool IsAdmin, int PendingApplications, int AwaitingPayments, int OpenRepairs, int UnpaidInvoices, int NewNotifications);

/// <summary>Thanh điều hướng của cổng quản lý / sinh viên, kèm số việc cần xử lý.</summary>
public class PortalNavViewComponent(KtxDbContext db, IClock clock) : ViewComponent
{
    public async Task<IViewComponentResult> InvokeAsync()
    {
        var user = (ClaimsPrincipal)User;
        if (user.IsInRole(nameof(UserRole.Admin)))
        {
            var pending = await db.StayApplications.CountAsync(a => a.Status == ApplicationStatus.Pending);
            var awaiting = await db.Invoices.CountAsync(i => i.Status == InvoiceStatus.AwaitingConfirmation);
            var repairs = await db.RepairRequests.CountAsync(r => r.Status == RepairStatus.New);
            var contacts = await db.ContactMessages.CountAsync(m => !m.IsHandled);
            return View(new PortalNavModel(true, pending, awaiting, repairs, 0, contacts));
        }
        var id = user.FindFirstValue(AuthClaims.StudentId) ?? "";
        var unpaid = await db.Invoices.CountAsync(i => i.StudentId == id && i.Status == InvoiceStatus.Unpaid);
        var since = clock.Now.AddDays(-7);
        var news = await db.Notifications.CountAsync(n => (n.StudentId == null || n.StudentId == id) && n.CreatedAt >= since);
        var open = await db.RepairRequests.CountAsync(r => r.StudentId == id && r.Status != RepairStatus.Completed);
        return View(new PortalNavModel(false, 0, 0, open, unpaid, news));
    }
}
