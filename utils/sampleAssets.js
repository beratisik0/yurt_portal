const fs = require('fs');
const path = require('path');

function makeEditorialSvg(bg1, bg2, accent, kind) {
  let illustration = '';
  if (kind === 'bed') {
    illustration = `
      <rect x="210" y="175" width="380" height="190" rx="22" fill="#ffffff" fill-opacity="0.72"/>
      <rect x="236" y="210" width="130" height="54" rx="12" fill="${accent}" fill-opacity="0.22"/>
      <rect x="382" y="210" width="130" height="54" rx="12" fill="${accent}" fill-opacity="0.22"/>
      <rect x="210" y="280" width="380" height="85" rx="18" fill="${accent}" fill-opacity="0.18"/>
      <line x1="210" y1="280" x2="590" y2="280" stroke="${accent}" stroke-opacity="0.35" stroke-width="3"/>
    `;
  } else if (kind === 'book') {
    illustration = `
      <rect x="220" y="150" width="170" height="220" rx="16" fill="#ffffff" fill-opacity="0.75"/>
      <rect x="410" y="150" width="170" height="220" rx="16" fill="#ffffff" fill-opacity="0.62"/>
      <line x1="252" y1="205" x2="358" y2="205" stroke="${accent}" stroke-opacity="0.45" stroke-width="8" stroke-linecap="round"/>
      <line x1="252" y1="238" x2="342" y2="238" stroke="${accent}" stroke-opacity="0.28" stroke-width="8" stroke-linecap="round"/>
      <line x1="252" y1="271" x2="350" y2="271" stroke="${accent}" stroke-opacity="0.28" stroke-width="8" stroke-linecap="round"/>
      <line x1="442" y1="205" x2="548" y2="205" stroke="${accent}" stroke-opacity="0.45" stroke-width="8" stroke-linecap="round"/>
      <line x1="442" y1="238" x2="532" y2="238" stroke="${accent}" stroke-opacity="0.28" stroke-width="8" stroke-linecap="round"/>
      <line x1="442" y1="271" x2="518" y2="271" stroke="${accent}" stroke-opacity="0.28" stroke-width="8" stroke-linecap="round"/>
    `;
  } else if (kind === 'food') {
    illustration = `
      <circle cx="400" cy="260" r="120" fill="#ffffff" fill-opacity="0.72"/>
      <circle cx="400" cy="260" r="82" fill="none" stroke="${accent}" stroke-opacity="0.32" stroke-width="4"/>
      <circle cx="400" cy="260" r="46" fill="${accent}" fill-opacity="0.2"/>
      <rect x="235" y="185" width="14" height="150" rx="7" fill="#ffffff" fill-opacity="0.7"/>
      <rect x="551" y="185" width="14" height="150" rx="7" fill="#ffffff" fill-opacity="0.7"/>
    `;
  } else if (kind === 'match') {
    illustration = `
      <rect x="200" y="145" width="400" height="230" rx="22" fill="#ffffff" fill-opacity="0.72"/>
      <rect x="225" y="170" width="350" height="180" rx="14" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-opacity="0.32" stroke-width="3"/>
      <line x1="400" y1="170" x2="400" y2="350" stroke="${accent}" stroke-opacity="0.32" stroke-width="3"/>
      <circle cx="400" cy="260" r="38" fill="none" stroke="${accent}" stroke-opacity="0.4" stroke-width="3"/>
      <circle cx="400" cy="260" r="6" fill="${accent}" fill-opacity="0.5"/>
    `;
  } else {
    illustration = `
      <rect x="225" y="155" width="350" height="210" rx="20" fill="#ffffff" fill-opacity="0.74"/>
      <circle cx="295" cy="225" r="24" fill="${accent}" fill-opacity="0.24"/>
      <line x1="340" y1="215" x2="530" y2="215" stroke="${accent}" stroke-opacity="0.45" stroke-width="10" stroke-linecap="round"/>
      <line x1="340" y1="242" x2="480" y2="242" stroke="${accent}" stroke-opacity="0.24" stroke-width="8" stroke-linecap="round"/>
      <line x1="270" y1="295" x2="530" y2="295" stroke="${accent}" stroke-opacity="0.18" stroke-width="8" stroke-linecap="round"/>
      <line x1="270" y1="322" x2="440" y2="322" stroke="${accent}" stroke-opacity="0.18" stroke-width="8" stroke-linecap="round"/>
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <pattern id="dots" width="32" height="32" patternUnits="userSpaceOnUse">
      <circle cx="4" cy="4" r="1.5" fill="${accent}" fill-opacity="0.12"/>
    </pattern>
  </defs>
  <rect width="800" height="520" fill="url(#bg)"/>
  <rect width="800" height="520" fill="url(#dots)"/>
  ${illustration}
</svg>`;
}

function ensureSampleAssets({ overwrite = false } = {}) {
  const galleryDir = path.join(__dirname, '..', 'public', 'images', 'foto_galeri');
  const annDir = path.join(__dirname, '..', 'public', 'images', 'haber_imaj');
  fs.mkdirSync(galleryDir, { recursive: true });
  fs.mkdirSync(annDir, { recursive: true });

  // Eski uploads klasöründeki kullanıcı görsellerini yeni images klasörüne taşı/kopyala
  const legacyPairs = [
    [path.join(__dirname, '..', 'public', 'uploads', 'gallery'), galleryDir],
    [path.join(__dirname, '..', 'public', 'uploads', 'announcements'), annDir],
  ];
  for (const [srcDir, destDir] of legacyPairs) {
    if (fs.existsSync(srcDir)) {
      for (const file of fs.readdirSync(srcDir)) {
        const srcFile = path.join(srcDir, file);
        const destFile = path.join(destDir, file);
        if (fs.statSync(srcFile).isFile() && !fs.existsSync(destFile)) {
          fs.copyFileSync(srcFile, destFile);
        }
      }
    }
  }

  const galleryFiles = [
    ['oda-1.svg', '#eff6ff', '#dbeafe', '#1d4ed8', 'bed'],
    ['oda-2.svg', '#f0f9ff', '#e0f2fe', '#0284c7', 'bed'],
    ['etut-1.svg', '#eef2ff', '#e0e7ff', '#4338ca', 'book'],
    ['etut-2.svg', '#f5f3ff', '#ede9fe', '#6d28d9', 'book'],
    ['yemekhane-1.svg', '#fffbeb', '#fef3c7', '#d97706', 'food'],
    ['yemekhane-2.svg', '#fff7ed', '#ffedd5', '#ea580c', 'food'],
    ['derbi-1.svg', '#ecfdf5', '#d1fae5', '#059669', 'match'],
    ['derbi-2.svg', '#f0fdfa', '#ccfbf1', '#0d9488', 'match'],
  ];

  for (const [name, c1, c2, accent, kind] of galleryFiles) {
    const filePath = path.join(galleryDir, name);
    if (overwrite || !fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, makeEditorialSvg(c1, c2, accent, kind), 'utf8');
    }
  }

  const annFiles = [
    ['carsaf-degisimi.svg', '#f0f9ff', '#e0f2fe', '#0369a1', 'bed'],
    ['derbi-etkinlik.svg', '#ecfdf5', '#d1fae5', '#047857', 'match'],
    ['genel-duyuru.svg', '#eff6ff', '#dbeafe', '#1e40af', 'info'],
  ];

  for (const [name, c1, c2, accent, kind] of annFiles) {
    const filePath = path.join(annDir, name);
    if (overwrite || !fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, makeEditorialSvg(c1, c2, accent, kind), 'utf8');
    }
  }
}

if (require.main === module) {
  ensureSampleAssets({ overwrite: process.argv.includes('--force') });
  console.log('Editorial SVG assets ready.');
}

module.exports = { ensureSampleAssets };
