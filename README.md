# Öğrenci Yurdu Yaşam ve Yönetim Portalı

Node.js (Express.js), EJS şablon motoru, Bootstrap 5, **Microsoft SQL Server (MSSQL)** ve Socket.io kullanılarak geliştirilmiş uçtan uca çalışan modern **Öğrenci Yurdu Yaşam ve Yönetim Portalı**.

---

## Özellikler

- **Duyuru & Etkinlik Modülü:** Çarşaf/nevresim değişim gün ve saatleri, ortak salon maç izleme etkinlikleri, genel duyurular, kategori filtreleme ve arama. Ana sayfada **Günün Yemek Programı** widget'ı ve yaklaşan etkinlik kartları.
- **Yemek Programı Modülü:** Günlük ve haftalık **Kahvaltı / Akşam Yemeği** menüleri, kalori bilgileri ve haftalar arası gezinme.
- **Resim Galerisi & Lightbox:** Yurt odaları, etüt salonu, yemekhane ve derbi gecesi albümleri; tıklandığında tam ekran klavye/buton destekli **Lightbox** açılışı ve admin panelinden `multer` ile fotoğraf yükleme (dosya yolları MSSQL `GalleryPhotos` tablosunda saklanır).
- **Soru-Cevap Forumu:** Giriş yapmış öğrencilerin soru sorabilmesi, **Admin onay mekanizması (`IsApproved`)**, diğer öğrencilerin yanıtlayabilmesi ve yetkili personelin/adminin **"Resmi Yanıt"** (`IsOfficial`) rozetiyle cevap verebilmesi.
- **Rol Bazlı Yetkilendirme (RBAC):**
  - `Admin`: Kullanıcı rol atama, tüm duyuru/yemek/galeri/soru içeriklerini ekleme, düzenleme, onaylama ve silme.
  - `Personel`: Duyuru yayınlama/düzenleme, yemek listesi ekleme/düzenleme ve öğrenci sorularını resmi olarak yanıtlama.
  - `Ogrenci`: Duyuruları ve yemek programını görüntüleme, soru sorma ve cevap yazma.
- **SEO Uyumlu Slug URL'leri (`slugify`):** Türkçe karakter uyumlu benzersiz slug yapısı (`/duyuru/a-blok-carsaf-degisim-saatleri`, `/galeri/derbi-gecesi`, `/soru/camasirhane-randevusu-nasil-alinir`).
- **Güvenlik:** `bcryptjs` şifre hashleme, `express-session` oturum yönetimi ve `csrf-sync` ile tüm POST formlarında zorunlu CSRF koruması.
- **Ziyaretçi Sayacı & Canlı Online Kullanıcı Sayısı:** Benzersiz oturumların MSSQL `VisitorLogs` tablosuna kaydedilmesi ve `Socket.io` ile sayfa yenilemeden canlı aktif kullanıcı sayacının gösterilmesi.
- **Site Haritası:** Kullanıcılar için hiyerarşik `/site-haritasi` HTML sayfası ve arama motorları için dinamik `/sitemap.xml` çıktısı.

---

## Kurulum ve Çalıştırma Adımları

### 1. Gereksinimler
- **Node.js** v22+
- **Microsoft SQL Server (MSSQL)** (SQL Server 2019 / 2022 / Express / LocalDB) ve **ODBC Driver 17/18 for SQL Server**

### 2. Bağımlılıkları Yükleyin
```bash
npm install
```

### 3. Ortam Değişkenlerini Ayarlayın
`.env.example` dosyasını kopyalayarak `.env` dosyasını oluşturun:
```powershell
Copy-Item .env.example .env
```

Windows Authentication (önerilen yerel kurulum) için `.env`:
```env
PORT=3000
NODE_ENV=development
SITE_URL=http://localhost:3000
SESSION_SECRET=guclu-ve-rastgele-bir-anahtar-yazin
DB_SERVER=localhost
DB_PORT=1433
DB_NAME=yurt_portal_db
DB_TRUSTED_CONNECTION=true
DB_ODBC_DRIVER=ODBC Driver 17 for SQL Server
DB_USER=
DB_PASSWORD=
AUTO_SEED=true
```
*(SQL Server Authentication kullanacaksanız `DB_TRUSTED_CONNECTION=false` yapıp `DB_USER` ve `DB_PASSWORD` bilgilerini girin.)*

### 4. Veritabanını Kurun (İki Seçenekten Biri)

**Seçenek A — `database.sql` dosyasını SSMS veya `sqlcmd` ile çalıştırma:**
```powershell
sqlcmd -S localhost -E -f 65001 -i database.sql
```
*(Alternatif olarak SQL Server Management Studio (SSMS) üzerinden `database.sql` dosyasını açıp **Execute** edebilirsiniz.)*

**Seçenek B — Otomatik kurulum / Seed komutu:**
`AUTO_SEED=true` ayarıyla uygulama ilk çalıştığında MSSQL veritabanını (`yurt_portal_db`) ve tüm tabloları otomatik oluşturup başlangıç verilerini yükler. İsterseniz manuel olarak da çalıştırabilirsiniz:
```bash
npm run seed
```

### 5. Uygulamayı Başlatın
```bash
npm start
```
Geliştirme modunda (`nodemon`) çalıştırmak için:
```bash
npm run dev
```
Tarayıcıdan `http://localhost:3000` adresini ziyaret edin.

---

## İlk Kurulum Örnek Hesapları

| Rol | Ad Soyad | E-posta | Şifre |
| --- | --- | --- | --- |
| **Admin** | Dr. Ahmet Yılmaz | `admin@yurtportal.edu.tr` | `Admin123!` |
| **Personel** | Ayşe Demir | `personel@yurtportal.edu.tr` | `Personel123!` |
| **Ogrenci** | Mehmet Kaya | `ogrenci@yurtportal.edu.tr` | `Ogrenci123!` |
| **Ogrenci** | Zeynep Arslan | `zeynep@yurtportal.edu.tr` | `Ogrenci123!` |

---

## Klasör Yapısı

```text
├── app.js                  # Express uygulama yapılandırması ve ara yazılımlar
├── server.js               # HTTP sunucusu, Socket.io ve MSSQL veritabanı başlatma
├── database.sql            # Doğrudan çalıştırılabilir MSSQL (T-SQL) şeması ve seed verisi
├── .env.example            # Örnek ortam değişkenleri
├── config/
│   ├── database.js         # MSSQL bağlantı havuzu (Windows Auth & SQL Auth) ve şema kontrolü
│   └── seed.js             # Otomatik / CLI başlangıç verisi yükleyicisi
├── models/                 # Parametreli MSSQL T-SQL veri modelleri
├── controllers/            # MVC denetleyicileri
├── routes/                 # Express yönlendiricileri
├── middlewares/            # Auth, RBAC, CSRF, Flash, Multer ve VisitorLog
├── utils/                  # Türkçe slugify yardımcısı, tarih formatları, örnek görseller
├── public/                 # CSS, istemci JS ve yüklenen görseller
└── views/                  # EJS layout, partial ve sayfa şablonları
```
