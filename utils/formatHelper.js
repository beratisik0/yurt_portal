const MONTHS_TR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

const DAYS_TR = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
];

function toDateOnly(date = new Date()) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateTR(dateInput, includeTime = false) {
  if (!dateInput) return '-';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '-';

  const day = d.getDate();
  const month = MONTHS_TR[d.getMonth()];
  const year = d.getFullYear();
  const dayName = DAYS_TR[d.getDay()];

  if (!includeTime) {
    return `${day} ${month} ${year}, ${dayName}`;
  }

  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year} • ${hh}:${mm}`;
}

function formatShortDateTR(dateInput) {
  if (!dateInput) return '-';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '-';
  const day = d.getDate();
  const month = MONTHS_TR[d.getMonth()];
  const dayName = DAYS_TR[d.getDay()];
  return `${day} ${month} (${dayName})`;
}

function getCategoryBadge(category) {
  switch (category) {
    case 'Çarşaf Değişimi':
      return { bg: 'bg-info-subtle text-info-emphasis border-info-subtle', icon: 'bi-layers' };
    case 'Maç & Etkinlik':
      return { bg: 'bg-warning-subtle text-warning-emphasis border-warning-subtle', icon: 'bi-trophy' };
    default:
      return { bg: 'bg-primary-subtle text-primary-emphasis border-primary-subtle', icon: 'bi-megaphone' };
  }
}

function getRoleBadge(roleName) {
  switch (roleName) {
    case 'Admin':
      return 'bg-danger text-white';
    case 'Personel':
      return 'bg-success text-white';
    default:
      return 'bg-secondary text-white';
  }
}

module.exports = {
  toDateOnly,
  formatDateTR,
  formatShortDateTR,
  getCategoryBadge,
  getRoleBadge,
};
