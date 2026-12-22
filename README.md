# Ký túc xá Đại học Nghệ An

**Chủ dự án:** ANHTUAN — [anhtuan1372006-boop](https://github.com/anhtuan1372006-boop).
© 2026 ANHTUAN. Mọi quyền được bảo lưu đối với phần nội dung gốc thuộc quyền sở hữu của chủ dự án; xem [LICENSE](LICENSE) và [thành phần bên thứ ba](THIRD_PARTY_NOTICES.md).

Website quản lý ký túc xá cho một tòa nhà 4 tầng, gồm 35 màn hình dựng theo bộ ảnh thiết kế trong thư mục gốc.

**Xem trực tuyến:** https://anhtuan1372006-boop.github.io/ktx-dai-hoc-nghe-an/

Trang được phục vụ từ nhánh `gh-pages`, chứa nội dung thư mục `ktx-dist/`, thêm `.nojekyll` và giữ tệp địa chỉ API đang chạy bằng `python tools/publish_pages.py --site`.

Cloudflare Pages (dự án `ktx-dai-hoc-nghe-an`) theo dõi nhánh `gh-pages`: không có lệnh build, thư mục xuất là gốc nhánh. Mỗi lần nhánh này đổi, kể cả khi service cập nhật `api-endpoint.json`, Cloudflare tự đăng lại trang. Địa chỉ cũ trên GitHub Pages tự chuyển sang địa chỉ mới; trang có tên miền riêng nên Google hiện đúng tên trang và icon.

- **Trang công khai (giao diện khách):** trang chủ mới theo ảnh `BỔ SUNG CHỨC NĂNG/Giao diện khách - trang chủ.webp` (loại phòng, phòng sẵn sàng, đời sống KTX, album khoảnh khắc, câu hỏi thường gặp), tiện ích, sự kiện (sinh viên đăng ký tham gia), hướng dẫn & hỏi đáp (gửi câu hỏi cho Ban quản lý), tra cứu hồ sơ không cần đăng nhập, tìm phòng, chi tiết phòng và chọn giường, đăng nhập, đăng ký, quên mật khẩu.
- **v15 – Xác minh sinh viên, chống hồ sơ ảo và mạo danh (`js/v15-xacminh-core.js`, `js/v15-xacminh.js`, `css/v15.css`):** bỏ form tự khai họ tên, email để tạo tài khoản. Sinh viên chỉ kích hoạt tài khoản đã có trong danh sách của trường, bằng mã gửi tới email trường hoặc số điện thoại trong hồ sơ. Đăng ký phòng trực tuyến chỉ là giữ chỗ; quyền cư trú chỉ kích hoạt khi cán bộ đối chiếu CCCD gắn chip với người thật. Ban quản lý có trang **Xác minh**. Xem mục [Xác minh sinh viên](#xác-minh-sinh-viên-và-chống-giả-mạo-v15).
- **v14 – Logo NAU, dữ liệu mẫu và dịch vụ KTX (`css/v14.css`, `js/v14-dichvu.js`, `assets/brand/`):**
  - Toàn bộ logo (đầu trang, thanh bên, chân trang, hóa đơn, bản in, trang 404, biểu tượng tab) dùng logo Trường Đại học Nghệ An từ `Logo NAU.png`, tách nền trong suốt bằng `python tools/brand_logo.py "Logo NAU.png" ktx-website/assets`; giao diện tối dùng bản màu sáng `nau-mark-light.png`.
  - Mỗi giường đang có người ở có một hồ sơ sinh viên mẫu (384 sinh viên: họ tên, mã SV, khoa, lớp, khóa, hợp đồng, hóa đơn tháng 9 – 10), nên danh sách, thống kê, công nợ và đối soát khớp nhau; bỏ các số cộng thêm cố định trên bảng điều khiển. Dải số liệu trang chủ lấy trực tiếp từ dữ liệu. Dữ liệu đổi phiên bản (`v: 6`) nên trình duyệt cũ tự nạp lại dữ liệu mẫu.
  - **Dịch vụ (sinh viên `sv-dich-vu`) / An ninh & dịch vụ (Ban quản lý `ql-dich-vu`):** đăng ký khách thăm (07:00 – 22:00, tối đa 3 khách, ghi nhận vào / ra tại cổng), đăng ký về muộn (23:00 – 01:00, tối đa 4 lần/tháng, ghi nhận giờ về, cảnh báo về quá giờ), đăng ký gửi xe (kiểm tra biển số, 1 xe/sinh viên, cấp thẻ, tự lập hóa đơn phí gửi xe), xin giấy xác nhận cư trú (cấp số văn bản, xem và in mẫu giấy). Mọi quyết định đều gửi thông báo cho sinh viên và ghi nhật ký hệ thống.
  - **Kỳ điện nước theo dữ liệu:** Ban quản lý mở kỳ ghi chỉ số tháng mới khi đã chốt đủ kỳ trước (chỉ số đầu kỳ lấy từ cuối kỳ), thay cho danh sách tháng cố định.
  - **Phát hành hóa đơn tiền phòng hằng tháng** tại trang Tài chính cho mọi sinh viên đang ở (không lập trùng), kèm thông báo; bảng hóa đơn và hợp đồng có phân trang.
- **Đầu trang chủ v13 (`css/v13-home.css`, `assets/home/`)** dựng lại đúng theo ảnh `Đầu trang chủ mới.webp`: thanh tiêu đề (logo, menu gạch chân đỏ, nút *Cổng sinh viên*), khối "Ở tiện nghi – Học hết mình" với ba khung ảnh trên nền xanh, ảnh tòa nhà và dải số liệu. Ảnh được phóng to 4× bằng Real-ESRGAN (`tools/upscale_esrgan.py`) rồi tách nền bằng `tools/hero_home.py`, xuất WebP 1×/2×/4× (trình duyệt tự chọn theo màn hình), ghép trên nền trắng ra đúng ảnh thiết kế và vẫn trong suốt ở giao diện tối. Từ 1100px trở lên bố cục là bản phóng tỉ lệ của ảnh thiết kế; màn hình hẹp hơn xếp chữ trên, ảnh dưới. Số liệu trên dải (04 tòa nhà, 128 phòng, 476 sinh viên, 36 chỗ trống) lấy đúng theo ảnh thiết kế, ghi rõ là *Dữ liệu mẫu*.
- **Giao diện điện ảnh (`css/v12-cinema.css`)** dùng xanh navy, đỏ son và ánh vàng xuyên suốt trang khách, cổng sinh viên và Ban quản lý. Cảnh 3D mới được xuất WebP 1920 × 1080 hoặc 1080 × 1920, có ảnh bìa riêng cho màn hình nhỏ. Ba minh họa đăng ký dùng ảnh trong suốt, còn 50 biểu tượng phòng, hồ sơ và trạng thái dùng SVG.
- **Giao diện gọn nhẹ:** chỉ giữ hai giao diện sáng và tối, chuyển bằng một nút ở góc dưới bên phải và nhớ lựa chọn trên trình duyệt. Đã bỏ chế độ Nâng cấp/Ultra, video nền, nền sao canvas và shader WebGL; lựa chọn Ultra cũ tự được xóa mà không thay đổi hồ sơ hay phiên đăng nhập.
- **Hiệu ứng nhẹ (`js/v6-motion.js`, `js/v8-fx.js`, `css/v8-fx.css`):** giữ ảnh 3D, hiệu ứng CSS, thị sai và xuất hiện khi cuộn; chuyển trang ngắn 0,25 giây. Không còn vòng lặp vẽ hạt sáng hay nền toàn màn hình, giao diện tối dùng gradient tĩnh và thẻ nền rõ nét.
- **Giao diện tối (`css/dark.css`):** sinh tự động từ `styles.css` bằng `python tools/gen_dark.py ktx-website` (chạy lại sau khi sửa `styles.css`).
- **Hoàn thiện cho chạy thật (`js/v11-polish.js`, `css/v11.css`):** nút Quay lại / Tiến tới của trình duyệt hoạt động và nhớ vị trí cuộn; trang 404 cho đường dẫn sai; nút In / Tải thỏa thuận và hóa đơn mở hộp thoại in (lưu PDF) với tiêu đề ký túc xá; biểu tượng tab, thẻ mô tả khi chia sẻ liên kết; báo mất mạng; phím `/` để tìm kiếm; liên kết bỏ qua tới nội dung và viền tiêu điểm cho bàn phím; bố cục khổ máy tính bảng / laptop nhỏ (768–1400px) không còn tràn.
- **Hiệu ứng 3D theo phong cách giao diện:** thẻ nghiêng theo con trỏ có vệt sáng và các lớp nổi khối, ảnh trong thẻ phóng nhẹ, gợn sóng khi bấm, số mục lật như đồng xu, biểu tượng lật khi cuộn tới, khối nội dung nổi lên kèm nghiêng, chữ đầu trang nghiêng theo chuột, hộp thoại / menu / thông báo mở theo chiều sâu. Tắt khi máy bật giảm chuyển động.
- **Hiển thị trên điện thoại:** toàn bộ trang khách, sinh viên và Ban quản lý đã được soát ở khổ 390px (bảng cuộn ngang, thanh tab cuộn, bố cục nhiều cột chuyển thành một cột).
- **Cổng sinh viên:** tổng quan, đăng ký lưu trú, phòng của tôi, hồ sơ và thỏa thuận, hóa đơn, thanh toán, báo sửa chữa, gia hạn, chuyển phòng, trả phòng, hỗ trợ, thông báo, tài khoản.
- **Ban quản lý:** tổng quan, tầng và phòng, phân giường, sinh viên, duyệt hồ sơ, điện nước và lập hóa đơn, hợp đồng, đối soát thu phí, điều phối bảo trì, nội quy và vi phạm, thông báo, phản ánh và liên hệ, phân quyền, báo cáo.
- **Chức năng bổ sung (17 ảnh trong `BỔ SUNG CHỨC NĂNG/`):**
  - Nội quy & vi phạm: lập biên bản ghi nhận, xác minh, yêu cầu giải trình, kết luận (trừ điểm nề nếp, tự tạo hóa đơn phạt), sinh viên gửi giải trình và đề nghị xem lại.
  - Điện nước: ghi chỉ số theo tầng kèm ảnh đồng hồ, kiểm tra bất thường, chốt chỉ số, phân bổ phí (chia đều / theo ngày ở), phát hành hóa đơn; sinh viên xem điện nước phòng và yêu cầu kiểm tra chỉ số.
  - Chuyển phòng: sinh viên chọn giường trên sơ đồ, Ban quản lý xét duyệt (giữ chỗ giường đích), bàn giao hai phía, sinh viên xác nhận nhận phòng.
  - Cư trú: đăng ký và theo dõi tạm vắng; trả phòng & đối soát tiền cọc; gia hạn lưu trú.

## Bản kết nối SQL Server (thử nghiệm)

Đã bổ sung API trong `server/`, kết nối database `KTXNgheAn` trên `.\SQLEXPRESS`; xem [hướng dẫn SQL Server](server/README.md). Giao diện GitHub tự đọc địa chỉ API HTTPS từ `api-endpoint.json`; dịch vụ trên máy cập nhật tệp này khi tunnel đổi địa chỉ, không cần sửa mã nguồn mỗi lần. Đường Quick Tunnel hiện tại chỉ là bản thử: máy chủ/API/tunnel phải đang chạy; dịch vụ đã có tác vụ tự khởi động khi đăng nhập Windows và tự cập nhật hostname mới lên GitHub. Chưa phải dịch vụ ổn định 24/7.

Tài khoản quản lý SQL là `admin`, mật khẩu ngẫu nhiên nằm riêng trên máy tại `server/.runtime/QUAN_TRI_KTXNgheAn.txt` (không đưa lên Git). Tài khoản mẫu của bản minh họa localStorage cũ không đăng nhập được vào dữ liệu SQL. Dữ liệu SQL ban đầu là bộ dữ liệu mẫu của kho mã, chưa tự nhập những chỉnh sửa riêng trong từng trình duyệt.

## Tài khoản dùng thử

Kho mã này công khai nên README không ghi mật khẩu. Bảng dưới cho biết mỗi bản dùng tài khoản nào và lấy mật khẩu ở đâu.

| Bản | Vai trò | Tài khoản | Mật khẩu |
|---|---|---|---|
| ASP.NET Core MVC | Ban quản lý | `admin` | `Seed:AdminPassword` trong `aspnet-mvc/src/KtxNgheAn.Web/appsettings.Development.json` |
| ASP.NET Core MVC | Sinh viên | `SV260001`, `SV260003`, `SV260004` | `Seed:StudentPassword` trong cùng tệp |
| Web GitHub Pages nối SQL Server | Ban quản lý | `admin` | Tệp `server/.runtime/QUAN_TRI_KTXNgheAn.txt` trên máy chủ |
| Web GitHub Pages nối SQL Server | Sinh viên | Mã sinh viên | Mật khẩu tạm do Ban quản lý cấp sau khi xác minh, phải đổi khi đăng nhập lần đầu |

Hai tệp chứa mật khẩu không đưa lên GitHub. Khi chạy bản MVC trên máy mới, sao chép `appsettings.Development.example.json` thành `appsettings.Development.json` rồi tự đặt mật khẩu trước lần chạy đầu; xem [hướng dẫn bản MVC](aspnet-mvc/README.md).

### Mã sinh viên để thử trên bản ASP.NET Core MVC

Trạng thái dưới đây là của dữ liệu mẫu ban đầu, sẽ thay đổi khi duyệt hồ sơ hoặc bàn giao phòng.

| Mã SV | Tình huống |
|---|---|
| `SV260401` | Lưu học sinh Lào diện Hiệp định, hồ sơ chờ duyệt, mức ưu tiên 10/10 |
| `SV260404` | Lưu học sinh Campuchia diện Hiệp định, hồ sơ chờ duyệt, mức ưu tiên 10/10 |
| `SV260405` | Con liệt sĩ, con thương binh, hồ sơ chờ duyệt |
| `SV260402` | Hộ nghèo, hồ sơ chờ duyệt |
| `SV260031` | Dân tộc thiểu số vùng đặc biệt khó khăn, hồ sơ chờ duyệt |
| `SV260403`, `SV260406`, `SV260023`, `SV260045` | Không thuộc diện ưu tiên, hồ sơ chờ duyệt |
| `SV260014`, `SV260018` | Đã có giường, hợp đồng chờ bàn giao phòng (Quản lý › Hợp đồng) |
| `SV260003` | Lưu học sinh Lào đang ở, đã có tài khoản, được miễn giảm theo chính sách |

Ngoài ba tài khoản sinh viên có sẵn, các mã khác tự kích hoạt ở trang **Kích hoạt tài khoản** bằng mã sinh viên, ngày sinh và 4 số cuối CCCD rồi tự đặt mật khẩu; bản MVC không gửi mã qua email hay SMS. Với dữ liệu mẫu, tra hai thông tin này ở cột `DateOfBirth` và `IdCardLast4` của bảng `Students`.

## Xác minh sinh viên và chống giả mạo (v15 mô phỏng)

Phần dưới mô tả bản minh họa localStorage khi tắt API. **Bản SQL đang chạy** dùng danh sách trường do quản lý nhập, ghi nhận đối chiếu thủ công và cấp mật khẩu tạm; chặn tự khai danh tính và chưa gửi email/SMS thật. Xem [luồng SQL thực tế](server/README.md). Các chức năng mô phỏng v15 không xử lý dữ liệu SQL.

Nguyên tắc: **người dùng không tự khai danh tính**. Danh tính đến từ danh sách do nhà trường cung cấp. Website chỉ cần chặn bớt hồ sơ rác; người thật được kiểm tra ở bước nhận phòng.

| Bước | Sinh viên | Hệ thống / Ban quản lý |
|---|---|---|
| 1. Danh sách chuẩn | — | Nhập tệp CSV của Phòng Đào tạo (Xác minh › Danh sách chuẩn). Tệp còn lỗi thì không nhập; thay đổi quan trọng (họ tên, ngày sinh, CCCD, kênh liên hệ của tài khoản đã kích hoạt) phải ghi căn cứ. Số CCCD chỉ lưu dạng băm. |
| 2. Kích hoạt | Vào **Kích hoạt tài khoản**, chỉ nhập mã sinh viên | Mã 6 số gửi tới email trường hoặc SĐT trong danh sách, không gửi tới kênh người dùng tự nhập. Mã hết hạn sau 10 phút, dùng một lần, sai 5 lần thì hủy. Thông báo giống hệt nhau dù mã SV có hay không có thật. |
| 3. Đăng ký phòng | Gửi hồ sơ như cũ | Chỉ sinh viên đã kích hoạt, khớp danh sách và đang học mới gửi được. Cán bộ không duyệt, không phân giường được hồ sơ chưa đủ căn cứ. Duyệt xong là **giữ chỗ**, có hạn nhận phòng 7 ngày. |
| 4. Nhận phòng | Mang CCCD gắn chip (hoặc VNeID mức 2) đến quầy | Cán bộ đọc chip, so khuôn mặt với ảnh trong chip; hệ thống so số CCCD, họ tên, ngày sinh với hồ sơ trường. Chưa khớp thì không lập được biên bản bàn giao, hợp đồng không có hiệu lực. Sai 3 lần thì gắn cờ nghi vấn. Quá hạn thì hủy giữ chỗ, giải phóng giường. |

Các lớp bảo vệ khác:

- Mật khẩu băm PBKDF2-SHA256 (120.000 vòng, muối ngẫu nhiên); chặn mật khẩu phổ biến, mật khẩu chứa mã sinh viên.
- Đăng nhập sai 5 lần (đặt trong Cài đặt › Bảo mật) thì khóa 15 phút; thông báo lỗi không tiết lộ tài khoản nào có thật.
- Đổi hoặc đặt lại mật khẩu thì các phiên cũ bị đăng xuất. Cán bộ không đặt mật khẩu hộ, chỉ gửi mã đặt lại tới kênh của trường.
- Gỡ cửa sau `?as=admin` / `?as=student` và tự đăng nhập ở trang Danh sách màn hình. Họ tên, khoa, lớp lấy theo trường, sinh viên không tự sửa.
- Tra cứu hồ sơ công khai: sai 5 lần thì khóa mã đó 15 phút; mỗi thiết bị tối đa 20 lượt / 15 phút.
- Nhật ký xác minh ghi mọi lần gửi mã, đăng nhập, đối chiếu, nhập danh sách; không ghi mật khẩu, mã xác nhận hay số CCCD đầy đủ.
- Dữ liệu từ phiên bản trước được tự chuyển đổi: mật khẩu cũ được băm lại, tài khoản tự tạo trước đây được đánh dấu "chưa liên kết" và phải kích hoạt lại.

Bản minh họa không gửi email/SMS thật: mở **Hộp thư mô phỏng** ở cuối trang kích hoạt để xem mã. Các mã thử của riêng bản này hiện ngay trên trang **Kích hoạt tài khoản**.

**Giới hạn của bản minh họa localStorage:** mọi dữ liệu nằm trong trình duyệt nên người rành kỹ thuật vẫn sửa được dữ liệu trên máy của chính họ. Các quy tắc trong `v15-xacminh-core.js` viết tách khỏi giao diện để chuyển nguyên sang máy chủ khi vận hành thật. Khi đó cần thêm: máy chủ và cơ sở dữ liệu do trường quản lý (đặt tại Việt Nam), gửi email/SMS thật, băm CCCD bằng khóa bí mật của máy chủ (HMAC), giới hạn tần suất theo địa chỉ mạng, đầu đọc CCCD gắn chip có kiểm tra chữ ký số, và tên miền chính thức của trường.

## Cấu trúc thư mục

| Thư mục | Nội dung |
|---|---|
| `ktx-website/` | Mã nguồn để chỉnh sửa: `index.html`, `css/styles.css`, `js/*.js` (`v4-core.js`, `v4-dien.js`, `v4-luutru.js` là các chức năng bổ sung, `v5-khach.js` là giao diện khách), `assets/` (hình minh họa cắt từ ảnh thiết kế) |
| `ktx-dist/` | Bản đóng gói để đăng web, chữ tiếng Việt trong JS được mã hóa `\uXXXX` nên hiển thị đúng trên mọi máy chủ |
| `tools/build.py` | Tạo lại `ktx-website/mo-tren-may.html` và thư mục `ktx-dist/` từ mã nguồn |
| `tools/gen_dark.py` | Sinh `css/dark.css` (giao diện tối) từ `css/styles.css` |
| `tools/crop.py`, `tools/crop_v4.py`, `tools/crop_home.py` | Script cắt hình minh họa từ 35 ảnh thiết kế, 17 ảnh bổ sung và ảnh trang chủ khách |
| `tools/hq_photos.py`, `anh-ky-tuc-xa-chat-luong-cao.zip` | Thay ảnh sự kiện, khoảnh khắc sinh viên và 2 minh họa trên trang chủ bằng bộ ảnh chất lượng cao (ảnh gốc NAU giữ nguyên byte) |
| `*.png` (thư mục gốc), `BỔ SUNG CHỨC NĂNG/` | 35 ảnh thiết kế gốc và 17 ảnh chức năng bổ sung |

## Chạy trên máy

Dự án có ba bản chạy riêng. Chọn bản cần xem rồi làm theo mục tương ứng.

| Bản | Cần cài | Địa chỉ |
|---|---|---|
| ASP.NET Core MVC | .NET SDK 11, SQL Server Express | `http://localhost:5080` |
| Web dùng chung dữ liệu SQL Server | Python 3, Node.js, SQL Server Express, ODBC Driver 18 | `http://127.0.0.1:8787` |
| Bản minh họa localStorage | Python 3 và một trình duyệt | `http://127.0.0.1:8765` |

### Bản ASP.NET Core MVC

Trong VS Code, chọn **File → Open Folder** và mở thư mục chứa README này, nhấn **Ctrl+`** để mở Terminal rồi chạy:

```powershell
cd aspnet-mvc/src/KtxNgheAn.Web
dotnet run
```

Khi Terminal hiện `Now listening on: http://localhost:5080`, mở địa chỉ đó. Nhấn **Ctrl+C** để dừng. Lần chạy đầu, ứng dụng tự tạo cơ sở dữ liệu `KtxNgheAnMvc` và nạp dữ liệu mẫu; xem [hướng dẫn bản MVC](aspnet-mvc/README.md).

### Web dùng chung dữ liệu SQL Server

Cài đặt máy chủ API một lần theo [hướng dẫn SQL Server](server/README.md), sau đó chạy tại thư mục chứa README này:

```powershell
server/.venv/Scripts/python.exe server/app.py
```

Mở `http://127.0.0.1:8787`. Trong VS Code có thể dùng **Terminal → Run Task → KTX: API SQL Server**. Máy chủ này đọc giao diện trực tiếp từ `ktx-website/`, nên sửa HTML/CSS/JavaScript rồi tải lại trang là thấy thay đổi.

### Bản minh họa localStorage

Mặc định, giao diện trong `ktx-website/` luôn tìm máy chủ dữ liệu. Nếu chỉ mở bằng máy chủ tĩnh hoặc mở tệp `mo-tren-may.html`, trang sẽ báo "Chưa kết nối được máy chủ dữ liệu". Muốn chạy bản minh họa không cần máy chủ, sửa `ktx-website/js/backend-config.js` thành:

```js
window.KTX_BACKEND_URL = '';
```

Sau đó nhấn **F5**, chọn **KTX: Chạy bằng Edge**, hoặc chạy trong Terminal rồi mở `http://127.0.0.1:8765`:

```bash
python -m http.server 8765 --bind 127.0.0.1 --directory ktx-website
```

Tài khoản mẫu của riêng bản này nằm trong mục hỗ trợ ở trang **Đăng nhập**. Ảnh, biểu tượng Lucide và hai phông chữ được đóng gói cùng dự án nên bản này chạy được khi mất kết nối Internet.

Trả lại giá trị `'discover'` trước khi đóng gói hoặc đưa mã lên GitHub; nếu không, trang trực tuyến sẽ ngừng dùng dữ liệu SQL.

### Đóng gói để đăng web

Lệnh đóng gói cần Python 3 và Node.js. Trang chủ được tạo sẵn từ cùng mẫu giao diện dùng trong trình duyệt để công cụ tìm kiếm đọc được nội dung ngay khi tải HTML, kể cả trước khi chạy JavaScript.

```bash
python tools/build.py ktx-website
```

Trong VS Code có thể nhấn **Ctrl+Shift+B** để chạy cùng lệnh đóng gói.
Lệnh này tạo lại nội dung `ktx-dist/` và `ktx-website/mo-tren-may.html`; hãy chỉnh sửa trong `ktx-website/`.

### Kiểm thử

Kiểm thử bản ASP.NET Core MVC (100 ca, dùng cơ sở dữ liệu kiểm thử riêng):

```bash
dotnet test aspnet-mvc/KtxNgheAn.slnx
```

Kiểm thử lõi xác minh (cần Node.js 20 trở lên, không cần cài thêm gói):

```bash
node --test tests/unit
```

Kiểm thử toàn luồng trên giao diện của bản minh họa: tắt kết nối máy chủ như mục **Bản minh họa localStorage**, rồi chạy tại thư mục chứa README này

```bash
python -m http.server 8765 --bind 127.0.0.1
```

rồi mở `http://127.0.0.1:8765/tests/e2e/` (mã nguồn) hoặc `http://127.0.0.1:8765/tests/e2e/?app=dist` (bản đóng gói). Trang chạy 20 kịch bản: kích hoạt, chống mạo danh, khóa đăng nhập, quên mật khẩu, chặn duyệt, đối chiếu CCCD, nhập danh sách, chuyển đổi dữ liệu cũ, hiển thị mọi trang ở giao diện sáng và tối. Bộ kiểm thử xóa dữ liệu dùng thử (`ktx-*`) của trình duyệt trên địa chỉ đó.

## Lưu ý

Khi tắt cấu hình API, dữ liệu dùng thử được lưu trong `localStorage` của từng trình duyệt. Bản SQL lưu dùng chung trên máy chủ; xem `server/README.md` về phạm vi tích hợp và các luồng còn cần hoàn thiện. Thanh toán, khôi phục mật khẩu và phân quyền là các luồng mô phỏng. Danh sách hóa đơn và báo cáo có thể tải dưới dạng CSV. Biên nhận và thỏa thuận có thể in hoặc lưu PDF qua hộp thoại in của trình duyệt. Mục "Khôi phục dữ liệu mẫu" trong menu Ban quản lý đưa hệ thống về trạng thái ban đầu.
