import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('PulseVault ErrorBoundary caught:', error, info);
  }

  handleRecover = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // Ignore cleanup errors
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#090B0E] px-6 text-center text-white">
        <div className="glass-card max-w-md rounded-3xl p-6">
          <h1 className="font-display text-lg font-bold text-white">Recovering PulseVault</h1>
          <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
            The browser cached an older app version or encountered a temporary storage hiccup. Your
            saved wallet data stays safe on this device.
          </p>
          <p className="mt-2 rounded-xl bg-white/5 px-3 py-2 text-[11px] text-rose-300">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => void this.handleRecover()}
            className="teal-cta mt-4 w-full cursor-pointer rounded-full py-2.5 text-sm font-bold"
          >
            Refresh & Recover App
          </button>
        </div>
      </div>
    );
  }
}
