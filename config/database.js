require('dotenv').config();

const DB_SERVER = process.env.DB_SERVER || 'localhost';
const DB_PORT = Number(process.env.DB_PORT) || 1433;
const DB_NAME = process.env.DB_NAME || 'yurt_portal_db';
const DB_USER = process.env.DB_USER || '';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const DB_ODBC_DRIVER = process.env.DB_ODBC_DRIVER || 'ODBC Driver 17 for SQL Server';
const USE_TRUSTED =
  process.env.DB_TRUSTED_CONNECTION !== 'false' && (!DB_USER || !DB_PASSWORD);

const sql = USE_TRUSTED ? require('mssql/msnodesqlv8') : require('mssql');

let poolPromise = null;

function buildConfig(databaseName = DB_NAME) {
  if (USE_TRUSTED) {
    return {
      connectionString: `Driver={${DB_ODBC_DRIVER}};Server=${DB_SERVER};Database=${databaseName};Trusted_Connection=Yes;TrustServerCertificate=Yes;`,
    };
  }

  return {
    server: DB_SERVER,
    port: DB_PORT,
    database: databaseName,
    user: DB_USER,
    password: DB_PASSWORD,
    options: {
      encrypt: false,
      trustServerCertificate: true,
    },
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000,
    },
  };
}

async function getPool() {
  if (!poolPromise) {
    const pool = new sql.ConnectionPool(buildConfig(DB_NAME));
    poolPromise = pool.connect().catch((err) => {
      poolPromise = null;
      throw err;
    });
  }
  return poolPromise;
}

/**
 * Parametreli T-SQL sorgusu çalıştırır.
 * @param {string} queryText
 * @param {Record<string, { type: any, value: any } | any>} [params]
 */
async function executeQuery(queryText, params = {}) {
  const pool = await getPool();
  const request = pool.request();

  for (const [key, val] of Object.entries(params)) {
    if (val && typeof val === 'object' && Object.prototype.hasOwnProperty.call(val, 'type')) {
      request.input(key, val.type, val.value);
    } else {
      request.input(key, val);
    }
  }

  return request.query(queryText);
}

async function ensureDatabaseAndSchema() {
  const safeDbName = DB_NAME.replace(/\]/g, '');
  const masterPool = await new sql.ConnectionPool(buildConfig('master')).connect();

  try {
    await masterPool
      .request()
      .input('dbName', sql.NVarChar(128), safeDbName)
      .query(`
        IF DB_ID(@dbName) IS NULL
        BEGIN
          DECLARE @createSql NVARCHAR(300) = N'CREATE DATABASE ' + QUOTENAME(@dbName);
          EXEC(@createSql);
        END
      `);
  } finally {
    await masterPool.close();
  }

  const pool = await getPool();
  await pool.request().query(`
    SET ANSI_NULLS ON;
    SET QUOTED_IDENTIFIER ON;

    IF OBJECT_ID(N'dbo.Roles', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.Roles (
        Id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        RoleName NVARCHAR(30) NOT NULL UNIQUE,
        CONSTRAINT CK_Roles_RoleName CHECK (RoleName IN (N'Admin', N'Personel', N'Ogrenci'))
      );
    END

    IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
    BEGIN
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
    END

    IF OBJECT_ID(N'dbo.Announcements', N'U') IS NULL
    BEGIN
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
    END

    IF OBJECT_ID(N'dbo.MealMenus', N'U') IS NULL
    BEGIN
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
    END

    IF OBJECT_ID(N'dbo.GalleryAlbums', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.GalleryAlbums (
        Id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        Title NVARCHAR(180) NOT NULL,
        Slug NVARCHAR(210) NOT NULL UNIQUE,
        Description NVARCHAR(MAX) NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE()
      );
    END

    IF OBJECT_ID(N'dbo.GalleryPhotos', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.GalleryPhotos (
        Id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        AlbumId INT NOT NULL,
        Title NVARCHAR(180) NOT NULL,
        ImagePath NVARCHAR(255) NOT NULL,
        UploadedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        CONSTRAINT FK_GalleryPhotos_Albums FOREIGN KEY (AlbumId) REFERENCES dbo.GalleryAlbums(Id) ON DELETE CASCADE
      );
    END

    IF OBJECT_ID(N'dbo.Questions', N'U') IS NULL
    BEGIN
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
    END

    IF OBJECT_ID(N'dbo.Answers', N'U') IS NULL
    BEGIN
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
    END

    IF OBJECT_ID(N'dbo.VisitorLogs', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.VisitorLogs (
        Id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        SessionId NVARCHAR(128) NOT NULL,
        IpAddress NVARCHAR(64) NOT NULL UNIQUE,
        VisitDate DATETIME2 NOT NULL DEFAULT GETDATE()
      );
    END
    ELSE
    BEGIN
      ;WITH DuplicateIps AS (
        SELECT Id, ROW_NUMBER() OVER (PARTITION BY IpAddress ORDER BY Id ASC) AS rn
        FROM dbo.VisitorLogs
      )
      DELETE FROM DuplicateIps WHERE rn > 1;

      IF NOT EXISTS (
        SELECT 1 FROM sys.indexes
        WHERE object_id = OBJECT_ID(N'dbo.VisitorLogs')
          AND name = N'UQ_VisitorLogs_IpAddress'
      )
      BEGIN
        CREATE UNIQUE INDEX UQ_VisitorLogs_IpAddress ON dbo.VisitorLogs(IpAddress);
      END
    END

    -- Eski /uploads/ yollarını /images/haber_imaj/ ve /images/foto_galeri/ olarak güncelle
    UPDATE dbo.Announcements
    SET ImageUrl = REPLACE(ImageUrl, N'/uploads/announcements/', N'/images/haber_imaj/')
    WHERE ImageUrl LIKE N'/uploads/announcements/%';

    UPDATE dbo.GalleryPhotos
    SET ImagePath = REPLACE(ImagePath, N'/uploads/gallery/', N'/images/foto_galeri/')
    WHERE ImagePath LIKE N'/uploads/gallery/%';
  `);
}

async function closePool() {
  if (poolPromise) {
    const pool = await poolPromise;
    await pool.close();
    poolPromise = null;
  }
}

module.exports = {
  sql,
  getPool,
  executeQuery,
  ensureDatabaseAndSchema,
  closePool,
};
