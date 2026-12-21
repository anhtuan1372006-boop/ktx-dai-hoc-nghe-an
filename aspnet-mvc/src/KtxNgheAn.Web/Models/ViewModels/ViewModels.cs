using System.ComponentModel.DataAnnotations;
using KtxNgheAn.Web.Data.Reports;
using KtxNgheAn.Web.Infrastructure;
using KtxNgheAn.Web.Models.Entities;
using KtxNgheAn.Web.Services;

namespace KtxNgheAn.Web.Models.ViewModels;

// ───────────── Trang công khai ─────────────

public sealed class HomeViewModel
{
    public int Floors { get; init; }
    public int Rooms { get; init; }
    public int TotalBeds { get; init; }
    public int FreeBeds { get; init; }
    public int Residents { get; init; }
    public List<RoomSummary> FeaturedRooms { get; init; } = [];
    public List<Notification> Notifications { get; init; } = [];
    public List<FeePolicy> Policies { get; init; } = [];
    public List<RoomTypeRow> RoomTypes { get; init; } = [];
    public string Term { get; init; } = "";
    public int ElectricPerKwh { get; init; }
    public int WaterPerM3 { get; init; }
}

/// <summary>Một dòng của bảng giá trên trang chủ: loại phòng theo số giường.</summary>
public sealed record RoomTypeRow(int BedCount, int Rooms, int FreeBeds, int MinFee);

/// <summary>Lời nhắn gửi từ biểu mẫu liên hệ ở trang chủ.</summary>
public sealed class ContactViewModel
{
    [Required(ErrorMessage = "Vui lòng nhập họ và tên."), StringLength(80)]
    public string Name { get; set; } = "";

    [Required(ErrorMessage = "Vui lòng nhập email hoặc số điện thoại."), StringLength(120)]
    public string Contact { get; set; } = "";

    [StringLength(60)]
    public string Topic { get; set; } = "Tư vấn chọn phòng";

    [Required(ErrorMessage = "Vui lòng nhập nội dung."), StringLength(2000, MinimumLength = 10, ErrorMessage = "Nội dung cần từ 10 đến 2000 ký tự.")]
    public string Message { get; set; } = "";
}

public sealed class RoomIndexViewModel
{
    public RoomSearch Search { get; init; } = new();
    public List<RoomSummary> Rooms { get; init; } = [];
    public List<Amenity> Amenities { get; init; } = [];
    public List<int> Floors { get; init; } = [];
    public List<int> BedSizes { get; init; } = [];
}

public sealed class RoomDetailsViewModel
{
    public required Room Room { get; init; }
    public List<BedInfo> Beds { get; init; } = [];
    /// <summary>Sinh viên đang đăng nhập có thể đăng ký phòng này không, và lý do nếu không.</summary>
    public bool CanApply { get; init; }
    public string? ApplyNote { get; init; }
    public bool ShowResidentNames { get; init; }
}

public sealed class ErrorViewModel
{
    public int StatusCode { get; init; }
    public string Title { get; init; } = "";
    public string Message { get; init; } = "";
    public string? RequestId { get; init; }
}

// ───────────── Tài khoản ─────────────

public sealed class LoginViewModel
{
    [Display(Name = "Tên đăng nhập / Mã sinh viên"), Required(ErrorMessage = "Vui lòng nhập tên đăng nhập."), StringLength(50)]
    public string UserName { get; set; } = "";

    [Display(Name = "Mật khẩu"), Required(ErrorMessage = "Vui lòng nhập mật khẩu."), DataType(DataType.Password), StringLength(100)]
    public string Password { get; set; } = "";

    public string? ReturnUrl { get; set; }
}

public sealed class ActivateViewModel
{
    [Display(Name = "Mã sinh viên"), Required(ErrorMessage = "Vui lòng nhập mã sinh viên."), RegularExpression(@"^\s*[A-Za-z]{2}\d{6}\s*$", ErrorMessage = "Mã sinh viên gồm 2 chữ cái và 6 chữ số, ví dụ SV260001.")]
    public string StudentId { get; set; } = "";

    [Display(Name = "Ngày sinh"), Required(ErrorMessage = "Vui lòng chọn ngày sinh."), DataType(DataType.Date)]
    public DateOnly? DateOfBirth { get; set; }

    [Display(Name = "4 số cuối CCCD"), Required(ErrorMessage = "Vui lòng nhập 4 số cuối căn cước."), RegularExpression(@"^\d{4}$", ErrorMessage = "Nhập đúng 4 chữ số.")]
    public string IdCardLast4 { get; set; } = "";

