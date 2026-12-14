import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { getNetwork, getRecommendations } from '../src/services/api'
import { network, response } from './fixtures'

vi.mock('../src/services/api', () => ({
  getNetwork: vi.fn(),
  getRecommendations: vi.fn(),
}))

vi.mock('../src/components/NetworkMap', () => ({
  NetworkMap: ({ recommendation }: { recommendation?: { station_id: string } }) => (
    <div data-testid="map-destination">{recommendation?.station_id ?? 'none'}</div>
  ),
}))

beforeEach(() => {
  vi.mocked(getNetwork).mockReset().mockResolvedValue(network)
  vi.mocked(getRecommendations).mockReset().mockResolvedValue(response)
})

async function setup() {
  const user = userEvent.setup()
  render(<App />)
  await waitFor(() =>
    expect(screen.getByRole('combobox', { name: 'Starting station for person 1' })).toBeEnabled(),
  )
  return user
}

async function selectOrigins(user: ReturnType<typeof userEvent.setup>) {
  const first = screen.getByRole('combobox', { name: 'Starting station for person 1' })
  await user.type(first, 'EW1')
  await user.click(screen.getByRole('option', { name: /Alpha/ }))
  const second = screen.getByRole('combobox', { name: 'Starting station for person 2' })
  await user.type(second, 'char')
  await user.keyboard('{Enter}')
  expect(first).toHaveValue('Alpha')
  expect(second).toHaveValue('Charlie')
}

describe('meeting planner', () => {
  it('adds and removes people between two and six', async () => {
    const user = await setup()
    expect(screen.getAllByRole('combobox')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Remove Person 1' })).toBeDisabled()
    for (let i = 0; i < 4; i++)
      await user.click(screen.getByRole('button', { name: 'Add participant' }))
    expect(screen.getAllByRole('combobox')).toHaveLength(6)
    expect(screen.getByRole('button', { name: 'Add participant' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Remove Person 3' }))
    expect(screen.getAllByRole('combobox')).toHaveLength(5)
    expect(screen.getByRole('button', { name: 'Add participant' })).toBeEnabled()
  })

  it('validates missing stations and searches by name or code using the keyboard', async () => {
    const user = await setup()
    await user.click(screen.getByRole('button', { name: 'Find meeting points' }))
    expect(screen.getAllByText('Choose a starting station.')).toHaveLength(2)
    expect(getRecommendations).not.toHaveBeenCalled()
    await selectOrigins(user)
    const first = screen.getByRole('combobox', { name: 'Starting station for person 1' })
    await user.click(first)
    await user.type(first, 'nonexistent')
    expect(screen.getByText('No matching stations')).toBeVisible()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it.each(['fairest', 'most_efficient', 'balanced'] as const)(
    'submits %s and renders ranked results',
    async (mode) => {
      const user = await setup()
      await selectOrigins(user)
      await user.type(screen.getByRole('textbox', { name: 'Person 1 name (optional)' }), 'Alex')
      if (mode === 'most_efficient')
        await user.click(screen.getByRole('radio', { name: /Most efficient/ }))
      if (mode === 'balanced') await user.click(screen.getByRole('radio', { name: /Balanced/ }))
      await user.click(screen.getByRole('button', { name: 'Find meeting points' }))
      expect(await screen.findByRole('button', { name: /Bravo/ })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      expect(getRecommendations).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ id: '1', name: 'Alex', origin_station_id: 'A' }),
          expect.objectContaining({ id: '2', origin_station_id: 'C' }),
        ]),
        mode,
        expect.any(AbortSignal),
      )
      const results = screen.getByRole('region', { name: 'Meeting recommendations' })
      const comparison = within(results).getByRole('table')
      expect(within(comparison).getByRole('columnheader', { name: 'Alex' })).toBeVisible()
      expect(within(comparison).getByRole('columnheader', { name: 'Longest trip' })).toBeVisible()
      expect(screen.getByTestId('map-destination')).toHaveTextContent('B')
      const charlieRow = within(comparison).getByRole('row', { name: /Charlie/ })
      const cells = within(charlieRow).getAllByRole('cell')
      expect(cells.map((cell) => cell.textContent)).toEqual(['10', '0', '10'])
      await user.click(cells[0])
      expect(within(charlieRow).getByRole('button', { name: /Charlie/ })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      expect(screen.getByTestId('map-destination')).toHaveTextContent('C')
      expect(within(results).getByText('Transfer at Bravo')).not.toBeVisible()
      await user.click(within(results).getByText('1 transfer', { exact: true }))
      expect(within(results).getByText('Transfer at Bravo')).toBeVisible()
      await user.click(within(results).getByText('0 transfers', { exact: true }))
      expect(within(results).getByText('Already at the meeting station.')).toBeVisible()
      await user.click(
        screen.getByRole('radio', { name: mode === 'balanced' ? /Fairest/ : /Balanced/ }),
      )
      expect(
        screen.queryByRole('region', { name: 'Meeting recommendations' }),
      ).not.toBeInTheDocument()
      expect(screen.getByTestId('map-destination')).toHaveTextContent('none')
    },
  )

  it('shows loading and ignores stale responses after editing a participant', async () => {
    let finish!: (value: typeof response) => void
    vi.mocked(getRecommendations).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    const user = await setup()
    await selectOrigins(user)
    await user.click(screen.getByRole('button', { name: 'Find meeting points' }))
    expect(screen.getByRole('heading', { name: 'Finding your meeting point' })).toBeVisible()
    expect(screen.getByRole('button', { name: /Finding meeting points/ })).toBeDisabled()
    await user.type(screen.getByRole('textbox', { name: 'Person 1 name (optional)' }), 'Alex')
    const signal = vi.mocked(getRecommendations).mock.calls[0][2]
    expect(signal?.aborted).toBe(true)
    finish(response)
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Meeting points' })).toBeVisible(),
    )
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('recovers from a failed recommendation and handles no results', async () => {
    vi.mocked(getRecommendations)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({ ...response, recommendations: [] })
    const user = await setup()
    await selectOrigins(user)
    await user.click(screen.getByRole('button', { name: 'Find meeting points' }))
    expect(
      await screen.findByRole('heading', { name: "Couldn't find meeting points" }),
    ).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: 'No common meeting station' })).toBeVisible()
  })

  it('recovers from a failed network fetch', async () => {
    vi.mocked(getNetwork).mockRejectedValueOnce(new Error('network'))
    const user = userEvent.setup()
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load the MRT network")
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Find meeting points' })).toBeEnabled(),
    )
  })
})
