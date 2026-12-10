import { expect, it, vi } from 'vitest'
import { getRecommendations } from '../src/services/api'
import { response } from './fixtures'

it('sends only backend participant fields and the selected mode', async () => {
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => response })
  vi.stubGlobal('fetch', fetch)
  try {
    await getRecommendations(
      [
        { id: '1', name: '  Alex ', origin_station_id: 'A', colour: '#123456' },
        { id: '2', name: '', origin_station_id: 'C', colour: '#abcdef' },
      ],
      'balanced',
    )
    expect(fetch.mock.calls[0][0]).toBe('/api/recommend')
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
      participants: [
        { id: '1', name: 'Alex', origin_station_id: 'A' },
        { id: '2', name: null, origin_station_id: 'C' },
      ],
      mode: 'balanced',
    })
  } finally {
    vi.unstubAllGlobals()
  }
})