    [Display(Name = "Mật khẩu mới"), Required(ErrorMessage = "Vui lòng đặt mật khẩu."), DataType(DataType.Password), StringLength(100, MinimumLength = 8, ErrorMessage = "Mật khẩu từ 8 đến 100 ký tự.")]
    public string Password { get; set; } = "";

    [Display(Name = "Nhập lại mật khẩu"), Required(ErrorMessage = "Vui lòng nhập lại mật khẩu."), DataType(DataType.Password), Compare(nameof(Password), ErrorMessage = "Hai mật khẩu không khớp.")]
    public string ConfirmPassword { get; set; } = "";
}

public sealed class ChangePasswordViewModel
{
    [Display(Name = "Mật khẩu hiện tại"), Required(ErrorMessage = "Vui lòng nhập mật khẩu hiện tại."), DataType(DataType.Password)]
    public string CurrentPassword { get; set; } = "";

    [Display(Name = "Mật khẩu mới"), Required(ErrorMessage = "Vui lòng nhập mật khẩu mới."), DataType(DataType.Password), StringLength(100, MinimumLength = 8, ErrorMessage = "Mật khẩu từ 8 đến 100 ký tự.")]
    public string NewPassword { get; set; } = "";

    [Display(Name = "Nhập lại mật khẩu mới"), Required(ErrorMessage = "Vui lòng nhập lại mật khẩu mới."), DataType(DataType.Password), Compare(nameof(NewPassword), ErrorMessage = "Hai mật khẩu không khớp.")]
    public string ConfirmPassword { get; set; } = "";
}

// ───────────── Sinh viên ─────────────

public sealed class StudentDashboardViewModel
{
    public required Student Student { get; init; }
    public string StudyYear { get; init; } = "";
    public FeePolicy? ActivePolicy { get; init; }
    public Contract? Contract { get; init; }
    public StayApplication? OpenApplication { get; init; }
    public List<Invoice> OpenInvoices { get; init; } = [];
    public List<Student> Roommates { get; init; } = [];
    public List<Notification> Notifications { get; init; } = [];
    public int OpenRepairs { get; init; }
}

public sealed class ApplyViewModel
{
    [Required(ErrorMessage = "Vui lòng chọn phòng.")]
    public string RoomCode { get; set; } = "";

    [Display(Name = "Giường"), Range(1, 12, ErrorMessage = "Vui lòng chọn giường.")]
    public int BedNumber { get; set; }

    [Display(Name = "Ghi chú cho Ban quản lý"), StringLength(500, ErrorMessage = "Ghi chú tối đa 500 ký tự.")]
    public string? Note { get; set; }

    public Room? Room { get; set; }
    public List<BedInfo> Beds { get; set; } = [];
    public FeePolicy? Policy { get; set; }
}

public sealed class PayViewModel
{
    [Display(Name = "Hình thức")]
    public PaymentMethod Method { get; set; } = PaymentMethod.BankTransfer;

    [Display(Name = "Mã giao dịch / số biên lai"), StringLength(40)]
    public string? TransactionRef { get; set; }
}

public sealed class RepairCreateViewModel
{
    [Display(Name = "Tiêu đề"), Required(ErrorMessage = "Vui lòng nhập tiêu đề."), StringLength(120, MinimumLength = 5, ErrorMessage = "Tiêu đề từ 5 đến 120 ký tự.")]
    public string Title { get; set; } = "";

    [Display(Name = "Loại sự cố"), Required(ErrorMessage = "Vui lòng chọn loại sự cố.")]
    public string Category { get; set; } = "";

    [Display(Name = "Mức độ")]
    public RepairPriority Priority { get; set; } = RepairPriority.Medium;

    [Display(Name = "Mô tả chi tiết"), Required(ErrorMessage = "Vui lòng mô tả sự cố."), StringLength(1000, MinimumLength = 10, ErrorMessage = "Mô tả từ 10 đến 1000 ký tự.")]
    public string Description { get; set; } = "";
}

public sealed class ProfileViewModel
{
    [Display(Name = "Email"), Required(ErrorMessage = "Vui lòng nhập email."), EmailAddress(ErrorMessage = "Email không hợp lệ."), StringLength(120)]
    public string Email { get; set; } = "";

    [Display(Name = "Số điện thoại"), Required(ErrorMessage = "Vui lòng nhập số điện thoại."), RegularExpression(@"^0\d{9}$", ErrorMessage = "Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.")]
    public string Phone { get; set; } = "";

    [Display(Name = "Người liên hệ khẩn cấp"), StringLength(100)]
    public string? EmergencyName { get; set; }

