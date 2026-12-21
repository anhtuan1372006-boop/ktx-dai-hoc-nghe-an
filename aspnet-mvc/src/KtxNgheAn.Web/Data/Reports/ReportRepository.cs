using System.Data;
using System.Text;
using Microsoft.Data.SqlClient;

namespace KtxNgheAn.Web.Data.Reports;

public sealed record DashboardStats(
    int TotalBeds, int OccupiedBeds, int MaintenanceRooms, int PendingApplications, int PriorityPendingApplications,
    int OpenRepairs, int UnpaidInvoices, long UnpaidAmount, int AwaitingConfirmation, int ActiveContracts, int PolicyStudents)
{
    public int OccupancyPercent => TotalBeds == 0 ? 0 : (int)Math.Round(OccupiedBeds * 100.0 / TotalBeds);
}

public sealed record FloorOccupancy(int Floor, int Rooms, int Beds, int Occupied, int Free)
{
    public int Percent => Beds == 0 ? 0 : (int)Math.Round(Occupied * 100.0 / Beds);
}

public sealed record RevenueRow(int Year, int Month, int Invoices, long Billed, long Collected, long Outstanding, long Exempted);

public sealed record GroupCount(string Group, int Living, int Total);

public sealed record PolicyRow(string Policy, int DiscountPercent, bool ExemptUtilities, int Students, int Living);

/// <summary>
/// Báo cáo thống kê viết bằng ADO.NET thuần: SqlConnection, SqlCommand có tham số,
/// SqlDataReader (nhiều tập kết quả) và thủ tục lưu trữ dbo.usp_OccupancyByFloor.
/// </summary>
public class ReportRepository(IConfiguration configuration)
{
    private readonly string _connectionString = configuration.GetConnectionString("KtxDb")
        ?? throw new InvalidOperationException("Thiếu chuỗi kết nối KtxDb.");

    private SqlConnection Open() => new(_connectionString);

    public async Task<DashboardStats> GetDashboardAsync(CancellationToken ct = default)
    {
        const string sql = """
            SELECT ISNULL(SUM(BedCount), 0), SUM(CASE WHEN IsUnderMaintenance = 1 THEN 1 ELSE 0 END) FROM dbo.Rooms;
            SELECT COUNT(*) FROM dbo.Students WHERE Status = 2;
            SELECT COUNT(*),
                   SUM(CASE WHEN fp.AllocationPriority > 0 AND fp.IsActive = 1 THEN 1 ELSE 0 END)
              FROM dbo.StayApplications a
              JOIN dbo.Students s ON s.Id = a.StudentId
              LEFT JOIN dbo.FeePolicies fp ON fp.Id = s.FeePolicyId
             WHERE a.Status = 1;
            SELECT COUNT(*) FROM dbo.RepairRequests WHERE Status <> 4;
            SELECT COUNT(*), ISNULL(SUM(CAST(t.Total AS bigint)), 0)
              FROM dbo.Invoices i
              CROSS APPLY (SELECT SUM(Amount) AS Total FROM dbo.InvoiceItems WHERE InvoiceId = i.Id) t
             WHERE i.Status = 1;
            SELECT COUNT(*) FROM dbo.Invoices WHERE Status = 2;
            SELECT COUNT(*) FROM dbo.Contracts WHERE Status IN (1, 2, 3);
            SELECT COUNT(*) FROM dbo.Students WHERE FeePolicyId IS NOT NULL AND Status = 2;
            """;
        await using var conn = Open();
        await conn.OpenAsync(ct);
        await using var cmd = new SqlCommand(sql, conn);
        await using var r = await cmd.ExecuteReaderAsync(ct);

        await r.ReadAsync(ct); int beds = r.GetInt32(0), maint = r.IsDBNull(1) ? 0 : r.GetInt32(1);
        await r.NextResultAsync(ct); await r.ReadAsync(ct); int occupied = r.GetInt32(0);
        await r.NextResultAsync(ct); await r.ReadAsync(ct); int pending = r.GetInt32(0), priority = r.IsDBNull(1) ? 0 : r.GetInt32(1);
        await r.NextResultAsync(ct); await r.ReadAsync(ct); int repairs = r.GetInt32(0);
        await r.NextResultAsync(ct); await r.ReadAsync(ct); int unpaid = r.GetInt32(0); long unpaidAmount = r.GetInt64(1);
        await r.NextResultAsync(ct); await r.ReadAsync(ct); int awaiting = r.GetInt32(0);
        await r.NextResultAsync(ct); await r.ReadAsync(ct); int contracts = r.GetInt32(0);
        await r.NextResultAsync(ct); await r.ReadAsync(ct); int policy = r.GetInt32(0);
        return new DashboardStats(beds, occupied, maint, pending, priority, repairs, unpaid, unpaidAmount, awaiting, contracts, policy);
    }

