import NewsletterForm from './NewsletterForm'
import siteMetadata from '@/data/siteMetadata'

export default function PostSubscribeBox() {
  if (!siteMetadata.newsletter?.provider) return null

  return (
    <div className="mt-8">
      <NewsletterForm
        title="Developer Tool News"
        description=""
        inputId="post-newsletter-email"
        buttonLabel="Send me the next issue"
        className="hb-issue-signup mx-auto max-w-3xl text-left"
      />
    </div>
  )
}
