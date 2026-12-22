import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected system error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error("Quantum's Elite Fleet ErrorBoundary:", error, info);
  }

  public render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-[#040711] p-6 text-slate-100">
          <div className="qf-surface-strong max-w-md rounded-2xl border border-rose-500/45 p-6 text-center">
            <AlertTriangle className="mx-auto h-10 w-10 text-rose-400" />
            <h1 className="mt-3 font-display text-lg font-extrabold uppercase tracking-wider text-white">
              Tactical Systems Interrupted
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              A temporary command error occurred. Your local commander progress is safe. Reload to resume operations.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="qf-btn mt-5 inline-flex items-center gap-2 rounded-xl border border-cyan-400/70 bg-cyan-500/20 px-5 py-2.5 font-display text-xs font-extrabold uppercase tracking-wider text-cyan-100"
            >
              <RotateCcw className="h-4 w-4" />
              Reboot Command Deck
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
