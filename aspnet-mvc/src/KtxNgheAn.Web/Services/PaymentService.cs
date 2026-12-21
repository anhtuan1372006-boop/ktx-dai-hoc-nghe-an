using System.Text.RegularExpressions;
using KtxNgheAn.Web.Data;
using KtxNgheAn.Web.Infrastructure;
using KtxNgheAn.Web.Models.Entities;
using Microsoft.EntityFrameworkCore;

namespace KtxNgheAn.Web.Services;

/// <summary>Thanh toán hóa đơn: sinh viên báo đã nộp, Ban quản lý đối soát xác nhận hoặc trả lại.</summary>
public partial class PaymentService(KtxDbContext db, AuditService audit, IClock clock)
{
    [GeneratedRegex("^[A-Za-z0-9._/-]{4,40}$")]
    private static partial Regex RefPattern();

    public async Task<ServiceResult> SubmitAsync(string studentId, int invoiceId, PaymentMethod method, string transactionRef, CancellationToken ct = default)
    {
        var invoice = await db.Invoices.FirstOrDefaultAsync(i => i.Id == invoiceId && i.StudentId == studentId, ct);
        if (invoice is null) return ServiceResult.Fail("Không tìm thấy hóa đơn.");
        if (invoice.Status != InvoiceStatus.Unpaid) return ServiceResult.Fail("Hóa đơn này đã được báo thanh toán.");
        if (!Enum.IsDefined(method) || method == PaymentMethod.Exempt) return ServiceResult.Fail("Vui lòng chọn hình thức thanh toán.");
        transactionRef = (transactionRef ?? "").Trim();
        if (method != PaymentMethod.Counter && !RefPattern().IsMatch(transactionRef))
            return ServiceResult.Fail("Mã giao dịch gồm 4–40 ký tự chữ, số hoặc . _ / -");
        if (method == PaymentMethod.Counter && transactionRef.Length > 0 && !RefPattern().IsMatch(transactionRef))
            return ServiceResult.Fail("Số biên lai gồm 4–40 ký tự chữ, số hoặc . _ / -");

        invoice.Status = InvoiceStatus.AwaitingConfirmation;
        invoice.PaymentMethod = method;
        invoice.TransactionRef = transactionRef.Length > 0 ? transactionRef : null;
        invoice.SubmittedAt = clock.Now;
        invoice.AdminNote = "";
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok($"Đã ghi nhận thanh toán hóa đơn {invoice.Code}. Ban quản lý sẽ đối soát và xác nhận.");
    }

    public async Task<ServiceResult> ConfirmAsync(int invoiceId, string adminUser, CancellationToken ct = default)
    {
        var invoice = await db.Invoices.Include(i => i.Items).FirstOrDefaultAsync(i => i.Id == invoiceId, ct);
        if (invoice is null) return ServiceResult.Fail("Không tìm thấy hóa đơn.");
        if (invoice.Status == InvoiceStatus.Paid) return ServiceResult.Fail("Hóa đơn đã được xác nhận trước đó.");
        // Thu tại quầy: Ban quản lý được xác nhận trực tiếp hóa đơn chưa thanh toán.
        invoice.Status = InvoiceStatus.Paid;
        invoice.PaidAt = clock.Now;
        invoice.PaymentMethod ??= PaymentMethod.Counter;
        db.Notifications.Add(new Notification
        {
            StudentId = invoice.StudentId, CreatedAt = clock.Now, Category = "Tài chính",
            Title = $"Đã nhận thanh toán hóa đơn {invoice.Code}",
            Summary = $"Ban quản lý đã xác nhận {Format.Money(invoice.Total)} cho kỳ {invoice.Period}.",
            Body = $"Hóa đơn {invoice.Code} kỳ {invoice.Period} ({Format.Money(invoice.Total)}) đã được xác nhận thanh toán.",
        });
        audit.Add(adminUser, "Xác nhận thanh toán", $"{invoice.Code}: {invoice.StudentId}, {Format.Money(invoice.Total)}");
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok($"Đã xác nhận thanh toán hóa đơn {invoice.Code}.");
    }

    public async Task<ServiceResult> RejectAsync(int invoiceId, string reason, string adminUser, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(reason)) return ServiceResult.Fail("Vui lòng ghi lý do trả lại.");
        var invoice = await db.Invoices.FirstOrDefaultAsync(i => i.Id == invoiceId, ct);
        if (invoice is null) return ServiceResult.Fail("Không tìm thấy hóa đơn.");
        if (invoice.Status != InvoiceStatus.AwaitingConfirmation) return ServiceResult.Fail("Chỉ trả lại được hóa đơn đang chờ đối soát.");
        invoice.Status = InvoiceStatus.Unpaid;
        invoice.AdminNote = reason.Trim();
        invoice.SubmittedAt = null;
        db.Notifications.Add(new Notification
        {
            StudentId = invoice.StudentId, CreatedAt = clock.Now, Category = "Tài chính",
            Title = $"Chưa xác nhận được thanh toán hóa đơn {invoice.Code}", Summary = reason.Trim(), Body = reason.Trim(),
        });
        audit.Add(adminUser, "Trả lại thanh toán", $"{invoice.Code}: {reason.Trim()}");
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok($"Đã trả lại hóa đơn {invoice.Code} về trạng thái chưa thanh toán.");
    }
}
