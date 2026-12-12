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

function renderSecret({ admin = false, role } = {}) {
  if (role) {
    localStorage.setItem('token', 'tok')
    api.mockResolvedValue({ id: 1, name: 'Ada', role })
  }
  render(
    <MemoryRouter initialEntries={['/secret']}>
      <AuthProvider>
        <Routes>
          <Route path="/secret" element={<ProtectedRoute admin={admin}><p>Secret</p></ProtectedRoute>} />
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

it('keeps non-admins out of admin pages', async () => {
  renderSecret({ admin: true, role: 'user' })

  expect(await screen.findByText('Home')).toBeInTheDocument()
})

it('lets admins into admin pages', async () => {
  renderSecret({ admin: true, role: 'admin' })

  expect(await screen.findByText('Secret')).toBeInTheDocument()
})
