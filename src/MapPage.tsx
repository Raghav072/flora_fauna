import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet'
import { ExternalLink, MapPin } from 'lucide-react'
import { mapLocations, type MapLocation } from './data'

const colorForType = (type: string) => {
  if (type === 'Biosphere Reserve') return '#65b9c0'
  if (type === 'Wildlife Sanctuary') return '#e8b34f'
  if (type === 'Biodiversity Hotspot') return '#e58467'
  return '#d4f36a'
}

function radiusForType(type: string) {
  return type === 'Biodiversity Hotspot' ? 9 : type === 'Biosphere Reserve' ? 8 : 7
}

export default function MapPage({ selectedPark, setSelectedPark }: { selectedPark: MapLocation; setSelectedPark: (place: MapLocation) => void }) {
  return <div className="page-wrap wrap">
    <div className="page-intro">
      <div><span className="section-kicker">THE LIVING MAP</span><h1>A subcontinent<br /><em>full of life.</em></h1><p>Explore selected protected landscapes and reference points for the Indian Subcontinent’s biodiversity hotspots. Each marker opens a field note.</p></div>
      <div className="map-legend" aria-label="Map marker legend">
        <span><i className="legend-protected" /> Protected areas</span>
        <span><i className="legend-biosphere" /> Biosphere reserves</span>
        <span><i className="legend-sanctuary" /> Wildlife sanctuary</span>
        <span><i className="legend-hotspot" /> Hotspot reference point</span>
        <small>POINTS ARE APPROXIMATE REFERENCES, NOT BOUNDARIES OR SPECIES-RANGE MAPS</small>
      </div>
    </div>
    <div className="map-layout">
      <div className="leaflet-frame">
        <MapContainer center={[22.5, 82]} zoom={4} scrollWheelZoom={false} className="leaflet-map">
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {mapLocations.map(place => {
            const color = colorForType(place.type)
            return <CircleMarker key={`${place.name}-${place.region}`} center={[place.lat, place.lng]} radius={radiusForType(place.type)} pathOptions={{ color, fillColor: color, fillOpacity: .95, weight: 2 }} eventHandlers={{ click: () => setSelectedPark(place) }}>
              <Popup><b>{place.name}</b><br />{place.region}<br />{place.type}</Popup>
            </CircleMarker>
          })}
        </MapContainer>
        <span className="map-attribution-note">OPENSTREETMAP · REPRESENTATIVE LOCATIONS</span>
      </div>
      <aside className="map-sidebar">
        <span className="section-kicker"><MapPin size={14} /> SELECTED MAP NOTE</span>
        <h2>{selectedPark.name}</h2>
        <span className="park-type">{selectedPark.type} · {selectedPark.region}</span>
        <p>{selectedPark.about}</p>
        <div className="map-sidebar-rule" />
        <b>SPECIES & ECOSYSTEM NOTES</b>
        <div className="sightings">{selectedPark.finds.map((find, index) => <span key={find}><i>{String(index + 1).padStart(2, '0')}</i>{find}</span>)}</div>
        <span className="map-coordinate">{selectedPark.lat.toFixed(2)}° N &nbsp; / &nbsp; {selectedPark.lng.toFixed(2)}° E</span>
        <small className="map-caveat">Markers are approximate reference points. Boundaries and species ranges are not drawn. Check official sources before planning a visit.</small>
        {selectedPark.source && <a className="map-source-link" href={selectedPark.source} target="_blank" rel="noreferrer">{selectedPark.sourceLabel} <ExternalLink size={12} /></a>}
      </aside>
    </div>
    <div className="map-places" aria-label="Select a protected landscape or biodiversity reference">
      {mapLocations.map((place, index) => <button className={selectedPark === place ? 'selected' : ''} onClick={() => setSelectedPark(place)} key={`${place.region}-${index}`} aria-current={selectedPark === place ? 'true' : undefined}><span>{String(index + 1).padStart(2, '0')} · {place.type.toUpperCase()}</span>{place.name}<small>{place.region}</small></button>)}
    </div>
  </div>
}
