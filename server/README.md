# Kết nối SQL Server

Máy chủ API Flask + Waitress kết nối SQL Server Express 2022 bằng ODBC Driver 18 và Windows Authentication. API chỉ lắng nghe `127.0.0.1:8787`. Không cần mở cổng SQL Server, bật tài khoản `sa` hay sửa các database có sẵn.

## Dùng trên máy

```powershell
python -m venv server/.venv
server/.venv/Scripts/python.exe -m pip install -r server/requirements.txt
server/.venv/Scripts/python.exe server/app.py --init-only
server/.venv/Scripts/python.exe server/app.py
```

Mở `http://127.0.0.1:8787/`. Để bật API và Internet cùng nhau, chạy `server/Enable-SharedStartup.ps1`: dịch vụ chạy ẩn bằng tài khoản Windows hiện tại và tự bật khi đăng nhập Windows. Dừng phiên hiện tại bằng `server/Stop-SharedKtx.ps1`. Trong SQL Server Management Studio, kết nối `.\SQLEXPRESS`, chọn Windows Authentication, Refresh Databases rồi mở `KTXNgheAn`. Các truy vấn có trong `server/queries.sql`.

Tài khoản quản lý `admin` có mật khẩu ngẫu nhiên riêng tại `server/.runtime/QUAN_TRI_KTXNgheAn.txt`. Không dùng `admin123`. Thư mục `.runtime` chỉ dùng trên máy, được bỏ qua bởi Git và không có đường HTTP để tải. Không gửi mật khẩu này qua chat hoặc đưa vào mã JavaScript.

Mã QR nhận chuyển khoản nằm tại `server/.runtime/qr_thanh_toan.png` và chỉ được gửi cho người đã đăng nhập qua `/api/payment-qr`. Thay tệp này để đổi tài khoản nhận tiền; xóa tệp thì trang thanh toán trở lại mã mẫu.

## Dữ liệu

- Khởi tạo bằng **dữ liệu mẫu trong mã nguồn**: 84 phòng, 384 sinh viên đang ở, các hồ sơ và hóa đơn minh họa. Dữ liệu từng sửa riêng trong localStorage của trình duyệt **chưa tự được nhập** vào SQL; bản cũ vẫn được giữ nguyên trong trình duyệt.
- Có 16 hồ sơ `historicalPlaceholder` để giữ liên kết các hợp đồng mẫu cũ vốn tham chiếu sinh viên đã không còn trong danh sách. Đây là hồ sơ lịch sử chưa bổ sung thông tin, không phải danh tính được xác minh.
- `dbo.KtxSections` lưu các nhóm dữ liệu JSON trong `nvarchar(max)` có kiểm tra ISJSON. Các view `SinhVien`, `Phong`, `HoSoLuuTru`, `HoaDon`, `HopDong`, `YeuCauSuaChua` phục vụ truy vấn trong SSMS. Đây là bước tích hợp tương thích mô hình hiện tại, **chưa phải thiết kế quan hệ chuẩn hóa đầy đủ**.
- Mỗi lần lưu có SQL transaction, kiểm tra phiên bản/giá trị cũ, kiểm tra phòng/giường và nhật ký. Hai sinh viên sửa hồ sơ riêng vẫn có thể lưu song song; hai người sửa cùng dữ liệu cũ sẽ nhận lỗi 409 để tải lại, tránh ghi đè. Trang không tự chuyển sang dữ liệu mẫu nếu API mất kết nối.
- Tài khoản, mật khẩu băm scrypt và mã phiên đã băm lưu trong các bảng riêng. Quản lý có mục **Tài khoản sinh viên** để cấp lại mật khẩu sau khi đối chiếu danh tính; mật khẩu tạm chỉ hiện một lần, thu hồi phiên cũ và bắt buộc đổi ở lần đăng nhập tiếp theo. Trình duyệt chỉ nhận dữ liệu theo quyền; phiên đăng nhập lưu trong sessionStorage, có thời hạn 12 giờ và có thể thu hồi.
- Không cho tạo danh tính bằng thông tin tự khai. Quản lý nhập CSV từ nguồn trường ở mục **Xác minh sinh viên** (UTF-8, các cột `MaSinhVien,HoTen,Email,DienThoai,Khoa,Lop`, tối đa 1000 dòng / 1 MB), ghi rõ căn cứ. Hồ sơ mới có `verified=false`; dữ liệu mẫu không được coi là nguồn trường đã kiểm chứng. Cán bộ phải đối chiếu người thật và hồ sơ trường rồi ghi nhận kết quả trước khi cấp tài khoản, đăng ký/duyệt lưu trú, phân giường hay kích hoạt hợp đồng. Khi thay đổi thông tin từ nguồn trường, API thu hồi kết quả đối chiếu, vô hiệu hóa tài khoản và các phiên cũ; cần đối chiếu/cấp lại quyền truy cập. Sinh viên không tự sửa họ tên, khoa, lớp hoặc kết quả đối chiếu.
- Đây là **ghi nhận đối chiếu thủ công của cán bộ**; không phải tự động đọc chip CCCD, xác thực VNeID hay kết nối cơ sở dữ liệu của trường. Luồng v15 cũ được giữ để minh họa khi tắt API và không được chạy vào dữ liệu SQL.

