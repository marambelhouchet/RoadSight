'use client';

import 'leaflet/dist/leaflet.css';
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip } from 'react-leaflet';
import { severityColor, type ChartPalette } from '@/lib/design/palette';
import { ROUTES, type Detection, type Segment } from '@/lib/types';

const MEDENINE_CENTER: [number, number] = [33.41, 10.5];

type Props = {
  segments: Segment[];
  detections: Detection[];
  palette: ChartPalette;
  describe: (detection: Detection) => string;
};

export default function HotspotMap({ segments, detections, palette, describe }: Props) {
  return (
    <MapContainer center={MEDENINE_CENTER} zoom={10} scrollWheelZoom={false} className="size-full">
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {ROUTES.map((route) => (
        <Polyline
          key={route}
          positions={segments
            .filter((segment) => segment.route === route)
            .flatMap((segment) => segment.geometry.coordinates.map(([lon, lat]) => [lat, lon] as [number, number]))}
          pathOptions={{ color: palette.neutral, weight: 4, opacity: 0.8 }}
        />
      ))}
      {detections.map((detection) => (
        <CircleMarker
          key={detection.id}
          center={[detection.lat, detection.lon]}
          radius={6}
          pathOptions={{
            color: '#FFFFFF',
            weight: 1.5,
            fillColor: severityColor(palette, detection.gravite),
            fillOpacity: 0.95,
          }}
        >
          <Tooltip>{describe(detection)}</Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
