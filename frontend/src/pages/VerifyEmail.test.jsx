import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '../AuthContext'
import { api } from '../api'
import VerifyEmail from './VerifyEmail'

vi.mock('../api')

const ada = { id: 1, name: 'Ada', email: 'ada@example.com', role: 'user' }

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
})

function renderPage(state = { email: 'ada@example.com' }) {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/verify', state }]}>
      <AuthProvider>
        <Routes>
          <Route path="/verify" element={<VerifyEmail />} />
          <Route path="/" element={<p>Home</p>} />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

it('verifies the code, logs the user in and opens the home page', async () => {
  api.mockResolvedValueOnce({ access_token: 'tok' }).mockResolvedValueOnce(ada)
  renderPage()

  await userEvent.type(screen.getByLabelText('Verification code'), '123456')
  await userEvent.click(screen.getByRole('button', { name: 'Verify and continue' }))

  expect(await screen.findByText('Home')).toBeInTheDocument()
  expect(api).toHaveBeenCalledWith('/auth/verify-email', { method: 'POST', body: { email: 'ada@example.com', code: '123456' } })
  expect(localStorage.getItem('token')).toBe('tok')
})

it('shows the server error for a wrong code', async () => {
  api.mockRejectedValueOnce(new Error('Invalid or expired code'))
  renderPage()

  await userEvent.type(screen.getByLabelText('Verification code'), '000000')
  await userEvent.click(screen.getByRole('button', { name: 'Verify and continue' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid or expired code')
})

it('asks for a new code', async () => {
  api.mockResolvedValueOnce({ detail: 'sent' })
  renderPage()

  await userEvent.click(screen.getByRole('button', { name: 'Resend code' }))

  expect(await screen.findByRole('status')).toHaveTextContent('A new code is on its way.')
  expect(api).toHaveBeenCalledWith('/auth/resend-code', { method: 'POST', body: { email: 'ada@example.com' } })
})

it('goes back to login when it does not know the email', () => {
  renderPage(null)

  expect(screen.getByText('Login page')).toBeInTheDocument()
})