    /// <summary>Gọi thủ tục lưu trữ dbo.usp_OccupancyByFloor bằng CommandType.StoredProcedure.</summary>
    public async Task<List<FloorOccupancy>> GetOccupancyByFloorAsync(CancellationToken ct = default)
    {
        await using var conn = Open();
        await conn.OpenAsync(ct);
        await using var cmd = new SqlCommand("dbo.usp_OccupancyByFloor", conn) { CommandType = CommandType.StoredProcedure };
        await using var r = await cmd.ExecuteReaderAsync(ct);
        var list = new List<FloorOccupancy>();
        while (await r.ReadAsync(ct))
            list.Add(new FloorOccupancy(r.GetInt32(0), r.GetInt32(1), r.GetInt32(2), r.GetInt32(3), r.GetInt32(4)));
        return list;
    }

    /// <summary>Doanh thu theo kỳ trong một năm (tham số @Year).</summary>
    public async Task<List<RevenueRow>> GetRevenueAsync(int year, CancellationToken ct = default)
    {
        const string sql = """
            SELECT i.PeriodYear, i.PeriodMonth, COUNT(*),
                   ISNULL(SUM(CAST(t.Total AS bigint)), 0),
                   ISNULL(SUM(CASE WHEN i.Status = 3 THEN CAST(t.Total AS bigint) END), 0),
                   ISNULL(SUM(CASE WHEN i.Status <> 3 THEN CAST(t.Total AS bigint) END), 0),
                   SUM(CASE WHEN i.PaymentMethod = 4 THEN 1 ELSE 0 END)
              FROM dbo.Invoices i
              CROSS APPLY (SELECT SUM(Amount) AS Total FROM dbo.InvoiceItems WHERE InvoiceId = i.Id) t
             WHERE i.PeriodYear = @Year
             GROUP BY i.PeriodYear, i.PeriodMonth
             ORDER BY i.PeriodMonth;
            """;
        await using var conn = Open();
        await conn.OpenAsync(ct);
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add("@Year", SqlDbType.Int).Value = year;
        await using var r = await cmd.ExecuteReaderAsync(ct);
        var list = new List<RevenueRow>();
        while (await r.ReadAsync(ct))
            list.Add(new RevenueRow(r.GetInt32(0), r.GetInt32(1), r.GetInt32(2), r.GetInt64(3), r.GetInt64(4), r.GetInt64(5), r.GetInt32(6)));
        return list;
    }

    /// <summary>Số sinh viên theo quốc tịch.</summary>
    public async Task<List<GroupCount>> GetByNationalityAsync(CancellationToken ct = default)
    {
        const string sql = """
            SELECT Nationality, SUM(CASE WHEN Status = 2 THEN 1 ELSE 0 END), COUNT(*)
              FROM dbo.Students GROUP BY Nationality ORDER BY COUNT(*) DESC;
            """;
        var rows = await QueryAsync(sql, null, r => (Code: r.GetInt32(0), Living: r.GetInt32(1), Total: r.GetInt32(2)), ct);
        return rows.Select(x => new GroupCount(NationalityName(x.Code), x.Living, x.Total)).ToList();
    }

    /// <summary>Số sinh viên đang ở theo năm học (năm 1, 2, 3…), tính từ năm nhập học và năm học hiện tại.</summary>
    public async Task<List<GroupCount>> GetByStudyYearAsync(int academicYearStart, CancellationToken ct = default)
    {
        const string sql = """
            SELECT CASE WHEN CourseStartYear IS NULL THEN 0
                        WHEN @AcademicYear - CourseStartYear + 1 < 1 THEN 1
                        WHEN @AcademicYear - CourseStartYear + 1 > 5 THEN 6
                        ELSE @AcademicYear - CourseStartYear + 1 END AS StudyYear,
                   SUM(CASE WHEN Status = 2 THEN 1 ELSE 0 END), COUNT(*)
              FROM dbo.Students
             GROUP BY CASE WHEN CourseStartYear IS NULL THEN 0
                           WHEN @AcademicYear - CourseStartYear + 1 < 1 THEN 1
                           WHEN @AcademicYear - CourseStartYear + 1 > 5 THEN 6
                           ELSE @AcademicYear - CourseStartYear + 1 END
             ORDER BY StudyYear;
            """;
        var rows = await QueryAsync(sql, c => c.Parameters.Add("@AcademicYear", SqlDbType.Int).Value = academicYearStart,
            r => (Year: r.GetInt32(0), Living: r.GetInt32(1), Total: r.GetInt32(2)), ct);
        return rows.Select(x => new GroupCount(x.Year switch { 0 => "Chưa rõ khóa", 6 => "Năm 5 trở lên", var y => "Năm " + y }, x.Living, x.Total)).ToList();
    }