    [Display(Name = "Quan hệ"), StringLength(40)]
    public string? EmergencyRelation { get; set; }

    [Display(Name = "SĐT khẩn cấp"), RegularExpression(@"^0\d{9}$", ErrorMessage = "Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.")]
    public string? EmergencyPhone { get; set; }
}

// ───────────── Ban quản lý ─────────────

public sealed class AdminDashboardViewModel
{
    public required DashboardStats Stats { get; init; }
    public List<FloorOccupancy> Floors { get; init; } = [];
    public List<ApplicationRow> Queue { get; init; } = [];
    public List<RepairRequest> Repairs { get; init; } = [];
    public List<Student> ExpiringResidence { get; init; } = [];
    public List<Student> ExpiringPolicies { get; init; } = [];
    public List<GroupCount> ByStudyYear { get; init; } = [];
    public List<GroupCount> ByNationality { get; init; } = [];
}

public sealed class StudentFilter
{
    public string? Q { get; set; }
    public Nationality? Nationality { get; set; }
    /// <summary>1–5 (5 = năm 5 trở lên), 0 = chưa rõ khóa.</summary>
    public int? StudyYear { get; set; }
    /// <summary>Id chính sách; -1 = mọi diện ưu tiên; 0 = không thuộc diện nào.</summary>
    public int? Policy { get; set; }
    public ResidencyStatus? Status { get; set; }
    public string? Gender { get; set; }
    public string? Faculty { get; set; }
    public int Page { get; set; } = 1;
}

public sealed record StudentRow(
    string Id, string FullName, string Gender, Nationality Nationality, int? CourseStartYear, string Faculty,
    ResidencyStatus Status, string? RoomCode, int? BedNumber, string? PolicyName, int PolicyDiscount, bool PolicyActive,
    DateOnly? PolicyValidUntil, bool HasAccount);

public sealed class StudentIndexViewModel
{
    public StudentFilter Filter { get; init; } = new();
    public required Paged<StudentRow> Result { get; init; }
    public List<string> Faculties { get; init; } = [];
    public List<FeePolicy> Policies { get; init; } = [];
    public DateOnly Today { get; init; }
}

public sealed class StudentPolicyForm
{
    public string StudentId { get; set; } = "";

    [Display(Name = "Quốc tịch")]
    public Nationality Nationality { get; set; } = Nationality.Vietnam;

    [Display(Name = "Hạn thị thực / tạm trú"), DataType(DataType.Date)]
    public DateOnly? ResidenceExpiry { get; set; }

    [Display(Name = "Đối tượng ưu tiên, miễn giảm")]
    public int? FeePolicyId { get; set; }

    [Display(Name = "Căn cứ / ghi chú miễn giảm"), StringLength(300, ErrorMessage = "Tối đa 300 ký tự.")]
    public string? PolicyNote { get; set; }

    [Display(Name = "Hưởng đến ngày"), DataType(DataType.Date)]
    public DateOnly? PolicyValidUntil { get; set; }

    [Display(Name = "Ghi chú nội bộ"), StringLength(1000, ErrorMessage = "Tối đa 1000 ký tự.")]
    public string? AdminNote { get; set; }
}

public sealed class StudentDetailsViewModel
{
    public required Student Student { get; init; }
    public string StudyYear { get; init; } = "";
    public FeePolicy? ActivePolicy { get; init; }
    public UserAccount? Account { get; init; }
    public List<StayApplication> Applications { get; init; } = [];
    public List<Contract> Contracts { get; init; } = [];
    public List<Invoice> Invoices { get; init; } = [];
    public List<FeePolicy> Policies { get; init; } = [];
    public required StudentPolicyForm Form { get; init; }
    public DateOnly Today { get; init; }
}

public sealed record ApplicationRow(StayApplication Application, string StudentName, Nationality Nationality, int? CourseStartYear,
    string? PolicyName, int Priority);

public sealed class ApplicationIndexViewModel
{
    public ApplicationStatus? Status { get; init; }
    public string? Q { get; init; }
    public required Paged<ApplicationRow> Result { get; init; }
    public Dictionary<ApplicationStatus, int> Counts { get; init; } = [];
    public DateOnly Today { get; init; }
}

public sealed class ApplicationDetailsViewModel
{
    public required StayApplication Application { get; init; }
    public FeePolicy? ActivePolicy { get; init; }
    public string StudyYear { get; init; } = "";
    public List<BedInfo> Beds { get; init; } = [];
    public int QueuePosition { get; init; }
    public required ApproveInput Approve { get; init; }
    public DateOnly Today { get; init; }
}

