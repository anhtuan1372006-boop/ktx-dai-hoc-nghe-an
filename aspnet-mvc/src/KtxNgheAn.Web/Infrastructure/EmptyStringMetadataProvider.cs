using Microsoft.AspNetCore.Mvc.ModelBinding.Metadata;

namespace KtxNgheAn.Web.Infrastructure;

/// <summary>
/// Ô văn bản để trống được gắn thành chuỗi rỗng thay vì null, để nghiệp vụ không phải
/// kiểm tra null ở từng chỗ (ghi chú, lý do, mã giao dịch không bắt buộc…).
/// Các trường bắt buộc vẫn bị [Required] chặn như thường.
/// </summary>
public sealed class EmptyStringMetadataProvider : IDisplayMetadataProvider
{
    public void CreateDisplayMetadata(DisplayMetadataProviderContext context)
    {
        if (context.Key.ModelType == typeof(string)) context.DisplayMetadata.ConvertEmptyStringToNull = false;
    }
}
