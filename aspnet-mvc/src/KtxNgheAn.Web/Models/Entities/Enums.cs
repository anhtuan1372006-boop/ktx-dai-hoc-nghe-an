using System.ComponentModel.DataAnnotations;

namespace KtxNgheAn.Web.Models.Entities;

public enum UserRole
{
    [Display(Name = "Ban quản lý")] Admin = 1,
    [Display(Name = "Sinh viên")] Student = 2,
}

public enum ResidencyStatus
{
    [Display(Name = "Chờ phân phòng")] WaitingForRoom = 1,
    [Display(Name = "Đang ở")] Living = 2,
    [Display(Name = "Đã trả phòng")] MovedOut = 3,
}

public enum ApplicationStatus
{
    [Display(Name = "Chờ duyệt")] Pending = 1,
    [Display(Name = "Cần bổ sung")] NeedsMoreInfo = 2,
    [Display(Name = "Đã duyệt")] Approved = 3,
    [Display(Name = "Từ chối")] Rejected = 4,
    [Display(Name = "Đã hủy")] Cancelled = 5,
}

public enum ContractStatus
{
    [Display(Name = "Chờ bàn giao")] AwaitingHandover = 1,
    [Display(Name = "Hiệu lực")] Active = 2,
    [Display(Name = "Gia hạn")] Extended = 3,
    [Display(Name = "Đã kết thúc")] Ended = 4,
}

public enum InvoiceStatus
{
    [Display(Name = "Chưa thanh toán")] Unpaid = 1,
    [Display(Name = "Chờ đối soát")] AwaitingConfirmation = 2,
    [Display(Name = "Đã thanh toán")] Paid = 3,
}

public enum RepairStatus
{
    [Display(Name = "Mới tiếp nhận")] New = 1,
    [Display(Name = "Đã phân công")] Assigned = 2,
    [Display(Name = "Đang xử lý")] InProgress = 3,
    [Display(Name = "Hoàn tất")] Completed = 4,
}

public enum RepairPriority
{
    [Display(Name = "Thấp")] Low = 1,
    [Display(Name = "Trung bình")] Medium = 2,
    [Display(Name = "Cao")] High = 3,
}

public enum RuleLevel
{
    [Display(Name = "Nhắc nhở")] Reminder = 1,
    [Display(Name = "Cảnh cáo")] Warning = 2,
    [Display(Name = "Nghiêm trọng")] Serious = 3,
}

public enum PaymentMethod
{
    [Display(Name = "Chuyển khoản ngân hàng")] BankTransfer = 1,
    [Display(Name = "Ví điện tử")] EWallet = 2,
    [Display(Name = "Nộp tại quầy")] Counter = 3,
    [Display(Name = "Miễn phí theo chính sách")] Exempt = 4,
}

public enum Nationality
{
    [Display(Name = "Việt Nam")] Vietnam = 1,
    [Display(Name = "Lào")] Laos = 2,
    [Display(Name = "Campuchia")] Cambodia = 3,
    [Display(Name = "Quốc tịch khác")] Other = 9,
}
