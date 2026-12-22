IF OBJECT_ID('dbo.KtxSections') IS NULL
CREATE TABLE dbo.KtxSections (
    SectionName nvarchar(64) NOT NULL PRIMARY KEY,
    Payload nvarchar(max) NOT NULL CHECK (ISJSON(Payload, VALUE) = 1),
    UpdatedAt datetime2 NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.KtxRevision') IS NULL
CREATE TABLE dbo.KtxRevision (Id int PRIMARY KEY CHECK (Id = 1), Revision bigint NOT NULL);
IF NOT EXISTS (SELECT 1 FROM dbo.KtxRevision WHERE Id = 1) INSERT dbo.KtxRevision VALUES (1, 0);
IF OBJECT_ID('dbo.KtxAccounts') IS NULL
CREATE TABLE dbo.KtxAccounts (
    Username nvarchar(64) NOT NULL PRIMARY KEY,
    Email nvarchar(254) NULL,
    Role varchar(16) NOT NULL CHECK (Role IN ('admin', 'student')),
    StudentId nvarchar(64) NULL,
    PasswordHash varchar(256) NOT NULL,
    Enabled bit NOT NULL DEFAULT 1,
    CreatedAt datetime2 NOT NULL DEFAULT SYSUTCDATETIME()
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_KtxAccountEmail')
CREATE UNIQUE INDEX UX_KtxAccountEmail ON dbo.KtxAccounts(Email) WHERE Email IS NOT NULL;
IF COL_LENGTH('dbo.KtxAccounts','MustChangePassword') IS NULL
ALTER TABLE dbo.KtxAccounts ADD MustChangePassword bit NOT NULL DEFAULT 0;
IF OBJECT_ID('dbo.KtxTokens') IS NULL
CREATE TABLE dbo.KtxTokens (
    TokenHash char(64) PRIMARY KEY,
    Username nvarchar(64) NOT NULL REFERENCES dbo.KtxAccounts(Username),
    ExpiresAt datetime2 NOT NULL,
    CreatedAt datetime2 NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.KtxAuditLog') IS NULL
CREATE TABLE dbo.KtxAuditLog (
    Id bigint IDENTITY PRIMARY KEY,
    Actor nvarchar(64) NOT NULL,
    Action nvarchar(120) NOT NULL,
    Sections nvarchar(1000) NOT NULL DEFAULT '',
    CreatedAt datetime2 NOT NULL DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.KtxFiles') IS NULL
CREATE TABLE dbo.KtxFiles (
    FileId uniqueidentifier PRIMARY KEY,
    OwnerUsername nvarchar(64) NOT NULL REFERENCES dbo.KtxAccounts(Username),
    FileName nvarchar(260) NOT NULL,
    ContentType varchar(100) NOT NULL,
    ByteSize int NOT NULL CHECK (ByteSize BETWEEN 1 AND 5242880),
    Sha256 char(64) NOT NULL,
    Content varbinary(max) NOT NULL,
    CreatedAt datetime2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO
-- Các view dưới đây chỉ đọc: tách dữ liệu JSON trong KtxSections thành bảng dễ xem trong SSMS.
-- Sửa dữ liệu qua website/API để giữ đủ kiểm tra hợp lệ.
CREATE OR ALTER FUNCTION dbo.TenTrangThai (@Ma nvarchar(40)) RETURNS nvarchar(60) AS
BEGIN
    RETURN CASE @Ma
        WHEN 'dang-o' THEN N'Đang ở' WHEN 'cho-phan-phong' THEN N'Chờ phân phòng' WHEN 'da-tra' THEN N'Đã trả phòng'
        WHEN 'moi' THEN N'Mới' WHEN 'da-tt' THEN N'Đã thanh toán' WHEN 'chua-tt' THEN N'Chưa thanh toán'
        WHEN 'cho-doi-soat' THEN N'Chờ đối soát' WHEN 'hieu-luc' THEN N'Đang hiệu lực' WHEN 'gia-han' THEN N'Đã gia hạn'
        WHEN 'ket-thuc' THEN N'Đã kết thúc' WHEN 'cho-ban-giao' THEN N'Chờ bàn giao' WHEN 'can-bo-sung' THEN N'Cần bổ sung'
        WHEN 'can-giai-trinh' THEN N'Cần giải trình' WHEN 'cho-duyet' THEN N'Chờ duyệt' WHEN 'cho-xac-minh' THEN N'Chờ xác minh'
        WHEN 'da-duyet' THEN N'Đã duyệt' WHEN 'dang-xu-ly' THEN N'Đang xử lý' WHEN 'da-xu-ly' THEN N'Đã xử lý'
        WHEN 'hoan-tat' THEN N'Hoàn tất' WHEN 'phan-cong' THEN N'Đã phân công' WHEN 'tu-choi' THEN N'Từ chối'
        ELSE @Ma END;
END;
GO
CREATE OR ALTER VIEW dbo.SinhVien AS
SELECT JSON_VALUE(j.value, '$.id') AS MaSinhVien, JSON_VALUE(j.value, '$.name') AS HoTen,
       CASE JSON_VALUE(j.value, '$.gender') WHEN 'nam' THEN N'Nam' WHEN 'nu' THEN N'Nữ' END AS GioiTinh,
       JSON_VALUE(j.value, '$.phone') AS DienThoai, JSON_VALUE(j.value, '$.email') AS Email,
       JSON_VALUE(j.value, '$.faculty') AS Khoa, JSON_VALUE(j.value, '$.cls') AS Lop,
       JSON_VALUE(j.value, '$.course') AS KhoaHoc,
       TRY_CONVERT(date, JSON_VALUE(j.value, '$.since'), 103) AS NgayVaoO,
       JSON_VALUE(j.value, '$.room') AS Phong, TRY_CONVERT(int, JSON_VALUE(j.value, '$.bed')) AS Giuong,
       JSON_VALUE(j.value, '$.status') AS TrangThai, dbo.TenTrangThai(JSON_VALUE(j.value, '$.status')) AS TenTrangThai,
       j.value AS DuLieuChiTiet
FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j WHERE s.SectionName = 'students';
GO
CREATE OR ALTER VIEW dbo.Phong AS
SELECT r.MaPhong, r.Khu, r.Tang, r.SoGiuong, ISNULL(o.DangO, 0) AS DangO,
       CASE WHEN r.DangBaoTri = 1 THEN 0 ELSE r.SoGiuong - ISNULL(o.DangO, 0) END AS ConTrong,
       r.GiaPhong, r.DangBaoTri, r.TienIch, r.DuLieuChiTiet
FROM (
    SELECT JSON_VALUE(j.value, '$.code') AS MaPhong, JSON_VALUE(j.value, '$.khu') AS Khu,
           TRY_CONVERT(int, JSON_VALUE(j.value, '$.floor')) AS Tang,
           TRY_CONVERT(int, JSON_VALUE(j.value, '$.beds')) AS SoGiuong,
           TRY_CONVERT(decimal(18,0), JSON_VALUE(j.value, '$.price')) AS GiaPhong,
           CAST(CASE WHEN JSON_VALUE(j.value, '$.maint') = 'true' THEN 1 ELSE 0 END AS bit) AS DangBaoTri,
           (SELECT STRING_AGG(a.value, ', ') FROM OPENJSON(j.value, '$.amen') a) AS TienIch,
           j.value AS DuLieuChiTiet
    FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j WHERE s.SectionName = 'rooms'
) r
LEFT JOIN (
    SELECT JSON_VALUE(j.value, '$.room') AS MaPhong, COUNT(*) AS DangO
    FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j
    WHERE s.SectionName = 'students' AND JSON_VALUE(j.value, '$.status') = 'dang-o'
    GROUP BY JSON_VALUE(j.value, '$.room')
) o ON o.MaPhong = r.MaPhong;
GO
CREATE OR ALTER VIEW dbo.HoSoLuuTru AS
SELECT JSON_VALUE(j.value, '$.id') AS MaHoSo, JSON_VALUE(j.value, '$.student') AS MaSinhVien,
       JSON_VALUE(j.value, '$.type') AS LoaiHoSo, JSON_VALUE(j.value, '$.room') AS Phong,
       TRY_CONVERT(int, JSON_VALUE(j.value, '$.bed')) AS Giuong, JSON_VALUE(j.value, '$.term') AS NamHoc,
       JSON_VALUE(j.value, '$.date') AS NgayNop,
       JSON_VALUE(j.value, '$.status') AS TrangThai, dbo.TenTrangThai(JSON_VALUE(j.value, '$.status')) AS TenTrangThai,
       j.value AS DuLieuChiTiet
FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j WHERE s.SectionName = 'applications';
GO
CREATE OR ALTER VIEW dbo.HoaDon AS
SELECT JSON_VALUE(j.value, '$.id') AS MaHoaDon, JSON_VALUE(j.value, '$.student') AS MaSinhVien,
       JSON_VALUE(j.value, '$.period') AS Ky, JSON_VALUE(j.value, '$.room') AS Phong,
       TRY_CONVERT(decimal(18,0), JSON_VALUE(j.value, '$.total')) AS TongTien,
       JSON_VALUE(j.value, '$.due') AS HanNop, JSON_VALUE(j.value, '$.paidAt') AS NgayThanhToan,
       JSON_VALUE(j.value, '$.txn') AS MaGiaoDich,
       JSON_VALUE(j.value, '$.status') AS TrangThai, dbo.TenTrangThai(JSON_VALUE(j.value, '$.status')) AS TenTrangThai,
       j.value AS DuLieuChiTiet
FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j WHERE s.SectionName = 'invoices';
GO
CREATE OR ALTER VIEW dbo.ChiTietHoaDon AS
SELECT JSON_VALUE(j.value, '$.id') AS MaHoaDon, JSON_VALUE(j.value, '$.student') AS MaSinhVien,
       JSON_VALUE(j.value, '$.period') AS Ky, JSON_VALUE(i.value, '$.name') AS KhoanThu,
       TRY_CONVERT(decimal(18,0), JSON_VALUE(i.value, '$.amount')) AS SoTien
FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j CROSS APPLY OPENJSON(j.value, '$.items') i
WHERE s.SectionName = 'invoices';
GO
CREATE OR ALTER VIEW dbo.HopDong AS
SELECT JSON_VALUE(j.value, '$.id') AS MaHopDong, JSON_VALUE(j.value, '$.student') AS MaSinhVien,
       JSON_VALUE(j.value, '$.room') AS Phong, JSON_VALUE(j.value, '$.bed') AS Giuong,
       JSON_VALUE(j.value, '$.term') AS NamHoc,
       TRY_CONVERT(decimal(18,0), JSON_VALUE(j.value, '$.fee')) AS TienPhongThang,
       JSON_VALUE(j.value, '$.status') AS TrangThai, dbo.TenTrangThai(JSON_VALUE(j.value, '$.status')) AS TenTrangThai,
       j.value AS DuLieuChiTiet
FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j WHERE s.SectionName = 'contracts';
GO
CREATE OR ALTER VIEW dbo.YeuCauSuaChua AS
SELECT JSON_VALUE(j.value, '$.id') AS MaYeuCau, JSON_VALUE(j.value, '$.student') AS MaSinhVien,
       JSON_VALUE(j.value, '$.room') AS Phong, JSON_VALUE(j.value, '$.title') AS TieuDe,
       JSON_VALUE(j.value, '$.category') AS LoaiSuCo, JSON_VALUE(j.value, '$.prio') AS MucDo,
       JSON_VALUE(j.value, '$.date') AS NgayGui, JSON_VALUE(j.value, '$.staff') AS NhanVienXuLy,
       JSON_VALUE(j.value, '$.status') AS TrangThai, dbo.TenTrangThai(JSON_VALUE(j.value, '$.status')) AS TenTrangThai,
       j.value AS DuLieuChiTiet
FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j WHERE s.SectionName = 'repairs';
GO
CREATE OR ALTER VIEW dbo.ChuyenPhong AS
SELECT JSON_VALUE(j.value, '$.id') AS MaYeuCau, JSON_VALUE(j.value, '$.student') AS MaSinhVien,
       JSON_VALUE(j.value, '$.from.room') AS TuPhong, TRY_CONVERT(int, JSON_VALUE(j.value, '$.from.bed')) AS TuGiuong,
       JSON_VALUE(j.value, '$.to.room') AS DenPhong, TRY_CONVERT(int, JSON_VALUE(j.value, '$.to.bed')) AS DenGiuong,
       JSON_VALUE(j.value, '$.reason') AS LyDo, JSON_VALUE(j.value, '$.at') AS NgayGui,
       JSON_VALUE(j.value, '$.status') AS TrangThai, dbo.TenTrangThai(JSON_VALUE(j.value, '$.status')) AS TenTrangThai,
       j.value AS DuLieuChiTiet
FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j WHERE s.SectionName = 'transfers';
GO
CREATE OR ALTER VIEW dbo.ViPham AS
SELECT JSON_VALUE(j.value, '$.id') AS MaViPham, JSON_VALUE(j.value, '$.student') AS MaSinhVien,
       JSON_VALUE(j.value, '$.room') AS Phong, JSON_VALUE(j.value, '$.rule') AS MaNoiQuy,
       JSON_VALUE(j.value, '$.title') AS NoiDung, JSON_VALUE(j.value, '$.date') AS Ngay,
       JSON_VALUE(j.value, '$.place') AS DiaDiem, JSON_VALUE(j.value, '$.deadline') AS HanGiaiTrinh,
       JSON_VALUE(j.value, '$.status') AS TrangThai, dbo.TenTrangThai(JSON_VALUE(j.value, '$.status')) AS TenTrangThai,
       j.value AS DuLieuChiTiet
FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j WHERE s.SectionName = 'violations';
GO
CREATE OR ALTER VIEW dbo.LichSuGiuong AS
SELECT TRY_CONVERT(date, JSON_VALUE(j.value, '$.d'), 103) AS Ngay, JSON_VALUE(j.value, '$.s') AS SinhVien,
       JSON_VALUE(j.value, '$.room') AS Phong, JSON_VALUE(j.value, '$.bed') AS Giuong,
       JSON_VALUE(j.value, '$.act') AS ThaoTac, JSON_VALUE(j.value, '$.by') AS NguoiThucHien
FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j WHERE s.SectionName = 'bedHistory';
GO
CREATE OR ALTER VIEW dbo.ThongBao AS
SELECT JSON_VALUE(j.value, '$.id') AS MaThongBao, JSON_VALUE(j.value, '$.title') AS TieuDe,
       JSON_VALUE(j.value, '$.cat') AS ChuyenMuc, JSON_VALUE(j.value, '$.month') AS Thang,
       JSON_VALUE(j.value, '$.author') AS NguoiDang, JSON_VALUE(j.value, '$.summary') AS TomTat
FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j WHERE s.SectionName = 'notifications';
GO
CREATE OR ALTER VIEW dbo.TongQuanKtx AS
SELECT (SELECT COUNT(*) FROM dbo.Phong) AS SoPhong,
       (SELECT SUM(SoGiuong) FROM dbo.Phong) AS TongGiuong,
       (SELECT SUM(DangO) FROM dbo.Phong) AS SinhVienDangO,
       (SELECT SUM(ConTrong) FROM dbo.Phong) AS GiuongConTrong,
       (SELECT COUNT(*) FROM dbo.SinhVien) AS TongHoSoSinhVien,
       (SELECT COUNT(*) FROM dbo.HopDong WHERE TrangThai IN ('hieu-luc', 'gia-han')) AS HopDongHieuLuc,
       (SELECT COUNT(*) FROM dbo.HoaDon WHERE TrangThai = 'chua-tt') AS HoaDonChuaThanhToan,
       (SELECT SUM(TongTien) FROM dbo.HoaDon WHERE TrangThai = 'da-tt') AS TongTienDaThu,
       (SELECT COUNT(*) FROM dbo.YeuCauSuaChua WHERE TrangThai NOT IN ('da-xu-ly', 'hoan-tat')) AS SuaChuaChuaXong;
