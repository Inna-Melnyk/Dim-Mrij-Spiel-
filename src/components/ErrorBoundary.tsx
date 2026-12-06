import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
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
      message: error?.message || 'Невідома помилка застосунку',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, info.componentStack);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="w-screen h-screen bg-[#0e1514] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#13211f] border border-white/15 p-6 space-y-4 shadow-2xl">
            <h1 className="text-lg font-bold text-white">Виникла помилка у грі «Дім Мрій»</h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              Не хвилюйтесь — ваш прогрес захищено. Спробуйте перезавантажити сторінку, щоб продовжити гру.
            </p>
            <div className="text-[11px] font-mono text-rose-300 bg-black/30 rounded-xl p-3 max-h-28 overflow-auto break-all">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white cursor-pointer"
            >
              Перезавантажити гру
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
