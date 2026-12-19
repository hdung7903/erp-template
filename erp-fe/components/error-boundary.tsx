'use client';

import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { tr } from '@/lib/i18n/runtime';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-4">
          <div className="max-w-md w-full bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-8 text-center space-y-6">
            <div className="flex justify-center">
              <div className="h-16 w-16 rounded-full bg-rose-100 dark:bg-rose-950/30 flex items-center justify-center">
                <AlertTriangle className="h-8 w-8 text-rose-600 dark:text-rose-500" />
              </div>
            </div>
            
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                {tr('common.somethingWentWrong')}
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {tr('common.theApplicationEncounteredAn')}
              </p>
            </div>

            {this.state.error && (
              <div className="bg-zinc-100 dark:bg-zinc-950 rounded-lg p-4 text-left">
                <p className="text-xs font-mono text-zinc-700 dark:text-zinc-300 break-all">
                  {this.state.error.message}
                </p>
              </div>
            )}

            <div className="flex gap-3 justify-center">
              <Button
                onClick={() => window.location.reload()}
                className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                {tr('common.reloadPage')}
              </Button>
              <Button
                // Hard navigation on purpose: leaves the crashed React tree behind
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                onClick={() => window.location.href = '/'}
                variant="outline"
                className="rounded-xl border-zinc-300 dark:border-zinc-700"
              >
                {tr('common.goToHome')}
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Hook version for functional components
export function useErrorHandler() {
  const [error, setError] = React.useState<Error | null>(null);

  React.useEffect(() => {
    if (error) {
      throw error;
    }
  }, [error]);

  return setError;
}
