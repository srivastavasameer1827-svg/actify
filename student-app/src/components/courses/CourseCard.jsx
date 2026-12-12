import { Link } from 'react-router-dom'
import Badge from '../ui/Badge'
import { formatDuration, formatPrice } from '../../utils/format'

export default function CourseCard({ course }) {
  return (
    <Link
      to={`/courses/${course.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-900 transition-colors hover:border-slate-600"
    >
      <div className="aspect-video w-full overflow-hidden bg-slate-800">
        {course.thumbnail_url ? (
          <img
            src={course.thumbnail_url}
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            No thumbnail yet
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          {course.level && <Badge tone="info">{course.level}</Badge>}
          {course.duration_minutes > 0 && (
            <span className="text-xs text-slate-500">{formatDuration(course.duration_minutes)}</span>
          )}
        </div>

        <h3 className="mt-3 text-lg font-semibold leading-snug group-hover:text-sky-300">
          {course.title}
        </h3>
        {course.summary && (
          <p className="mt-2 line-clamp-2 text-sm text-slate-400">{course.summary}</p>
        )}

        <div className="mt-auto flex items-center justify-between pt-5">
          <span className="text-sm text-slate-400">
            {course.teachers?.full_name || 'Instructor TBA'}
          </span>
          <span className="font-semibold text-slate-100">
            {course.price_cents === 0
              ? 'Free'
              : formatPrice(course.price_cents, course.currency)}
          </span>
        </div>
      </div>
    </Link>
  )
}
