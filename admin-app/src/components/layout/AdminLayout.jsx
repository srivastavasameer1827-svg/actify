import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Button from '../ui/Button'

const sections = [
  { label: 'Overview', links: [{ to: '/', label: 'Dashboard', end: true }] },
  {
    label: 'Content',
    links: [
      { to: '/courses', label: 'Courses' },
      { to: '/teachers', label: 'Teachers' },
      { to: '/topics', label: 'Topics' },
      { to: '/playlists', label: 'Playlists' },
      { to: '/videos', label: 'Videos' },
    ],
  },
  {
    label: 'People & payments',
    links: [
      { to: '/students', label: 'Students' },
      { to: '/purchases', label: 'Purchases' },
      { to: '/enrollments', label: 'Enrollments' },
    ],
  },
  { label: 'Communication', links: [{ to: '/announcements', label: 'Announcements' }] },
  { label: 'Access control', links: [{ to: '/admins', label: 'Admins & roles', superOnly: true }] },
]

function navClass({ isActive }) {
  return `block rounded-lg px-3 py-2 text-sm ${
    isActive ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
  }`
}

export default function AdminLayout() {
  const { user, role, signOut } = useAuth()

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 lg:flex">
      <aside className="border-b border-slate-800 lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="px-6 py-5">
          <p className="text-base font-semibold tracking-tight">Acting Platform</p>
          <p className="mt-1 text-xs text-slate-500">Admin console</p>
        </div>
        <nav className="space-y-6 px-3 pb-6">
          {sections.map((section) => {
            const visible = section.links.filter((link) => !link.superOnly || role === 'super_admin')
            if (!visible.length) return null
            return (
              <div key={section.label}>
                <p className="px-3 pb-2 text-xs font-medium uppercase tracking-wider text-slate-600">
                  {section.label}
                </p>
                <div className="space-y-1">
                  {visible.map((link) => (
                    <NavLink key={link.to} to={link.to} end={link.end} className={navClass}>
                      {link.label}
                    </NavLink>
                  ))}
                </div>
              </div>
            )
          })}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-slate-800 px-6 py-4">
          <span className="text-sm text-slate-500">Administration</span>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-400">{user?.email}</span>
            <Button variant="secondary" onClick={() => signOut()}>
              Sign out
            </Button>
          </div>
        </header>
        <main className="flex-1 px-6 py-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
