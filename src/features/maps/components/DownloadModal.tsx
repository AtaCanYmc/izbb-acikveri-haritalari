import {Image, FileJson, FileText, MapPin, FileCode} from 'lucide-react';
import {toast} from 'react-hot-toast';
import {Button, Dialog} from '../../../components/ui/index.ts';
import type {MapPoint} from '../types/mapData.ts';
import {escapeHtml, safeJsonStringify} from '../../../utils/security.ts';

interface DownloadModalProps {
    isOpen: boolean;
    onClose: () => void;
    mapTitle: string;
    mapPoints: MapPoint[];
    /** Kept for API compatibility; colours come from design tokens. */
    isDarkMode?: boolean;
    onDownloadPNG: () => Promise<void>;
}

export const DownloadModal = ({
    isOpen,
    onClose,
    mapTitle,
    mapPoints,
    onDownloadPNG,
}: DownloadModalProps) => {

    const triggerBlobDownload = (content: BlobPart, mimeType: string, extension: string) => {
        const blob = new Blob([content], {type: mimeType});
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${mapTitle.replace(/\s+/g, '-').toLowerCase()}-${new Date().toISOString().split('T')[0]}.${extension}`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const escapeCsvCell = (value: unknown) => {
        const str = value === null || value === undefined ? '' : String(value);
        return `"${str.replace(/"/g, '""')}"`;
    };

    const handleDownloadJSON = () => {
        try {
            const data = {
                title: mapTitle,
                timestamp: new Date().toISOString(),
                pointCount: mapPoints.length,
                points: mapPoints,
            };

            const json = JSON.stringify(data, null, 2);
            triggerBlobDownload(json, 'application/json', 'json');

            toast.success('JSON dosyası indirildi');
            onClose();
        } catch (error) {
            console.error('JSON indirme hatası:', error);
            toast.error('JSON indirme hatası oluştu');
        }
    };

    const handleDownloadCSV = () => {
        try {
            if (mapPoints.length === 0) {
                toast.error('İndirilecek veri bulunamadı');
                return;
            }

            const headers = ['ID', 'Başlık', 'Açıklama', 'Enlem', 'Boylam', 'Badge'];
            const rows = mapPoints.map((point) => [
                escapeCsvCell(point.id),
                escapeCsvCell(point.title),
                escapeCsvCell(point.subtitle),
                point.latitude ?? '',
                point.longitude ?? '',
                escapeCsvCell(point.badge),
            ]);

            const csv = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
            triggerBlobDownload(csv, 'text/csv;charset=utf-8;', 'csv');

            toast.success('CSV tablosu indirildi');
            onClose();
        } catch (error) {
            console.error('CSV indirme hatası:', error);
            toast.error('CSV indirme hatası oluştu');
        }
    };

    const handleDownloadGeoJSON = () => {
        try {
            if (mapPoints.length === 0) {
                toast.error('İndirilecek veri bulunamadı');
                return;
            }

            const features = mapPoints.map((point: MapPoint) => ({
                type: 'Feature',
                geometry: {
                    type: 'Point',
                    coordinates: [point.longitude || 0, point.latitude || 0],
                },
                properties: {
                    id: point.id,
                    title: point.title,
                    subtitle: point.subtitle,
                    description: point.description,
                    badge: point.badge,
                },
            }));

            const geoJson = {
                type: 'FeatureCollection',
                features,
            };

            const json = JSON.stringify(geoJson, null, 2);
            triggerBlobDownload(json, 'application/geo+json', 'geojson');

            toast.success('GeoJSON verisi indirildi');
            onClose();
        } catch (error) {
            console.error('GeoJSON indirme hatası:', error);
            toast.error('GeoJSON indirme hatası oluştu');
        }
    };

    const handleDownloadHTML = () => {
        try {
            if (mapPoints.length === 0) {
                toast.error('İndirilecek veri bulunamadı');
                return;
            }

            const cdnLeafletCss = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
            const cdnClusterCss = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.min.css';
            const cdnClusterDefaultCss = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.Default.min.css';
            const cdnLeafletJs = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
            const cdnClusterJs = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/leaflet.markercluster.min.js';

            const safeTitleText = escapeHtml(mapTitle);
            const safePointsJson = safeJsonStringify(mapPoints);

            const html = `<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${safeTitleText} - İzmir Açık Veri Haritası</title>
    <link rel="stylesheet" href="${cdnLeafletCss}" />
    <link rel="stylesheet" href="${cdnClusterCss}" />
    <link rel="stylesheet" href="${cdnClusterDefaultCss}" />
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
        #map { width: 100vw; height: 100vh; }
        .info { padding: 8px 12px; background: white; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); border: 1px solid #e2e8f0; }
        .info h4 { margin: 0 0 4px 0; color: #0284c7; font-size: 14px; font-weight: 700; }
        .info p { margin: 2px 0; font-size: 12px; color: #475569; }
    </style>
</head>
<body>
    <div id="map"></div>
    <script src="${cdnLeafletJs}"></script>
    <script src="${cdnClusterJs}"></script>
    <script>
        function escapeHtml(str) {
            if (!str) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        const map = L.map('map').setView([38.4237, 27.1428], 11);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19
        }).addTo(map);

        const markerClusterGroup = L.markerClusterGroup();
        const points = ${safePointsJson};

        points.forEach(point => {
            if (point.latitude && point.longitude) {
                const marker = L.marker([point.latitude, point.longitude]);
                const safePointTitle = escapeHtml(point.title);
                const safePointSub = point.subtitle ? '<p style="margin: 3px 0; font-size: 11px; color: #475569;">' + escapeHtml(point.subtitle) + '</p>' : '';
                const safePointDesc = point.description ? '<p style="margin: 3px 0; font-size: 11px; color: #64748b;">' + escapeHtml(point.description) + '</p>' : '';
                const safePointBadge = point.badge ? '<span style="display:inline-block; margin-top:4px; font-size:10px; background:#e0f2fe; color:#0369a1; padding:2px 6px; border-radius:4px; font-weight:600;">' + escapeHtml(point.badge) + '</span>' : '';
                const popupContent = '<div style="min-width: 180px;"><h4 style="margin: 0 0 6px 0; color: #0284c7; font-size: 13px; font-weight: 700;">' + safePointTitle + '</h4>' + safePointSub + safePointDesc + safePointBadge + '</div>';
                marker.bindPopup(popupContent);
                markerClusterGroup.addLayer(marker);
            }
        });

        map.addLayer(markerClusterGroup);

        const info = L.control({position: 'topright'});
        info.onAdd = () => {
            const div = L.DomUtil.create('div', 'info');
            const heading = document.createElement('h4');
            heading.textContent = ${safeJsonStringify(mapTitle)};
            const summary = document.createElement('p');
            const count = document.createElement('strong');
            count.textContent = String(points.length);
            summary.appendChild(count);
            summary.appendChild(document.createTextNode(' konum kayıtlı'));
            div.appendChild(heading);
            div.appendChild(summary);
            return div;
        };
        info.addTo(map);
    </script>
</body>
</html>`;

            triggerBlobDownload(html, 'text/html;charset=utf-8;', 'html');

            toast.success('Çevrimdışı HTML harita indirildi');
            onClose();
        } catch (error) {
            console.error('HTML indirme hatası:', error);
            toast.error('HTML indirme hatası oluştu');
        }
    };

    const handleDownloadPNG = async () => {
        await onDownloadPNG();
        onClose();
    };

    const downloadOptions = [
        {
            id: 'png',
            label: 'Harita Görüntüsü (PNG)',
            description: 'Mevcut harita görünümünü görsel olarak kaydeder',
            icon: Image,
            onClick: handleDownloadPNG,
        },
        {
            id: 'geojson',
            label: 'GIS Katmanı (GeoJSON)',
            description: 'QGIS, ArcGIS ve web haritaları için standart format',
            icon: MapPin,
            onClick: handleDownloadGeoJSON,
        },
        {
            id: 'csv',
            label: 'Tablo Verisi (CSV)',
            description: 'Excel ve veri analizi araçları için koordinat tablosu',
            icon: FileText,
            onClick: handleDownloadCSV,
        },
        {
            id: 'json',
            label: 'Ham Veri (JSON)',
            description: 'Tüm öznitelikleri içeren yapılandırılmış veri kümesi',
            icon: FileJson,
            onClick: handleDownloadJSON,
        },
        {
            id: 'html',
            label: 'Bağımsız Harita (HTML)',
            description: 'İnternet tarayıcısında tek başına çalışan çevrimdışı harita',
            icon: FileCode,
            onClick: handleDownloadHTML,
        },
    ];

    return (
        <Dialog
            open={isOpen}
            onClose={onClose}
            title="Veri Dışa Aktarımı"
            description={`${mapTitle} (${mapPoints.length} konum, aktif filtrelerle)`}
            closeLabel="Dışa aktarımı kapat"
            footer={(
                <div className="flex justify-end">
                    <Button variant="secondary" onClick={onClose}>Vazgeç</Button>
                </div>
            )}
        >
            <ul className="space-y-2">
                {downloadOptions.map((opt) => {
                    const Icon = opt.icon;
                    return (
                        <li key={opt.id}>
                            <button
                                type="button"
                                onClick={opt.onClick}
                                className="group flex min-h-[52px] w-full items-center gap-3.5 rounded-card border border-line bg-surface-2/60 p-3.5 text-left transition-colors duration-(--dur-fast) ease-standard hover:border-accent hover:bg-surface"
                            >
                                <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-surface text-accent-fg shadow-e1">
                                    <Icon size={18}/>
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-sm font-semibold tracking-tight">{opt.label}</span>
                                    <span className="block truncate text-xs text-fg-muted">{opt.description}</span>
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
        </Dialog>
    );
};
