'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet';
import { GRAVITE_COLORS, STAR_COLORS, type Detection, type Segment } from '@/lib/domain';

interface Props {
  detections: Detection[];
  segments: Segment[] | null;
  selectedId: number | null;
  onSelect: (id: number) => void;
  label: string;
}

/** Recadre la carte sur l'ensemble des points affichés. */
function FitToData({ points }: { points: [number, number][] }) {
  const map = useMap();
  const key = points.length;
  useEffect(() => {
    if (points.length === 0) return;
    map.fitBounds(L.latLngBounds(points), { padding: [28, 28], maxZoom: 12 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);
  return null;
}

/** Carte Leaflet (OpenStreetMap). Chargée côté client uniquement (ssr: false). */
export default function MapView({ detections, segments, selectedId, onSelect, label }: Props) {
  const points = useMemo<[number, number][]>(() => {
    const pts: [number, number][] = detections.map((d) => [d.lat, d.lon]);
    segments?.forEach((s) => s.geometry.coordinates.forEach(([lon, lat]) => pts.push([lat, lon])));
    return pts;
  }, [detections, segments]);
  return (
    <MapContainer
      center={[33.45, 10.7]}
      zoom={9}
      scrollWheelZoom
      className="h-[min(70vh,640px)] w-full rounded-card border border-edge"
      aria-label={label}
    >
      <FitToData points={points} />
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap"
      />
      {segments?.map((s) => (
        <Polyline
          key={`s-${s.id}`}
          positions={s.geometry.coordinates.map(([lon, lat]) => [lat, lon] as [number, number])}
          pathOptions={{ color: STAR_COLORS[s.etoiles] ?? '#888', weight: 6, opacity: 0.85 }}
        >
          <Tooltip sticky>{`${s.route} PK ${s.pk_debut} · ${s.etoiles} ★`}</Tooltip>
        </Polyline>
      ))}
      {detections.map((d) => {
        const selected = d.id === selectedId;
        return (
          <CircleMarker
            key={d.id}
            center={[d.lat, d.lon]}
            radius={selected ? 11 : 7}
            pathOptions={{
              color: selected ? 'var(--ink)' : GRAVITE_COLORS[d.gravite],
              fillColor: GRAVITE_COLORS[d.gravite],
              fillOpacity: 0.85,
              weight: selected ? 3 : 1.5,
            }}
            eventHandlers={{ click: () => onSelect(d.id) }}
          />
        );
      })}
    </MapContainer>
  );
}
