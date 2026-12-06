import { render, screen } from '@testing-library/react'
import Home from '../app/(site)/Main'
import type { SitePost } from '../src/payload/types'

jest.mock('github-slugger', () => ({ slug: (value: string) => value.toLowerCase() }))
jest.mock('../components/NewsletterForm', () => () => null)

function posts(count: number): SitePost[] {
  return Array.from({ length: count }, (_, i) => ({
    id: String(i),
    slug: `post-${i}`,
    title: `Post ${i}`,
    summary: 'Summary',
    path: `blog/post-${i}`,
    filePath: '',
    date: '2026-01-01',
    lastmod: '2026-01-01',
    tags: ['News'],
    authors: [],
    images: [],
    draft: false,
  }))
}

test.each([
  [5, false],
  [6, true],
])('shows five cards and All Posts only when there are six (%i)', (count, hasMore) => {
  render(<Home posts={posts(count as number)} defaultAuthor={null} />)
  expect(screen.getAllByRole('article')).toHaveLength(5)
  expect(Boolean(screen.queryByRole('link', { name: 'All posts' }))).toBe(hasMore)
})
