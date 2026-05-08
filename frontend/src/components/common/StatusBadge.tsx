import type { StatusBadgeProps } from '../../types/global';

export function StatusBadge({ status }: StatusBadgeProps) {
	const styles = {
		Online: 'text-emerald-700',
		Offline: 'text-rose-700',
		Warning: 'text-yellow-700',
	};

	return <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${styles[status]}`}>{status}</span>;
}
