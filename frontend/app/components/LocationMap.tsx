'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';

// ✅ Dynamic imports (NO SSR)
const MapContainer = dynamic(
  () => import('react-leaflet').then((mod) => mod.MapContainer),
  { ssr: false }
);

const TileLayer = dynamic(
  () => import('react-leaflet').then((mod) => mod.TileLayer),
  { ssr: false }
);

const Marker = dynamic(
  () => import('react-leaflet').then((mod) => mod.Marker),
  { ssr: false }
);

// ✅ Props
interface Props {
  latitude: string | number;
  longitude: string | number;
  setForm: any;
}



export default function LocationMap({ latitude, longitude, setForm }: Props) {
  
  // ✅ Default center (Shillong)
  const defaultCenter: [number, number] = [25.5788, 91.8933];

  // ✅ FIX: Proper tuple typing
  const position: [number, number] | null =
    latitude && longitude
      ? [Number(latitude), Number(longitude)]
      : null;

  // ✅ Fix leaflet marker icon issue
  useEffect(() => {
    (async () => {
      const L = await import('leaflet');

      delete (L.Icon.Default.prototype as any)._getIconUrl;

      L.Icon.Default.mergeOptions({
        iconRetinaUrl:
          'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
        iconUrl:
          'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
        shadowUrl:
          'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
      });
    })();
  }, []);

  // ✅ Click handler (correct way)
  function MapClickHandler() {
    const { useMapEvents } = require('react-leaflet');

    useMapEvents({
      click(e: any) {
        setForm((prev: any) => ({
          ...prev,
          latitude: e.latlng.lat,
          longitude: e.latlng.lng,
        }));
      },
    });

    return null;
  }

  return (
    <div className="h-64 w-full rounded overflow-hidden border">
      <MapContainer
        center={position || defaultCenter}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClickHandler />

        {/* ✅ Marker only if position exists */}
        {position && <Marker position={position} />}
      </MapContainer>
    </div>
  );
}