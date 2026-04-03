import { format, formatDistanceToNow, parseISO, isToday, isYesterday } from 'date-fns';

export function formatDate(date) {
  if (!date) return '—';
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, 'MMM dd, yyyy');
  } catch { return date; }
}

export function formatDateTime(date) {
  if (!date) return '—';
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, 'MMM dd, yyyy hh:mm a');
  } catch { return date; }
}

export function formatTime(time) {
  if (!time) return '—';
  try {
    const [h, m] = time.split(':');
    const d = new Date(); d.setHours(+h, +m);
    return format(d, 'hh:mm a');
  } catch { return time; }
}

export function timeAgo(date) {
  if (!date) return '';
  try {
    let d = date;
    if (date?.toDate) d = date.toDate();       // Firestore Timestamp
    else if (typeof date === 'string') d = parseISO(date);
    if (isToday(d)) return formatDistanceToNow(d, { addSuffix: true });
    if (isYesterday(d)) return 'Yesterday';
    return format(d, 'MMM dd');
  } catch { return ''; }
}

export function formatFileSize(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getInitials(name = '') {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

export function statusColor(status) {
  const map = { pending: 'pending', confirmed: 'confirmed', completed: 'completed', cancelled: 'cancelled', emergency: 'emergency' };
  return `badge badge-${map[status] || 'gray'}`;
}

export function severityColor(severity) {
  const map = { critical: 'red', high: 'red', medium: 'yellow' };
  return `badge badge-${map[severity] || 'gray'}`;
}

export function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}
