import { getAllPostSlugs, getPostBySlug, getPostIndex } from '../lib/cms'
import { notFound } from 'next/navigation'
import * as Article from '../app/(site)/blog/[...slug]/page'

jest.mock('../lib/cms', () => ({
  getAllPostSlugs: jest.fn(),
  getPostBySlug: jest.fn(),
  getPostIndex: jest.fn(),
}))
jest.mock('next/navigation', () => ({
  notFound: jest.fn(() => {
    throw new Error('not found')
  }),
}))
jest.mock('@payloadcms/richtext-lexical/react', () => ({ RichText: () => null }))
jest.mock('../layouts/PostLayout', () => () => null)
jest.mock('../layouts/PostSimple', () => () => null)
jest.mock('../layouts/PostBanner', () => () => null)

test('article paths are prerendered and have an hourly fallback', async () => {
  jest.mocked(getAllPostSlugs).mockResolvedValue(['news/synthetic'])
  expect(Article.dynamic).toBe('force-static')
  expect(Article.revalidate).toBe(3600)
  expect(await Article.generateStaticParams()).toEqual([{ slug: ['news', 'synthetic'] }])
})

test('missing or unpublished article is not rendered even if its index entry is stale', async () => {
  jest.mocked(getPostIndex).mockResolvedValue([{ slug: 'news/synthetic' }] as never)
  jest.mocked(getPostBySlug).mockResolvedValue(null)
  await expect(
    Article.default({ params: Promise.resolve({ slug: ['news', 'synthetic'] }) })
  ).rejects.toThrow('not found')
  expect(notFound).toHaveBeenCalled()
})
