import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ data, onPage }) {
  const last = Math.ceil(data.total / data.per_page)
  if (last <= 1) return null

  return (
    <nav aria-label="Pages" className="pagination">
      <button className="button button--quiet" type="button" onClick={() => onPage(data.page - 1)} disabled={data.page <= 1}>
        <ChevronLeft size={17} aria-hidden="true" /> Previous
      </button>
      <span>Page {data.page} of {last}</span>
      <button className="button button--quiet" type="button" onClick={() => onPage(data.page + 1)} disabled={data.page >= last}>
        Next <ChevronRight size={17} aria-hidden="true" />
      </button>
    </nav>
  )
}
