-- ============================================================================
-- Öğrenci Yurdu Yaşam ve Yönetim Portalı - Microsoft SQL Server (MSSQL) Şeması
-- SQL Server 2019 / 2022 / LocalDB Uyumlu (T-SQL)
-- ============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF DB_ID(N'yurt_portal_db') IS NULL
BEGIN
    CREATE DATABASE [yurt_portal_db];
END
GO

USE [yurt_portal_db];
GO

-- Tekrar çalıştırılabilirlik için mevcut tabloları bağımlılık sırasıyla temizle
IF OBJECT_ID(N'dbo.VisitorLogs', N'U') IS NOT NULL DROP TABLE dbo.VisitorLogs;
IF OBJECT_ID(N'dbo.Answers', N'U') IS NOT NULL DROP TABLE dbo.Answers;
IF OBJECT_ID(N'dbo.Questions', N'U') IS NOT NULL DROP TABLE dbo.Questions;
IF OBJECT_ID(N'dbo.GalleryPhotos', N'U') IS NOT NULL DROP TABLE dbo.GalleryPhotos;
IF OBJECT_ID(N'dbo.GalleryAlbums', N'U') IS NOT NULL DROP TABLE dbo.GalleryAlbums;
IF OBJECT_ID(N'dbo.MealMenus', N'U') IS NOT NULL DROP TABLE dbo.MealMenus;
IF OBJECT_ID(N'dbo.Announcements', N'U') IS NOT NULL DROP TABLE dbo.Announcements;
IF OBJECT_ID(N'dbo.Users', N'U') IS NOT NULL DROP TABLE dbo.Users;
IF OBJECT_ID(N'dbo.Roles', N'U') IS NOT NULL DROP TABLE dbo.Roles;
GO

-- 1. Roles
CREATE TABLE dbo.Roles (
    Id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    RoleName NVARCHAR(30) NOT NULL UNIQUE,
    CONSTRAINT CK_Roles_RoleName CHECK (RoleName IN (N'Admin', N'Personel', N'Ogrenci'))
);
GO

-- 2. Users
CREATE TABLE dbo.Users (
    Id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    FullName NVARCHAR(120) NOT NULL,
    StudentNo NVARCHAR(30) NULL,
    RoomNumber NVARCHAR(20) NULL,
    Email NVARCHAR(150) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(255) NOT NULL,
    RoleId INT NOT NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT FK_Users_Roles FOREIGN KEY (RoleId) REFERENCES dbo.Roles(Id)
);
CREATE UNIQUE INDEX UQ_Users_StudentNo ON dbo.Users(StudentNo) WHERE StudentNo IS NOT NULL;
GO

-- 3. Announcements
CREATE TABLE dbo.Announcements (
    Id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    Title NVARCHAR(200) NOT NULL,
    Slug NVARCHAR(230) NOT NULL UNIQUE,
    Category NVARCHAR(40) NOT NULL DEFAULT N'Genel Duyuru',
    Content NVARCHAR(MAX) NOT NULL,
    EventDate DATETIME2 NULL,
    ImageUrl NVARCHAR(255) NULL,
    AuthorId INT NOT NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT CK_Announcements_Category CHECK (Category IN (N'Çarşaf Değişimi', N'Maç & Etkinlik', N'Genel Duyuru')),
    CONSTRAINT FK_Announcements_Users FOREIGN KEY (AuthorId) REFERENCES dbo.Users(Id)
);
GO

-- 4. MealMenus
CREATE TABLE dbo.MealMenus (
    Id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    MenuDate DATE NOT NULL,
    MealType NVARCHAR(30) NOT NULL,
    Soup NVARCHAR(150) NOT NULL,
    MainDish NVARCHAR(150) NOT NULL,
    SideDish NVARCHAR(150) NOT NULL,
    DessertOrFruit NVARCHAR(150) NOT NULL,
    Calories INT NOT NULL DEFAULT 0,
    CONSTRAINT CK_MealMenus_MealType CHECK (MealType IN (N'Kahvaltı', N'Akşam Yemeği'))
);
CREATE INDEX IX_MealMenus_MenuDate ON dbo.MealMenus(MenuDate);
GO

-- 5. GalleryAlbums & GalleryPhotos
CREATE TABLE dbo.GalleryAlbums (
    Id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    Title NVARCHAR(180) NOT NULL,
    Slug NVARCHAR(210) NOT NULL UNIQUE,
    Description NVARCHAR(MAX) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE()
);
GO

