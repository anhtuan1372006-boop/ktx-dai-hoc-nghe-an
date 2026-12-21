using KtxNgheAn.Web.Data;
using KtxNgheAn.Web.Models.Entities;
using Microsoft.EntityFrameworkCore;

namespace KtxNgheAn.Web.Services;

public enum BedState { Free, Occupied, Requested }

public sealed record BedInfo(int Number, BedState State, string? StudentId, string? StudentName);

public sealed record RoomSummary(Room Room, int Occupied, int Requested)
{
    public int Free => Room.IsUnderMaintenance ? 0 : Math.Max(0, Room.BedCount - Occupied - Requested);
}

public sealed class RoomSearch
{
    public int? Floor { get; set; }
    public int? Beds { get; set; }
    public string? Amenity { get; set; }
    public bool OnlyAvailable { get; set; }
    public string? Keyword { get; set; }
    public string Sort { get; set; } = "code";
}

public class RoomService(KtxDbContext db)
{
    public static readonly ApplicationStatus[] OpenApplicationStatuses = [ApplicationStatus.Pending, ApplicationStatus.NeedsMoreInfo];

    /// <summary>Tìm phòng bằng LINQ, kèm số giường đang ở và đang được đăng ký.</summary>
    public async Task<List<RoomSummary>> SearchAsync(RoomSearch q, CancellationToken ct = default)
    {
        var rooms = db.Rooms.AsNoTracking().Include(r => r.Amenities).ThenInclude(a => a.Amenity).AsQueryable();
        if (q.Floor is > 0) rooms = rooms.Where(r => r.Floor == q.Floor);
        if (q.Beds is > 0) rooms = rooms.Where(r => r.BedCount == q.Beds);
        if (!string.IsNullOrWhiteSpace(q.Amenity)) rooms = rooms.Where(r => r.Amenities.Any(a => a.AmenityCode == q.Amenity));
        if (!string.IsNullOrWhiteSpace(q.Keyword))
        {
            var key = q.Keyword.Trim().ToUpperInvariant();
            rooms = rooms.Where(r => r.Code.Contains(key));
        }

        var occupied = await db.Students.Where(s => s.Status == ResidencyStatus.Living && s.RoomCode != null)
            .GroupBy(s => s.RoomCode!).Select(g => new { Room = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Room, x => x.Count, ct);
        var requested = await db.StayApplications.Where(a => OpenApplicationStatuses.Contains(a.Status))
            .GroupBy(a => a.RoomCode).Select(g => new { Room = g.Key, Count = g.Select(a => a.BedNumber).Distinct().Count() })
            .ToDictionaryAsync(x => x.Room, x => x.Count, ct);

        var list = (await rooms.ToListAsync(ct))
            .Select(r => new RoomSummary(r, occupied.GetValueOrDefault(r.Code), requested.GetValueOrDefault(r.Code)))
            .Where(s => !q.OnlyAvailable || s.Free > 0);

        list = q.Sort switch
        {
            "price" => list.OrderBy(s => s.Room.MonthlyFee).ThenBy(s => s.Room.Code),
            "free" => list.OrderByDescending(s => s.Free).ThenBy(s => s.Room.Code),
            _ => list.OrderBy(s => s.Room.Floor).ThenBy(s => s.Room.Code),
        };
        return list.ToList();
    }

    /// <summary>Cập nhật phí, tình trạng bảo trì và tiện ích của phòng. Phí mới chỉ áp dụng cho hợp đồng ký sau.</summary>
    public async Task<Infrastructure.ServiceResult> UpdateAsync(string code, int monthlyFee, bool maintenance, IEnumerable<string> amenities,
        AuditService audit, string adminUser, CancellationToken ct = default)
    {
        var room = await db.Rooms.Include(r => r.Amenities).FirstOrDefaultAsync(r => r.Code == code, ct);
        if (room is null) return Infrastructure.ServiceResult.Fail("Không tìm thấy phòng " + code + ".");
        if (monthlyFee is < 0 or > 10_000_000) return Infrastructure.ServiceResult.Fail("Phí từ 0 đến 10.000.000 đ.");
        if (maintenance && !room.IsUnderMaintenance)
        {
            if (await db.Students.AnyAsync(s => s.RoomCode == code && s.Status == ResidencyStatus.Living, ct))
                return Infrastructure.ServiceResult.Fail($"Phòng {code} đang có sinh viên ở. Hãy chuyển sinh viên sang phòng khác trước khi bảo trì.");
            if (await db.StayApplications.AnyAsync(a => a.RoomCode == code && OpenApplicationStatuses.Contains(a.Status), ct))
                return Infrastructure.ServiceResult.Fail($"Phòng {code} đang có hồ sơ chờ duyệt. Hãy xử lý các hồ sơ đó trước.");
        }
        var valid = await db.Amenities.Select(a => a.Code).ToListAsync(ct);
        var wanted = amenities.Where(valid.Contains).Distinct().ToHashSet();
        room.Amenities.RemoveAll(a => !wanted.Contains(a.AmenityCode));
        foreach (var a in wanted.Where(w => room.Amenities.All(x => x.AmenityCode != w)))
            room.Amenities.Add(new RoomAmenity { RoomCode = code, AmenityCode = a });
        var feeChanged = room.MonthlyFee != monthlyFee;
        audit.Add(adminUser, "Cập nhật phòng", $"{code}: phí {room.MonthlyFee} → {monthlyFee}, bảo trì: {(maintenance ? "có" : "không")}");
        room.MonthlyFee = monthlyFee;
        room.IsUnderMaintenance = maintenance;
        await db.SaveChangesAsync(ct);
        return Infrastructure.ServiceResult.Ok(feeChanged
            ? $"Đã lưu phòng {code}. Phí mới áp dụng cho hợp đồng ký từ nay; hợp đồng đang có giữ nguyên mức phí đã ký."
            : $"Đã lưu phòng {code}.");
    }

    /// <summary>Sơ đồ giường của một phòng.</summary>
    public async Task<List<BedInfo>> GetBedMapAsync(string roomCode, CancellationToken ct = default)
    {
        var room = await db.Rooms.AsNoTracking().FirstOrDefaultAsync(r => r.Code == roomCode, ct);
        if (room is null) return [];
        var residents = await db.Students.AsNoTracking()
            .Where(s => s.RoomCode == roomCode && s.Status == ResidencyStatus.Living)
            .Select(s => new { s.BedNumber, s.Id, s.FullName }).ToListAsync(ct);
        var requests = await db.StayApplications.AsNoTracking()
            .Where(a => a.RoomCode == roomCode && OpenApplicationStatuses.Contains(a.Status))
            .Select(a => a.BedNumber).ToListAsync(ct);

        return Enumerable.Range(1, room.BedCount).Select(n =>
        {
            var r = residents.FirstOrDefault(x => x.BedNumber == n);
            if (r is not null) return new BedInfo(n, BedState.Occupied, r.Id, r.FullName);
            return new BedInfo(n, requests.Contains(n) ? BedState.Requested : BedState.Free, null, null);
        }).ToList();
    }

    /// <summary>Kiểm tra một giường còn nhận được sinh viên (bỏ qua hồ sơ đang xét, nếu có).</summary>
    public async Task<ServiceCheck> CheckBedAsync(string roomCode, int bed, int? ignoreApplicationId = null, CancellationToken ct = default)
    {
        var room = await db.Rooms.AsNoTracking().FirstOrDefaultAsync(r => r.Code == roomCode, ct);
        if (room is null) return ServiceCheck.Fail("Không tìm thấy phòng " + roomCode + ".");
        if (room.IsUnderMaintenance) return ServiceCheck.Fail("Phòng " + roomCode + " đang bảo trì, chưa nhận sinh viên.");
        if (bed < 1 || bed > room.BedCount) return ServiceCheck.Fail($"Phòng {roomCode} chỉ có giường 1 đến {room.BedCount}.");
        if (await db.Students.AnyAsync(s => s.RoomCode == roomCode && s.BedNumber == bed && s.Status == ResidencyStatus.Living, ct))
            return ServiceCheck.Fail($"Giường {bed} phòng {roomCode} đã có sinh viên ở.");
        if (await db.StayApplications.AnyAsync(a => a.RoomCode == roomCode && a.BedNumber == bed
                && OpenApplicationStatuses.Contains(a.Status) && a.Id != ignoreApplicationId, ct))
            return ServiceCheck.Fail($"Giường {bed} phòng {roomCode} đang có hồ sơ khác chờ duyệt.");
        return ServiceCheck.Ok(room);
    }
}

public sealed record ServiceCheck(bool Succeeded, string Message, Room? Room)
{
    public static ServiceCheck Ok(Room room) => new(true, "", room);
    public static ServiceCheck Fail(string message) => new(false, message, null);
}
