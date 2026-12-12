import { useState } from 'react'
import CourseCard from '../../components/courses/CourseCard'
import EmptyState from '../../components/ui/EmptyState'
import Input from '../../components/ui/Input'
import LoadingScreen from '../../components/ui/LoadingScreen'
import { useAsync } from '../../hooks/useAsync'
import { listCourses } from '../../services/courses'

const LEVELS = ['Beginner', 'Intermediate', 'Advanced']

export default function CoursesPage() {
  const [search, setSearch] = useState('')
  const [level, setLevel] = useState('')
  const [sort, setSort] = useState('newest')

  const { data: courses, loading, error } = useAsync(
    () => listCourses({ search, level, sort }),
    [search, level, sort],
  )

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="text-3xl font-bold">All courses</h1>
      <p className="mt-2 text-slate-400">Find the right course for where you are in your acting journey.</p>

      <div className="mt-8 grid gap-4 rounded-xl border border-slate-800 bg-slate-900 p-5 sm:grid-cols-[1fr_auto_auto]">
        <Input
          id="course-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by title or summary…"
          label="Search"
        />
        <div className="space-y-1.5">
          <label htmlFor="course-level" className="block text-sm font-medium text-slate-300">
            Level
          </label>
          <select
            id="course-level"
            value={level}
            onChange={(event) => setLevel(event.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          >
            <option value="">All levels</option>
            {LEVELS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="course-sort" className="block text-sm font-medium text-slate-300">
            Sort
          </label>
          <select
            id="course-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
        </div>
      </div>

      {loading && <LoadingScreen label="Loading courses…" />}
      {error && <p className="mt-8 text-sm text-red-400">{error.message}</p>}

      {!loading && !error && (
        <div className="mt-8">
          {courses?.length ? (
            <>
              <p className="mb-4 text-sm text-slate-500">{courses.length} courses found</p>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {courses.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            </>
          ) : (
            <EmptyState
              title="No courses match your filters"
              description="Try a different search term or clear the level filter."
            />
          )}
        </div>
      )}
    </div>
  )
}
