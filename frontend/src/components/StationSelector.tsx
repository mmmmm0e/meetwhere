import { useEffect, useId, useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import type { Station } from '../types/api'
import { LineBadges } from './LineBadges'

interface Props {
  label: string
  stations: Station[]
  value: string
  onChange: (id: string) => void
  disabled?: boolean
  invalid?: boolean
}

export function StationSelector({ label, stations, value, onChange, disabled, invalid }: Props) {
  const id = useId()
  const selected = stations.find((station) => station.id === value)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const search = query.trim().toLowerCase()
  const options = stations
    .filter((station) =>
      [station.name, ...station.codes, ...station.lines].some((item) =>
        item.toLowerCase().includes(search),
      ),
    )
    .sort((a, b) => a.name.localeCompare(b.name))
  const visible = options.slice(0, 30)

  useEffect(() => {
    if (open) document.getElementById(`${id}-${active}`)?.scrollIntoView?.({ block: 'nearest' })
  }, [active, id, open])

  function choose(station: Station) {
    onChange(station.id)
    setQuery('')
    setOpen(false)
  }

  return (
    <div className="station-selector">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className={`search-field ${invalid ? 'invalid' : ''}`}>
        <Search size={16} aria-hidden="true" />
        <input
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-activedescendant={open && visible[active] ? `${id}-${active}` : undefined}
          aria-invalid={invalid || undefined}
          autoComplete="off"
          disabled={disabled}
          value={open ? query : (selected?.name ?? query)}
          placeholder="Search station or code"
          onFocus={() => {
            setQuery('')
            setOpen(true)
            setActive(0)
          }}
          onClick={() => {
            if (!open) {
              setQuery('')
              setOpen(true)
              setActive(0)
            }
          }}
          onBlur={() => {
            setOpen(false)
            setQuery('')
          }}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
            setActive(0)
            if (value) onChange('')
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              if (!open) {
                setOpen(true)
                setActive(0)
              } else
                setActive((current) =>
                  Math.max(
                    0,
                    Math.min(visible.length - 1, current + (event.key === 'ArrowDown' ? 1 : -1)),
                  ),
                )
            } else if (event.key === 'Enter' && open) {
              event.preventDefault()
              if (visible[active]) choose(visible[active])
            } else if (event.key === 'Escape') {
              setOpen(false)
              setQuery('')
            }
          }}
        />
        <ChevronDown size={16} aria-hidden="true" />
      </div>
      {open && (
        <ul id={`${id}-list`} role="listbox" aria-label={label} className="station-options">
          {visible.length ? (
            visible.map((station, index) => (
              <li
                key={station.id}
                id={`${id}-${index}`}
                role="option"
                aria-selected={station.id === value}
                className={index === active ? 'station-option active' : 'station-option'}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(station)}
              >
                <span>
                  <strong>{station.name}</strong>
                  <small>{station.codes.join(' / ')}</small>
                </span>
                <LineBadges station={station} />
              </li>
            ))
          ) : (
            <li className="no-options" role="presentation">
              No matching stations
            </li>
          )}
          {options.length > visible.length && (
            <li className="no-options" role="presentation">
              Type to narrow your search
            </li>
          )}
        </ul>
      )}
      {invalid && <span className="field-error">Choose a starting station.</span>}
    </div>
  )
}
