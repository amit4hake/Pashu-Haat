import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Application Error:', error, errorInfo);
  }

  private formatFriendlyMessage(raw: string): string {
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed?.error) {
        return `${parsed.error}${parsed.path ? ` (${parsed.operationType} on ${parsed.path})` : ''}`;
      }
    } catch {
      // Not JSON
    }
    return raw;
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F6F2] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-stone-200 rounded-xl p-8 text-stone-900">
            <p className="text-xs font-medium text-amber-800 mb-2">Application Notice</p>
            <h1 className="font-display text-2xl font-semibold text-stone-900 mb-3">
              Something interrupted this action
            </h1>
            <p className="text-sm text-stone-600 mb-6 break-words">
              {this.formatFriendlyMessage(this.state.errorMessage)}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.reload();
              }}
              className="w-full py-2.5 px-4 bg-[#14261C] text-white text-sm font-medium rounded-lg hover:bg-[#1B4332] transition-colors cursor-pointer"
            >
              Reload Marketplace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
