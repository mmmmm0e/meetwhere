import { describe, expect, it } from 'vitest'
import { indexNetwork, journeyLegs } from '../src/services/journeys'
import { network, response } from './fixtures'

describe('journey legs', () => {
  it('preserves the interchange at the end and beginning of each service', () => {
    const legs = journeyLegs(response.recommendations[1].journeys[0], indexNetwork(network))
    expect(legs.map((leg) => [leg.line, leg.stops.map((stop) => stop.name)])).toEqual([
      ['EWL', ['Alpha', 'Bravo']],
      ['NSL', ['Bravo', 'Charlie']],
    ])
  })
  it('handles a journey without rail travel', () => {
    expect(
      journeyLegs(response.recommendations[1].journeys[1], indexNetwork(network))[0].stops,
    ).toHaveLength(1)
  })
})
