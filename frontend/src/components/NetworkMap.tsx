import { useEffect, useMemo, useState } from 'react'
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { latLngBounds, type LatLngTuple } from 'leaflet'
import type { Network, Participant, Recommendation, Station } from '../types/api'
import { indexNetwork } from '../services/journeys'
import { lineColours, lineNames, participantName } from '../types/display'
import { LocateFixed, MapPin, Route } from 'lucide-react'

const position = (station: Station): LatLngTuple => [station.latitude, station.longitude]

function FitView({ points }: { points: LatLngTuple[] }) {
  const map = useMap()
  useEffect(() => {
    if (points.length)
      map.fitBounds(latLngBounds(points), { padding: [35, 35], maxZoom: 13, animate: false })
  }, [map, points])
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])
  return (
    <button
      type="button"
      className="fit-map-button"
      aria-label="Fit map to journeys"
      onClick={(event) => {
        event.stopPropagation()
        if (points.length)
          map.fitBounds(latLngBounds(points), { padding: [35, 35], maxZoom: 13, animate: false })
      }}
    >
      <LocateFixed size={15} /> Fit map
    </button>
  )
}

interface Props {
  network: Network
  participants: Participant[]
  recommendation?: Recommendation
}

export function NetworkMap({ network, participants, recommendation }: Props) {
  const index = useMemo(() => indexNetwork(network), [network])
  const [tilesUnavailable, setTilesUnavailable] = useState(false)
  const origins = useMemo(
    () =>
      participants.flatMap((person, i) => {
        const station = index.stations.get(person.origin_station_id)
        return station
          ? [{ person, station, label: participantName(person, i), number: i + 1 }]
          : []
      }),
    [participants, index],
  )
  const destination = recommendation && index.stations.get(recommendation.station_id)
  const routes = useMemo(
    () =>
      recommendation?.journeys.flatMap((journey) => {
        const person = participants.find((item) => item.id === journey.participant_id)
        if (!person) return []
        const points = journey.route.flatMap((id) => {
          const node = index.nodes.get(id)
          const station = node && index.stations.get(node.station_id)
          return station ? [position(station)] : []
        })
        return [{ person, points }]
      }) ?? [],
    [recommendation, participants, index],
  )
  // fit selected journeys, or the full network before origins are selected
  const points = useMemo(() => {
    const relevant = [
      ...origins.map(({ station }) => position(station)),
      ...routes.flatMap((route) => route.points),
    ]
    if (destination) relevant.push(position(destination))
    return relevant.length ? relevant : network.stations.map(position)
  }, [origins, routes, destination, network.stations])

  return (
    <div className="panel map-panel">
      <div className="map-heading">
        <div>
          <span className="eyebrow">
            <Route size={14} /> SINGAPORE MRT
          </span>
          <h2>Your journey map</h2>
          <p>
            {destination
              ? `Meeting at ${destination.name}`
              : 'Explore the network and see where everyone starts.'}
          </p>
        </div>
        <span className="live-badge">
          <span /> Schematic network
        </span>
      </div>
      <div className="map-frame" aria-label="Interactive Singapore MRT map">
        <MapContainer
          center={[1.3521, 103.8198]}
          zoom={11}
          scrollWheelZoom={false}
          className="leaflet-map"
          aria-label="Singapore MRT network"
        >
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            eventHandlers={{ tileerror: () => setTilesUnavailable(true) }}
          />
          {network.connections
            .filter((edge) => edge.connection_type === 'rail')
            .map((edge) => {
              const from = index.nodes.get(edge.from_node)
              const to = index.nodes.get(edge.to_node)
              const a = from && index.stations.get(from.station_id)
              const b = to && index.stations.get(to.station_id)
              if (!from || !a || !b) return null
              return (
                <Polyline
                  key={`${edge.from_node}-${edge.to_node}`}
                  positions={[position(a), position(b)]}
                  pathOptions={{
                    color: lineColours[from.line_id],
                    weight: 3,
                    opacity: recommendation ? 0.35 : 0.78,
                  }}
                />
              )
            })}
          {network.stations.map((station) => (
            <CircleMarker
              key={station.id}
              center={position(station)}
              radius={3}
              pathOptions={{ color: '#567069', fillColor: '#fff', fillOpacity: 1, weight: 1 }}
            >
              <Tooltip>
                {station.name} ({station.codes.join(', ')})
              </Tooltip>
            </CircleMarker>
          ))}
          {routes.map(({ person, points: route }, i) => (
            <Polyline
              key={person.id}
              positions={route}
              pathOptions={{
                color: person.colour,
                weight: 7 - Math.min(i, 3),
                opacity: 0.95,
                dashArray: i ? `${9 + i * 3} ${4 + i * 2}` : undefined,
              }}
            >
              <Tooltip>{participantName(person, participants.indexOf(person))}'s journey</Tooltip>
            </Polyline>
          ))}
          {origins.map(({ person, station, label, number }, i) => (
            <CircleMarker
              key={person.id}
              center={position(station)}
              radius={10 + (i % 2) * 2}
              pathOptions={{ color: '#fff', weight: 2, fillColor: person.colour, fillOpacity: 1 }}
            >
              <Tooltip permanent direction="top" offset={[0, -6]}>
                {number}. {label} · {station.name}
              </Tooltip>
            </CircleMarker>
          ))}
          {destination && (
            <CircleMarker
              center={position(destination)}
              radius={12}
              pathOptions={{ color: '#fff', weight: 3, fillColor: '#076b49', fillOpacity: 1 }}
            >
              <Tooltip permanent direction="bottom" offset={[0, 9]}>
                Meet at {destination.name}
              </Tooltip>
            </CircleMarker>
          )}
          <FitView points={points} />
        </MapContainer>
      </div>
      {tilesUnavailable && (
        <p className="map-notice" role="status">
          Map tiles unavailable. MRT connections and journeys are still shown.
        </p>
      )}
      <div className="map-legend" aria-label="Map legend">
        {Object.entries(lineColours).map(([line, colour]) => (
          <span key={line} title={lineNames[line as keyof typeof lineNames]}>
            <i style={{ background: colour }} />
            {line}
          </span>
        ))}
        {destination && (
          <span>
            <MapPin size={14} className="destination-pin" /> Meeting point
          </span>
        )}
      </div>
      {origins.length > 0 && (
        <div className="origin-legend">
          {origins.map(({ person, label, station }) => (
            <span key={person.id}>
              <i style={{ background: person.colour }} />
              {label}: {station.name}
            </span>
          ))}
        </div>
      )}
      <p className="map-caption">
        Connections are schematic, not exact rail tracks. Map data © OpenStreetMap contributors.
      </p>
    </div>
  )
}
