import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('App ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-sky-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl border-2 border-amber-300 max-w-lg w-full p-6 text-center space-y-4 shadow-lg">
            <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
            <h1 className="font-display text-xl font-bold text-slate-900">
              หุ่นยนต์กำลังปรับปรุงหน้าจอสักครู่!
            </h1>
            <p className="text-sm text-slate-600">
              เกิดข้อผิดพลาดในการแสดงผล ข้อมูลการเรียนรู้ของหนูยังคงบันทึกไว้ปลอดภัย กดปุ่มด้านล่างเพื่อโหลดหน้าใหม่ได้เลย
            </p>
            <div className="text-xs text-slate-400 bg-slate-50 rounded-xl p-2.5 break-all font-mono-tabular">
              {this.state.errorMessage.slice(0, 240)}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-soft-3d px-5 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-display text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
