export function formatVehicleNumber(value?: string | null): string {
  if (!value) return '';
  const clean = value.replace(/[\s-]+/g, '').trim().toUpperCase();
  const match = clean.match(/^([A-Z]{2})(\d{2})([A-Z]{1,3})(\d{4})$/);
  if (match) {
    return `${match[1]} ${match[2]} ${match[3]} ${match[4]}`;
  }
  return clean;
}

export function normalizeVehicleNumber(value: string): string {
  return value.replace(/[\s-]+/g, '').trim().toUpperCase();
}

export function formatPhoneDisplay(value?: string | null): string {
  if (!value) return '—';
  const digits = value.replace(/[^0-9]/g, '');
  const ten = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  if (ten.length === 10) {
    return `+91 ${ten.slice(0, 5)} ${ten.slice(5)}`;
  }
  return value;
}

export function formatIstDate(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}
