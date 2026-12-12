import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { api } from '../api'
import { ToastProvider } from '../components/Toast'
import Manage from './Manage'

vi.mock('../api')

const rock = {
  id: 1, code: 'ROCK', name: 'Rock Night', venue: 'Arena', category: 'concert',
  starts_at: '2099-01-01T10:00:00Z', ends_at: '2099-01-01T13:00:00Z', ticket_price: 500, seats_available: 20,
  status: 'upcoming', tickets_booked: 80, revenue: 40000,
}
const old = { ...rock, id: 2, code: 'OLD', name: 'Old Gig', status: 'completed', tickets_booked: 5, revenue: 2500 }

function renderManage(list = [rock]) {
  api.mockImplementation((path, options = {}) => Promise.resolve(path === '/events/managed' && !options.method ? list : {}))
  render(<ToastProvider><Manage /></ToastProvider>)
}

beforeEach(() => vi.resetAllMocks())

it('shows each event with its status, tickets booked and seats left', async () => {
  renderManage()

  const row = within(await screen.findByRole('row', { name: /Rock Night/ }))

  expect(row.getByText('Upcoming')).toBeInTheDocument()
  expect(row.getByText('80 booked')).toBeInTheDocument()
  expect(row.getByText('20 left')).toBeInTheDocument()
  expect(row.getByText('₹40,000')).toBeInTheDocument()
})

it('sums up the tickets sold across events', async () => {
  renderManage([rock, old])

  await screen.findByText('Old Gig')

  expect(screen.getByText('Tickets sold').parentElement).toHaveTextContent('85')
})

it('filters events by status', async () => {
  renderManage([rock, old])
  await screen.findByText('Old Gig')

  await userEvent.click(screen.getByRole('button', { name: /completed/i }))

  expect(screen.getByText('Old Gig')).toBeInTheDocument()
  expect(screen.queryByText('Rock Night')).not.toBeInTheDocument()
})

it('creates an event and refreshes the list', async () => {
  renderManage()
  await userEvent.click(await screen.findByRole('button', { name: '+ New event' }))

  await userEvent.type(screen.getByLabelText('Event code'), 'JAZZ')
  await userEvent.selectOptions(screen.getByLabelText('Category'), 'theatre')
  await userEvent.type(screen.getByLabelText('Name'), 'Jazz Evening')
  await userEvent.type(screen.getByLabelText('Venue'), 'Hall')
  fireEvent.change(screen.getByLabelText('Starts at'), { target: { value: '2099-01-01T10:00' } })
  await userEvent.type(screen.getByLabelText('Ticket price (₹)'), '250')
  await userEvent.type(screen.getByLabelText('Seats available'), '40')
  await userEvent.click(screen.getByRole('button', { name: 'Create event' }))

  expect(await screen.findByRole('status')).toHaveTextContent('Event created')
  expect(api).toHaveBeenCalledWith('/events', {
    method: 'POST',
    body: {
      code: 'JAZZ', category: 'theatre', name: 'Jazz Evening', venue: 'Hall',
      starts_at: new Date('2099-01-01T10:00').toISOString(), ends_at: null, ticket_price: 250, seats_available: 40,
    },
  })
  expect(api.mock.calls.filter(([path, options]) => path === '/events/managed' && !options)).toHaveLength(2)
})

it('sends the end time when one is entered', async () => {
  renderManage()
  await userEvent.click(await screen.findByRole('button', { name: '+ New event' }))

  await userEvent.type(screen.getByLabelText('Event code'), 'JAZZ')
  await userEvent.type(screen.getByLabelText('Name'), 'Jazz Evening')
  await userEvent.type(screen.getByLabelText('Venue'), 'Hall')
  fireEvent.change(screen.getByLabelText('Starts at'), { target: { value: '2099-01-01T10:00' } })
  fireEvent.change(screen.getByLabelText('Ends at (optional)'), { target: { value: '2099-01-01T12:30' } })
  await userEvent.type(screen.getByLabelText('Ticket price (₹)'), '250')
  await userEvent.type(screen.getByLabelText('Seats available'), '40')
  await userEvent.click(screen.getByRole('button', { name: 'Create event' }))

  await screen.findByRole('status')
  const [, options] = api.mock.calls.find(([, options]) => options?.method === 'POST')
  expect(options.body.ends_at).toBe(new Date('2099-01-01T12:30').toISOString())
})

it('shows the server error when the event code already exists', async () => {
  renderManage()
  await userEvent.click(await screen.findByRole('button', { name: '+ New event' }))
  api.mockRejectedValueOnce(new Error('Event code already exists'))
  await userEvent.type(screen.getByLabelText('Event code'), 'ROCK')
  await userEvent.type(screen.getByLabelText('Name'), 'Copy')
  await userEvent.type(screen.getByLabelText('Venue'), 'Hall')
  fireEvent.change(screen.getByLabelText('Starts at'), { target: { value: '2099-01-01T10:00' } })
  await userEvent.type(screen.getByLabelText('Ticket price (₹)'), '1')
  await userEvent.type(screen.getByLabelText('Seats available'), '1')

  await userEvent.click(screen.getByRole('button', { name: 'Create event' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Event code already exists')
})

it('edits an event with its current values filled in', async () => {
  renderManage()
  await userEvent.click(await screen.findByRole('button', { name: 'Edit Rock Night' }))
  const name = screen.getByLabelText('Name')
  expect(name).toHaveValue('Rock Night')

  await userEvent.clear(name)
  await userEvent.type(name, 'Rock Night 2')
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

  expect(await screen.findByRole('status')).toHaveTextContent('Event updated')
  const [path, options] = api.mock.calls.find(([, options]) => options?.method === 'PUT')
  expect(path).toBe('/events/1')
  expect(options.body).toMatchObject({ code: 'ROCK', name: 'Rock Night 2', ticket_price: 500, seats_available: 20 })
})

it('adds seats to an event', async () => {
  renderManage()
  await userEvent.click(await screen.findByRole('button', { name: 'Add seats to Rock Night' }))

  await userEvent.click(screen.getByRole('button', { name: 'Add seats' }))

  expect(await screen.findByRole('status')).toHaveTextContent('Added 10 seats to Rock Night')
  expect(api).toHaveBeenCalledWith('/events/1/add-seats', { method: 'POST', body: { seats: 10 } })
})

it('deletes an event after confirming', async () => {
  renderManage()
  await userEvent.click(await screen.findByRole('button', { name: 'Delete Rock Night' }))

  await userEvent.click(screen.getByRole('button', { name: 'Delete event' }))

  expect(await screen.findByRole('status')).toHaveTextContent('Deleted Rock Night')
  expect(api).toHaveBeenCalledWith('/events/1', { method: 'DELETE' })
})

it('explains why an event with bookings cannot be deleted', async () => {
  renderManage()
  await userEvent.click(await screen.findByRole('button', { name: 'Delete Rock Night' }))
  api.mockRejectedValueOnce(new Error('Event has bookings'))

  await userEvent.click(screen.getByRole('button', { name: 'Delete event' }))

  expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent('Event has bookings')
})
