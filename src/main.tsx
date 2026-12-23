import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Prevent ResizeObserver loop notifications by batching and deferring observer callbacks to the next animation frame
if (typeof window !== 'undefined') {
  if (typeof window.ResizeObserver !== 'undefined') {
    const NativeResizeObserver = window.ResizeObserver;
    window.ResizeObserver = class SafeResizeObserver extends NativeResizeObserver {
      private _rafId = 0;
      private _disconnected = false;
      private _pending = new Map<Element, ResizeObserverEntry>();

      constructor(callback: ResizeObserverCallback) {
        let selfRef: SafeResizeObserver | null = null;
        super((entries, observer) => {
          if (this._disconnected) return;
          for (const entry of entries) {
            this._pending.set(entry.target, entry);
          }
          if (!this._rafId) {
            this._rafId = window.requestAnimationFrame(() => {
              this._rafId = 0;
              if (this._disconnected || this._pending.size === 0) {
                this._pending.clear();
                return;
              }
              const batch = Array.from(this._pending.values());
              this._pending.clear();
              callback(batch, selfRef ?? observer);
            });
          }
        });
        selfRef = this;
      }

      observe(target: Element, options?: ResizeObserverOptions) {
        this._disconnected = false;
        super.observe(target, options);
      }

      unobserve(target: Element) {
        this._pending.delete(target);
        super.unobserve(target);
      }

      disconnect() {
        this._disconnected = true;
        this._pending.clear();
        if (this._rafId) {
          window.cancelAnimationFrame(this._rafId);
          this._rafId = 0;
        }
        super.disconnect();
      }
    };
  }

  window.addEventListener(
    'error',
    (event) => {
      if (
        typeof event.message === 'string' &&
        (event.message.includes('ResizeObserver loop completed with undelivered notifications') ||
          event.message.includes('ResizeObserver loop limit exceeded'))
      ) {
        event.stopImmediatePropagation();
        event.preventDefault();
      }
    },
    true
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#EEF3F2] p-6">
          <div className="max-w-md rounded-[22px] border border-[#171B1E]/10 bg-white p-6 shadow-lg">
            <h1 className="font-display text-[18px] font-medium text-[#171B1E]">
              Unable to render workspace
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-[#52525B]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 inline-flex h-9 items-center rounded-full bg-[#0F766E] px-4 text-[12.5px] font-medium text-white hover:bg-[#0B5E57] cursor-pointer"
            >
              Reload workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