    public async Task<List<PolicyRow>> GetByPolicyAsync(CancellationToken ct = default)
    {
        const string sql = """
            SELECT fp.Name, fp.RoomFeeDiscountPercent, fp.ExemptUtilities, COUNT(s.Id), SUM(CASE WHEN s.Status = 2 THEN 1 ELSE 0 END)
              FROM dbo.FeePolicies fp LEFT JOIN dbo.Students s ON s.FeePolicyId = fp.Id
             GROUP BY fp.Id, fp.Name, fp.RoomFeeDiscountPercent, fp.ExemptUtilities, fp.AllocationPriority
             ORDER BY fp.AllocationPriority DESC, fp.Name;
            """;
        return await QueryAsync(sql, null, r => new PolicyRow(r.GetString(0), r.GetInt32(1), r.GetBoolean(2), r.GetInt32(3), r.IsDBNull(4) ? 0 : r.GetInt32(4)), ct);
    }

    /// <summary>Xuất danh sách hóa đơn chưa thanh toán ra CSV (UTF-8 có BOM để Excel đọc đúng tiếng Việt).</summary>
    public async Task<byte[]> ExportUnpaidCsvAsync(CancellationToken ct = default)
    {
        const string sql = """
            SELECT i.Code, s.Id, s.FullName, i.RoomCode, i.PeriodMonth, i.PeriodYear, i.DueDate, t.Total, i.Status
              FROM dbo.Invoices i
              JOIN dbo.Students s ON s.Id = i.StudentId
              CROSS APPLY (SELECT SUM(Amount) AS Total FROM dbo.InvoiceItems WHERE InvoiceId = i.Id) t
             WHERE i.Status IN (1, 2)
             ORDER BY i.DueDate, i.RoomCode, s.Id;
            """;
        var sb = new StringBuilder();
        sb.AppendLine("Mã hóa đơn,Mã SV,Họ tên,Phòng,Kỳ,Hạn thanh toán,Số tiền,Trạng thái");
        await using var conn = Open();
        await conn.OpenAsync(ct);
        await using var cmd = new SqlCommand(sql, conn);
        await using var r = await cmd.ExecuteReaderAsync(ct);
        while (await r.ReadAsync(ct))
        {
            var due = DateOnly.FromDateTime(r.GetDateTime(6));
            sb.AppendLine(string.Join(',',
                Csv(r.GetString(0)), Csv(r.GetString(1)), Csv(r.GetString(2)), Csv(r.GetString(3)),
                Csv($"{r.GetInt32(4):00}/{r.GetInt32(5)}"), Csv(due.ToString("dd/MM/yyyy")),
                r.IsDBNull(7) ? "0" : r.GetInt32(7).ToString(), Csv(r.GetInt32(8) == 1 ? "Chưa thanh toán" : "Chờ đối soát")));
        }
        return [.. Encoding.UTF8.GetPreamble(), .. Encoding.UTF8.GetBytes(sb.ToString())];
    }

    /// <summary>Chống chèn công thức vào Excel (CSV injection) và thoát dấu phẩy, ngoặc kép.</summary>
    public static string Csv(string value)
    {
        value ??= "";
        if (value.Length > 0 && "=+-@\t\r".Contains(value[0])) value = "'" + value;
        return "\"" + value.Replace("\"", "\"\"") + "\"";
    }

    private static string NationalityName(int code) => code switch
    {
        1 => "Việt Nam", 2 => "Lào", 3 => "Campuchia", _ => "Quốc tịch khác",
    };

    private async Task<List<T>> QueryAsync<T>(string sql, Action<SqlCommand>? bind, Func<SqlDataReader, T> map, CancellationToken ct)
    {
        await using var conn = Open();
        await conn.OpenAsync(ct);
        await using var cmd = new SqlCommand(sql, conn);
        bind?.Invoke(cmd);
        await using var r = await cmd.ExecuteReaderAsync(ct);
        var list = new List<T>();
        while (await r.ReadAsync(ct)) list.Add(map(r));
        return list;
    }
}
