import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '../AuthContext'
import { api } from '../api'
import ProtectedRoute from './ProtectedRoute'

vi.mock('../api')

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
})

function renderSecret({ roles, role } = {}) {
  if (role) {
    localStorage.setItem('token', 'tok')
    api.mockResolvedValue({ id: 1, name: 'Ada', role })
  }
  render(
    <MemoryRouter initialEntries={['/secret']}>
      <AuthProvider>
        <Routes>
          <Route path="/secret" element={<ProtectedRoute roles={roles}><p>Secret</p></ProtectedRoute>} />
          <Route path="/login" element={<p>Login page</p>} />
          <Route path="/" element={<p>Home</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

it('sends visitors without a session to the login page', () => {
  renderSecret()

  expect(screen.getByText('Login page')).toBeInTheDocument()
})

it('shows the page to a logged-in user', async () => {
  renderSecret({ role: 'user' })

  expect(await screen.findByText('Secret')).toBeInTheDocument()
})

it('keeps users without the right role out', async () => {
  renderSecret({ roles: ['admin', 'organizer'], role: 'user' })

  expect(await screen.findByText('Home')).toBeInTheDocument()
})

it('lets users with an allowed role in', async () => {
  renderSecret({ roles: ['admin', 'organizer'], role: 'organizer' })

  expect(await screen.findByText('Secret')).toBeInTheDocument()
})
