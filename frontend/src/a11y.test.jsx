import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from './AuthContext'
import { api } from './api'
import { ToastProvider } from './components/Toast'
import AuthPage from './pages/AuthPage'
import Manage from './pages/Manage'
import VerifyEmail from './pages/VerifyEmail'

vi.mock('./api')

const event = {
  id: 1, code: 'ROCK', name: 'Rock Night', venue: 'Arena', category: 'concert',
  starts_at: '2099-01-01T10:00:00Z', ends_at: '2099-01-01T13:00:00Z', ticket_price: 500, seats_available: 20,
  status: 'upcoming', tickets_booked: 80, revenue: 40000,
}

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
})

const inApp = (page, path = '/') => (
  <MemoryRouter initialEntries={[{ pathname: path, state: { email: 'ada@example.com' } }]}>
    <AuthProvider><ToastProvider>{page}</ToastProvider></AuthProvider>
  </MemoryRouter>
)

it('login page has no accessibility violations', async () => {
  const { container } = render(inApp(<AuthPage mode="login" />))

  expect(await axe(container)).toHaveNoViolations()
})

it('register page has no accessibility violations', async () => {
  const { container } = render(inApp(<AuthPage mode="register" />))

  expect(await axe(container)).toHaveNoViolations()
})

it('verify page has no accessibility violations', async () => {
  const { container } = render(inApp(<VerifyEmail />, '/verify'))

  expect(await axe(container)).toHaveNoViolations()
})

it('manage page has no accessibility violations', async () => {
  api.mockResolvedValue([event])
  const { container } = render(inApp(<Manage />))
  await screen.findByText('Rock Night')

  expect(await axe(container)).toHaveNoViolations()
})

it('seat usage is exposed to screen readers as a progress bar', async () => {
  api.mockResolvedValue([event])
  render(inApp(<Manage />))

  const bar = await screen.findByRole('progressbar', { name: /seats sold for Rock Night/i })

  expect(bar).toHaveAttribute('aria-valuenow', '80')
})

it('status filter buttons tell screen readers which one is selected', async () => {
  api.mockResolvedValue([event])
  render(inApp(<Manage />))
  await screen.findByText('Rock Night')

  await userEvent.click(screen.getByRole('button', { name: /completed/i }))

  expect(screen.getByRole('button', { name: /completed/i })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('button', { name: /^all/i })).toHaveAttribute('aria-pressed', 'false')
})
