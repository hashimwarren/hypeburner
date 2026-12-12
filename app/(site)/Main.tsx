import Image from 'next/image'
import Link from '@/components/Link'
import NewsletterForm from '@/components/NewsletterForm'
import Tag from '@/components/Tag'
import siteMetadata from '@/data/siteMetadata'
import type { SiteAuthor, SitePost } from 'src/payload/types'

type HomeProps = {
  posts: SitePost[]
  defaultAuthor: SiteAuthor | null
}

const issueDate = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
})

export default function Home({ posts, defaultAuthor }: HomeProps) {
  return (
    <div className="hb-home">
      <section className="hb-hero">
        <div>
          <h1>The business of<br />developer tools<span>.</span></h1>
          <p>Weekly product launches and strategy breakdowns<br className="hb-break" /> from <Link href="/about">{defaultAuthor?.name || siteMetadata.author}</Link>.</p>
          {siteMetadata.newsletter?.provider && (
            <NewsletterForm inputId="home-newsletter-email-top" className="hb-form"
              title={null} description={null} buttonLabel="Subscribe →" />
          )}
        </div>
        <Image src="/static/images/burner.webp" width={960} height={768} priority unoptimized alt="" />
      </section>
      <section aria-label="Latest issues">
        <div className="hb-bar">
          <h2>Latest issues</h2>
          <Link href="/blog">View archive →</Link>
        </div>
        {!posts.length && <p>No posts found.</p>}
        {posts.slice(0, 5).map(({ slug, title, summary, date, tags }) => (
          <article className="hb-story" key={slug}>
            <time dateTime={date}>{issueDate.format(new Date(date))}</time>
            <div>
              <h3><Link href={`/blog/${slug}`}>{title}<span aria-hidden="true" /></Link></h3>
              <p>{summary}</p>
              <div className="hb-tags">{tags?.map(tag => <Tag key={tag} text={tag} />)}</div>
            </div>
          </article>
        ))}
      </section>
      {siteMetadata.newsletter?.provider && (
        <NewsletterForm className="hb-form hb-bottom" inputId="home-newsletter-email-bottom" buttonLabel="Subscribe →" />
      )}
    </div>
  )
}
