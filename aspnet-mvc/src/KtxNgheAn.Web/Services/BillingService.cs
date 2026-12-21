using KtxNgheAn.Web.Data;
using KtxNgheAn.Web.Infrastructure;
using KtxNgheAn.Web.Models.Entities;
using Microsoft.EntityFrameworkCore;

namespace KtxNgheAn.Web.Services;

public sealed record BillingSummary(int Rooms, int InvoicesCreated, int SkippedExisting, int RoomsWithoutResidents, int RoomsMissingReadings, long TotalAmount);

public sealed class MeterInput
{
    public string RoomCode { get; set; } = "";
    public int ElectricStart { get; set; }
    public int? ElectricEnd { get; set; }
    public int WaterStart { get; set; }
    public int? WaterEnd { get; set; }
}

/// <summary>Ghi chỉ số điện nước và lập hóa đơn hằng tháng.</summary>
public class BillingService(KtxDbContext db, AuditService audit, IClock clock)
{
    /// <summary>
    /// Chia một khoản tiền cho n người theo đồng: mỗi người được phần nguyên, phần dư chia thêm 1 đồng
    /// cho những người đầu tiên. Tổng các phần luôn bằng đúng khoản tiền.
    /// </summary>
    public static int[] Split(int amount, int people)
    {
        if (people <= 0) throw new ArgumentOutOfRangeException(nameof(people));
        if (amount < 0) throw new ArgumentOutOfRangeException(nameof(amount));
        var share = amount / people;
        var remainder = amount % people;
        return Enumerable.Range(0, people).Select(i => share + (i < remainder ? 1 : 0)).ToArray();
    }

    public sealed record Charge(int Room, int Electric, int Water, bool Utilities);

    /// <summary>Áp dụng chính sách miễn giảm: giảm tiền phòng theo %, có thể miễn luôn điện nước.</summary>
    public static Charge ApplyPolicy(int roomFee, int electric, int water, FeePolicy? policy)
    {
        if (policy is null) return new Charge(roomFee, electric, water, true);
        var pct = Math.Clamp(policy.RoomFeeDiscountPercent, 0, 100);
        var room = roomFee - (int)((long)roomFee * pct / 100);
        return policy.ExemptUtilities ? new Charge(room, 0, 0, false) : new Charge(room, electric, water, true);
    }

    private static string Clip(string s, int max = 120) => s.Length <= max ? s : s[..max];

    public async Task<UtilityPrice> CurrentPriceAsync(DateOnly day, CancellationToken ct = default) =>
        await db.UtilityPrices.Where(p => p.EffectiveFrom <= day).OrderByDescending(p => p.EffectiveFrom).FirstOrDefaultAsync(ct)
        ?? new UtilityPrice { ElectricPerKwh = 2000, WaterPerM3 = 10000, EffectiveFrom = DateOnly.MinValue };

    /// <summary>Tạo sẵn bảng chỉ số của kỳ: chỉ số đầu kỳ lấy từ chỉ số cuối kỳ trước.</summary>
    public async Task<List<MeterReading>> GetOrCreatePeriodAsync(int year, int month, CancellationToken ct = default)
    {
        var existing = await db.MeterReadings.Where(m => m.PeriodYear == year && m.PeriodMonth == month).ToListAsync(ct);
        var roomCodes = await db.Rooms.OrderBy(r => r.Code).Select(r => r.Code).ToListAsync(ct);
        var missing = roomCodes.Except(existing.Select(m => m.RoomCode)).ToList();
        if (missing.Count > 0)
        {
            var (py, pm) = month == 1 ? (year - 1, 12) : (year, month - 1);
            var previous = await db.MeterReadings.Where(m => m.PeriodYear == py && m.PeriodMonth == pm)
                .ToDictionaryAsync(m => m.RoomCode, ct);
            foreach (var code in missing)
            {
                previous.TryGetValue(code, out var prev);
                var reading = new MeterReading
                {
                    PeriodYear = year, PeriodMonth = month, RoomCode = code,
                    ElectricStart = prev?.ElectricEnd ?? prev?.ElectricStart ?? 0,
                    WaterStart = prev?.WaterEnd ?? prev?.WaterStart ?? 0,
                };
                db.MeterReadings.Add(reading);
                existing.Add(reading);
            }
            await db.SaveChangesAsync(ct);
        }
        return existing.OrderBy(m => m.RoomCode).ToList();
    }

