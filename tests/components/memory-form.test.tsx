import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { MemoryForm } from '@/components/memory-form'

describe('MemoryForm', () => {
  it('renders all form fields', () => {
    render(<MemoryForm onSubmit={async () => {}} showPhotoUpload={false} />)
    expect(screen.getByLabelText(/title/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/description/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/date/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /save memory/i })).toBeInTheDocument()
  })

  it('pre-fills values in edit mode', () => {
    render(
      <MemoryForm
        onSubmit={async () => {}}
        showPhotoUpload={false}
        initialValues={{
          title: 'Beach day',
          description: 'So much fun',
          date: '2025-08-15',
        }}
      />
    )
    expect(screen.getByDisplayValue('Beach day')).toBeInTheDocument()
    expect(screen.getByDisplayValue('So much fun')).toBeInTheDocument()
    expect(screen.getByDisplayValue('2025-08-15')).toBeInTheDocument()
  })
})
