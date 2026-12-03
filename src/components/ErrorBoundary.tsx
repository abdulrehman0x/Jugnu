import React from 'react';
import { formatSafeUserError } from '../lib/firebase';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: formatSafeUserError(
        error,
        'An unexpected error occurred. Please reload to continue.'
      ),
    };
  }

  override componentDidCatch(): void {
    // Error details are sanitized in getDerivedStateFromError so no PII or internal paths leak to the UI or console
  }

  override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#FEF3C7]">
          <div className="tactile-card rounded-3xl max-w-lg w-full p-6 bg-[#FFFBEB] space-y-4 text-center">
            <h1 className="text-xl font-black text-[#1C1917]">
              Koi masla aa gaya ae — Something went wrong
            </h1>
            <p className="text-sm text-[#57534E] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="tactile-btn rounded-xl bg-[#EA580C] text-white px-5 py-2.5 text-sm font-extrabold"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
