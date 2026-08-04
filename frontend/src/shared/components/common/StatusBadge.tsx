import type { StatusBadgeProps } from '../../types/global';

const deviceStyles: Record<string, string> = {
	Online: 'text-emerald-700 bg-emerald-50',
	Offline: 'text-rose-700 bg-rose-50',
	Warning: 'text-yellow-700 bg-yellow-50',
};

const bulkActionStyles: Record<string, string> = {
	'Programado': 'text-blue-700 bg-blue-50',
	'Em Execução': 'text-amber-700 bg-amber-50',
	'Concluído': 'text-emerald-700 bg-emerald-50',
	'Falha': 'text-rose-700 bg-rose-50',
};

export function StatusBadge({ status }: StatusBadgeProps) {
	const styleClass = deviceStyles[status] || bulkActionStyles[status] || 'text-slate-700 bg-slate-50';

	return (
		<span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${styleClass}`}>
			{status}
		</span>
	);
}


