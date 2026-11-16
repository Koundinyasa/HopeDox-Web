export const formatDate = (value, opts = { day: '2-digit', month: 'short', year: 'numeric' }) => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-GB', opts);
};

export const formatTime = (value) => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
};

export const formatDateTime = (value) => `${formatDate(value, { day: '2-digit', month: 'short' })}, ${formatTime(value)}`;

export const formatSize = (bytes) => {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const capitalizeName = (str = '') => {
  if (!str || typeof str !== 'string') return '';
  return str
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};

export const initials = (name = '') =>
  name.replace(/^Dr\.?\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');

export const firstName = (name = '') => name.split(/\s+/)[0] || '';

export const REPORT_CATEGORIES = {
  imaging: { label: 'Imaging', tone: 'purple' },
  lab: { label: 'Lab Test', tone: 'blue' },
  summary: { label: 'Summary', tone: 'orange' },
  prescription: { label: 'Prescription', tone: 'sky' },
  other: { label: 'Other', tone: 'grey' },
};
