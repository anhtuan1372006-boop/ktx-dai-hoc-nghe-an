# Hệ thống quản lý Ký túc xá Trường Đại học Nghệ An (ASP.NET Core MVC)

Phiên bản ASP.NET Core MVC của đồ án môn Lập trình Web. Dữ liệu lưu trên SQL Server, truy cập bằng
**Entity Framework Core + LINQ** cho nghiệp vụ và **ADO.NET** (`SqlConnection`, `SqlCommand`, `SqlDataReader`,
thủ tục lưu trữ) cho báo cáo thống kê.

## Chức năng

**Trang công khai:** trang chủ có số liệu thật, tra cứu phòng và giường trống (lọc theo tầng, loại phòng, tiện ích),
sơ đồ giường từng phòng, chính sách ưu tiên và miễn giảm, nội quy, thông báo.

**Sinh viên** (`/sinh-vien`)
- Kích hoạt tài khoản bằng mã sinh viên, ngày sinh và 4 số cuối CCCD (đối chiếu với dữ liệu của trường).
- Đăng ký chỗ ở: chọn giường trống, theo dõi vị trí trong hàng chờ, bổ sung hồ sơ, hủy hồ sơ.
- Hóa đơn tiền phòng và điện nước (đã trừ miễn giảm), báo thanh toán (chuyển khoản, ví điện tử, tại quầy).
- Gửi và theo dõi yêu cầu sửa chữa, thông báo cá nhân, cập nhật hồ sơ và người liên hệ khẩn cấp.

**Ban quản lý** (`/quan-ly`)
- Tổng quan: công suất từng tầng, hàng chờ duyệt, công nợ, cảnh báo hợp đồng sắp hết hạn,
  thị thực hoặc tạm trú của lưu học sinh sắp hết hạn, diện miễn giảm sắp hết hạn.
- **Phân loại sinh viên:**
  - theo quốc tịch (Việt Nam, Lào, Campuchia…);
  - theo năm học (năm 1 đến năm 5 trở lên, tính theo năm học bắt đầu từ tháng 8);
  - theo diện ưu tiên, giới tính, khoa, tình trạng lưu trú;
  - lọc kết hợp và xuất CSV.
- **Đối tượng ưu tiên, miễn giảm:**
  - Có 6 diện mặc định:
    - lưu học sinh diện Hiệp định;
    - con liệt sĩ, con thương binh;
    - mồ côi, khuyết tật;
    - hộ nghèo;
    - dân tộc thiểu số vùng đặc biệt khó khăn;
    - hộ cận nghèo.
  - Mỗi diện gồm: mức giảm tiền phòng (%), có miễn điện nước hay không, mức ưu tiên xếp chỗ (0–10) và giấy tờ cần nộp.
  - Gán diện cho từng sinh viên phải có ghi chú căn cứ (số quyết định, giấy chứng nhận…), có thể đặt ngày hết hạn và ghi chú nội bộ.
- **Hàng chờ ưu tiên:** hồ sơ được xét theo mức ưu tiên rồi mới theo thời gian nộp.
  Ví dụ: lưu học sinh Lào diện Hiệp định nộp tháng 12 vẫn được xét trước sinh viên thường nộp từ tháng 10.
- Duyệt, yêu cầu bổ sung, từ chối hồ sơ. Hợp đồng: bàn giao, gia hạn, kết thúc, điều chuyển phòng.
- Ghi chỉ số điện nước, lập hóa đơn hàng loạt:
  - tiền điện nước chia đều, không lệch đồng nào;
  - tự áp dụng miễn giảm;
  - hóa đơn 0 đ tự ghi nhận "Miễn phí theo chính sách".
- Đối soát thanh toán, xuất danh sách công nợ.
- Sửa chữa: phân công, xử lý, hoàn tất. Gửi thông báo cho tất cả, một sinh viên, theo quốc tịch, theo năm học hoặc theo diện ưu tiên.
- Báo cáo thống kê (ADO.NET), nhật ký thao tác.

## Bảo mật và toàn vẹn dữ liệu