CREATE TABLE dbo.GalleryPhotos (
    Id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    AlbumId INT NOT NULL,
    Title NVARCHAR(180) NOT NULL,
    ImagePath NVARCHAR(255) NOT NULL,
    UploadedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT FK_GalleryPhotos_Albums FOREIGN KEY (AlbumId) REFERENCES dbo.GalleryAlbums(Id) ON DELETE CASCADE
);
GO

-- 6. Questions & Answers
CREATE TABLE dbo.Questions (
    Id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    UserId INT NOT NULL,
    Title NVARCHAR(200) NOT NULL,
    Slug NVARCHAR(230) NOT NULL UNIQUE,
    Body NVARCHAR(MAX) NOT NULL,
    IsApproved BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT FK_Questions_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(Id)
);
GO

CREATE TABLE dbo.Answers (
    Id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    QuestionId INT NOT NULL,
    UserId INT NOT NULL,
    Body NVARCHAR(MAX) NOT NULL,
    IsOfficial BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT FK_Answers_Questions FOREIGN KEY (QuestionId) REFERENCES dbo.Questions(Id) ON DELETE CASCADE,
    CONSTRAINT FK_Answers_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(Id)
);
GO

-- 7. VisitorLogs (IP bazlı tekil ziyaretçi takibi)
CREATE TABLE dbo.VisitorLogs (
    Id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    SessionId NVARCHAR(128) NOT NULL,
    IpAddress NVARCHAR(64) NOT NULL UNIQUE,
    VisitDate DATETIME2 NOT NULL DEFAULT GETDATE()
);
CREATE UNIQUE INDEX UQ_VisitorLogs_IpAddress ON dbo.VisitorLogs(IpAddress);
GO

-- ============================================================================
-- Başlangıç Verileri (Seed)
--   admin@yurtportal.edu.tr    -> Admin123!
--   personel@yurtportal.edu.tr -> Personel123!
--   ogrenci@yurtportal.edu.tr  -> Ogrenci123!
--   zeynep@yurtportal.edu.tr   -> Ogrenci123!
-- ============================================================================

SET IDENTITY_INSERT dbo.Roles ON;
INSERT INTO dbo.Roles (Id, RoleName) VALUES
(1, N'Admin'),
(2, N'Personel'),
(3, N'Ogrenci');
SET IDENTITY_INSERT dbo.Roles OFF;
GO

SET IDENTITY_INSERT dbo.Users ON;
INSERT INTO dbo.Users (Id, FullName, StudentNo, RoomNumber, Email, PasswordHash, RoleId, CreatedAt) VALUES
(1, N'Dr. Ahmet Yılmaz', NULL, N'İdare-101', N'admin@yurtportal.edu.tr', N'$2a$10$P/1S0nUB.IiRyZdJgha8lOp2bi3okEwaz2C2Hs2PhweYq33uxsfLS', 1, GETDATE()),
(2, N'Ayşe Demir (Yurt Memuru)', NULL, N'Danışma', N'personel@yurtportal.edu.tr', N'$2a$10$Ho4i6NZ5XQ2QUaK0MxRv0.dpEVv6yE5S5ydP/6dzI9KStU9oXRREy', 2, GETDATE()),
(3, N'Mehmet Kaya', N'2024101045', N'A-304', N'ogrenci@yurtportal.edu.tr', N'$2a$10$feja8Wx3DsEfjfranmFyQu5qkeMNb65Om8d8rEQoR2BwfD1yWQmnW', 3, GETDATE()),
(4, N'Zeynep Arslan', N'2024102088', N'B-212', N'zeynep@yurtportal.edu.tr', N'$2a$10$feja8Wx3DsEfjfranmFyQu5qkeMNb65Om8d8rEQoR2BwfD1yWQmnW', 3, GETDATE());
SET IDENTITY_INSERT dbo.Users OFF;
GO

DECLARE @Today DATE = CAST(GETDATE() AS DATE);

