import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '../AuthContext'
import { api } from '../api'
import AuthPage from './AuthPage'

vi.mock('../api')

const ada = { id: 1, name: 'Ada', email: 'ada@example.com', role: 'user' }

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
})

function renderPage(mode) {
  render(
    <MemoryRouter initialEntries={['/auth']}>
      <AuthProvider>
        <Routes>
          <Route path="/auth" element={<AuthPage mode={mode} />} />
          <Route path="/" element={<p>Home</p>} />
          <Route path="/verify" element={<p>Verify page</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

async function fill(label, text) {
  await userEvent.type(screen.getByLabelText(label), text)
}

it('logs in, stores the token and opens the home page', async () => {
  api.mockResolvedValueOnce({ access_token: 'tok' }).mockResolvedValueOnce(ada)
  renderPage('login')

  await fill('Email', 'ada@example.com')
  await fill('Password', 'secret123')
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }))

  expect(await screen.findByText('Home')).toBeInTheDocument()
  expect(api).toHaveBeenCalledWith('/auth/login', {
    method: 'POST',
    body: { email: 'ada@example.com', password: 'secret123' },
  })
  expect(localStorage.getItem('token')).toBe('tok')
})

it('shows the server error when login fails', async () => {
  api.mockRejectedValueOnce(new Error('Invalid email or password'))
  renderPage('login')

  await fill('Email', 'ada@example.com')
  await fill('Password', 'wrong-password')
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
})

it('registers a new user and logs them in when no email check is needed', async () => {
  api.mockResolvedValueOnce({ ...ada, email_verified: true }).mockResolvedValueOnce({ access_token: 'tok' }).mockResolvedValueOnce(ada)
  renderPage('register')

  await fill('Name', 'Ada')
  await fill('Email', 'ada@example.com')
  await fill('Password', 'secret123')
  await userEvent.click(screen.getByRole('button', { name: 'Sign up' }))

  expect(await screen.findByText('Home')).toBeInTheDocument()
  expect(api).toHaveBeenNthCalledWith(1, '/auth/register', {
    method: 'POST',
    body: { name: 'Ada', email: 'ada@example.com', password: 'secret123', role: 'user' },
  })
})

it('sends a new organizer to enter the emailed code', async () => {
  api.mockResolvedValueOnce({ ...ada, role: 'organizer', email_verified: false })
  renderPage('register')

  await fill('Name', 'Ada')
  await fill('Email', 'ada@example.com')
  await fill('Password', 'secret123')
  await userEvent.click(screen.getByLabelText(/Organizer/))
  await userEvent.click(screen.getByRole('button', { name: 'Sign up' }))

  expect(await screen.findByText('Verify page')).toBeInTheDocument()
  expect(api).toHaveBeenCalledWith('/auth/register', expect.objectContaining({ body: expect.objectContaining({ role: 'organizer' }) }))
})

it('sends an unverified user who logs in to the code page', async () => {
  api.mockRejectedValueOnce(new Error('Email not verified'))
  renderPage('login')

  await fill('Email', 'ada@example.com')
  await fill('Password', 'secret123')
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }))

  expect(await screen.findByText('Verify page')).toBeInTheDocument()
})
