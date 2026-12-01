import { Box, Flex, Text } from '@chakra-ui/react';
import L from 'leaflet';
import { useEffect, useState } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import './MapComponent.css';

import type { CrimeHotspot, CrimeMapPoint } from '../Types/Gettypes';

type Props = {
  points: CrimeMapPoint[];
  hotspots: CrimeHotspot[];
  selectedCrime: CrimeMapPoint | null;
  viewMode: 'heatmap' | 'incidents';
  onSelectCrime: (crime: CrimeMapPoint) => void;
};

const selectedPath = {
  color: '#172554',
  fillColor: '#ffffff',
  fillOpacity: 1,
  weight: 4,
};

const BALTIMORE_BOUNDS = L.latLngBounds(
  [39.15, -76.8],
  [39.43, -76.45],
);

const getHotspotColor = (count: number, maxCount: number) => {
  const intensity = count / maxCount;
  if (intensity >= 0.67) return '#dc2626';
  if (intensity >= 0.34) return '#f97316';
  return '#facc15';
};

const MapViewport = ({
  points,
  hotspots,
  selectedCrime,
  selectedHotspot,
  viewMode,
}: Pick<Props, 'points' | 'hotspots' | 'selectedCrime' | 'viewMode'> & {
  selectedHotspot: CrimeHotspot | null;
}) => {
  const map = useMap();

  useEffect(() => {
    if (viewMode === 'heatmap' && selectedHotspot) {
      map.flyTo([selectedHotspot.Latitude, selectedHotspot.Longitude], 17, {
        duration: 0.7,
      });
      return;
    }

    if (selectedCrime) {
      map.flyTo([selectedCrime.Latitude, selectedCrime.Longitude], 17, { duration: 0.7 });
      return;
    }

    const visiblePoints =
      viewMode === 'heatmap'
        ? hotspots.map(({ Latitude, Longitude }) => [Latitude, Longitude] as L.LatLngTuple)
        : points.map(({ Latitude, Longitude }) => [Latitude, Longitude] as L.LatLngTuple);

    if (visiblePoints.length > 0) {
      map.fitBounds(L.latLngBounds(visiblePoints), { padding: [24, 24], maxZoom: 15 });
    } else {
      map.fitBounds(BALTIMORE_BOUNDS, { padding: [24, 24], maxZoom: 12 });
    }
  }, [hotspots, map, points, selectedCrime, selectedHotspot, viewMode]);

  return null;
};

const MapComponent = ({ points, hotspots, selectedCrime, viewMode, onSelectCrime }: Props) => {
  const [selectedHotspot, setSelectedHotspot] = useState<CrimeHotspot | null>(null);
  const maxCount = Math.max(1, ...hotspots.map((hotspot) => hotspot.count));

  useEffect(() => {
    setSelectedHotspot(null);
  }, [selectedCrime, viewMode]);

  return (
    <Box>
      <MapContainer
        center={[39.2904, -76.6122]}
        zoom={12}
        maxBounds={BALTIMORE_BOUNDS}
        maxBoundsViscosity={0.9}
        className="crime-map"
        style={{
          height: 'min(82vh, 820px)',
          minHeight: '620px',
          width: '100%',
          borderRadius: '12px',
          overflow: 'hidden',
        }}
      >
        <MapViewport
          points={points}
          hotspots={hotspots}
          selectedCrime={selectedCrime}
          selectedHotspot={selectedHotspot}
          viewMode={viewMode}
        />
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        {viewMode === 'heatmap'
          ? hotspots.map((hotspot, index) => {
              const intensity = hotspot.count / maxCount;
              const color = getHotspotColor(hotspot.count, maxCount);
              return (
                <CircleMarker
                  key={`${hotspot.Latitude}-${hotspot.Longitude}-${index}`}
                  center={[hotspot.Latitude, hotspot.Longitude]}
                  radius={3 + Math.round(8 * Math.sqrt(intensity))}
                  pathOptions={{
                    color,
                    fillColor: color,
                    fillOpacity: 0.45,
                    weight: 0.5,
                  }}
                  eventHandlers={{
                    click: () => setSelectedHotspot(hotspot),
                  }}
                >
                  <Tooltip>
                    {hotspot.count.toLocaleString()} reported crime
                    {hotspot.count === 1 ? '' : 's'} in this area
                  </Tooltip>
                </CircleMarker>
              );
            })
          : points.map((point, index) => (
              <CircleMarker
                key={`${point.CCNumber}-${index}`}
                center={[point.Latitude, point.Longitude]}
                radius={point.CCNumber === selectedCrime?.CCNumber ? 9 : 4}
                pathOptions={
                  point.CCNumber === selectedCrime?.CCNumber
                    ? selectedPath
                    : {
                        color: '#1d4ed8',
                        fillColor: '#3b82f6',
                        fillOpacity: 0.66,
                        weight: 1,
                      }
                }
                eventHandlers={{ click: () => onSelectCrime(point) }}
              >
                <Popup>
                  <strong>{point.Description || 'Crime record'}</strong>
                  <br />
                  {point.Location || point.Neighborhood || 'Location unavailable'}
                  <br />
                  {point.CrimeDateTime || 'Date unavailable'}
                  <br />
                  <button type="button" onClick={() => onSelectCrime(point)}>
                    Select this crime
                  </button>
                </Popup>
              </CircleMarker>
            ))}
        {selectedCrime && viewMode === 'heatmap' && (
          <CircleMarker
            center={[selectedCrime.Latitude, selectedCrime.Longitude]}
            radius={10}
            pathOptions={selectedPath}
          >
            <Popup>
              <strong>{selectedCrime.Description || 'Selected crime'}</strong>
              <br />
              {selectedCrime.Location || selectedCrime.Neighborhood || 'Location unavailable'}
              <br />
              {selectedCrime.CrimeDateTime || 'Date unavailable'}
            </Popup>
          </CircleMarker>
        )}
      </MapContainer>
      {viewMode === 'heatmap' && (
        <Flex align="center" gap={4} mt={3} wrap="wrap" aria-label="Crime density legend">
          <Text fontSize="xs" color="gray.600" fontWeight="semibold">
            Crimes per map cell
          </Text>
          {[
            { color: '#facc15', label: 'Lower' },
            { color: '#f97316', label: 'Moderate' },
            { color: '#dc2626', label: 'Higher' },
          ].map(({ color, label }) => (
            <Flex key={label} align="center" gap={1.5}>
              <Box w={3} h={3} borderRadius="full" bg={color} />
              <Text fontSize="xs" color="gray.600">
                {label}
              </Text>
            </Flex>
          ))}
          {selectedCrime && (
            <Text fontSize="xs" color="blue.700" ml="auto">
              Selected crime is outlined on the map.
            </Text>
          )}
        </Flex>
      )}
    </Box>
  );
};

export default MapComponent;
