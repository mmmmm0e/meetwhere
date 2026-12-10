import {
  ArrowDownUp,
  ArrowRight,
  CircleAlert,
  Clock,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  Route,
  Sparkles,
  UsersRound,
} from 'lucide-react'
import type {
  Network,
  Participant,
  RecommendationResponse,
  Journey,
  Recommendation,
} from '../types/api'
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

function JourneyCard({
  journey,
  participant,
  number,
  index,
}: {
  journey: Journey
  participant: Participant
  number: number
  index: ReturnType<typeof indexNetwork>
}) {
  const legs = journeyLegs(journey, index)
  return (
    <article className="journey-card">
      <div className="journey-heading">
        <span className="person-number" style={{ backgroundColor: participant.colour }}>
          {number + 1}
        </span>
        <div className="journey-title">
          <strong>{participantName(participant, number)}</strong>
          <small>From {index.stations.get(journey.origin_station_id)?.name}</small>
        </div>
        <div className="journey-time">
          <strong>
            {minutes(journey.estimated_minutes)} <small>min</small>
          </strong>
          <small>
            {journey.transfer_count} {journey.transfer_count === 1 ? 'transfer' : 'transfers'}
          </small>
        </div>
      </div>
      {journey.estimated_minutes === 0 ? (
        <p className="already-there">Already at the meeting station.</p>
      ) : (
        <details className="journey-details">
          <summary>
            View route <Route size={14} />
          </summary>
          {legs.map((leg, i) => (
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
          ))}
        </details>
      )}
      <div className="route-preview">
        {legs.map((leg, i) => (
          <span className="route-step" key={`${leg.service}-${i}`}>
            {i > 0 && <ArrowRight size={12} aria-hidden="true" />}
            <span className="line-badge" style={{ backgroundColor: lineColours[leg.line] }}>
              {leg.line}
            </span>
          </span>
        ))}
      </div>
    </article>
  )
}

function Metrics({ rec }: { rec: Recommendation }) {
  const metrics = [
    { icon: Clock, label: 'Average', value: rec.average_minutes },
    { icon: Navigation, label: 'Longest', value: rec.maximum_minutes },
    { icon: UsersRound, label: 'Combined', value: rec.total_minutes },
    { icon: ArrowDownUp, label: 'Difference', value: rec.time_difference },
  ]
  return (
    <dl className="metrics">
      {metrics.map(({ icon: Icon, label, value }) => (
        <div key={label}>
          <dt>
            <Icon size={14} />
            {label}
          </dt>
          <dd>
            {minutes(value)} <span>min</span>
          </dd>
        </div>
      ))}
    </dl>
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
  const rec = results?.recommendations[selectedIndex]
  if (status === 'loading')
    return (
      <div className="panel result-state" role="status">
        <span className="spinner" />
        <h2>Finding your meeting point</h2>
        <p>Comparing everyone's estimated MRT journeys.</p>
      </div>
    )
  if (status === 'error')
    return (
      <div className="panel result-state" role="alert">
        <CircleAlert size={30} />
        <h2>Couldn't find meeting points</h2>
        <p>Check your connection and try again.</p>
        <button className="secondary-button" onClick={onRetry}>
          <RefreshCw size={16} /> Try again
        </button>
      </div>
    )
  if (status === 'success' && !rec)
    return (
      <div className="panel result-state" role="status">
        <LocateFixed size={30} />
        <h2>No common meeting station</h2>
        <p>Try changing one of your starting stations.</p>
      </div>
    )
  if (!rec || !network)
    return (
      <div className="panel result-state empty-state">
        <span className="empty-icon">
          <MapPin size={28} />
        </span>
        <h2>Meet in the middle, fairly.</h2>
        <p>Choose everyone's starting stations and a strategy to see recommended places to meet.</p>
      </div>
    )

  const index = indexNetwork(network)
  const station = index.stations.get(rec.station_id)
  const optionMetric =
    results.mode === 'most_efficient'
      ? 'combined'
      : results.mode === 'balanced'
        ? 'balanced score'
        : 'longest'
  if (!station) return null
  return (
    <section className="panel results-panel" aria-label="Meeting recommendations">
      <div className="recommendation-heading">
        <span className="eyebrow">
          <Sparkles size={15} />{' '}
          {selectedIndex === 0 ? 'BEST MATCH' : `OPTION ${selectedIndex + 1}`}
        </span>
        <h2>{station.name}</h2>
        <LineBadges station={station} />
        <p>Estimated group travel times</p>
      </div>
      <Metrics rec={rec} />
      <div className="journeys-section">
        <h3>Everyone's journey</h3>
        <div className="journey-list">
          {rec.journeys.map((journey) => {
            const number = participants.findIndex((p) => p.id === journey.participant_id)
            return number >= 0 ? (
              <JourneyCard
                key={journey.participant_id}
                journey={journey}
                participant={participants[number]}
                number={number}
                index={index}
              />
            ) : null
          })}
        </div>
      </div>
      <div className="alternatives-section">
        <h3>
          Meeting options <span>{results.recommendations.length} stations</span>
        </h3>
        <div className="alternatives">
          {results.recommendations.map((option, i) => {
            const optionStation = index.stations.get(option.station_id)
            if (!optionStation) return null
            return (
              <button
                className={`alternative ${i === selectedIndex ? 'selected' : ''}`}
                key={option.station_id}
                onClick={() => onSelect(i)}
                aria-pressed={i === selectedIndex}
              >
                <span className="rank">{String(i + 1).padStart(2, '0')}</span>
                <span className="alternative-name">
                  <strong>{optionStation.name}</strong>
                  <LineBadges station={optionStation} />
                </span>
                <span className="alternative-time">
                  {minutes(option.optimisation_score)} min <small>{optionMetric}</small>
                </span>
                <ArrowRight size={16} />
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
