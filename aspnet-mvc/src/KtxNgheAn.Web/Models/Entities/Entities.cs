using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace KtxNgheAn.Web.Models.Entities;

/// <summary>Phòng ở (bảng Rooms).</summary>
public class Room
{
    [Key, StringLength(10)]
    public string Code { get; set; } = "";

    [StringLength(10)]
    public string Building { get; set; } = "";

    public int Floor { get; set; }

    public int BedCount { get; set; }

    /// <summary>Phí lưu trú (đồng/tháng/sinh viên).</summary>
    public int MonthlyFee { get; set; }

    public bool IsUnderMaintenance { get; set; }

    [StringLength(60)]
    public string ImageName { get; set; } = "room_a302";

    public List<RoomAmenity> Amenities { get; set; } = [];
    public List<Student> Residents { get; set; } = [];
}

/// <summary>Tiện ích (Wi-Fi, bàn học, điều hòa…).</summary>
public class Amenity
{
    [Key, StringLength(20)]
    public string Code { get; set; } = "";

    [StringLength(60)]
    public string Name { get; set; } = "";

    public List<RoomAmenity> Rooms { get; set; } = [];
}

/// <summary>Bảng nối nhiều – nhiều giữa Phòng và Tiện ích.</summary>
public class RoomAmenity
{
    public string RoomCode { get; set; } = "";
    public Room? Room { get; set; }
    public string AmenityCode { get; set; } = "";
    public Amenity? Amenity { get; set; }
}

/// <summary>Sinh viên, gồm cả danh sách chuẩn do trường cung cấp.</summary>
public class Student
{
    [Key, StringLength(12)]
    public string Id { get; set; } = "";

    [StringLength(100)]
    public string FullName { get; set; } = "";

    [StringLength(10)]
    public string Gender { get; set; } = "";

    public DateOnly DateOfBirth { get; set; }

    /// <summary>4 số cuối căn cước công dân, dùng để kích hoạt tài khoản.</summary>
    [StringLength(4)]
    public string IdCardLast4 { get; set; } = "";

    [StringLength(120)]
    public string Email { get; set; } = "";

    [StringLength(15)]
    public string Phone { get; set; } = "";

    [StringLength(100)]
    public string Faculty { get; set; } = "";

    [StringLength(40)]
    public string ClassName { get; set; } = "";

    [StringLength(20)]
    public string Course { get; set; } = "";

    /// <summary>Năm nhập học (ví dụ 2026 với khóa 2026 – 2030), dùng để tính sinh viên năm mấy.</summary>
    public int? CourseStartYear { get; set; }

    public Nationality Nationality { get; set; } = Nationality.Vietnam;

    /// <summary>Đối tượng ưu tiên, miễn giảm (rỗng nếu không thuộc diện nào).</summary>
    public int? FeePolicyId { get; set; }
    public FeePolicy? FeePolicy { get; set; }

    /// <summary>Căn cứ xét miễn giảm: số quyết định, giấy tờ đã nộp…</summary>
    [StringLength(300)]
    public string PolicyNote { get; set; } = "";

    /// <summary>Hạn hưởng ưu đãi; rỗng là không thời hạn.</summary>
    public DateOnly? PolicyValidUntil { get; set; }

    /// <summary>Hạn thị thực / tạm trú của lưu học sinh (Ban quản lý nhắc gia hạn trước 30 ngày).</summary>
    public DateOnly? ResidenceExpiry { get; set; }

    /// <summary>Ghi chú nội bộ của Ban quản lý.</summary>
    [StringLength(1000)]
    public string AdminNote { get; set; } = "";

    public ResidencyStatus Status { get; set; } = ResidencyStatus.WaitingForRoom;

    [StringLength(10)]
    public string? RoomCode { get; set; }
    public Room? Room { get; set; }

    public int? BedNumber { get; set; }

    [StringLength(100)]
    public string EmergencyName { get; set; } = "";

    [StringLength(40)]
    public string EmergencyRelation { get; set; } = "";

    [StringLength(15)]
    public string EmergencyPhone { get; set; } = "";

    public UserAccount? Account { get; set; }
    public List<StayApplication> Applications { get; set; } = [];
    public List<Contract> Contracts { get; set; } = [];
    public List<Invoice> Invoices { get; set; } = [];
}

/// <summary>Đối tượng ưu tiên / miễn giảm phí lưu trú (lưu học sinh diện Hiệp định, con liệt sĩ, hộ nghèo…).</summary>
public class FeePolicy
{
    public int Id { get; set; }

    [StringLength(100)]
    public string Name { get; set; } = "";

    [StringLength(500)]
    public string Description { get; set; } = "";

    /// <summary>Phần trăm giảm tiền phòng (0 – 100).</summary>
    public int RoomFeeDiscountPercent { get; set; }

