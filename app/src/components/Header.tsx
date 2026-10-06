import { NavLink, Link } from 'react-router-dom'
import Logo from './Logo'
import SearchBar from './SearchBar'

const nav = [
  { to: '/dashboard', label: 'Viewer' },
  { to: '/pipeline', label: 'Pipeline' },
  { to: '/search', label: 'Browse' },
  { to: '/settings', label: 'About' },
]

export default function Header({ showSearch = true }: { showSearch?: boolean }) {
  return (
    <header className="z-30 flex h-14 shrink-0 items-stretch gap-4 border-b border-border bg-surface px-3 sm:px-5">
      <Link to="/" className="flex shrink-0 items-center" aria-label="GeoStrata home">
        <Logo />
      </Link>

      <nav className="hidden items-stretch gap-5 md:flex" aria-label="Main">
        {nav.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            className={({ isActive }) =>
              `flex items-center border-b-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'border-accent text-fg'
                  : 'border-transparent text-muted hover:text-fg'
              }`
            }
          >
            {n.label}
          </NavLink>
        ))}
      </nav>

      {showSearch && (
        <div className="ml-auto flex w-full max-w-md items-center">
          <SearchBar />
        </div>
      )}
    </header>
  )
}