- Mật khẩu: băm bằng `PasswordHasher`; khóa tài khoản 15 phút sau 5 lần đăng nhập sai; thông báo lỗi chung, không lộ tài khoản có tồn tại hay không.
- Phiên đăng nhập:
  - cookie `HttpOnly`;
  - dấu bảo mật (security stamp) để đăng xuất mọi phiên khi đổi mật khẩu hoặc khóa tài khoản.
- Phân quyền theo vai trò. Sinh viên chỉ xem được dữ liệu của mình.
- Mọi form POST phải có mã chống giả mạo (CSRF); giới hạn tần suất ở các trang nhạy cảm.
- Header bảo mật: CSP, `X-Frame-Options`, `nosniff`. File CSV được chống chèn công thức.
- Nghiệp vụ giữ giường và lập hóa đơn chạy trong giao dịch `Serializable`.
- Cơ sở dữ liệu có chỉ mục duy nhất có điều kiện (một giường chỉ một người ở, một hồ sơ đang mở) và ràng buộc `CHECK`.

## Chạy trên máy

Yêu cầu: .NET SDK 11 và SQL Server (bản Express là đủ; mặc định `.\SQLEXPRESS`, đăng nhập Windows).

```powershell
cd aspnet-mvc
dotnet tool restore
dotnet run --project src/KtxNgheAn.Web --launch-profile http
```

- Mở http://localhost:5080.
- Lần chạy đầu, ứng dụng tự tạo cơ sở dữ liệu `KtxNgheAnMvc` bằng migration và nạp dữ liệu mẫu: 84 phòng, 411 sinh viên, 673 hóa đơn.
- Đổi máy chủ SQL ở `ConnectionStrings:KtxDb` trong `appsettings.json`.

**Tài khoản thử nghiệm** chỉ được tạo ở môi trường Development:
- tên đăng nhập và mật khẩu nằm trong mục `Seed` của `src/KtxNgheAn.Web/appsettings.Development.json` (tệp này không đưa lên GitHub: sao chép từ `appsettings.Development.example.json` rồi tự đặt mật khẩu);
- quản lý: `admin`;
- sinh viên: các mã trong `Seed:StudentAccounts`, ví dụ SV260003 là lưu học sinh Lào diện Hiệp định.

Các sinh viên khác tự kích hoạt tài khoản ở trang **Kích hoạt tài khoản**.

## Kiểm thử tự động

```powershell
dotnet test aspnet-mvc/KtxNgheAn.slnx
```

Có 95 test (xUnit):
- **Unit test:**
  - chia tiền điện nước;
  - áp dụng miễn giảm;
  - xếp loại năm học;
  - sinh mã;
  - CSV;
  - độ mạnh mật khẩu.
- **Integration test:**
  - chạy ứng dụng thật bằng `WebApplicationFactory` trên cơ sở dữ liệu riêng `KtxNgheAnMvc_Test`, tạo lại mỗi lần chạy;
  - phân quyền, CSRF, khóa tài khoản, kích hoạt, đổi mật khẩu;
  - hàng chờ ưu tiên;
  - duyệt, bàn giao, lập hóa đơn có miễn giảm;
  - thanh toán, điều chuyển phòng;
  - phân loại và lọc sinh viên;
  - báo cáo ADO.NET đối chiếu với LINQ.

Muốn dùng máy chủ SQL khác cho test thì đặt biến môi trường `KTX_TEST_DB`.

## Cấu trúc

```
src/KtxNgheAn.Web
├── Areas/Admin, Areas/Student   Controller + View cho Ban quản lý và sinh viên
├── Controllers, Views           Trang công khai, tài khoản, trang lỗi
├── Data/KtxDbContext.cs         EF Core: khóa, chỉ mục, ràng buộc
├── Data/Migrations              Migration (kèm thủ tục dbo.usp_OccupancyByFloor)
├── Data/Reports                 ADO.NET: báo cáo, xuất CSV
├── Data/Seed                    Dữ liệu mẫu
├── Services                     Nghiệp vụ (LINQ)
└── Infrastructure               Tiện ích dùng chung (phân trang, giao diện, xác thực)
tests/KtxNgheAn.Web.Tests        Unit test + integration test
```
