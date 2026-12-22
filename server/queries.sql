USE KTXNgheAn;
GO
-- Refresh Object Explorer > Databases after opening SQL Server Management Studio.
SELECT MaSinhVien, HoTen, DienThoai, Email, Khoa, Lop, Phong, Giuong, TrangThai
FROM dbo.SinhVien ORDER BY MaSinhVien;
SELECT * FROM dbo.Phong ORDER BY MaPhong;
SELECT * FROM dbo.HoSoLuuTru;
SELECT * FROM dbo.HoaDon;
SELECT * FROM dbo.HopDong;
SELECT * FROM dbo.YeuCauSuaChua;
SELECT * FROM dbo.TongQuanKtx;
SELECT * FROM dbo.ChiTietHoaDon ORDER BY MaHoaDon;
SELECT * FROM dbo.ChuyenPhong;
SELECT * FROM dbo.ViPham;
SELECT * FROM dbo.LichSuGiuong ORDER BY Ngay DESC;
SELECT * FROM dbo.ThongBao;
SELECT TOP (100) * FROM dbo.KtxAuditLog ORDER BY Id DESC;
SELECT FileId,OwnerUsername,FileName,ContentType,ByteSize,Sha256,CreatedAt FROM dbo.KtxFiles ORDER BY CreatedAt DESC;
-- Payload contains the complete records, persisted by section in a SQL transaction.
-- The views are for querying; use the website/API to edit and enforce validations.
