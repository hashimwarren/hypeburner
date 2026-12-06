import { cache } from 'react'
import normalizeSourcePath from './source-path'
import { getReadingTimeMinutes } from './reading-time'
import { slug } from 'github-slugger'
import { getPayload } from 'payload'
import siteMetadata from '@/data/siteMetadata'
import { env } from '../env'
import config from '../../payload.config'
import type { SiteAuthor, SitePost } from '../../src/payload/types'
import { CmsQueryError, type CmsAuthor, type CmsPost, type CmsTagCounts } from './types'

const queryLimit = env.PAYLOAD_QUERY_LIMIT
const includeDrafts = env.includeDrafts

const getPayloadClient = cache(async () => await getPayload({ config }))

function withCmsErrorContext(
  message: string,
  operation: string,
  cause: unknown,
  collection?: string
): never {
  throw new CmsQueryError(message, { operation, collection }, cause)
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map((entry) => String(entry || '').trim()).filter(Boolean)
}

function normalizeAuthor(value: unknown): SiteAuthor {
  if (!value) {
    return {
      slug: 'unknown',
      name: 'Unknown Author',
    }
  }

  if (typeof value === 'string' || typeof value === 'number') {
    return {
      id: value,
      slug: String(value),
      name: String(value),
    }
  }

  const author = value as Record<string, unknown>
  return {
    id: author.id as string | number | undefined,
    slug: String(author.slug || author.id || 'unknown'),
    name: String(author.name || 'Unknown Author'),
    avatar: author.avatar ? String(author.avatar) : undefined,
    occupation: author.occupation ? String(author.occupation) : undefined,
    company: author.company ? String(author.company) : undefined,
    email: author.email ? String(author.email) : undefined,
    twitter: author.twitter ? String(author.twitter) : undefined,
    bluesky: author.bluesky ? String(author.bluesky) : undefined,
    linkedin: author.linkedin ? String(author.linkedin) : undefined,
    github: author.github ? String(author.github) : undefined,
    bioRichText: author.bioRichText,
  }
}

function normalizePost(value: Record<string, unknown>): SitePost {
  const slugValue = String(value.slug || '')
  const publishedAt = value.publishedAt ? String(value.publishedAt) : undefined
  const createdAt = value.createdAt ? String(value.createdAt) : new Date().toISOString()
  const updatedAt = value.updatedAt ? String(value.updatedAt) : undefined
  const explicitLastMod = value.lastmod ? String(value.lastmod) : undefined
  const images = Array.isArray(value.images) ? toStringArray(value.images) : []
  const authors = Array.isArray(value.authors) ? value.authors.map(normalizeAuthor) : []
  const tags = toStringArray(value.tags)
  const summary = String(value.summary || '')
  const legacySourcePath = normalizeSourcePath(value.legacySourcePath) || undefined

  return {
    id: (value.id as string | number | undefined) || slugValue,
    slug: slugValue,
    path: `blog/${slugValue}`,
    filePath: legacySourcePath || '',
    title: String(value.title || slugValue),
    summary,
    date: publishedAt || createdAt,
    lastmod: explicitLastMod || updatedAt || publishedAt || createdAt,
    tags,
    authors,
    layout: value.layout ? String(value.layout) : undefined,
    images,
    bibliography: value.bibliography ? String(value.bibliography) : undefined,
    canonicalUrl: value.canonicalUrl ? String(value.canonicalUrl) : undefined,
    content: value.content,
    readingTimeMinutes: getReadingTimeMinutes({
      content: value.content,
      summary: typeof value.summary === 'string' ? value.summary : undefined,
    }),
    sourceMarkdown: value.sourceMarkdown ? String(value.sourceMarkdown) : undefined,
    legacySourcePath,
    structuredData:
      value.structuredData && typeof value.structuredData === 'object'
        ? (value.structuredData as Record<string, unknown>)
        : undefined,
    draft: String(value.status || 'draft') !== 'published',
  }
}

function byMostRecent(a: SitePost, b: SitePost): number {
  return new Date(b.date).getTime() - new Date(a.date).getTime()
}

function getFallbackAuthor(): CmsAuthor {
  return {
    slug: 'default',
    name: String(siteMetadata.author || 'Hypeburner'),
    occupation: 'Editor',
    company: String(siteMetadata.title || 'Hypeburner'),
    email: siteMetadata.email ? String(siteMetadata.email) : undefined,
    twitter: siteMetadata.x ? String(siteMetadata.x) : undefined,
    bluesky: siteMetadata.bluesky ? String(siteMetadata.bluesky) : undefined,
    linkedin: siteMetadata.linkedin ? String(siteMetadata.linkedin) : undefined,
    github: siteMetadata.github ? String(siteMetadata.github) : undefined,
  }
}

export const getAllPosts = cache(async (): Promise<CmsPost[]> => {
  if (!env.hasCmsEnv) {
    return []
  }

  let payload
  try {
    payload = await getPayloadClient()
    const result = await payload.find({
      collection: env.PAYLOAD_POSTS_COLLECTION,
      draft: includeDrafts,
      overrideAccess: true,
      depth: 2,
      limit: queryLimit,
      sort: '-publishedAt',
    })

    const posts = (result?.docs || []).map((doc: unknown) =>
      normalizePost(doc as Record<string, unknown>)
    )
    return posts.filter((post) => includeDrafts || !post.draft).sort(byMostRecent)
  } catch (error) {
    withCmsErrorContext(
      '[cms] failed to load posts',
      'getAllPosts',
      error,
      env.PAYLOAD_POSTS_COLLECTION
    )
  }
})

