import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Compass,
  FlaskConical,
  GraduationCap,
  HelpCircle,
  Home,
  LogIn,
  LogOut,
  Maximize2,
  Minimize2,
  Puzzle,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  UserCircle2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { AppView } from '../types/app';
import { audioEngine } from '../engines/audioEngine';

export const TopBar: React.FC = () => {
  const {
    view,
    setView,
    profile,
    firebaseUser,
    isAdminUser,
    loginWithGoogle,
    logout,
    audioSettings,
    updateAudioSettings,
    setShowSettingsModal,
    setSettingsTab,
    setShowOnboarding,
  } = useApp();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fullscreen may be restricted in iframe
    }
  };

  const handleToggleMute = () => {
    audioEngine.unlock();
    updateAudioSettings({ muted: !audioSettings.muted });
  };

  const handleLogin = async () => {
    setAuthBusy(true);
    try {
      await loginWithGoogle();
    } catch {
      // Popup closed or cancelled by user
    } finally {
      setAuthBusy(false);
    }
  };

  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode }> = [
    { id: 'landing', label: 'หน้าแรก', icon: <Home className="w-4 h-4 shrink-0" /> },
    { id: 'world_map', label: 'แผนที่ด่าน', icon: <Compass className="w-4 h-4 shrink-0" /> },
    { id: 'lab_hub', label: 'ห้องทดลอง AI', icon: <FlaskConical className="w-4 h-4 shrink-0" /> },
    { id: 'project_studio', label: 'โครงงาน', icon: <Puzzle className="w-4 h-4 shrink-0" /> },
    { id: 'student_dashboard', label: 'ความก้าวหน้า', icon: <UserCircle2 className="w-4 h-4 shrink-0" /> },
    { id: 'certificates', label: 'เกียรติบัตร', icon: <Award className="w-4 h-4 shrink-0" /> },
    { id: 'teacher_dashboard', label: 'สำหรับคุณครู', icon: <GraduationCap className="w-4 h-4 shrink-0" /> },
  ];

  const isNavActive = (id: AppView) => {
    if (id === 'world_map' && (view === 'world_map' || view === 'stage_journey' || view === 'quiz')) return true;
    if (id === 'lab_hub' && (view === 'lab_hub' || view === 'virtual_lab' || view === 'passport')) return true;
    if (id === 'student_dashboard' && (view === 'student_dashboard' || view === 'notebook')) return true;
    return view === id;
  };

  const gradeBadge = profile.grade === 'p4' ? 'ป.4' : profile.grade === 'p5' ? 'ป.5' : 'ป.6';

  return (
    <header className="no-print sticky top-0 z-40 w-full bg-white border-b-2 border-sky-100 shadow-sm">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-2">
        {/* Left: Brand Wordmark */}
        <button
          type="button"
          onClick={() => setView('landing')}
          className="flex items-center gap-2.5 shrink-0 whitespace-nowrap group focus:outline-none"
          aria-label="กลับสู่หน้าแรก AI Adventure 3D"
        >
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-md border-2 border-white">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="text-left hidden sm:block">
            <div className="font-display text-base font-bold tracking-tight text-slate-900 leading-none">
              AI ADVENTURE <span className="text-sky-600">3D</span>
            </div>
            <div className="text-[11px] font-medium text-slate-500 leading-tight mt-0.5">
              ห้องปฏิบัติการ AI เสมือนจริง
            </div>
          </div>
        </button>

        {/* Center: Primary Navigation */}
        <nav className="hidden lg:flex items-center gap-1 overflow-x-auto" aria-label="เมนูหลัก">
          {navItems.map((item) => {
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`px-3 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-sky-50 hover:text-sky-700'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
          {isAdminUser && (
            <button
              type="button"
              onClick={() => setView('admin_dashboard')}
              className={`px-3 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                view === 'admin_dashboard'
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'text-violet-700 hover:bg-violet-50'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>ผู้ดูแล</span>
            </button>
          )}
        </nav>

        {/* Right: Stats + Controls + Account */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Compact Star & Crystal Readout */}
          <button
            type="button"
            onClick={() => setView('student_dashboard')}
            className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="ดูความก้าวหน้าและสถิติของฉัน"
          >
            <span className="flex items-center gap-1 text-xs font-bold text-amber-600 font-mono-tabular">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
              {profile.stars}/108
            </span>
            <span className="text-slate-300">·</span>
            <span className="flex items-center gap-1 text-xs font-bold text-sky-600 font-mono-tabular">
              <Sparkles className="w-3.5 h-3.5 text-sky-500" />
              {profile.crystals}/36
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-xs font-semibold text-slate-700">{gradeBadge}</span>
          </button>

          {/* Notebook quick icon on smaller widths */}
          <button
            type="button"
            onClick={() => setView('notebook')}
            className="p-2 rounded-xl text-slate-600 hover:bg-sky-50 hover:text-sky-700 transition-colors shrink-0 cursor-pointer"
            title="สมุดบันทึกการทดลอง"
            aria-label="สมุดบันทึกการทดลอง"
          >
            <BookOpen className="w-4 h-4" />
          </button>

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={handleToggleMute}
            className={`p-2 rounded-xl transition-colors shrink-0 cursor-pointer ${
              audioSettings.muted
                ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                : 'text-slate-600 hover:bg-sky-50 hover:text-sky-700'
            }`}
            title={audioSettings.muted ? 'เปิดเสียง' : 'ปิดเสียงทั้งหมด'}
            aria-label={audioSettings.muted ? 'เปิดเสียง' : 'ปิดเสียงทั้งหมด'}
          >
            {audioSettings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* Help */}
          <button
            type="button"
            onClick={() => {
              setSettingsTab('help');
              setShowSettingsModal(true);
            }}
            className="p-2 rounded-xl text-slate-600 hover:bg-sky-50 hover:text-sky-700 transition-colors shrink-0 cursor-pointer hidden sm:inline-flex"
            title="วิธีเล่นและคู่มือ"
            aria-label="วิธีเล่นและคู่มือ"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* Settings */}
          <button
            type="button"
            onClick={() => {
              setSettingsTab('audio');
              setShowSettingsModal(true);
            }}
            className="p-2 rounded-xl text-slate-600 hover:bg-sky-50 hover:text-sky-700 transition-colors shrink-0 cursor-pointer"
            title="ตั้งค่าระบบ เสียง และกราฟิก"
            aria-label="ตั้งค่าระบบ"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Fullscreen */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-2 rounded-xl text-slate-600 hover:bg-sky-50 hover:text-sky-700 transition-colors shrink-0 cursor-pointer hidden xl:inline-flex"
            title="สลับเต็มจอ"
            aria-label="สลับเต็มจอ"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Account / Guest Control */}
          {firebaseUser ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowOnboarding(true)}
                className="px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
                title="แก้ไขโปรไฟล์นักสำรวจ"
              >
                {profile.nickname.slice(0, 14)}
              </button>
              <button
                type="button"
                onClick={() => logout()}
                className="p-2 rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors shrink-0 cursor-pointer"
                title="ออกจากระบบ"
                aria-label="ออกจากระบบ"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleLogin}
              disabled={authBusy}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
              title="เข้าสู่ระบบด้วย Google เพื่อซิงก์ข้อมูลบนคลาวด์"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{authBusy ? 'กำลังเข้า...' : 'เข้าสู่ระบบ'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile / Tablet Compact Scrollable Navigation Bar */}
      <div className="lg:hidden border-t border-slate-100 px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto bg-slate-50">
        {navItems.map((item) => {
          const active = isNavActive(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'bg-sky-500 text-white' : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
        {isAdminUser && (
          <button
            type="button"
            onClick={() => setView('admin_dashboard')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
              view === 'admin_dashboard' ? 'bg-violet-600 text-white' : 'bg-white text-violet-700 border border-violet-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>ผู้ดูแล</span>
          </button>
        )}
      </div>
    </header>
  );
};
