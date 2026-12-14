import { Plus, X } from 'lucide-react'
import type { usePlanner } from '../hooks/usePlanner'
import { participantName, strategies } from '../types/display'
import { StationSelector } from './StationSelector'

type PlannerState = ReturnType<typeof usePlanner>

export function Planner({ state }: { state: PlannerState }) {
  return (
    <form
      className="planner-form"
      onSubmit={(event) => {
        event.preventDefault()
        void state.submit()
      }}
    >
      <h2>Starting stations</h2>
      <div className="participants">
        {state.participants.map((person, index) => (
          <div key={person.id} className="person-card">
            <div className="person-heading">
              <span
                className="participant-dot"
                style={{ backgroundColor: person.colour }}
                aria-hidden="true"
              />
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
      <fieldset className="strategy-section">
        <legend>Rank by</legend>
        <div className="strategy-options" role="radiogroup" aria-label="Optimisation strategy">
          {strategies.map((strategy) => (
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
              <span>{strategy.title}</span>
            </label>
          ))}
        </div>
        <p className="strategy-description">
          {strategies.find((strategy) => strategy.id === state.mode)?.description}
        </p>
      </fieldset>
      <button
        className="primary-button"
        disabled={state.status === 'loading' || state.networkStatus !== 'success'}
        type="submit"
      >
        {state.status === 'loading' ? 'Finding meeting points…' : 'Find meeting points'}
      </button>
    </form>
  )
}