export async function getHomePosts(): Promise<CmsPost[]> {
  if (!env.hasCmsEnv) return []

  try {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: env.PAYLOAD_POSTS_COLLECTION,
      draft: includeDrafts,
      overrideAccess: true,
      where: includeDrafts ? undefined : { status: { equals: 'published' } },
      depth: 1,
      limit: 6,
      sort: ['-publishedAt', '-id'],
      select: {
        slug: true,
        title: true,
        summary: true,
        tags: true,
        authors: true,
        status: true,
        publishedAt: true,
        createdAt: true,
      },
    })
    return (result?.docs || [])
      .map((doc: unknown) => normalizePost(doc as Record<string, unknown>))
      .filter((post) => includeDrafts || !post.draft)
      .sort(byMostRecent)
  } catch (error) {
    withCmsErrorContext(
      '[cms] failed to load home posts',
      'getHomePosts',
      error,
      env.PAYLOAD_POSTS_COLLECTION
    )
  }
}

export async function getPublishedPostsByTag(tagSlug: string): Promise<CmsPost[]> {
  const posts = await getAllPosts()
  return posts.filter((post) =>
    post.tags.some(
      (tag) =>
        encodeURIComponent(tag.toLowerCase()) === tagSlug.toLowerCase() ||
        tag.toLowerCase() === tagSlug.toLowerCase()
    )
  )
}

// Used for prerender paths and article navigation; never load article bodies or authors here.
export const getPostIndex = cache(async (): Promise<CmsPost[]> => {
  if (!env.hasCmsEnv) return []
  try {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: env.PAYLOAD_POSTS_COLLECTION,
      draft: includeDrafts,
      overrideAccess: true,
      where: includeDrafts ? undefined : { status: { equals: 'published' } },
      depth: 0,
      limit: queryLimit,
      sort: '-publishedAt',
      select: { slug: true, title: true, status: true, publishedAt: true, createdAt: true },
    })
    return (result?.docs || [])
      .map((doc: unknown) => normalizePost(doc as Record<string, unknown>))
      .filter((post) => includeDrafts || !post.draft)
      .sort(byMostRecent)
  } catch (error) {
    withCmsErrorContext(
      '[cms] failed to load post index',
      'getPostIndex',
      error,
      env.PAYLOAD_POSTS_COLLECTION
    )
  }
})

export const getAllPostSlugs = cache(async (): Promise<string[]> => {
  const posts = await getPostIndex()
  return posts.map((post) => post.slug)
})

export const getPostBySlug = cache(async (slugValue: string): Promise<CmsPost | null> => {
  if (!env.hasCmsEnv) {
    return null
  }

  let payload
  try {
    payload = await getPayloadClient()
    const result = await payload.find({
      collection: env.PAYLOAD_POSTS_COLLECTION,
      draft: includeDrafts,
      overrideAccess: true,
      depth: 2,
      where: {
        slug: {
          equals: slugValue,
        },
      },
      limit: 1,
    })

    const doc = result?.docs?.[0]
    if (!doc) return null
    const post = normalizePost(doc as Record<string, unknown>)
    if (!includeDrafts && post.draft) return null
    return post
  } catch (error) {
    withCmsErrorContext(
      '[cms] failed to load post by slug',
      'getPostBySlug',
      error,
      env.PAYLOAD_POSTS_COLLECTION
    )
  }
})

export async function getTagCounts(): Promise<CmsTagCounts> {
  const posts = await getAllPosts()
  const countsBySlug = new Map<string, { count: number; label: string }>()
  for (const post of posts) {
    for (const tag of post.tags) {
      const label = String(tag || '').trim()
      if (!label) continue

      const key = slug(label)
      if (!key) continue

      const current = countsBySlug.get(key)
      if (current) {
        current.count += 1
        if (current.label === current.label.toLowerCase() && label !== label.toLowerCase()) {
          current.label = label
        }
        continue
      }

      countsBySlug.set(key, { count: 1, label })
    }
  }

  return Object.fromEntries(
    Array.from(countsBySlug.values()).map((entry) => [entry.label, entry.count])
  )
}

export async function getDefaultAuthor(): Promise<CmsAuthor | null> {
  if (!env.hasCmsEnv) {
    return getFallbackAuthor()
  }

  let payload
  try {
    payload = await getPayloadClient()
    const bySlug = await payload.find({
      collection: env.PAYLOAD_AUTHORS_COLLECTION,
      overrideAccess: true,
      where: {
        slug: {
          equals: 'default',
        },
      },
      limit: 1,
    })

    const fallback = await payload.find({
      collection: env.PAYLOAD_AUTHORS_COLLECTION,
      overrideAccess: true,
      limit: 1,
    })

    const author = bySlug?.docs?.[0] || fallback?.docs?.[0]
    if (!author) return getFallbackAuthor()
    return normalizeAuthor(author as Record<string, unknown>)
  } catch (error) {
    return getFallbackAuthor()
  }
}

export type { CmsPost, CmsAuthor, CmsTagCounts }
