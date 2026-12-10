import type { Mode, Network, Participant, RecommendationResponse } from '../types/api'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init)
  if (!response.ok) {
    throw new Error('Something went wrong connecting to MeetWhere. Please try again.')
  }
  return response.json() as Promise<T>
}

export function getNetwork(signal?: AbortSignal) {
  return request<Network>('/api/network', { signal })
}

export function getRecommendations(participants: Participant[], mode: Mode, signal?: AbortSignal) {
  return request<RecommendationResponse>('/api/recommend', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      participants: participants.map(({ id, name, origin_station_id }) => ({
        id,
        name: name.trim() || null,
        origin_station_id,
      })),
      mode,
    }),
    signal,
  })
}
