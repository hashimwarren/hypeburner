import { test } from 'node:test'
import assert from 'node:assert/strict'
import { postbuild } from './postbuild.mjs'

test('normal builds perform no artifact reads; exports share posts with RSS and artifacts', async () => {
  const calls = []
  const posts = [{ slug: 'synthetic' }]
  const options = {
    loadPosts: async () => {
      calls.push('load')
      return posts
    },
    writeRss: async (value) => {
      calls.push(['rss', value])
    },
    writeArtifacts: async (value) => {
      calls.push(['artifacts', value])
    },
  }
  await postbuild({ ...options, isExport: false })
  assert.deepEqual(calls, [])
  await postbuild({ ...options, isExport: true })
  assert.deepEqual(calls, ['load', ['rss', { posts }], ['artifacts', { posts }]])
})
