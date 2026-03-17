import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { MemoryCard } from '@/components/memory-card'

const mockMemory = {
  id: '1',
  title: 'Our first date',
  description: 'We went to the park',
  date: '2025-12-25',
  author_id: 'user-1',
  couple_id: 'couple-1',
  photo_paths: null,
  created_at: '2025-12-25T00:00:00Z',
  updated_at: '2025-12-25T00:00:00Z',
}

describe('MemoryCard', () => {
  it('renders title and description', () => {
    render(<MemoryCard memory={mockMemory} authorName="Alice" />)
    expect(screen.getByText('Our first date')).toBeInTheDocument()
    expect(screen.getByText('We went to the park')).toBeInTheDocument()
  })

  it('renders formatted date', () => {
    render(<MemoryCard memory={mockMemory} authorName="Alice" />)
    expect(screen.getByText(/Dec 25, 2025/)).toBeInTheDocument()
  })

  it('renders author name', () => {
    render(<MemoryCard memory={mockMemory} authorName="Alice" />)
    expect(screen.getByText('Alice')).toBeInTheDocument()
  })

  it('renders as a link to detail page', () => {
    render(<MemoryCard memory={mockMemory} authorName="Alice" />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/memory/1')
  })
})
