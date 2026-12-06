import { fileURLToPath } from 'url'
import path from 'path'
import rss from './rss.mjs'
import { generateCmsArtifacts, getPublishedPosts } from './generate-cms-artifacts.mjs'

export async function postbuild({
  isExport = Boolean(process.env.EXPORT),
  loadPosts = getPublishedPosts,
  writeRss = rss,
  writeArtifacts = generateCmsArtifacts,
} = {}) {
  if (isExport) {
    const posts = await loadPosts()
    await writeRss({ posts })
    await writeArtifacts({ posts })
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isDirectRun) {
  postbuild()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error)
      process.exit(1)
    })
}
