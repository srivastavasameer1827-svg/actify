import { lazy, Suspense } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/auth/ProtectedRoute'
import AdminLayout from './components/layout/AdminLayout'
import LoadingScreen from './components/ui/LoadingScreen'

const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const AdminsPage = lazy(() => import('./pages/AdminsPage'))
const AnnouncementsPage = lazy(() => import('./pages/AnnouncementsPage'))
const CoursesPage = lazy(() => import('./pages/CoursesPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const EnrollmentsPage = lazy(() => import('./pages/EnrollmentsPage'))
const PlaylistsPage = lazy(() => import('./pages/PlaylistsPage'))
const PurchasesPage = lazy(() => import('./pages/PurchasesPage'))
const StudentsPage = lazy(() => import('./pages/StudentsPage'))
const TeachersPage = lazy(() => import('./pages/TeachersPage'))
const TopicsPage = lazy(() => import('./pages/TopicsPage'))
const VideosPage = lazy(() => import('./pages/VideosPage'))

function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-slate-100">
      <p className="text-2xl font-semibold">Page not found</p>
      <Link to="/" className="text-sm text-sky-400 hover:underline">
        Back to dashboard
      </Link>
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute allow={['admin', 'super_admin']} />}>
          <Route element={<AdminLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/teachers" element={<TeachersPage />} />
            <Route path="/topics" element={<TopicsPage />} />
            <Route path="/playlists" element={<PlaylistsPage />} />
            <Route path="/videos" element={<VideosPage />} />
            <Route path="/students" element={<StudentsPage />} />
            <Route path="/purchases" element={<PurchasesPage />} />
            <Route path="/enrollments" element={<EnrollmentsPage />} />
            <Route path="/announcements" element={<AnnouncementsPage />} />
            <Route path="/admins" element={<AdminsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}