    /// <summary>Miễn luôn tiền điện nước.</summary>
    public bool ExemptUtilities { get; set; }

    /// <summary>Mức ưu tiên xét chỗ ở: số càng lớn càng được xét trước (0 = không ưu tiên).</summary>
    public int AllocationPriority { get; set; }

    /// <summary>Giấy tờ cần nộp để được hưởng.</summary>
    [StringLength(300)]
    public string RequiredEvidence { get; set; } = "";

    public bool IsActive { get; set; } = true;

    public List<Student> Students { get; set; } = [];
}

/// <summary>Tài khoản đăng nhập (Ban quản lý hoặc sinh viên).</summary>
public class UserAccount
{
    public int Id { get; set; }

    [StringLength(50)]
    public string UserName { get; set; } = "";

    [StringLength(100)]
    public string DisplayName { get; set; } = "";

    [StringLength(400)]
    public string PasswordHash { get; set; } = "";

    public UserRole Role { get; set; }

    [StringLength(12)]
    public string? StudentId { get; set; }
    public Student? Student { get; set; }

    public bool IsActive { get; set; } = true;
    public int FailedLoginCount { get; set; }
    public DateTime? LockoutEndUtc { get; set; }
    public DateTime CreatedAtUtc { get; set; }

    /// <summary>Đổi khi đổi mật khẩu để vô hiệu hóa các phiên đăng nhập cũ.</summary>
    [StringLength(40)]
    public string SecurityStamp { get; set; } = Guid.NewGuid().ToString("N");
}

/// <summary>Hồ sơ đăng ký lưu trú.</summary>
public class StayApplication
{
    public int Id { get; set; }

    [StringLength(20)]
    public string Code { get; set; } = "";

    [StringLength(12)]
    public string StudentId { get; set; } = "";
    public Student? Student { get; set; }

    [StringLength(60)]
    public string Type { get; set; } = "Đăng ký lưu trú mới";

    [StringLength(10)]
    public string RoomCode { get; set; } = "";
    public Room? Room { get; set; }

    public int BedNumber { get; set; }

    [StringLength(40)]
    public string Term { get; set; } = "";

    [StringLength(500)]
    public string StudentNote { get; set; } = "";

    [StringLength(500)]
    public string AdminNote { get; set; } = "";

    public DateTime SubmittedAt { get; set; }
    public DateTime? ProcessedAt { get; set; }
    public ApplicationStatus Status { get; set; } = ApplicationStatus.Pending;

    public List<ApplicationEvent> Events { get; set; } = [];
}

/// <summary>Lịch sử xử lý hồ sơ.</summary>
public class ApplicationEvent
{
    public int Id { get; set; }
    public int ApplicationId { get; set; }
    public StayApplication? Application { get; set; }
    public DateTime At { get; set; }

    [StringLength(100)]
    public string Title { get; set; } = "";

    [StringLength(500)]
    public string Detail { get; set; } = "";
}

/// <summary>Hợp đồng (thỏa thuận) lưu trú.</summary>
public class Contract
{
    public int Id { get; set; }

    [StringLength(20)]
    public string Code { get; set; } = "";

    [StringLength(12)]
    public string StudentId { get; set; } = "";
    public Student? Student { get; set; }

    [StringLength(10)]
    public string RoomCode { get; set; } = "";
    public Room? Room { get; set; }

    public int BedNumber { get; set; }

    [StringLength(40)]
    public string Term { get; set; } = "";

    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public int MonthlyFee { get; set; }
    public ContractStatus Status { get; set; }
    public DateOnly? HandoverDate { get; set; }
    public DateOnly? EndedDate { get; set; }
}

/// <summary>Hóa đơn của một sinh viên trong một kỳ.</summary>
public class Invoice
{
    public int Id { get; set; }

    [StringLength(20)]
    public string Code { get; set; } = "";

    [StringLength(12)]
    public string StudentId { get; set; } = "";
    public Student? Student { get; set; }

    [StringLength(10)]
    public string RoomCode { get; set; } = "";

    public int PeriodYear { get; set; }
    public int PeriodMonth { get; set; }
    public DateOnly DueDate { get; set; }
    public InvoiceStatus Status { get; set; } = InvoiceStatus.Unpaid;
    public PaymentMethod? PaymentMethod { get; set; }

    [StringLength(40)]
    public string? TransactionRef { get; set; }

    public DateTime? SubmittedAt { get; set; }
    public DateTime? PaidAt { get; set; }

    [StringLength(300)]
    public string AdminNote { get; set; } = "";

    public List<InvoiceItem> Items { get; set; } = [];

    [NotMapped]
    public int Total => Items.Sum(i => i.Amount);

