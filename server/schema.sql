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
CREATE OR ALTER VIEW dbo.SinhVien AS
SELECT JSON_VALUE(j.value, '$.id') AS MaSinhVien, JSON_VALUE(j.value, '$.name') AS HoTen,
       JSON_VALUE(j.value, '$.phone') AS DienThoai, JSON_VALUE(j.value, '$.email') AS Email,
       JSON_VALUE(j.value, '$.faculty') AS Khoa, JSON_VALUE(j.value, '$.cls') AS Lop,
       JSON_VALUE(j.value, '$.room') AS Phong, TRY_CONVERT(int, JSON_VALUE(j.value, '$.bed')) AS Giuong,
       JSON_VALUE(j.value, '$.status') AS TrangThai, j.value AS DuLieuChiTiet
FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j WHERE s.SectionName = 'students';
GO
CREATE OR ALTER VIEW dbo.Phong AS
SELECT JSON_VALUE(j.value, '$.code') AS MaPhong, JSON_VALUE(j.value, '$.khu') AS Tang,
       TRY_CONVERT(int, JSON_VALUE(j.value, '$.beds')) AS SoGiuong,
       TRY_CONVERT(decimal(18,0), JSON_VALUE(j.value, '$.price')) AS GiaPhong,
       j.value AS DuLieuChiTiet
FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j WHERE s.SectionName = 'rooms';
GO
CREATE OR ALTER VIEW dbo.HoSoLuuTru AS
SELECT JSON_VALUE(j.value, '$.id') AS MaHoSo, JSON_VALUE(j.value, '$.student') AS MaSinhVien,
       JSON_VALUE(j.value, '$.type') AS LoaiHoSo, JSON_VALUE(j.value, '$.status') AS TrangThai,
       j.value AS DuLieuChiTiet
FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j WHERE s.SectionName = 'applications';
GO
CREATE OR ALTER VIEW dbo.HoaDon AS
SELECT JSON_VALUE(j.value, '$.id') AS MaHoaDon, JSON_VALUE(j.value, '$.student') AS MaSinhVien,
       JSON_VALUE(j.value, '$.period') AS Ky,
       TRY_CONVERT(decimal(18,0), JSON_VALUE(j.value, '$.total')) AS TongTien,
       JSON_VALUE(j.value, '$.status') AS TrangThai, j.value AS DuLieuChiTiet
FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j WHERE s.SectionName = 'invoices';
GO
CREATE OR ALTER VIEW dbo.HopDong AS
SELECT JSON_VALUE(j.value, '$.id') AS MaHopDong, JSON_VALUE(j.value, '$.student') AS MaSinhVien,
       JSON_VALUE(j.value, '$.room') AS Phong, JSON_VALUE(j.value, '$.status') AS TrangThai,
       j.value AS DuLieuChiTiet
FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j WHERE s.SectionName = 'contracts';
GO
CREATE OR ALTER VIEW dbo.YeuCauSuaChua AS
SELECT JSON_VALUE(j.value, '$.id') AS MaYeuCau, JSON_VALUE(j.value, '$.student') AS MaSinhVien,
       JSON_VALUE(j.value, '$.status') AS TrangThai, j.value AS DuLieuChiTiet
FROM dbo.KtxSections s CROSS APPLY OPENJSON(s.Payload) j WHERE s.SectionName = 'repairs';