    public async Task<ServiceResult> SaveReadingsAsync(int year, int month, IReadOnlyList<MeterInput> inputs, string adminUser, CancellationToken ct = default)
    {
        var errors = new List<string>();
        foreach (var i in inputs)
        {
            if (i.ElectricStart < 0 || i.WaterStart < 0) errors.Add($"{i.RoomCode}: chỉ số không được âm.");
            if (i.ElectricEnd < i.ElectricStart) errors.Add($"{i.RoomCode}: chỉ số điện cuối kỳ nhỏ hơn đầu kỳ.");
            if (i.WaterEnd < i.WaterStart) errors.Add($"{i.RoomCode}: chỉ số nước cuối kỳ nhỏ hơn đầu kỳ.");
        }
        if (errors.Count > 0) return ServiceResult.Fail(string.Join(" ", errors.Take(6)) + (errors.Count > 6 ? $" (và {errors.Count - 6} lỗi khác)" : ""));

        var readings = await db.MeterReadings.Where(m => m.PeriodYear == year && m.PeriodMonth == month).ToDictionaryAsync(m => m.RoomCode, ct);
        var changed = 0;
        foreach (var i in inputs)
        {
            if (!readings.TryGetValue(i.RoomCode, out var r)) return ServiceResult.Fail($"Không có phòng {i.RoomCode} trong kỳ này.");
            if (r.IsInvoiced)
            {
                if (r.ElectricStart != i.ElectricStart || r.ElectricEnd != i.ElectricEnd || r.WaterStart != i.WaterStart || r.WaterEnd != i.WaterEnd)
                    return ServiceResult.Fail($"Phòng {i.RoomCode} đã lập hóa đơn kỳ này, không sửa được chỉ số.");
                continue;
            }
            if (r.ElectricStart == i.ElectricStart && r.ElectricEnd == i.ElectricEnd && r.WaterStart == i.WaterStart && r.WaterEnd == i.WaterEnd) continue;
            r.ElectricStart = i.ElectricStart; r.ElectricEnd = i.ElectricEnd;
            r.WaterStart = i.WaterStart; r.WaterEnd = i.WaterEnd;
            r.ReadDate = clock.Today;
            changed++;
        }
        if (changed > 0) audit.Add(adminUser, "Ghi chỉ số điện nước", $"Kỳ {month:00}/{year}: cập nhật {changed} phòng");
        await db.SaveChangesAsync(ct);
        return ServiceResult.Ok(changed == 0 ? "Không có chỉ số nào thay đổi." : $"Đã lưu chỉ số của {changed} phòng.");
    }

    /// <summary>
    /// Lập hóa đơn kỳ: tiền phòng theo hợp đồng + tiền điện nước của phòng chia đều cho sinh viên đang ở.
    /// Chạy lại nhiều lần không tạo trùng (đã có hóa đơn thì bỏ qua).
    /// </summary>
    public async Task<ServiceResult<BillingSummary>> GenerateInvoicesAsync(int year, int month, DateOnly dueDate, string adminUser, CancellationToken ct = default)
    {
        if (month is < 1 or > 12) return ServiceResult<BillingSummary>.Fail("Tháng không hợp lệ.");
        var periodStart = new DateOnly(year, month, 1);
        if (dueDate < periodStart) return ServiceResult<BillingSummary>.Fail("Hạn thanh toán phải sau ngày đầu kỳ.");

        await using var tx = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, ct);
        var price = await CurrentPriceAsync(periodStart.AddMonths(1).AddDays(-1), ct);
        var readings = await db.MeterReadings.Where(m => m.PeriodYear == year && m.PeriodMonth == month && !m.IsInvoiced)
            .OrderBy(m => m.RoomCode).ToListAsync(ct);
        var residents = await db.Students.Include(s => s.FeePolicy).Where(s => s.Status == ResidencyStatus.Living && s.RoomCode != null)
            .OrderBy(s => s.RoomCode).ThenBy(s => s.BedNumber).ToListAsync(ct);
        var periodEnd = periodStart.AddMonths(1).AddDays(-1);
        var byRoom = residents.GroupBy(s => s.RoomCode!).ToDictionary(g => g.Key, g => g.ToList());
        var fees = await db.Contracts.Where(c => ContractService.LiveStatuses.Contains(c.Status))
            .Select(c => new { c.StudentId, c.RoomCode, c.MonthlyFee }).ToListAsync(ct);
        var roomFees = await db.Rooms.ToDictionaryAsync(r => r.Code, r => r.MonthlyFee, ct);
        var billed = (await db.Invoices.Where(i => i.PeriodYear == year && i.PeriodMonth == month).Select(i => i.StudentId).ToListAsync(ct)).ToHashSet();