    [NotMapped]
    public string Period => $"{PeriodMonth:00}/{PeriodYear}";
}

public class InvoiceItem
{
    public int Id { get; set; }
    public int InvoiceId { get; set; }
    public Invoice? Invoice { get; set; }

    [StringLength(120)]
    public string Name { get; set; } = "";

    public int Amount { get; set; }
}

/// <summary>Chỉ số điện nước của một phòng trong một kỳ.</summary>
public class MeterReading
{
    public int PeriodYear { get; set; }
    public int PeriodMonth { get; set; }

    [StringLength(10)]
    public string RoomCode { get; set; } = "";
    public Room? Room { get; set; }

    public int ElectricStart { get; set; }
    public int? ElectricEnd { get; set; }
    public int WaterStart { get; set; }
    public int? WaterEnd { get; set; }
    public DateOnly? ReadDate { get; set; }

    /// <summary>Đã lập hóa đơn từ chỉ số này (không sửa được nữa).</summary>
    public bool IsInvoiced { get; set; }

    [NotMapped]
    public bool IsComplete => ElectricEnd.HasValue && WaterEnd.HasValue;
}

/// <summary>Đơn giá điện nước, áp dụng từ một ngày.</summary>
public class UtilityPrice
{
    public int Id { get; set; }
    public DateOnly EffectiveFrom { get; set; }
    public int ElectricPerKwh { get; set; }
    public int WaterPerM3 { get; set; }
}

/// <summary>Yêu cầu sửa chữa.</summary>
public class RepairRequest
{
    public int Id { get; set; }

    [StringLength(20)]
    public string Code { get; set; } = "";

    [StringLength(12)]
    public string? StudentId { get; set; }
    public Student? Student { get; set; }

    [StringLength(10)]
    public string RoomCode { get; set; } = "";
    public Room? Room { get; set; }

    [StringLength(120)]
    public string Title { get; set; } = "";

    [StringLength(1000)]
    public string Description { get; set; } = "";

    [StringLength(60)]
    public string Category { get; set; } = "";

    public RepairPriority Priority { get; set; } = RepairPriority.Medium;
    public RepairStatus Status { get; set; } = RepairStatus.New;

    [StringLength(100)]
    public string AssignedStaff { get; set; } = "";

    [StringLength(60)]
    public string Schedule { get; set; } = "";

    public DateTime CreatedAt { get; set; }
    public DateTime? CompletedAt { get; set; }

    public List<RepairUpdate> Updates { get; set; } = [];
}

public class RepairUpdate
{
    public int Id { get; set; }
    public int RepairRequestId { get; set; }
    public RepairRequest? RepairRequest { get; set; }
    public DateTime At { get; set; }

    [StringLength(100)]
    public string Author { get; set; } = "";

    [StringLength(1000)]
    public string Message { get; set; } = "";
}

/// <summary>Nội quy ký túc xá.</summary>
public class DormRule
{
    [Key, StringLength(10)]
    public string Code { get; set; } = "";

    [StringLength(60)]
    public string Category { get; set; } = "";

    [StringLength(200)]
    public string Content { get; set; } = "";

    public RuleLevel Level { get; set; }
    public int PenaltyPoints { get; set; }
    public int Fine { get; set; }
}

/// <summary>Thông báo: gửi tất cả (StudentId rỗng) hoặc gửi riêng một sinh viên.</summary>
public class Notification
{
    public int Id { get; set; }

    [StringLength(150)]
    public string Title { get; set; } = "";

    [StringLength(60)]
    public string Category { get; set; } = "Thông báo";

    [StringLength(300)]
    public string Summary { get; set; } = "";

    [StringLength(4000)]
    public string Body { get; set; } = "";

    [StringLength(12)]
    public string? StudentId { get; set; }
    public Student? Student { get; set; }

    public DateTime CreatedAt { get; set; }
}

/// <summary>Lời nhắn khách gửi từ trang chủ (tư vấn chọn phòng, thủ tục…).</summary>
public class ContactMessage
{
    public int Id { get; set; }

    [StringLength(80)]
    public string Name { get; set; } = "";

    [StringLength(120)]
    public string Contact { get; set; } = "";

    [StringLength(60)]
    public string Topic { get; set; } = "";

    [StringLength(2000)]
    public string Message { get; set; } = "";

    public DateTime CreatedAt { get; set; }
    public bool IsHandled { get; set; }
}

/// <summary>Nhật ký thao tác của Ban quản lý.</summary>
public class AuditLog
{
    public long Id { get; set; }
    public DateTime AtUtc { get; set; }

    [StringLength(50)]
    public string UserName { get; set; } = "";

    [StringLength(60)]
    public string Action { get; set; } = "";

    [StringLength(500)]
    public string Detail { get; set; } = "";
}
