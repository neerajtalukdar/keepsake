import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { AuthForm } from '@/components/auth-form'

describe('AuthForm', () => {
  it('renders login mode with email and password fields', () => {
    render(<AuthForm mode="login" />)
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument()
  })

  it('renders signup mode with name field', () => {
    render(<AuthForm mode="signup" />)
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign up/i })).toBeInTheDocument()
  })

  it('shows error message when provided', () => {
    render(<AuthForm mode="login" error="Invalid credentials" />)
    expect(screen.getByText('Invalid credentials')).toBeInTheDocument()
  })

  it('disables submit button when pending', () => {
    render(<AuthForm mode="login" pending />)
    expect(screen.getByRole('button', { name: /log in/i })).toBeDisabled()
  })
})
