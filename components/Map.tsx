import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { PlaceMarker, Location } from '../types';

// Custom DivIcons for better aesthetics
const createCustomIcon = (isUser: boolean) => {
  return L.divIcon({
    className: 'custom-pin',
    html: `<div class="pin-inner ${isUser ? 'pin-user' : ''}"></div>`,
    iconSize: [30, 42],
    iconAnchor: [15, 42],
    popupAnchor: [0, -35],
  });
};

const userIcon = createCustomIcon(true);
const placeIcon = createCustomIcon(false);

interface MapProps {
  userLocation: Location | null;
  places: PlaceMarker[];
  activePlaceId?: string | null;
}

// Component to handle map view transitions
function MapController({ places, userLocation, activePlaceId }: { places: PlaceMarker[], userLocation: Location | null, activePlaceId?: string | null }) {
    const map = useMap();

    useEffect(() => {
        // Safe check for valid places
        const validPlaces = places.filter(p => !isNaN(p.lat) && !isNaN(p.lng));

        // If a specific place is active (clicked in list), fly to it
        if (activePlaceId) {
            const activePlace = validPlaces.find(p => p.id === activePlaceId);
            if (activePlace) {
                map.flyTo([activePlace.lat, activePlace.lng], 16, { duration: 1.5 });
                return;
            }
        }

        // Otherwise fit bounds to all points
        if (validPlaces.length > 0) {
            const points = validPlaces.map(p => L.latLng(p.lat, p.lng));
            
            // Add user location to bounds if valid
            if (userLocation && !isNaN(userLocation.lat) && !isNaN(userLocation.lng)) {
                points.push(L.latLng(userLocation.lat, userLocation.lng));
            }
            
            if (points.length > 0) {
                const bounds = L.latLngBounds(points);
                if (bounds.isValid()) {
                    map.flyToBounds(bounds, { padding: [50, 50], duration: 1.5 });
                }
            }
        } else if (userLocation && !isNaN(userLocation.lat) && !isNaN(userLocation.lng)) {
            map.flyTo([userLocation.lat, userLocation.lng], 14, { duration: 1.5 });
        }
    }, [places, userLocation, activePlaceId, map]);

    return null;
}

const MapComponent: React.FC<MapProps> = ({ userLocation, places, activePlaceId }) => {
  const defaultCenter: [number, number] = [37.7749, -122.4194]; // SF Default
  
  // Validate user location before using it as center
  const hasUserLoc = userLocation && !isNaN(userLocation.lat) && !isNaN(userLocation.lng);
  const center = hasUserLoc ? [userLocation!.lat, userLocation!.lng] as [number, number] : defaultCenter;
  
  // Filter only valid places for rendering
  const validPlaces = places.filter(p => !isNaN(p.lat) && !isNaN(p.lng));

  return (
    <div className="h-full w-full relative z-0">
      <MapContainer 
        center={center} 
        zoom={13} 
        scrollWheelZoom={true} 
        className="h-full w-full outline-none"
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />
        
        {/* User Location Marker */}
        {hasUserLoc && (
           <Marker position={[userLocation!.lat, userLocation!.lng]} icon={userIcon}>
             <Popup className="custom-popup">
               <div className="text-center font-semibold text-blue-600">Your Location</div>
             </Popup>
           </Marker>
        )}

        {/* Place Markers */}
        {validPlaces.map((place) => (
          <Marker 
            key={place.id} 
            position={[place.lat, place.lng]} 
            icon={placeIcon}
            zIndexOffset={activePlaceId === place.id ? 1000 : 0}
          >
            <Popup className="custom-popup">
              <div className="min-w-[160px] p-1">
                <h3 className="font-bold text-gray-800 text-base">{place.name}</h3>
                {place.description && <p className="text-sm text-gray-500 my-1 leading-snug">{place.description}</p>}
                <a 
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name)}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-600 text-xs font-medium hover:underline block mt-2"
                >
                    Open in Google Maps
                </a>
              </div>
            </Popup>
          </Marker>
        ))}

        <MapController places={places} userLocation={userLocation} activePlaceId={activePlaceId} />
      </MapContainer>
    </div>
  );
};

export default MapComponent;