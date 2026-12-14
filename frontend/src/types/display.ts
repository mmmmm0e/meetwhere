import type { Line, Mode, Participant } from './api'

export const lineColours: Record<Line, string> = {
  NSL: '#d42e36',
  EWL: '#009645',
  NEL: '#8c4799',
  CCL: '#956300',
  DTL: '#1674c4',
  TEL: '#855436',
}

export const lineNames: Record<Line, string> = {
  NSL: 'North South',
  EWL: 'East West',
  NEL: 'North East',
  CCL: 'Circle',
  DTL: 'Downtown',
  TEL: 'Thomson-East Coast',
}

export const participantColours = ['#1767b0', '#b54d8c', '#96570c', '#7754b7', '#087f75', '#bf4343']

export const strategies: { id: Mode; title: string; description: string }[] = [
  {
    id: 'fairest',
    title: 'Fairest',
    description: 'Keep the longest journey as short as possible.',
  },
  {
    id: 'most_efficient',
    title: 'Most efficient',
    description: 'Minimise everyone’s combined travel time.',
  },
  { id: 'balanced', title: 'Balanced', description: 'Keep journeys short and similar in length.' },
]

export const participantName = (participant: Participant, index: number) =>
  participant.name.trim() || `Person ${index + 1}`

export const minutes = (value: number) => Number(value.toFixed(1)).toString()
