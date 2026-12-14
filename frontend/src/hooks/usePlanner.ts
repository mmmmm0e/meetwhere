import { useEffect, useRef, useState } from 'react'
import { getNetwork, getRecommendations } from '../services/api'
import type { Mode, Network, Participant, RecommendationResponse } from '../types/api'
import { participantColours } from '../types/display'

const initialParticipants: Participant[] = participantColours.slice(0, 2).map((colour, index) => ({
  id: String(index + 1),
  name: '',
  origin_station_id: '',
  colour,
}))

type Status = 'idle' | 'loading' | 'success' | 'error'

export function usePlanner() {
  const [participants, setParticipants] = useState(initialParticipants)
  const [mode, setMode] = useState<Mode>('fairest')
  const [network, setNetwork] = useState<Network | null>(null)
  const [networkStatus, setNetworkStatus] = useState<Status>('loading')
  const [networkAttempt, setNetworkAttempt] = useState(0)
  const [results, setResults] = useState<RecommendationResponse | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [validation, setValidation] = useState(false)
  const nextId = useRef(3)
  const activeRequest = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getNetwork(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setNetwork(data)
          setNetworkStatus('success')
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setNetworkStatus('error')
      })
    return () => controller.abort()
  }, [networkAttempt])

  useEffect(() => () => activeRequest.current?.abort(), [])

  // discard results and cancel requests when the inputs change
  function invalidate() {
    activeRequest.current?.abort()
    setResults(null)
    setStatus('idle')
    setSelectedIndex(0)
    setValidation(false)
  }

  function updateParticipant(
    id: string,
    patch: Partial<Pick<Participant, 'name' | 'origin_station_id'>>,
  ) {
    invalidate()
    setParticipants((current) =>
      current.map((person) => (person.id === id ? { ...person, ...patch } : person)),
    )
  }

  function addParticipant() {
    if (participants.length >= 6) return
    invalidate()
    const colour = participantColours.find(
      (item) => !participants.some((person) => person.colour === item),
    )
    if (colour)
      setParticipants([
        ...participants,
        { id: String(nextId.current++), name: '', origin_station_id: '', colour },
      ])
  }

  function removeParticipant(id: string) {
    if (participants.length <= 2) return
    invalidate()
    setParticipants(participants.filter((person) => person.id !== id))
  }

  function changeMode(next: Mode) {
    if (next !== mode) {
      invalidate()
      setMode(next)
    }
  }

  const valid =
    network !== null &&
    participants.every((person) =>
      network.stations.some((station) => station.id === person.origin_station_id),
    )

  async function submit() {
    if (!valid) {
      setValidation(true)
      return
    }
    activeRequest.current?.abort()
    const controller = new AbortController()
    activeRequest.current = controller
    setStatus('loading')
    setResults(null)
    setSelectedIndex(0)
    try {
      const response = await getRecommendations(participants, mode, controller.signal)
      if (!controller.signal.aborted) {
        setResults(response)
        setStatus('success')
      }
    } catch {
      if (!controller.signal.aborted) setStatus('error')
    }
  }

  function retryNetwork() {
    setNetworkStatus('loading')
    setNetworkAttempt((current) => current + 1)
  }

  return {
    participants,
    mode,
    network,
    networkStatus,
    results,
    status,
    selectedIndex,
    validation,
    updateParticipant,
    addParticipant,
    removeParticipant,
    changeMode,
    submit,
    retryNetwork,
    selectResult: setSelectedIndex,
  }
}
