import { ArrowRight, Plus, Scale, Timer, UsersRound, Workflow, X } from 'lucide-react'
import type { usePlanner } from '../hooks/usePlanner'
import { participantName, strategies } from '../types/display'
import { StationSelector } from './StationSelector'

type PlannerState = ReturnType<typeof usePlanner>
const icons = { fairest: Scale, most_efficient: Timer, balanced: Workflow }

export function Planner({ state }: { state: PlannerState }) {
  return (
    <form
      className="planner-card panel"
      onSubmit={(event) => {
        event.preventDefault()
        void state.submit()
      }}
    >
      <div className="section-heading">
        <div className="section-icon">
          <UsersRound size={20} />
        </div>
        <div>
          <h2>Who's meeting?</h2>
          <p>Add everyone's starting MRT station.</p>
        </div>
        <span className="count-badge">{state.participants.length}/6</span>
      </div>
      <div className="participants">
        {state.participants.map((person, index) => (
          <div key={person.id} className="person-card">
            <div className="person-heading">
              <span className="person-number" style={{ backgroundColor: person.colour }}>
                {index + 1}
              </span>
              <label className="sr-only" htmlFor={`name-${person.id}`}>
                Person {index + 1} name (optional)
              </label>
              <input
                id={`name-${person.id}`}
                className="person-name"
                maxLength={100}
                value={person.name}
                placeholder={`Person ${index + 1}`}
                onChange={(event) =>
                  state.updateParticipant(person.id, { name: event.target.value })
                }
              />
              <span className="optional">optional name</span>
              <button
                type="button"
                className="icon-button remove"
                disabled={state.participants.length <= 2}
                aria-label={`Remove ${participantName(person, index)}`}
                onClick={() => state.removeParticipant(person.id)}
              >
                <X size={16} />
              </button>
            </div>
            <StationSelector
              label={`Starting station for person ${index + 1}`}
              stations={state.network?.stations ?? []}
              value={person.origin_station_id}
              disabled={state.networkStatus !== 'success'}
              invalid={state.validation && !person.origin_station_id}
              onChange={(origin_station_id) =>
                state.updateParticipant(person.id, { origin_station_id })
              }
            />
          </div>
        ))}
      </div>
      <button
        className="add-button"
        type="button"
        disabled={state.participants.length >= 6}
        onClick={state.addParticipant}
      >
        <Plus size={17} /> Add participant
      </button>
      <div className="strategy-section">
        <h2>Choose a strategy</h2>
        <p>What matters most to your group?</p>
        <div className="strategy-options" role="radiogroup" aria-label="Optimisation strategy">
          {strategies.map((strategy) => {
            const Icon = icons[strategy.id]
            return (
              <label
                className={`strategy-option ${state.mode === strategy.id ? 'selected' : ''}`}
                key={strategy.id}
              >
                <input
                  type="radio"
                  name="strategy"
                  value={strategy.id}
                  checked={state.mode === strategy.id}
                  onChange={() => state.changeMode(strategy.id)}
                />
                <Icon size={19} aria-hidden="true" />
                <span>
                  <strong>{strategy.title}</strong>
                  <small>{strategy.description}</small>
                </span>
              </label>
            )
          })}
        </div>
      </div>
      <button
        className="primary-button"
        disabled={state.status === 'loading' || state.networkStatus !== 'success'}
        type="submit"
      >
        {state.status === 'loading' ? 'Finding meeting points…' : 'Find meeting points'}{' '}
        <ArrowRight size={19} />
      </button>
      <p className="privacy-note">Your locations aren't saved.</p>
    </form>
  )
}
