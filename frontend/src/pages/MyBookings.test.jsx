import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { api } from '../api'
import { ToastProvider } from '../components/Toast'
import MyBookings from './MyBookings'

vi.mock('../api')

const event = {
  id: 1, code: 'EV1', name: 'Rock Night', venue: 'Arena', category: 'concert',
  starts_at: '2099-01-01T10:00:00Z', ticket_price: 500, seats_available: 90,
}
const booking = { id: 1, tickets: 2, total_price: 1000, booked_at: '2026-12-01T10:00:00Z', status: 'confirmed', event }
const cancelled = { ...booking, id: 2, status: 'cancelled', event: { ...event, name: 'Cancelled Show' } }
const started = { ...booking, id: 3, event: { ...event, name: 'Started Show', starts_at: '2000-01-01T10:00:00Z' } }

function renderPage(list = [booking]) {
  api.mockImplementation((path) =>
    Promise.resolve(path === '/bookings/me' ? list : { ...booking, status: 'cancelled' }),
  )
  render(<MemoryRouter><ToastProvider><MyBookings /></ToastProvider></MemoryRouter>)
}

beforeEach(() => vi.resetAllMocks())

it('lists the bookings with tickets, total and status', async () => {
  renderPage()

  const card = within(await screen.findByRole('article', { name: 'Rock Night' }))

  expect(card.getByText('2 tickets')).toBeInTheDocument()
  expect(card.getByText('₹1,000')).toBeInTheDocument()
  expect(card.getByText('confirmed')).toBeInTheDocument()
})

it('shows Cancel only for confirmed bookings of events that have not started', async () => {
  renderPage([booking, cancelled, started])

  await screen.findByText('Rock Night')

  expect(screen.getAllByRole('button', { name: /^Cancel booking for/ })).toHaveLength(1)
  expect(screen.getByRole('button', { name: 'Cancel booking for Rock Night' })).toBeInTheDocument()
})

it('cancels a booking after confirming', async () => {
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking for Rock Night' }))

  await userEvent.click(screen.getByRole('button', { name: 'Cancel booking' }))

  expect(await screen.findByRole('status')).toHaveTextContent('Cancelled your booking for Rock Night')
  expect(api).toHaveBeenCalledWith('/bookings/1/cancel', { method: 'POST' })
  const card = within(screen.getByRole('article', { name: 'Rock Night' }))
  expect(card.getByText('cancelled')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /^Cancel booking for/ })).not.toBeInTheDocument()
})

it('keeps the booking when you choose Keep booking', async () => {
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking for Rock Night' }))

  await userEvent.click(screen.getByRole('button', { name: 'Keep booking' }))

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(api).not.toHaveBeenCalledWith('/bookings/1/cancel', expect.anything())
})

it('shows the server error inside the cancel window', async () => {
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking for Rock Night' }))
  api.mockRejectedValueOnce(new Error('Event has already started'))

  await userEvent.click(screen.getByRole('button', { name: 'Cancel booking' }))

  expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent('Event has already started')
})

it('shows a friendly message when there are no bookings', async () => {
  renderPage([])

  expect(await screen.findByText('No bookings yet')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/')
})
