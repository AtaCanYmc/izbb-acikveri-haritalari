import {useMemo, useState} from 'react';
import clsx from 'clsx';
import type {MapPoint} from '../../types/mapData.ts';
import {buildDistrictComparison} from '../../domain/districtComparison.ts';
import {EmptyState} from '../../../../components/ui/index.ts';

type DistrictSort = 'count' | 'perCapita';

const SORT_OPTIONS: Array<{id: DistrictSort; label: string}> = [
    {id: 'count', label: 'Tesis sayısı'},
    {id: 'perCapita', label: '100 bin kişiye'},
];

/**
 * Facilities per district for the points currently listed, with the TÜİK
 * population and a per-100k rate. Sized for the side panel.
 */
export const DistrictComparisonView = ({points}: {points: MapPoint[]}) => {
    const [sort, setSort] = useState<DistrictSort>('count');
    const rows = useMemo(() => buildDistrictComparison(points, sort), [points, sort]);
    const maxShare = rows.reduce((max, row) => Math.max(max, row.sharePercent), 0) || 1;

    if (rows.length === 0) {
        return (
            <EmptyState
                title="Karşılaştırılacak ilçe yok"
                description="Listede ilçe bilgisi olan kayıt bulunmuyor. Filtreleri gevşetmeyi deneyin."
            />
        );
    }

    return (
        <div className="space-y-3 text-xs">
            <p className="text-fg-muted">
                Listelenen {points.length} kaydın ilçelere dağılımı. Nüfus TÜİK ilçe verisinden; nüfusu bilinmeyen ilçelerde oran gösterilmez.
            </p>
            <div role="radiogroup" aria-label="Sıralama" className="inline-flex overflow-hidden rounded-control border border-line">
                {SORT_OPTIONS.map((option) => (
                    <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={sort === option.id}
                        onClick={() => setSort(option.id)}
                        className={clsx(
                            'px-2.5 py-1 font-semibold transition-colors duration-(--dur-fast)',
                            sort === option.id ? 'bg-accent text-on-accent' : 'text-fg-muted hover:bg-surface-2 hover:text-fg',
                        )}
                    >
                        {option.label}
                    </button>
                ))}
            </div>
            <table className="w-full border-collapse text-left">
                <caption className="sr-only">İlçe karşılaştırması</caption>
                <thead className="text-[10px] uppercase tracking-wide text-fg-subtle">
                    <tr>
                        <th scope="col" className="py-1.5 font-semibold">İlçe</th>
                        <th scope="col" className="py-1.5 text-right font-semibold">Tesis</th>
                        <th scope="col" className="w-24 py-1.5 pl-3 font-semibold">Pay</th>
                        <th scope="col" className="py-1.5 text-right font-semibold">100K</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-line">
                    {rows.map((row) => (
                        <tr key={row.district}>
                            <th scope="row" className="py-2 pr-2 text-left font-semibold">
                                {row.district}
                                <span className="block text-[10px] font-normal text-fg-subtle">
                                    {row.population ? `${row.population.toLocaleString('tr-TR')} kişi` : 'Nüfus bilinmiyor'}
                                </span>
                            </th>
                            <td className="py-2 text-right font-mono">{row.facilityCount}</td>
                            <td className="py-2 pl-3">
                                <span className="flex items-center gap-1.5">
                                    <span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                                        <span
                                            className="block h-full rounded-full bg-accent"
                                            style={{width: `${Math.max(4, (row.sharePercent / maxShare) * 100)}%`}}
                                        />
                                    </span>
                                    <span className="w-9 text-right font-mono text-[10px] text-fg-muted">%{row.sharePercent}</span>
                                </span>
                            </td>
                            <td className="py-2 text-right font-mono font-semibold text-accent-fg">
                                {row.per100kResidents ?? '—'}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};
