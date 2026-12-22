const bcrypt = require('bcryptjs');
const {
  sql,
  executeQuery,
  ensureDatabaseAndSchema,
  closePool,
} = require('./database');
const {
  Role,
  User,
  Announcement,
  MealMenu,
  GalleryAlbum,
  GalleryPhoto,
  Question,
  Answer,
} = require('../models');
const { ensureSampleAssets } = require('../utils/sampleAssets');
const { toDateOnly } = require('../utils/formatHelper');

function addDays(baseDate, days, hour = 10, minute = 0) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function seedDatabase({ force = false } = {}) {
  ensureSampleAssets();

  if (force) {
    await executeQuery(`
      DELETE FROM dbo.VisitorLogs;
      DELETE FROM dbo.Answers;
      DELETE FROM dbo.Questions;
      DELETE FROM dbo.GalleryPhotos;
      DELETE FROM dbo.GalleryAlbums;
      DELETE FROM dbo.MealMenus;
      DELETE FROM dbo.Announcements;
      DELETE FROM dbo.Users;
      DELETE FROM dbo.Roles;
    `);
  }

  const existingRoles = await Role.count();
  if (existingRoles > 0 && !force) {
    return false;
  }

  // 1. Roles
  const adminRole = await Role.findOrCreateByName('Admin');
  const staffRole = await Role.findOrCreateByName('Personel');
  const studentRole = await Role.findOrCreateByName('Ogrenci');

  // 2. Users
  async function ensureUser(data) {
    const existing = await User.findByEmail(data.Email);
    if (existing) return existing;
    return User.create(data);
  }

  const adminUser = await ensureUser({
    FullName: 'Dr. Ahmet Yılmaz',
    StudentNo: null,
    RoomNumber: 'İdare-101',
    Email: 'admin@yurtportal.edu.tr',
    PasswordHash: await bcrypt.hash('Admin123!', 10),
    RoleId: adminRole.Id,
  });

  const staffUser = await ensureUser({
    FullName: 'Ayşe Demir (Yurt Memuru)',
    StudentNo: null,
    RoomNumber: 'Danışma',
    Email: 'personel@yurtportal.edu.tr',
    PasswordHash: await bcrypt.hash('Personel123!', 10),
    RoleId: staffRole.Id,
  });

  const student1 = await ensureUser({
    FullName: 'Mehmet Kaya',
    StudentNo: '2024101045',
    RoomNumber: 'A-304',
    Email: 'ogrenci@yurtportal.edu.tr',
    PasswordHash: await bcrypt.hash('Ogrenci123!', 10),
    RoleId: studentRole.Id,
  });

  const student2 = await ensureUser({
    FullName: 'Zeynep Arslan',
    StudentNo: '2024102088',
    RoomNumber: 'B-212',
    Email: 'zeynep@yurtportal.edu.tr',
    PasswordHash: await bcrypt.hash('Ogrenci123!', 10),
    RoleId: studentRole.Id,
  });

  const now = new Date();

  // 3. Announcements
  if ((await Announcement.count()) === 0) {
    const items = [
      {
        Title: 'A Blok Çarşaf Değişim Saatleri',
        Slug: 'a-blok-carsaf-degisim-saatleri',
        Category: 'Çarşaf Değişimi',
        Content:
          'A Blok 1., 2. ve 3. kat odalarının haftalık nevresim ve çarşaf değişimi Salı günü 09:00 - 15:30 saatleri arasında kat görevlileri tarafından gerçekleştirilecektir. Öğrencilerimizin kirli nevresim takımlarını oda kapısı önündeki sepetlere bırakmaları rica olunur.',
        EventDate: addDays(now, 1, 9, 0),
        ImageUrl: '/images/haber_imaj/carsaf-degisimi.svg',
        AuthorId: staffUser.Id,
      },
      {
        Title: 'B Blok Çarşaf ve Yastık Kılıfı Değişimi',
        Slug: 'b-blok-carsaf-ve-yastik-kilifi-degisimi',
        Category: 'Çarşaf Değişimi',
        Content:
          'B Blok tüm katlar için haftalık temiz nevresim dağıtımı Perşembe günü 10:00 - 16:00 saatleri arasında yapılacaktır. Oda kartınızı göstererek çamaşırhane bankosundan da yedek set alabilirsiniz.',
        EventDate: addDays(now, 3, 10, 0),
        ImageUrl: '/images/haber_imaj/carsaf-degisimi.svg',
        AuthorId: staffUser.Id,
      },
      {
        Title: 'Ortak Salonda Şampiyonlar Ligi Maç Gecesi',
        Slug: 'ortak-salonda-sampiyonlar-ligi-mac-gecesi',
        Category: 'Maç & Etkinlik',
        Content:
          "Bu akşam saat 21:45'te Ana Bina Zemin Kat Ortak Salonda dev ekranda Şampiyonlar Ligi karşılaşması izlenecektir. Yurt idaremiz tarafından tüm öğrencilerimize sıcak çay ve patlamış mısır ikram edilecektir.",
        EventDate: addDays(now, 1, 21, 45),
        ImageUrl: '/images/haber_imaj/derbi-etkinlik.svg',
        AuthorId: adminUser.Id,
      },
      {
        Title: 'Hafta Sonu Derbi İzleme Etkinliği ve Masa Tenisi Turnuvası',
        Slug: 'hafta-sonu-derbi-izleme-etkinligi-ve-masa-tenisi-turnuvasi',
        Category: 'Maç & Etkinlik',
        Content:
          "Cumartesi günü saat 17:00'de yurt içi masa tenisi turnuvası, ardından saat 20:00'de Ortak Salonda derbi heyecanı yaşanacaktır. Turnuva kayıtları danışma biriminden alınmaktadır.",
        EventDate: addDays(now, 4, 20, 0),
        ImageUrl: '/images/haber_imaj/derbi-etkinlik.svg',
        AuthorId: staffUser.Id,
      },
      {
        Title: 'Vize Haftası Etüt Salonu 24 Saat Açık Olacaktır',
        Slug: 'vize-haftasi-etut-salonu-24-saat-acik-olacaktir',
        Category: 'Genel Duyuru',
        Content:
          'Yaklaşan sınav dönemi sebebiyle C Blok alt kattaki sessiz etüt salonu ve grup çalışma kabinleri 7/24 açık tutulacaktır. Gece 00:00 - 02:00 arası ücretsiz bitki çayı ve kahve ikramı yapılacaktır.',
        EventDate: addDays(now, 5, 8, 0),
        ImageUrl: '/images/haber_imaj/genel-duyuru.svg',
        AuthorId: adminUser.Id,
      },
      {
        Title: 'Yüksek Hızlı Wi-Fi Bakım Çalışması Bilgilendirmesi',
        Slug: 'yuksek-hizli-wi-fi-bakim-calismasi-bilgilendirmesi',
        Category: 'Genel Duyuru',
        Content:
          'Ağ altyapısı iyileştirme çalışması kapsamında Pazar gecesi 03:00 - 04:00 saatleri arasında 20 dakikalık kısa bir kesinti yaşanabilir. Anlayışınız için teşekkür ederiz.',
        EventDate: addDays(now, 6, 3, 0),
        ImageUrl: '/images/haber_imaj/genel-duyuru.svg',
        AuthorId: adminUser.Id,
      },
    ];
    for (const item of items) {
      await Announcement.create(item);
    }
  }

  // 4. MealMenus
  if ((await MealMenu.count()) === 0) {
    const weeklyTemplates = [
      {
        b: ['Domates Çorbası', 'Beyaz Peynir, Kaşar, Zeytin', 'Sahanda Yumurta, Domates-Salatalık', 'Tahin Pekmez & Taze Çay', 680],
        d: ['Mercimek Çorbası', 'Izgara Tavuk Bonfile', 'Tereyağlı Pirinç Pilavı', 'Sütlaç & Mevsim Salata', 920],
      },
      {
        b: ['Ezogelin Çorbası', 'Kaşarlı Tost & Haşlanmış Yumurta', 'Zeytin Tabağı, Tereyağı-Bal', 'Portakal & Çay', 650],
        d: ['Yayla Çorbası', 'Orman Kebabı', 'Şehriyeli Bulgur Pilavı', 'Ayran & Kemalpaşa Tatlısı', 980],
      },
      {
        b: ['Tarhana Çorbası', 'Patatesli Börek & Beyaz Peynir', 'Domates, Salatalık, Reçel', 'Elma & Sıcak Çay', 710],
        d: ['Domates Çorbası', 'İzmir Köfte', 'Fırın Makarna', 'Cacık & Mevsim Meyvesi', 950],
      },
      {
        b: ['Sütlü Mısır Gevreği', 'Menemen & Tulum Peyniri', 'Zeytin, Bal-Kaymak', 'Mandalina & Çay', 690],
        d: ['Şehriye Çorbası', 'Etli Kuru Fasulye', 'Tereyağlı Pirinç Pilavı', 'Turşu & Baklava', 1020],
      },
      {
        b: ['Mercimek Çorbası', 'Peynirli Omlet', 'Siyah Zeytin, Çeri Domates', 'Üzüm Pekmezi & Çay', 660],
        d: ['Tavuk Suyu Çorbası', 'Fırında Balık Tava', 'Fırın Patates & Roka Salata', 'İrmik Helvası', 890],
      },
      {
        b: ['Sebze Çorbası', 'Simit, Poğaça & Labne Peynir', 'Haşlanmış Yumurta, Zeytin', 'Muz & Çay', 730],
        d: ['Kremalı Mantar Çorbası', 'Karnıyarık', 'Cacık & Bulgur Pilavı', 'Kazandibi', 960],
      },
      {
        b: ['Domates Çorbası', 'Pazar Kahvaltı Tabağı & Sucuklu Yumurta', 'Sıcak Ekmek, Bal-Tereyağı', 'Portakal Suyu & Çay', 780],
        d: ['Ezo Gelin Çorbası', 'Tavuk Sote', 'Erişte & Mevsim Salata', 'Meyve Tabağı', 910],
      },
    ];

    for (let idx = 0; idx < weeklyTemplates.length; idx += 1) {
      const tpl = weeklyTemplates[idx];
      const dateStr = toDateOnly(addDays(now, idx));
      await MealMenu.create({
        MenuDate: dateStr,
        MealType: 'Kahvaltı',
        Soup: tpl.b[0],
        MainDish: tpl.b[1],
        SideDish: tpl.b[2],
        DessertOrFruit: tpl.b[3],
        Calories: tpl.b[4],
      });
      await MealMenu.create({
        MenuDate: dateStr,
        MealType: 'Akşam Yemeği',
        Soup: tpl.d[0],
        MainDish: tpl.d[1],
        SideDish: tpl.d[2],
        DessertOrFruit: tpl.d[3],
        Calories: tpl.d[4],
      });
    }
  }

  // 5. GalleryAlbums & GalleryPhotos
  if ((await GalleryAlbum.count()) === 0) {
    const album1 = await GalleryAlbum.create({
      Title: 'Yurt Odalarımız',
      Slug: 'yurt-odalarimiz',
      Description: '2 ve 3 kişilik modern, ferah, çalışma masalı ve balkonlu öğrenci odalarımızdan kareler.',
    });
    const album2 = await GalleryAlbum.create({
      Title: 'Etüt Salonu & Kütüphane',
      Slug: 'etut-salonu-ve-kutuphane',
      Description: '7/24 açık sessiz çalışma salonu, bireysel çalışma masaları ve yüksek hızlı internet altyapısı.',
    });
    const album3 = await GalleryAlbum.create({
      Title: 'Yemekhane ve Kafeterya',
      Slug: 'yemekhane-ve-kafeterya',
      Description: 'Hijyenik yemekhanemiz ve öğrencilerin sosyalleştiği sıcak kafeterya alanımız.',
    });
    const album4 = await GalleryAlbum.create({
      Title: 'Derbi Gecesi',
      Slug: 'derbi-gecesi',
      Description: 'Ortak salonda dev ekranda izlediğimiz derbi geceleri ve yurt içi turnuvalardan unutulmaz anlar.',
    });

    const photos = [
      { AlbumId: album1.Id, Title: 'A Blok 2 Kişilik Standart Oda', ImagePath: '/images/foto_galeri/oda-1.svg' },
      { AlbumId: album1.Id, Title: 'B Blok Balkonlu Aydınlık Oda', ImagePath: '/images/foto_galeri/oda-2.svg' },
      { AlbumId: album2.Id, Title: '24 Saat Açık Sessiz Etüt Salonu', ImagePath: '/images/foto_galeri/etut-1.svg' },
      { AlbumId: album2.Id, Title: 'Grup Proje Çalışma Kabinleri', ImagePath: '/images/foto_galeri/etut-2.svg' },
      { AlbumId: album3.Id, Title: 'Ana Yemekhane Servis Alanı', ImagePath: '/images/foto_galeri/yemekhane-1.svg' },
      { AlbumId: album3.Id, Title: 'Öğrenci Kafeteryası ve Dinlenme Köşesi', ImagePath: '/images/foto_galeri/yemekhane-2.svg' },
      { AlbumId: album4.Id, Title: 'Ortak Salon Dev Ekran Maç Keyfi', ImagePath: '/images/foto_galeri/derbi-1.svg' },
      { AlbumId: album4.Id, Title: 'Yurt İçi Masa Tenisi ve Satranç Turnuvası', ImagePath: '/images/foto_galeri/derbi-2.svg' },
    ];
    for (const p of photos) {
      await GalleryPhoto.create(p);
    }
  }

  // 6. Questions & Answers
  if ((await Question.count(false)) === 0) {
    const q1 = await Question.create({
      UserId: student1.Id,
      Title: 'Çamaşırhane randevusu nasıl alınır?',
      Slug: 'camasirhane-randevusu-nasil-alinir',
      Body: 'Merhaba, A blokta kalıyorum. Çamaşır yıkama makineleri için önceden randevu almamız gerekiyor mu yoksa kartla doğrudan kullanabiliyor muyuz?',
      IsApproved: true,
    });
    const q2 = await Question.create({
      UserId: student2.Id,
      Title: 'Hafta sonu yurt giriş-çıkış saatleri esnetiliyor mu?',
      Slug: 'hafta-sonu-yurt-giris-cikis-saatleri-esnetiliyor-mu',
      Body: 'Cuma ve Cumartesi günleri son giriş saati kaçtır? Geç kalacağımız durumlarda izin formunu nereden doldurabiliriz?',
      IsApproved: true,
    });
    await Question.create({
      UserId: student1.Id,
      Title: 'Odalarda mini kettle veya kahve makinesi kullanılabilir mi?',
      Slug: 'odalarda-mini-kettle-veya-kahve-makinesi-kullanilabilir-mi',
      Body: 'Yurt kurallarına göre odalarda elektrikli su ısıtıcısı bulundurmak serbest mi?',
      IsApproved: false,
    });

    await Answer.create({
      QuestionId: q1.Id,
      UserId: staffUser.Id,
      Body: 'Merhaba Mehmet, çamaşırhanemiz her gün 08:00 - 23:00 saatleri arasında açıktır. Giriş kattaki danışmadan öğrenci kartınızla makine sırası alabilir veya boş makinelere doğrudan kart okutarak yıkama başlatabilirsiniz. Deterjan otomatik dozajlıdır.',
      IsOfficial: true,
    });
    await Answer.create({
      QuestionId: q1.Id,
      UserId: student2.Id,
      Body: 'Ben dün akşam 20:00 civarı kullandım, makineler gayet boştu ve kurutma da yaklaşık 45 dakika sürüyor.',
      IsOfficial: false,
    });
    await Answer.create({
      QuestionId: q2.Id,
      UserId: adminUser.Id,
      Body: "Hafta içi son giriş saatimiz 23:30, Cuma ve Cumartesi günleri ise 00:30'dur. Şehir dışı veya gece izin taleplerinizi güvenlik danışmasındaki izin defterine veya öğrenci portalı üzerinden bir gün önceden bildirmeniz yeterlidir.",
      IsOfficial: true,
    });
  }

  // 7. Initial VisitorLogs (farklı örnek IP'ler)
  const vCountRes = await executeQuery('SELECT COUNT(*) AS cnt FROM dbo.VisitorLogs');
  if (vCountRes.recordset[0].cnt === 0) {
    const seeds = [
      { id: 'seed-session-001', ip: '10.0.0.1', d: addDays(now, -2) },
      { id: 'seed-session-002', ip: '10.0.0.2', d: addDays(now, -1) },
      { id: 'seed-session-003', ip: '10.0.0.3', d: now },
    ];
    for (const s of seeds) {
      await executeQuery(
        'INSERT INTO dbo.VisitorLogs (SessionId, IpAddress, VisitDate) VALUES (@sid, @ip, @dt)',
        {
          sid: { type: sql.NVarChar(128), value: s.id },
          ip: { type: sql.NVarChar(64), value: s.ip },
          dt: { type: sql.DateTime2, value: s.d },
        }
      );
    }
  }

  return true;
}

if (require.main === module) {
  (async () => {
    try {
      await ensureDatabaseAndSchema();
      const seeded = await seedDatabase({ force: process.argv.includes('--force') });
      console.log(seeded ? 'MSSQL başlangıç verileri başarıyla yüklendi.' : 'Veritabanı zaten dolu, işlem atlandı.');
      await closePool();
      process.exit(0);
    } catch (err) {
      console.error('MSSQL Seed hatası:', err);
      process.exit(1);
    }
  })();
}

module.exports = { seedDatabase };
