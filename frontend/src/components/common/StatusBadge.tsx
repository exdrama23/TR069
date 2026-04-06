interface StatusBadgeProps {
  status: 'Online' | 'Offline' | 'Warning';
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const styles = {
    Online: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    Offline: 'bg-rose-100 text-rose-700 border-rose-200',
    Warning: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  };

  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[status]}`}>
      {status}
    </span>
  );
}