public sealed class ContractIndexViewModel
{
    public ContractStatus? Status { get; init; }
    public string? Q { get; init; }
    public bool ExpiringOnly { get; init; }
    public required Paged<Contract> Result { get; init; }
    public DateOnly Today { get; init; }
}

public sealed class InvoiceIndexViewModel
{
    public InvoiceStatus? Status { get; init; }
    public string? Q { get; init; }
    public string? Period { get; init; }
    public bool OverdueOnly { get; init; }
    public bool ExemptOnly { get; init; }
    public required Paged<Invoice> Result { get; init; }
    public List<string> Periods { get; init; } = [];
    public DateOnly Today { get; init; }
}

public sealed class MeterPageViewModel
{
    public int Year { get; init; }
    public int Month { get; init; }
    public List<MeterReading> Readings { get; init; } = [];
    public Dictionary<string, int> Residents { get; init; } = [];
    public required UtilityPrice Price { get; init; }
    public DateOnly DueDate { get; init; }
    public int InvoicesInPeriod { get; init; }
}

public sealed class FeePolicyForm
{
    public int Id { get; set; }

    [Display(Name = "Tên đối tượng"), Required(ErrorMessage = "Vui lòng nhập tên."), StringLength(100)]
    public string Name { get; set; } = "";

    [Display(Name = "Mô tả"), StringLength(500)]
    public string? Description { get; set; }

    [Display(Name = "Giảm tiền phòng (%)"), Range(0, 100, ErrorMessage = "Mức giảm từ 0 đến 100%.")]
    public int RoomFeeDiscountPercent { get; set; }

    [Display(Name = "Miễn tiền điện nước")]
    public bool ExemptUtilities { get; set; }

    [Display(Name = "Mức ưu tiên xét chỗ ở (0–10)"), Range(0, 10, ErrorMessage = "Mức ưu tiên từ 0 đến 10.")]
    public int AllocationPriority { get; set; }

    [Display(Name = "Giấy tờ cần nộp"), StringLength(300)]
    public string? RequiredEvidence { get; set; }

    [Display(Name = "Đang áp dụng")]
    public bool IsActive { get; set; } = true;
}

public sealed record FeePolicyRow(FeePolicy Policy, int Students, int Living);

public sealed class NotificationForm
{
    [Display(Name = "Tiêu đề"), Required(ErrorMessage = "Vui lòng nhập tiêu đề."), StringLength(150)]
    public string Title { get; set; } = "";

    [Display(Name = "Chuyên mục"), Required(ErrorMessage = "Vui lòng chọn chuyên mục."), StringLength(60)]
    public string Category { get; set; } = "Thông báo";

    [Display(Name = "Tóm tắt"), Required(ErrorMessage = "Vui lòng nhập tóm tắt."), StringLength(300)]
    public string Summary { get; set; } = "";

    [Display(Name = "Nội dung"), Required(ErrorMessage = "Vui lòng nhập nội dung."), StringLength(4000)]
    public string Body { get; set; } = "";

    /// <summary>Gửi tới: all (tất cả), student (một sinh viên), nationality, studyYear, policy.</summary>
    [Display(Name = "Gửi tới")]
    public string Audience { get; set; } = "all";

    [Display(Name = "Mã sinh viên"), StringLength(12)]
    public string? StudentId { get; set; }

    [Display(Name = "Quốc tịch")]
    public Nationality? Nationality { get; set; }

    [Display(Name = "Năm học")]
    public int? StudyYear { get; set; }

    [Display(Name = "Đối tượng ưu tiên")]
    public int? PolicyId { get; set; }
}

public sealed class RoomEditForm
{
    public string Code { get; set; } = "";

    [Display(Name = "Phí lưu trú (đồng/tháng)"), Range(0, 10_000_000, ErrorMessage = "Phí từ 0 đến 10.000.000 đ.")]
    public int MonthlyFee { get; set; }

    [Display(Name = "Đang bảo trì")]
    public bool IsUnderMaintenance { get; set; }

    [Display(Name = "Tiện ích")]
    public List<string> Amenities { get; set; } = [];
}

public sealed class ReportsViewModel
{
    public int Year { get; init; }
    public List<int> Years { get; init; } = [];
    public List<RevenueRow> Revenue { get; init; } = [];
    public List<GroupCount> ByNationality { get; init; } = [];
    public List<GroupCount> ByStudyYear { get; init; } = [];
    public List<PolicyRow> ByPolicy { get; init; } = [];
    public List<FloorOccupancy> Floors { get; init; } = [];
}
