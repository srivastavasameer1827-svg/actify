import { lazy, Suspense } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/auth/ProtectedRoute'
import StudentLayout from './components/layout/StudentLayout'
import LoadingScreen from './components/ui/LoadingScreen'

const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const SignUpPage = lazy(() => import('./pages/auth/SignUpPage'))
const HomePage = lazy(() => import('./pages/courses/HomePage'))
const CoursesPage = lazy(() => import('./pages/courses/CoursesPage'))
const CourseDetailPage = lazy(() => import('./pages/courses/CourseDetailPage'))
const CheckoutPage = lazy(() => import('./pages/courses/CheckoutPage'))
const AnnouncementsPage = lazy(() => import('./pages/dashboard/AnnouncementsPage'))
const DashboardPage = lazy(() => import('./pages/dashboard/DashboardPage'))
const LearnPage = lazy(() => import('./pages/dashboard/LearnPage'))
const MyCoursesPage = lazy(() => import('./pages/dashboard/MyCoursesPage'))
const ProfilePage = lazy(() => import('./pages/dashboard/ProfilePage'))
const PurchaseHistoryPage = lazy(() => import('./pages/dashboard/PurchaseHistoryPage'))

function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-slate-100">
      <p className="text-2xl font-semibold">Page not found</p>
      <Link to="/" className="text-sm text-sky-400 hover:underline">
        Back to home
      </Link>
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignUpPage />} />

        <Route element={<StudentLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/:slug" element={<CourseDetailPage />} />
          <Route path="/checkout/:slug" element={<CheckoutPage />} />
          <Route path="/announcements" element={<AnnouncementsPage />} />

          <Route element={<ProtectedRoute allow={['student', 'admin', 'super_admin']} />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/my-courses" element={<MyCoursesPage />} />
            <Route path="/learn/:slug" element={<LearnPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/purchases" element={<PurchaseHistoryPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
