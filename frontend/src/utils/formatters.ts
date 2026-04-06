
export function formatUptime(seconds: number): string {
  if (seconds === 0) return '0s';
  
  const d = Math.floor(seconds / (3600 * 24));
  const h = Math.floor((seconds % (3600 * 24)) / 3600);
  const m = Math.floor((seconds % 3600) / 60);

  const parts = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);

  return parts.join(' ') || '0m';
}


export function getSignalColor(dbm: number): string {
  if (dbm >= -24) return 'text-emerald-600';
  if (dbm >= -27) return 'text-amber-500';
  return 'text-rose-600';
}


export function formatSignal(dbm: number | undefined): string {
  if (dbm === undefined) return '--';
  return `${dbm.toFixed(1)} dBm`;
}


export function formatDateTime(isoString: string): string {
  return new Date(isoString).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}