        var prefix = CodeGenerator.InvoicePrefix(month, year);
        var codes = await db.Invoices.Where(i => i.Code.StartsWith(prefix)).Select(i => i.Code).ToListAsync(ct);
        int created = 0, skipped = 0, empty = 0, incomplete = 0, rooms = 0; long total = 0;
        var label = $"{month:00}/{year}";

        foreach (var r in readings)
        {
            if (!r.IsComplete) { incomplete++; continue; }
            if (!byRoom.TryGetValue(r.RoomCode, out var people) || people.Count == 0)
            {
                r.IsInvoiced = true; empty++; continue;
            }
            rooms++;
            var kwh = r.ElectricEnd!.Value - r.ElectricStart;
            var m3 = r.WaterEnd!.Value - r.WaterStart;
            var electric = Split(kwh * price.ElectricPerKwh, people.Count);
            var water = Split(m3 * price.WaterPerM3, people.Count);
            for (var k = 0; k < people.Count; k++)
            {
                var s = people[k];
                if (billed.Contains(s.Id)) { skipped++; continue; }
                var fee = fees.FirstOrDefault(f => f.StudentId == s.Id && f.RoomCode == s.RoomCode)?.MonthlyFee ?? roomFees[r.RoomCode];
                var policy = StudentPolicy.ActivePolicy(s, periodEnd);
                var charge = ApplyPolicy(fee, electric[k], water[k], policy);
                var policyNote = policy is null ? "" : $" – {policy.Name}";
                var code = CodeGenerator.Next(codes, prefix, 3);
                codes.Add(code);
                var invoice = new Invoice
                {
                    Code = code, StudentId = s.Id, RoomCode = r.RoomCode, PeriodYear = year, PeriodMonth = month,
                    DueDate = dueDate, Status = InvoiceStatus.Unpaid,
                    Items =
                    [
                        new InvoiceItem
                        {
                            Name = Clip($"Tiền phòng (tháng {label})" + (charge.Room < fee ? $", giảm {policy!.RoomFeeDiscountPercent}%{policyNote}" : "")),
                            Amount = charge.Room,
                        },
                        new InvoiceItem
                        {
                            Name = Clip($"Tiền điện ({kwh} kWh × {Format.Money(price.ElectricPerKwh)} ÷ {people.Count} người)" + (charge.Utilities ? "" : $", miễn{policyNote}")),
                            Amount = charge.Electric,
                        },
                        new InvoiceItem
                        {
                            Name = Clip($"Tiền nước ({m3} m³ × {Format.Money(price.WaterPerM3)} ÷ {people.Count} người)" + (charge.Utilities ? "" : $", miễn{policyNote}")),
                            Amount = charge.Water,
                        },
                    ],
                };
                if (invoice.Total == 0)
                {
                    // Được miễn toàn bộ: hóa đơn vẫn lập để lưu vết nhưng tự ghi nhận đã thanh toán.
                    invoice.Status = InvoiceStatus.Paid;
                    invoice.PaymentMethod = PaymentMethod.Exempt;
                    invoice.PaidAt = clock.Now;
                    invoice.AdminNote = Clip("Miễn phí theo chính sách: " + policy!.Name, 300);
                }
                db.Invoices.Add(invoice);
                total += invoice.Total;
                created++;
            }
            r.IsInvoiced = true;
        }

        if (created > 0)
        {
            db.Notifications.Add(new Notification
            {
                CreatedAt = clock.Now, Category = "Tài chính", Title = $"Hóa đơn tháng {label} đã được phát hành",
                Summary = $"Vui lòng thanh toán trước ngày {Format.Date(dueDate)}.",
                Body = $"Ban quản lý đã lập hóa đơn tiền phòng và điện nước tháng {label}. Hạn thanh toán: {Format.Date(dueDate)}. Xem chi tiết trong mục Hóa đơn.",
            });
        }
        audit.Add(adminUser, "Lập hóa đơn", $"Kỳ {label}: {created} hóa đơn, {Format.Money(total)}");
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        var summary = new BillingSummary(rooms, created, skipped, empty, incomplete, total);
        var msg = $"Đã lập {created} hóa đơn cho {rooms} phòng, tổng {Format.Money(total)}.";
        if (skipped > 0) msg += $" Bỏ qua {skipped} sinh viên đã có hóa đơn kỳ này.";
        if (incomplete > 0) msg += $" {incomplete} phòng chưa ghi đủ chỉ số nên chưa lập.";
        return ServiceResult<BillingSummary>.Ok(summary, msg);
    }
}