INSERT INTO dbo.Announcements (Title, Slug, Category, Content, EventDate, ImageUrl, AuthorId, CreatedAt) VALUES
(
    N'A Blok Çarşaf Değişim Saatleri',
    N'a-blok-carsaf-degisim-saatleri',
    N'Çarşaf Değişimi',
    N'A Blok 1., 2. ve 3. kat odalarının haftalık nevresim ve çarşaf değişimi Salı günü 09:00 - 15:30 saatleri arasında kat görevlileri tarafından gerçekleştirilecektir. Öğrencilerimizin kirli nevresim takımlarını oda kapısı önündeki sepetlere bırakmaları rica olunur.',
    DATEADD(HOUR, 9, DATEADD(DAY, 1, CAST(@Today AS DATETIME2))),
    N'/images/haber_imaj/carsaf-degisimi.svg',
    2,
    GETDATE()
),
(
    N'B Blok Çarşaf ve Yastık Kılıfı Değişimi',
    N'b-blok-carsaf-ve-yastik-kilifi-degisimi',
    N'Çarşaf Değişimi',
    N'B Blok tüm katlar için haftalık temiz nevresim dağıtımı Perşembe günü 10:00 - 16:00 saatleri arasında yapılacaktır. Oda kartınızı göstererek çamaşırhane bankosundan da yedek set alabilirsiniz.',
    DATEADD(HOUR, 10, DATEADD(DAY, 3, CAST(@Today AS DATETIME2))),
    N'/images/haber_imaj/carsaf-degisimi.svg',
    2,
    GETDATE()
),
(
    N'Ortak Salonda Şampiyonlar Ligi Maç Gecesi',
    N'ortak-salonda-sampiyonlar-ligi-mac-gecesi',
    N'Maç & Etkinlik',
    N'Bu akşam saat 21:45''te Ana Bina Zemin Kat Ortak Salonda dev ekranda Şampiyonlar Ligi karşılaşması izlenecektir. Yurt idaremiz tarafından tüm öğrencilerimize sıcak çay ve patlamış mısır ikram edilecektir.',
    DATEADD(MINUTE, 1305, DATEADD(DAY, 1, CAST(@Today AS DATETIME2))),
    N'/images/haber_imaj/derbi-etkinlik.svg',
    1,
    GETDATE()
),
(
    N'Hafta Sonu Derbi İzleme Etkinliği ve Masa Tenisi Turnuvası',
    N'hafta-sonu-derbi-izleme-etkinligi-ve-masa-tenisi-turnuvasi',
    N'Maç & Etkinlik',
    N'Cumartesi günü saat 17:00''de yurt içi masa tenisi turnuvası, ardından saat 20:00''de Ortak Salonda derbi heyecanı yaşanacaktır. Turnuva kayıtları danışma biriminden alınmaktadır.',
    DATEADD(HOUR, 20, DATEADD(DAY, 4, CAST(@Today AS DATETIME2))),
    N'/images/haber_imaj/derbi-etkinlik.svg',
    2,
    GETDATE()
),
(
    N'Vize Haftası Etüt Salonu 24 Saat Açık Olacaktır',
    N'vize-haftasi-etut-salonu-24-saat-acik-olacaktir',
    N'Genel Duyuru',
    N'Yaklaşan sınav dönemi sebebiyle C Blok alt kattaki sessiz etüt salonu ve grup çalışma kabinleri 7/24 açık tutulacaktır. Gece 00:00 - 02:00 arası ücretsiz bitki çayı ve kahve ikramı yapılacaktır.',
    DATEADD(HOUR, 8, DATEADD(DAY, 5, CAST(@Today AS DATETIME2))),
    N'/images/haber_imaj/genel-duyuru.svg',
    1,
    GETDATE()
),
(
    N'Yüksek Hızlı Wi-Fi Bakım Çalışması Bilgilendirmesi',
    N'yuksek-hizli-wi-fi-bakim-calismasi-bilgilendirmesi',
    N'Genel Duyuru',
    N'Ağ altyapısı iyileştirme çalışması kapsamında Pazar gecesi 03:00 - 04:00 saatleri arasında 20 dakikalık kısa bir kesinti yaşanabilir. Anlayışınız için teşekkür ederiz.',
    DATEADD(HOUR, 3, DATEADD(DAY, 6, CAST(@Today AS DATETIME2))),
    N'/images/haber_imaj/genel-duyuru.svg',
    1,
    GETDATE()
);

