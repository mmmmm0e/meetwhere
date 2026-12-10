import type { Network, RecommendationResponse } from '../src/types/api'

export const network: Network = {
  stations: [
    { id: 'A', name: 'Alpha', latitude: 1.32, longitude: 103.8, lines: ['EWL'], codes: ['EW1'] },
    {
      id: 'B',
      name: 'Bravo',
      latitude: 1.34,
      longitude: 103.82,
      lines: ['EWL', 'NSL'],
      codes: ['EW2', 'NS1'],
    },
    { id: 'C', name: 'Charlie', latitude: 1.36, longitude: 103.84, lines: ['NSL'], codes: ['NS2'] },
  ],
  nodes: [
    { id: 'a', station_id: 'A', line_id: 'EWL', code: 'EW1', service_id: 'EWL:0' },
    { id: 'b', station_id: 'B', line_id: 'EWL', code: 'EW2', service_id: 'EWL:0' },
    { id: 'b2', station_id: 'B', line_id: 'NSL', code: 'NS1', service_id: 'NSL:0' },
    { id: 'c', station_id: 'C', line_id: 'NSL', code: 'NS2', service_id: 'NSL:0' },
  ],
  connections: [
    { from_node: 'a', to_node: 'b', estimated_minutes: 3, connection_type: 'rail' },
    { from_node: 'b', to_node: 'b2', estimated_minutes: 4, connection_type: 'transfer' },
    { from_node: 'b2', to_node: 'c', estimated_minutes: 3, connection_type: 'rail' },
  ],
  estimate: {
    snapshot_date: '2026-12-09',
    live: false,
    transfer_minutes: 4,
    rail_speed_kmh: 35,
    rail_overhead_minutes: 0.75,
    disclaimer: 'Estimated, non-live journeys.',
  },
}

export const response: RecommendationResponse = {
  mode: 'fairest',
  estimate: network.estimate,
  recommendations: [
    {
      station_id: 'B',
      average_minutes: 3,
      total_minutes: 6,
      maximum_minutes: 3,
      time_difference: 0,
      optimisation_score: 3,
      journeys: [
        {
          participant_id: '1',
          origin_station_id: 'A',
          destination_station_id: 'B',
          estimated_minutes: 3,
          transfer_count: 0,
          route: ['a', 'b'],
        },
        {
          participant_id: '2',
          origin_station_id: 'C',
          destination_station_id: 'B',
          estimated_minutes: 3,
          transfer_count: 0,
          route: ['c', 'b2'],
        },
      ],
    },
    {
      station_id: 'C',
      average_minutes: 5,
      total_minutes: 10,
      maximum_minutes: 10,
      time_difference: 10,
      optimisation_score: 10,
      journeys: [
        {
          participant_id: '1',
          origin_station_id: 'A',
          destination_station_id: 'C',
          estimated_minutes: 10,
          transfer_count: 1,
          route: ['a', 'b', 'b2', 'c'],
        },
        {
          participant_id: '2',
          origin_station_id: 'C',
          destination_station_id: 'C',
          estimated_minutes: 0,
          transfer_count: 0,
          route: ['c'],
        },
      ],
    },
  ],
}
