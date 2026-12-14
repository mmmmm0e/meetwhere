import type { GraphNode, Journey, Network, Station } from '../types/api'

export function indexNetwork(network: Network) {
  return {
    stations: new Map(network.stations.map((station) => [station.id, station])),
    nodes: new Map(network.nodes.map((node) => [node.id, node])),
  }
}

export interface RouteLeg {
  service: string
  line: GraphNode['line_id']
  stops: Station[]
}

export function journeyLegs(journey: Journey, index: ReturnType<typeof indexNetwork>): RouteLeg[] {
  const legs: RouteLeg[] = []
  for (const id of journey.route) {
    const node = index.nodes.get(id)
    const station = node && index.stations.get(node.station_id)
    if (!node || !station) continue
    const last = legs.at(-1)
    // split by service rather than line to preserve branch transfers
    if (last?.service === node.service_id) {
      if (last.stops.at(-1)?.id !== station.id) last.stops.push(station)
    } else {
      legs.push({ service: node.service_id, line: node.line_id, stops: [station] })
    }
  }
  return legs
}
