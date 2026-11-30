# Ký túc xá Đại học Nghệ An

**Chủ dự án:** ANHTUAN — [anhtuan1372006-boop](https://github.com/anhtuan1372006-boop).
© 2026 ANHTUAN. Mọi quyền được bảo lưu đối với phần nội dung gốc thuộc quyền sở hữu của chủ dự án; xem [LICENSE](LICENSE) và [thành phần bên thứ ba](THIRD_PARTY_NOTICES.md).

Website quản lý ký túc xá cho một tòa nhà 4 tầng, gồm 35 màn hình dựng theo bộ ảnh thiết kế trong thư mục gốc.

**Xem trực tuyến:** https://anhtuan1372006-boop.github.io/ktx-dai-hoc-nghe-an/

Trang được phục vụ từ nhánh `gh-pages`, chứa nội dung thư mục `ktx-dist/`, thêm `.nojekyll` và giữ tệp địa chỉ API đang chạy bằng `python tools/publish_pages.py --site`.

- **Trang công khai (giao diện khách):** trang chủ mới theo ảnh `BỔ SUNG CHỨC NĂNG/Giao diện khách - trang chủ.webp` (loại phòng, phòng sẵn sàng, đời sống KTX, album khoảnh khắc, câu hỏi thường gặp), tiện ích, sự kiện (sinh viên đăng ký tham gia), hướng dẫn & hỏi đáp (gửi câu hỏi cho Ban quản lý), tra cứu hồ sơ không cần đăng nhập, tìm phòng, chi tiết phòng và chọn giường, đăng nhập, đăng ký, quên mật khẩu.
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

Tài khoản quản lý SQL là `admin`, mật khẩu ngẫu nhiên nằm riêng trên máy tại `server/.runtime/QUAN_TRI_KTXNgheAn.txt` (không đưa lên Git). Các tài khoản mẫu bên dưới chỉ áp dụng khi tắt cấu hình API để chạy bản minh họa localStorage; không đăng nhập được vào dữ liệu SQL. Dữ liệu SQL ban đầu là bộ dữ liệu mẫu của kho mã, chưa tự nhập những chỉnh sửa riêng trong từng trình duyệt.

## Tài khoản dùng thử

| Vai trò | Tài khoản | Mật khẩu |
|---|---|---|
| Sinh viên | `SV260001` | `12345678` |
| Ban quản lý | `admin` | `admin123` |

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

### Chạy và chỉnh sửa trong VS Code

Máy cần Python 3 và Microsoft Edge. Không cần cài npm hoặc máy chủ cơ sở dữ liệu.

1. Trong VS Code, chọn **File → Open Folder** và mở thư mục `ktx-dai-hoc-nghe-an` chứa README này.
2. Nhấn **F5**, chọn **KTX: Chạy bằng Edge**. VS Code chạy máy chủ và mở `http://127.0.0.1:8765`.
3. Sửa HTML/CSS/JavaScript trong `ktx-website/`, lưu rồi tải lại trang để xem thay đổi.
4. Dừng máy chủ bằng nút dừng của task trong Terminal hoặc lệnh **Tasks: Terminate Task**.

Để chạy thủ công từ Terminal của VS Code, tại thư mục chứa README này:

```bash
python -m http.server 8765 --bind 127.0.0.1 --directory ktx-website
```

Mở `http://127.0.0.1:8765`. Nhấn **Ctrl+C** trong Terminal để dừng.
Ảnh, biểu tượng Lucide và hai phông chữ được đóng gói cùng dự án. Giao diện có thể chạy trên máy khi mất kết nối Internet.

### Bản đóng gói

Mở `ktx-website/mo-tren-may.html` bằng Chrome, hoặc chạy máy chủ tĩnh:

```bash
python -m http.server 8765 --directory ktx-dist
```

rồi vào `http://localhost:8765`.

Sau khi sửa mã nguồn, đóng gói lại:

Lệnh đóng gói cần Python 3 và Node.js. Trang chủ được tạo sẵn từ cùng mẫu giao diện dùng trong trình duyệt để công cụ tìm kiếm đọc được nội dung ngay khi tải HTML, kể cả trước khi chạy JavaScript.

```bash
python tools/build.py ktx-website
```

Trong VS Code có thể nhấn **Ctrl+Shift+B** để chạy cùng lệnh đóng gói.
Lệnh này tạo lại nội dung `ktx-dist/`; hãy chỉnh sửa trong `ktx-website/`.

### Ghi nhận tác giả của commit

Tệp `.claude/settings.json` tắt tự động thêm tên đồng tác giả, dòng ghi nhận
trong pull request và liên kết phiên làm việc của Claude Code cho dự án này.
Xem [cấu hình chính thức](https://code.claude.com/docs/en/settings-reference#attribution).
Thiết lập này áp dụng cho commit mới; lịch sử đã có trên GitHub cần được xử lý riêng.

## Lưu ý

Khi tắt cấu hình API, dữ liệu dùng thử được lưu trong `localStorage` của từng trình duyệt. Bản SQL lưu dùng chung trên máy chủ; xem `server/README.md` về phạm vi tích hợp và các luồng còn cần hoàn thiện. Thanh toán, khôi phục mật khẩu và phân quyền là các luồng mô phỏng. Danh sách hóa đơn và báo cáo có thể tải dưới dạng CSV. Biên nhận và thỏa thuận có thể in hoặc lưu PDF qua hộp thoại in của trình duyệt. Mục "Khôi phục dữ liệu mẫu" trong menu Ban quản lý đưa hệ thống về trạng thái ban đầu.
