export type Line = 'NSL' | 'EWL' | 'NEL' | 'CCL' | 'DTL' | 'TEL'
export type Mode = 'fairest' | 'most_efficient' | 'balanced'

export interface Station {
  id: string
  name: string
  latitude: number
  longitude: number
  lines: Line[]
  codes: string[]
}

export interface GraphNode {
  id: string
  station_id: string
  line_id: Line
  code: string
  service_id: string
}

export interface Connection {
  from_node: string
  to_node: string
  estimated_minutes: number
  connection_type: 'rail' | 'transfer'
}

export interface Participant {
  id: string
  name: string
  origin_station_id: string
  colour: string
}

export interface Journey {
  participant_id: string
  origin_station_id: string
  destination_station_id: string
  estimated_minutes: number
  transfer_count: number
  route: string[]
}

export interface Recommendation {
  station_id: string
  journeys: Journey[]
  average_minutes: number
  maximum_minutes: number
  total_minutes: number
  time_difference: number
  optimisation_score: number
}

export interface EstimateMetadata {
  snapshot_date: string
  live: boolean
  transfer_minutes: number
  rail_speed_kmh: number
  rail_overhead_minutes: number
  disclaimer: string
}

export interface Network {
  stations: Station[]
  nodes: GraphNode[]
  connections: Connection[]
  estimate: EstimateMetadata
}

export interface RecommendationResponse {
  mode: Mode
  recommendations: Recommendation[]
  estimate: EstimateMetadata
}
