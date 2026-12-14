import { CircleAlert, RefreshCw } from 'lucide-react'
import type { Journey, Network, Participant, RecommendationResponse } from '../types/api'
import { indexNetwork, journeyLegs } from '../services/journeys'
import { lineColours, lineNames, minutes, participantName } from '../types/display'
import { LineBadges } from './LineBadges'

interface Props {
  network: Network | null
  participants: Participant[]
  results: RecommendationResponse | null
  status: 'idle' | 'loading' | 'success' | 'error'
  selectedIndex: number
  onSelect: (index: number) => void
  onRetry: () => void
}

function JourneyDetails({
  journey,
  name,
  colour,
  index,
}: {
  journey: Journey
  name: string
  colour: string
  index: ReturnType<typeof indexNetwork>
}) {
  const legs = journeyLegs(journey, index)
  const origin = index.stations.get(journey.origin_station_id)?.name

  return (
    <details className="journey-details">
      <summary>
        <span className="journey-person">
          <span
            className="participant-dot"
            style={{ backgroundColor: colour }}
            aria-hidden="true"
          />
          <strong>{name}</strong>
          <span className="journey-origin">from {origin}</span>
        </span>
        <span className="transfer-count">
          {journey.transfer_count} {journey.transfer_count === 1 ? 'transfer' : 'transfers'}
        </span>
      </summary>
      <div className="journey-legs">
        {journey.estimated_minutes === 0 ? (
          <p className="already-there">Already at the meeting station.</p>
        ) : (
          legs.map((leg, i) => (
            <div className="leg" key={`${leg.service}-${i}`}>
              {i > 0 && <p className="transfer-note">Transfer at {leg.stops[0]?.name}</p>}
              <div className="leg-heading">
                <span className="line-badge" style={{ backgroundColor: lineColours[leg.line] }}>
                  {leg.line}
                </span>
                <strong>{lineNames[leg.line]} Line</strong>
                <small>
                  {leg.stops.length - 1} {leg.stops.length === 2 ? 'stop' : 'stops'}
                </small>
              </div>
              <ol>
                {leg.stops.map((station, stop) => (
                  <li key={`${station.id}-${stop}`}>{station.name}</li>
                ))}
              </ol>
            </div>
          ))
        )}
      </div>
    </details>
  )
}

export function Results({
  network,
  participants,
  results,
  status,
  selectedIndex,
  onSelect,
  onRetry,
}: Props) {
  const selected = results?.recommendations[selectedIndex]

  if (status === 'loading')
    return (
      <div className="panel result-state" role="status">
        <span className="spinner" />
        <h2>Finding your meeting point</h2>
      </div>
    )
  if (status === 'error')
    return (
      <div className="panel result-state" role="alert">
        <CircleAlert size={20} />
        <h2>Couldn't find meeting points</h2>
        <p>Check your connection and try again.</p>
        <button className="secondary-button" onClick={onRetry}>
          <RefreshCw size={16} /> Try again
        </button>
      </div>
    )
  if (status === 'success' && !selected)
    return (
      <div className="panel result-state" role="status">
        <h2>No common meeting station</h2>
        <p>Try changing one of your starting stations.</p>
      </div>
    )
  if (!selected || !network)
    return (
      <div className="panel result-state empty-state">
        <h2>Meeting points</h2>
        <p>Choose at least two starting stations to compare travel times.</p>
      </div>
    )

  const index = indexNetwork(network)
  const selectedStation = index.stations.get(selected.station_id)
  const people = participants.map((person, i) => ({
    ...person,
    label: participantName(person, i),
  }))

  return (
    <section className="panel results-panel" aria-label="Meeting recommendations">
      <div className="comparison-heading">
        <h2>Compare stations</h2>
        <p>Estimated travel times in minutes</p>
        <a className="map-jump" href="#route-map">
          View map
        </a>
      </div>
      <div className="comparison-scroll" role="region" aria-label="Station comparison" tabIndex={0}>
        <table className="comparison-table">
          <caption className="sr-only">Meeting points ranked by the selected strategy</caption>
          <thead>
            <tr>
              <th scope="col">Station</th>
              {people.map((person) => (
                <th scope="col" key={person.id}>
                  <span className="comparison-person">
                    <span
                      className="participant-dot"
                      style={{ backgroundColor: person.colour }}
                      aria-hidden="true"
                    />
                    <span className="comparison-person-name" title={person.label}>
                      {person.label}
                    </span>
                  </span>
                </th>
              ))}
              <th scope="col">Longest trip</th>
            </tr>
          </thead>
          <tbody>
            {results.recommendations.map((option, i) => {
              const station = index.stations.get(option.station_id)
              if (!station) return null
              return (
                <tr
                  key={station.id}
                  className={i === selectedIndex ? 'selected' : undefined}
                  onClick={() => onSelect(i)}
                >
                  <th scope="row">
                    <button
                      type="button"
                      className="station-choice"
                      aria-pressed={i === selectedIndex}
                      onClick={(event) => {
                        event.stopPropagation()
                        onSelect(i)
                      }}
                    >
                      <span>{station.name}</span>
                      <LineBadges station={station} />
                    </button>
                  </th>
                  {people.map((person) => {
                    const journey = option.journeys.find(
                      (item) => item.participant_id === person.id,
                    )
                    return (
                      <td key={person.id}>{journey ? minutes(journey.estimated_minutes) : '—'}</td>
                    )
                  })}
                  <td className="longest-trip">{minutes(option.maximum_minutes)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="journeys-section" key={selected.station_id}>
        <h3>Routes to {selectedStation?.name ?? 'the selected station'}</h3>
        {people.map((person) => {
          const journey = selected.journeys.find((item) => item.participant_id === person.id)
          return journey ? (
            <JourneyDetails
              key={person.id}
              journey={journey}
              name={person.label}
              colour={person.colour}
              index={index}
            />
          ) : null
        })}
      </div>
    </section>
  )
}