## Internet

GitHub Pages chỉ lưu giao diện tĩnh. `backend-config.js` bật chế độ tìm địa chỉ API trong `api-endpoint.json` trên cùng website. `server/service.py --publish` khởi động API và Cloudflare Tunnel, tự thử lại khi tiến trình dừng, rồi cập nhật **chỉ tệp địa chỉ công khai** trên nhánh `gh-pages` qua quyền GitHub đã có của người dùng. Dịch vụ không commit/push mã nguồn đang chỉnh, không đưa dữ liệu SQL hoặc mật khẩu lên Git. Khi phát hành lại giao diện, dùng `python tools/publish_pages.py --site` để giữ đúng địa chỉ đang chạy. API không được nhận kết nối SQL trực tiếp từ trình duyệt.

Cloudflare Quick Tunnel chỉ dành cho **thử nghiệm**: địa chỉ thay đổi khi chạy lại, không bảo đảm uptime, và ngừng hoạt động khi máy/API/tunnel tắt. Không coi đây là triển khai ổn định 24/7. Tài liệu: https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/

Binary `cloudflared` chính thức đặt trong `.runtime/` và không đưa lên Git. Tác vụ Windows `KTXNgheAn-SharedSQL` đã được cấu hình tự chạy khi người dùng đăng nhập. Nếu tunnel được tạo lại, dịch vụ sẽ cập nhật `api-endpoint.json`; GitHub Pages cần thời gian phát hành tệp mới. Nếu quyền GitHub hết hạn, lỗi được ghi vào `.runtime/service.log` và dịch vụ sẽ thử lại; cần đăng nhập GitHub lại trên máy nếu không còn quyền push. Dịch vụ chỉ phục vụ được khi máy bật, không ngủ và có Internet.

Muốn vận hành lâu dài cần máy chủ luôn bật và API HTTPS ổn định (VPS hoặc Cloudflare Tunnel có hostname cố định); nên chạy API bằng tài khoản Windows riêng chỉ có quyền trên database KTX và chứng chỉ SQL được xác thực. Bản trên máy hiện dùng Windows Authentication của người đang chạy API và chấp nhận chứng chỉ tự ký chỉ cho instance loopback `.\SQLEXPRESS`.

## Phạm vi đã kiểm tra và phần còn cần hoàn thiện

Đã kiểm tra đăng nhập thật qua API, đọc/ghi quản lý dùng chung SQL, cách ly dữ liệu sinh viên, hồ sơ chờ duyệt, kiểm tra phân trùng giường, từ chối tài khoản quản lý mẫu và cập nhật lỗi thời. Các ca kiểm tra tích hợp chạy trên **database riêng** `KTXNgheAn_ApiTest`:

```powershell
server/.venv/Scripts/python.exe -m unittest discover -s server -p test_api.py -v
server/.venv/Scripts/python.exe server/check_templates.py
node tools/test_sql_adapter.cjs
```

Kiểm tra tích hợp SQL gồm 13 ca; kiểm tra mẫu giao diện render 113 trường hợp theo quyền quản lý, sinh viên đang ở, sinh viên mới và khách. Kiểm tra adapter bao gồm hàng đợi lưu, xung đột, mã hồ sơ riêng, tìm địa chỉ API và lỗi mất kết nối. Bộ 52 kiểm tra lõi xác minh v15 được giữ nguyên. Các kiểm tra này không thay thế việc thử nghiệm mọi nghiệp vụ với dữ liệu thật của nhà trường.

Đã có lưu tệp PDF/PNG/JPG/WebP thật trong SQL (`dbo.KtxFiles`), tải xuống theo quyền và mục **Tệp hồ sơ** cho sinh viên/quản lý. Tin nhắn được chia sẻ thật giữa cổng sinh viên và mục **Tin nhắn sinh viên** của quản lý; sinh viên không thể giả mạo người gửi phía quản lý. Các chức năng cần dịch vụ ngoài hoặc quy tắc triển khai riêng chưa được cấu hình: thanh toán ngân hàng tự động, gửi email khôi phục, xác thực danh tính/OTP và phân quyền nhiều cấp cán bộ. API sẽ từ chối thao tác ngoài quyền/ngoài chuyển trạng thái hỗ trợ thay vì ghi nhận giả thành công. Không nhập hồ sơ thật hoặc thay hệ thống trường đang vận hành trước khi hoàn tất kiểm thử các luồng đó, sao lưu/khôi phục và rà soát bảo mật triển khai.


## Sao lưu

Chạy `server/.venv/Scripts/python.exe server/backup.py` để tạo một tệp `.bak` mới trong thư mục backup mặc định của SQL Server bằng COPY_ONLY + CHECKSUM, rồi chạy RESTORE VERIFYONLY kiểm tra tệp đó. Đường dẫn được ghi tại `.runtime/BAN_SAO_LUU.txt`. Đây là kiểm tra checksum/tính đọc được của bản sao lưu, chưa thay cho một bài diễn tập khôi phục toàn hệ thống.
