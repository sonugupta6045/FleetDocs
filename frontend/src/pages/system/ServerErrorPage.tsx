import { Component, type ReactNode } from 'react';
import { RefreshCw, ServerCrash } from 'lucide-react';

interface ServerErrorPageProps {
  onRetry?: () => void;
}

export function ServerErrorPage({ onRetry }: ServerErrorPageProps) {
  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-[8px] border border-slate-200 p-8 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-red-50 text-[#B91C1C] flex items-center justify-center mx-auto">
          <ServerCrash className="w-8 h-8" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <span className="inline-block px-2.5 py-0.5 rounded bg-red-50 text-xs font-bold text-[#B91C1C]">
            ERROR 500
          </span>
          <h1 className="text-2xl font-bold text-slate-900">Internal Server Error (500)</h1>
          <p className="text-base text-slate-600">
            We&apos;re experiencing a temporary server hiccup. Your compliance records are safe. Please
            try again.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRetry}
          className="min-h-[44px] px-5 rounded-[8px] bg-[#1F4E79] text-white font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#184066]"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Try again</span>
        </button>
      </div>
    </div>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <ServerErrorPage
          onRetry={() => {
            this.setState({ hasError: false });
            window.location.reload();
          }}
        />
      );
    }
    return this.props.children;
  }
}
