import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Button from '../ui/Button'

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/courses', label: 'Courses' },
  { to: '/announcements', label: 'Announcements' },
]

const memberLinks = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/my-courses', label: 'My Courses' },
  { to: '/profile', label: 'Profile' },
]

function navClass({ isActive }) {
  return isActive ? 'text-sky-400' : 'text-slate-300 hover:text-white'
}

export default function StudentLayout() {
  const { isAuthenticated, profile, signOut } = useAuth()

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <Link to="/" className="text-lg font-semibold tracking-tight">
            Acting Platform
          </Link>

          <div className="flex flex-wrap items-center gap-5 text-sm">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={navClass}>
                {link.label}
              </NavLink>
            ))}
            {isAuthenticated &&
              memberLinks.map((link) => (
                <NavLink key={link.to} to={link.to} className={navClass}>
                  {link.label}
                </NavLink>
              ))}
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <Link to="/purchases" className="text-slate-300 hover:text-white">
                  Purchases
                </Link>
                <Button variant="secondary" onClick={() => signOut()}>
                  Sign out
                </Button>
              </div>
            ) : (
              <>
                <Link to="/login" className="text-slate-300 hover:text-white">
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  className="rounded-lg bg-sky-500 px-3 py-1.5 font-medium text-white hover:bg-sky-400"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-800 px-6 py-8 text-center text-sm text-slate-600">
        Acting Platform · Learn from working professionals
        {profile?.full_name ? ` · Signed in as ${profile.full_name}` : ''}
      </footer>
    </div>
  )
}
