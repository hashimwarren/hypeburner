import headerNavLinks from '@/data/headerNavLinks'
import MobileNav from './MobileNav'
import Link from './Link'
import ThemeSwitch from './ThemeSwitch'
import SearchButton from './SearchButton'

export default function Header() {
  return (
    <header className="hb-head">
      <Link href="/" className="hb-brand">
        <svg aria-hidden="true" viewBox="0 0 18 22" width="32" height="39" fill="#ff451b">
          <path d="M7 0h3v2h2v3h2v5h2V7h1v4h1v6h-2v3h-3v2H5v-2H2v-3H0v-6h2V8h2V5h1v5h2V7h2V3H7Z"/>
          <path fill="var(--paper)" d="M6 22v-2H5v-4h2v-2h2v-3h1v4h2v2h1v3h-2v2Z"/>
        </svg>Hypeburner
      </Link>
      <nav aria-label="Main navigation">
        {headerNavLinks.filter((link) => link.href !== '/').map((link) => (
          <Link key={link.href} href={link.href} className="hidden sm:block">
            {link.title}
          </Link>
        ))}
        <SearchButton />
        <ThemeSwitch />
        <MobileNav />
      </nav>
    </header>
  )
}