-- 7 Günlük Örnek Yemek Programı
INSERT INTO dbo.MealMenus (MenuDate, MealType, Soup, MainDish, SideDish, DessertOrFruit, Calories) VALUES
(@Today, N'Kahvaltı', N'Domates Çorbası', N'Beyaz Peynir, Kaşar, Siyah/Yeşil Zeytin', N'Sahanda Yumurta, Domates-Salatalık', N'Tahin Pekmez & Taze Çay', 680),
(@Today, N'Akşam Yemeği', N'Mercimek Çorbası', N'Izgara Tavuk Bonfile', N'Tereyağlı Pirinç Pilavı', N'Sütlaç & Mevsim Salata', 920),

(DATEADD(DAY, 1, @Today), N'Kahvaltı', N'Ezogelin Çorbası', N'Kaşarlı Tost & Haşlanmış Yumurta', N'Zeytin Tabağı, Tereyağı-Bal', N'Portakal & Çay', 650),
(DATEADD(DAY, 1, @Today), N'Akşam Yemeği', N'Yayla Çorbası', N'Orman Kebabı', N'Şehriyeli Bulgur Pilavı', N'Ayran & Kemalpaşa Tatlısı', 980),

(DATEADD(DAY, 2, @Today), N'Kahvaltı', N'Tarhana Çorbası', N'Patatesli Börek & Beyaz Peynir', N'Domates, Salatalık, Reçel', N'Elma & Sıcak Çay', 710),
(DATEADD(DAY, 2, @Today), N'Akşam Yemeği', N'Domates Çorbası', N'İzmir Köfte', N'Fırın Makarna', N'Cacık & Mevsim Meyvesi', 950),

(DATEADD(DAY, 3, @Today), N'Kahvaltı', N'Sütlü Mısır Gevreği', N'Menemen & Tulum Peyniri', N'Zeytin, Bal-Kaymak', N'Mandalina & Çay', 690),
(DATEADD(DAY, 3, @Today), N'Akşam Yemeği', N'Şehriye Çorbası', N'Etli Kuru Fasulye', N'Tereyağlı Pirinç Pilavı', N'Turşu & Baklava', 1020),

(DATEADD(DAY, 4, @Today), N'Kahvaltı', N'Mercimek Çorbası', N'Peynirli Omlet', N'Siyah Zeytin, Çeri Domates', N'Üzüm Pekmezi & Çay', 660),
(DATEADD(DAY, 4, @Today), N'Akşam Yemeği', N'Tavuk Suyu Çorbası', N'Fırında Somon / Balık Tava', N'Fırın Patates & Roka Salata', N'İrmik Helvası', 890),

(DATEADD(DAY, 5, @Today), N'Kahvaltı', N'Sebze Çorbası', N'Simit, Poğaça & Labne Peynir', N'Haşlanmış Yumurta, Zeytin', N'Muz & Çay', 730),
(DATEADD(DAY, 5, @Today), N'Akşam Yemeği', N'Kremalı Mantar Çorbası', N'Karnıyarık', N'Cacık & Bulgur Pilavı', N'Kazandibi', 960),

(DATEADD(DAY, 6, @Today), N'Kahvaltı', N'Domates Çorbası', N'Pazar Kahvaltı Tabağı & Sucuklu Yumurta', N'Sıcak Ekmek, Bal-Tereyağı', N'Portakal Suyu & Çay', 780),
(DATEADD(DAY, 6, @Today), N'Akşam Yemeği', N'Ezo Gelin Çorbası', N'Tavuk Sote', N'Erişte & Mevsim Salata', N'Meyve Tabağı', 910);
GO

SET IDENTITY_INSERT dbo.GalleryAlbums ON;
INSERT INTO dbo.GalleryAlbums (Id, Title, Slug, Description, CreatedAt) VALUES
(1, N'Yurt Odalarımız', N'yurt-odalarimiz', N'2 ve 3 kişilik modern, ferah, çalışma masalı ve balkonlu öğrenci odalarımızdan kareler.', GETDATE()),
(2, N'Etüt Salonu & Kütüphane', N'etut-salonu-ve-kutuphane', N'7/24 açık sessiz çalışma salonu, bireysel çalışma masaları ve yüksek hızlı internet altyapısı.', GETDATE()),
(3, N'Yemekhane ve Kafeterya', N'yemekhane-ve-kafeterya', N'Hijyenik yemekhanemiz ve öğrencilerin sosyalleştiği sıcak kafeterya alanımız.', GETDATE()),
(4, N'Derbi Gecesi', N'derbi-gecesi', N'Ortak salonda dev ekranda izlediğimiz derbi geceleri ve yurt içi turnuvalardan unutulmaz anlar.', GETDATE());
SET IDENTITY_INSERT dbo.GalleryAlbums OFF;
GO

