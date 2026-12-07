import { Component, type ErrorInfo, type ReactNode } from 'react'
import { RotateCcw, TriangleAlert } from 'lucide-react'
import { tr } from '../../stores/language'
import { Button } from './button'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI error:', error, info.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="card-surface w-full max-w-md rounded-3xl p-8 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-50 text-danger-500 dark:bg-danger-500/10">
            <TriangleAlert className="h-7 w-7" />
          </span>
          <h1 className="text-xl font-black text-ink">{tr('حدث خطأ غير متوقع', 'An unexpected error occurred')}</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            {tr('جرّب تحديث الصفحة. إذا استمرت المشكلة، تواصل مع الدعم الفني.', 'Try refreshing the page. If the problem persists, contact support.')}
          </p>
          <Button className="mt-6" onClick={() => window.location.reload()} icon={<RotateCcw className="h-4 w-4" />}>
            {tr('إعادة تحميل الصفحة', 'Reload Page')}
          </Button>
        </div>
      </div>
    )
  }
}
