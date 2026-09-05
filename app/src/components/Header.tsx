import { NavLink, Link } from 'react-router-dom'
import Logo from './Logo'
import SearchBar from './SearchBar'

const nav = [
  { to: '/dashboard', label: 'Viewer' },
  { to: '/pipeline', label: 'Pipeline' },
  { to: '/search', label: 'Search' },
  { to: '/settings', label: 'Settings' },
]

export default function Header({ showSearch = true }: { showSearch?: boolean }) {
  return (
    <header className="z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-surface px-3 sm:px-4">
      <Link to="/dashboard" className="shrink-0">
        <Logo />
      </Link>

      <nav className="ml-2 hidden items-center gap-1 md:flex">
        {nav.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            className={({ isActive }) =>
              `rounded-sm px-2.5 py-1.5 text-sm font-medium transition-colors ${
                isActive ? 'bg-surface-2 text-fg' : 'text-muted hover:text-fg'
              }`
            }
          >
            {n.label}
          </NavLink>
        ))}
      </nav>

      {showSearch && (
        <div className="mx-auto w-full max-w-xl">
          <SearchBar />
        </div>
      )}
    </header>
  )
}