INSERT INTO dbo.GalleryPhotos (AlbumId, Title, ImagePath, UploadedAt) VALUES
(1, N'A Blok 2 Kişilik Standart Oda', N'/images/foto_galeri/oda-1.svg', GETDATE()),
(1, N'B Blok Balkonlu Aydınlık Oda', N'/images/foto_galeri/oda-2.svg', GETDATE()),
(2, N'24 Saat Açık Sessiz Etüt Salonu', N'/images/foto_galeri/etut-1.svg', GETDATE()),
(2, N'Grup Proje Çalışma Kabinleri', N'/images/foto_galeri/etut-2.svg', GETDATE()),
(3, N'Ana Yemekhane Servis Alanı', N'/images/foto_galeri/yemekhane-1.svg', GETDATE()),
(3, N'Öğrenci Kafeteryası ve Dinlenme Köşesi', N'/images/foto_galeri/yemekhane-2.svg', GETDATE()),
(4, N'Ortak Salon Dev Ekran Maç Keyfi', N'/images/foto_galeri/derbi-1.svg', GETDATE()),
(4, N'Yurt İçi Masa Tenisi ve Satranç Turnuvası', N'/images/foto_galeri/derbi-2.svg', GETDATE());
GO

SET IDENTITY_INSERT dbo.Questions ON;
INSERT INTO dbo.Questions (Id, UserId, Title, Slug, Body, IsApproved, CreatedAt) VALUES
(1, 3, N'Çamaşırhane randevusu nasıl alınır?', N'camasirhane-randevusu-nasil-alinir', N'Merhaba, A blokta kalıyorum. Çamaşır yıkama makineleri için önceden randevu almamız gerekiyor mu yoksa kartla doğrudan kullanabiliyor muyuz?', 1, GETDATE()),
(2, 4, N'Hafta sonu yurt giriş-çıkış saatleri esnetiliyor mu?', N'hafta-sonu-yurt-giris-cikis-saatleri-esnetiliyor-mu', N'Cuma ve Cumartesi günleri son giriş saati kaçtır? Geç kalacağımız durumlarda izin formunu nereden doldurabiliriz?', 1, GETDATE()),
(3, 3, N'Odalarda mini kettle veya kahve makinesi kullanılabilir mi?', N'odalarda-mini-kettle-veya-kahve-makinesi-kullanilabilir-mi', N'Yurt kurallarına göre odalarda elektrikli su ısıtıcısı bulundurmak serbest mi?', 0, GETDATE());
SET IDENTITY_INSERT dbo.Questions OFF;
GO

INSERT INTO dbo.Answers (QuestionId, UserId, Body, IsOfficial, CreatedAt) VALUES
(1, 2, N'Merhaba Mehmet, çamaşırhanemiz her gün 08:00 - 23:00 saatleri arasında açıktır. Giriş kattaki danışmadan öğrenci kartınızla makine sırası alabilir veya boş makinelere doğrudan kart okutarak yıkama başlatabilirsiniz. Deterjan otomatik dozajlıdır.', 1, GETDATE()),
(1, 4, N'Ben dün akşam 20:00 civarı kullandım, makineler gayet boştu ve kurutma da yaklaşık 45 dakika sürüyor.', 0, GETDATE()),
(2, 1, N'Hafta içi son giriş saatimiz 23:30, Cuma ve Cumartesi günleri ise 00:30''dur. Şehir dışı veya gece izin taleplerinizi güvenlik danışmasındaki izin defterine veya öğrenci portalı üzerinden bir gün önceden bildirmeniz yeterlidir.', 1, GETDATE());
GO

INSERT INTO dbo.VisitorLogs (SessionId, IpAddress, VisitDate) VALUES
(N'seed-session-001', N'10.0.0.1', DATEADD(DAY, -2, GETDATE())),
(N'seed-session-002', N'10.0.0.2', DATEADD(DAY, -1, GETDATE())),
(N'seed-session-003', N'10.0.0.3', GETDATE());
GO
