import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastProvider } from '../components/Toast'
import { api } from '../api'
import Events from './Events'

vi.mock('../api')

const base = { venue: 'Arena', category: 'concert', starts_at: '2099-01-01T10:00:00Z', ticket_price: 500 }
const events = [
  { ...base, id: 1, name: 'Rock Night', seats_available: 50 },
  { ...base, id: 2, name: 'Sold Out Show', seats_available: 0 },
  { ...base, id: 3, name: 'Old Show', seats_available: 10, starts_at: '2000-01-01T10:00:00Z' },
]

function renderEvents(list = events) {
  api.mockImplementation((path) =>
    Promise.resolve(path.startsWith('/events/search') ? list : { id: 9, tickets: 2, event: { ...list[0], seats_available: 48 } }),
  )
  render(<ToastProvider><Events /></ToastProvider>)
}

beforeEach(() => vi.resetAllMocks())

it('lists the events from the API', async () => {
  renderEvents()

  expect(await screen.findByText('Rock Night')).toBeInTheDocument()
  expect(api).toHaveBeenCalledWith('/events/search?')
})

it('disables Book for sold-out and already started events', async () => {
  renderEvents()

  const buttons = await screen.findAllByRole('button', { name: 'Book' })

  expect(buttons.map((button) => button.disabled)).toEqual([false, true, true])
})

it('searches with the selected category', async () => {
  renderEvents()
  await screen.findByText('Rock Night')

  await userEvent.click(screen.getByRole('button', { name: /sports/i }))

  await waitFor(() => expect(api).toHaveBeenLastCalledWith('/events/search?category=sports'))
})

it('shows a message when nothing matches', async () => {
  renderEvents([])

  expect(await screen.findByText('No events found')).toBeInTheDocument()
})

it('books tickets, updates the seats and shows a message', async () => {
  renderEvents()
  await userEvent.click((await screen.findAllByRole('button', { name: 'Book' }))[0])
  const dialog = screen.getByRole('dialog')

  await userEvent.click(within(dialog).getByRole('button', { name: 'More tickets' }))
  expect(within(dialog).getByText('₹1,000')).toBeInTheDocument()
  await userEvent.click(within(dialog).getByRole('button', { name: 'Confirm booking' }))

  expect(await screen.findByRole('status')).toHaveTextContent('Booked 2 tickets for Rock Night')
  expect(api).toHaveBeenCalledWith('/events/1/book', { method: 'POST', body: { tickets: 2 } })
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByText('48 seats left')).toBeInTheDocument()
})

it('cannot pick more tickets than seats left', async () => {
  renderEvents([{ ...base, id: 1, name: 'Tiny Show', seats_available: 1 }])
  await userEvent.click(await screen.findByRole('button', { name: 'Book' }))

  expect(screen.getByRole('button', { name: 'More tickets' })).toBeDisabled()
})

it('shows the server error inside the booking window', async () => {
  renderEvents()
  await userEvent.click((await screen.findAllByRole('button', { name: 'Book' }))[0])
  api.mockRejectedValueOnce(new Error('Not enough seats available'))

  await userEvent.click(screen.getByRole('button', { name: 'Confirm booking' }))

  expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent('Not enough seats available')
})
