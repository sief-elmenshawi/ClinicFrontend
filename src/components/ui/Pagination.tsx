import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from './button'

interface PaginationProps {
  pageNumber: number
  totalPages: number
  hasPreviousPage: boolean
  hasNextPage: boolean
  onPageChange: (page: number) => void
}

export function Pagination({
  pageNumber,
  totalPages,
  hasPreviousPage,
  hasNextPage,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-line-soft bg-surface px-4 py-3">
      <Button
        size="sm"
        variant="outline"
        disabled={!hasPreviousPage}
        onClick={() => onPageChange(pageNumber - 1)}
        icon={<ChevronRight className="h-4 w-4" />}
      >
        السابق
      </Button>
      <span className="text-xs font-black text-ink-soft">
        صفحة {pageNumber} من {totalPages}
      </span>
      <Button
        size="sm"
        variant="outline"
        disabled={!hasNextPage}
        onClick={() => onPageChange(pageNumber + 1)}
      >
        التالي
        <ChevronLeft className="h-4 w-4" />
      </Button>
    </div>
  )
}
