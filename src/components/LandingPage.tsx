import React from 'react';
import {
  Award,
  BookOpen,
  Compass,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  HelpCircle,
  Play,
  Puzzle,
  Settings,
  Sparkles,
  Stamp,
  Star,
  Trophy,
  Volume2,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { LandingCityScene } from '../three/scenes/LandingCityScene';
import { MascotCompanion } from './MascotCompanion';
import { WORLDS } from '../data/curriculum';
import { audioEngine } from '../engines/audioEngine';

export const LandingPage: React.FC = () => {
  const {
    profile,
    setView,
    openStage,
    setShowOnboarding,
    setShowSettingsModal,
    setSettingsTab,
    graphicsSettings,
    a11ySettings,
    mascotSpeech,
    sayAsMascot,
    certificates,
  } = useApp();

  const completedStagesCount = Object.values(profile.stages).filter((s) => s.quizPassed).length;
  const stampedLabsCount = Object.keys(profile.labStamps).length;
  const crystalPercent = Math.round((profile.crystals / 36) * 100);

  const handleStartAdventure = () => {
    audioEngine.unlock();
    audioEngine.playSfx('portal');
    if (!profile.onboarded) {
      setShowOnboarding(true);
    } else {
      setView('world_map');
    }
  };

  const handleContinueLearning = () => {
    audioEngine.unlock();
    audioEngine.playSfx('click');
    openStage(profile.lastStageId || 1);
  };

  const handleSelectWorldFrom3D = (worldIdx: 0 | 1 | 2) => {
    audioEngine.unlock();
    audioEngine.playSfx('portal');
    const grade = worldIdx === 0 ? 'p4' : worldIdx === 1 ? 'p5' : 'p6';
    const world = WORLDS[worldIdx];
    sayAsMascot(world.mascotId, `ยินดีต้อนรับสู่ ${world.thaiName} (${world.gradeLabel}) มาผจญภัยกันเลย!`, 'happy');
    setView('world_map');
    // Keep grade hint in localStorage so WorldMapView opens on that world cleanly
    try {
      sessionStorage.setItem('ai_adventure_selected_world', world.id);
      sessionStorage.setItem('ai_adventure_selected_grade', grade);
    } catch {}
  };

  const quickActions = [
    {
      label: 'เริ่มผจญภัย',
      sub: 'เลือกโลก 3 มิติ',
      icon: <Play className="w-5 h-5 fill-current" />,
      bg: 'bg-amber-400 hover:bg-amber-500 text-slate-950',
      onClick: handleStartAdventure,
    },
    {
      label: 'เรียนต่อ',
      sub: `ด่านที่ ${profile.lastStageId || 1}`,
      icon: <Gamepad2 className="w-5 h-5" />,
      bg: 'bg-violet-500 hover:bg-violet-600 text-white',
      onClick: handleContinueLearning,
    },
    {
      label: 'ห้องทดลอง AI',
      sub: `${stampedLabsCount}/15 ห้อง`,
      icon: <FlaskConical className="w-5 h-5" />,
      bg: 'bg-sky-500 hover:bg-sky-600 text-white',
      onClick: () => {
        audioEngine.unlock();
        setView('lab_hub');
      },
    },
    {
      label: 'สร้างโครงงาน',
      sub: 'AI Project Studio',
      icon: <Puzzle className="w-5 h-5" />,
      bg: 'bg-emerald-500 hover:bg-emerald-600 text-white',
      onClick: () => setView('project_studio'),
    },
    {
      label: 'สมุดบันทึก',
      sub: 'Lab Notebook',
      icon: <BookOpen className="w-5 h-5" />,
      bg: 'bg-blue-500 hover:bg-blue-600 text-white',
      onClick: () => setView('notebook'),
    },
    {
      label: 'พาสปอร์ตแล็บ',
      sub: 'สะสมตราประทับ',
      icon: <Stamp className="w-5 h-5" />,
      bg: 'bg-teal-500 hover:bg-teal-600 text-white',
      onClick: () => setView('passport'),
    },
    {
      label: 'เหรียญตรา',
      sub: `${profile.badges.length}/15 เหรียญ`,
      icon: <Trophy className="w-5 h-5" />,
      bg: 'bg-orange-500 hover:bg-orange-600 text-white',
      onClick: () => setView('student_dashboard'),
    },
    {
      label: 'เกียรติบัตร',
      sub: `${certificates.length}/4 ใบ`,
      icon: <Award className="w-5 h-5" />,
      bg: 'bg-pink-500 hover:bg-pink-600 text-white',
      onClick: () => setView('certificates'),
    },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-sky-100 via-sky-50 to-white pb-12">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 pt-4 space-y-6">
        {/* 16:9 Interactive 3D Floating City Hero Stage */}
        <section className="relative rounded-3xl overflow-hidden border-4 border-white shadow-xl bg-sky-200">
          <div className="relative w-full aspect-[16/9] min-h-[380px] max-h-[640px]">
            <LandingCityScene
              crystalsCollected={profile.crystals}
              graphics={graphicsSettings}
              reduceMotion={a11ySettings.reduceMotion}
              onSelectWorld={handleSelectWorldFrom3D}
            />

            {/* Top Center Title Lockup (Solid light translucent surface, no backdrop-blur over WebGL) */}
            <div className="pointer-events-none absolute top-3 sm:top-5 inset-x-0 flex flex-col items-center text-center px-4">
              <div className="pointer-events-auto inline-flex flex-col items-center bg-white/95 border-2 border-sky-200 rounded-3xl px-5 py-2.5 shadow-lg">
                <h1 className="font-display text-xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">
                  <span className="text-sky-600">AI ADVENTURE</span> &amp;{' '}
                  <span className="text-indigo-600">VIRTUAL LAB 3D</span>
                </h1>
                <p className="text-xs sm:text-sm md:text-base font-bold text-amber-700 mt-0.5">
                  ผจญภัยโลกปัญญาประดิษฐ์และห้องปฏิบัติการเสมือนจริง (ป.4–ป.6)
                </p>
                <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5 hidden sm:block">
                  ออกสำรวจโลก AI ทดลองเหมือนนักวิทยาศาสตร์ และสร้างนวัตกรรมด้วยตัวเอง
                </p>
              </div>
            </div>

            {/* Top-Right Compact Energy Crystal Restoration HUD */}
            <div className="hidden md:block absolute top-5 right-5 w-64 bg-white/95 border-2 border-indigo-200 rounded-2xl p-3.5 shadow-lg">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold text-indigo-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-sky-500" />
                  ภารกิจฟื้นฟูเมือง AI
                </span>
                <span className="text-xs font-bold font-mono-tabular text-indigo-700">
                  {profile.crystals} / 36
                </span>
              </div>
              <div className="w-full h-2.5 bg-indigo-100 rounded-full overflow-hidden mt-2">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 via-indigo-500 to-violet-500 transition-all duration-500"
                  style={{ width: `${Math.max(4, crystalPercent)}%` }}
                />
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11px] text-slate-700">
                <div className="bg-slate-50 rounded-lg px-2 py-1 flex items-center justify-between">
                  <span>ด่านที่ผ่าน</span>
                  <strong className="font-mono-tabular text-sky-700">{completedStagesCount}/36</strong>
                </div>
                <div className="bg-slate-50 rounded-lg px-2 py-1 flex items-center justify-between">
                  <span>ห้องแล็บ</span>
                  <strong className="font-mono-tabular text-emerald-700">{stampedLabsCount}/15</strong>
                </div>
                <div className="bg-slate-50 rounded-lg px-2 py-1 flex items-center justify-between">
                  <span>ดาวสะสม</span>
                  <strong className="font-mono-tabular text-amber-600">{profile.stars}/108</strong>
                </div>
                <div className="bg-slate-50 rounded-lg px-2 py-1 flex items-center justify-between">
                  <span>เกียรติบัตร</span>
                  <strong className="font-mono-tabular text-violet-700">{certificates.length}/4</strong>
                </div>
              </div>
            </div>

            {/* Bottom-Left Mascot Greeting Overlay */}
            <div className="absolute bottom-3 left-3 right-3 md:right-auto md:max-w-md flex flex-col gap-2">
              <MascotCompanion
                mascotId={mascotSpeech?.mascotId ?? 'aibot'}
                message={
                  mascotSpeech?.text ??
                  'สวัสดีนักสำรวจตัวน้อย คลิกเกาะลอยฟ้า 3 มิติ หรือกดปุ่มเริ่มผจญภัยด้านล่างเพื่อออกเดินทางกันเลย!'
                }
                compact
              />
            </div>

            {/* Bottom-Right Primary CTA & Audio Unlock */}
            <div className="hidden md:flex absolute bottom-4 right-5 items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  audioEngine.unlock();
                  audioEngine.setSceneTheme('landing');
                  sayAsMascot(
                    'aibot',
                    'เปิดเสียงเรียบร้อยแล้ว! ยินดีต้อนรับสู่เมือง AI ลอยฟ้า พร้อมผจญภัยหรือยัง?',
                    'celebrating',
                  );
                }}
                className="btn-soft-3d px-3.5 py-2.5 rounded-2xl bg-white text-sky-700 border-2 border-sky-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                เปิดเสียงบรรยาย
              </button>
              <button
                type="button"
                onClick={handleStartAdventure}
                className="btn-soft-3d px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-display text-base font-extrabold flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                {profile.onboarded ? 'เข้าสู่แผนที่ผจญภัย 3 มิติ' : 'เริ่มผจญภัยทันที'}
              </button>
            </div>
          </div>
        </section>

        {/* Bottom Soft-3D Quick Action Dock */}
        <section aria-label="เมนูลัดเข้าถึงด่วน">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            {quickActions.map((act) => (
              <button
                key={act.label}
                type="button"
                onClick={act.onClick}
                className={`btn-soft-3d rounded-2xl p-3 flex flex-col items-center justify-center text-center gap-1 cursor-pointer ${act.bg}`}
              >
                <div className="p-2 rounded-xl bg-white/20">{act.icon}</div>
                <div className="font-display text-sm font-bold leading-tight">{act.label}</div>
                <div className="text-[11px] opacity-90 leading-none">{act.sub}</div>
              </button>
            ))}
          </div>
        </section>

        {/* 3 Floating Worlds Selector Cards */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
                <Compass className="w-6 h-6 text-sky-500" />
                เลือกโลกแห่งการเรียนรู้ตามระดับชั้น (3 โลก · 36 ด่าน)
              </h2>
              <p className="text-sm text-slate-600">
                เชื่อมโยงแนวทางวิทยาการคำนวณระดับประถมศึกษา (สสวท.) และทักษะรู้เท่าทันปัญญาประดิษฐ์ (AI Literacy)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setView('teacher_dashboard')}
                className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-indigo-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <GraduationCap className="w-4 h-4" />
                สำหรับคุณครู
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsTab('help');
                  setShowSettingsModal(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-sky-300 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <HelpCircle className="w-4 h-4" />
                วิธีเล่น
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsTab('audio');
                  setShowSettingsModal(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-sky-300 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Settings className="w-4 h-4" />
                ตั้งค่า
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {WORLDS.map((world, idx) => {
              const [start, end] = world.stageRange;
              let passed = 0;
              let worldStars = 0;
              for (let s = start; s <= end; s++) {
                const rec = profile.stages[s];
                if (rec?.quizPassed) passed += 1;
                worldStars += rec?.stars ?? 0;
              }
              return (
                <div
                  key={world.id}
                  className="bg-white rounded-3xl border-2 border-slate-100 hover:border-sky-300 shadow-sm hover:shadow-md transition-all p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-xs font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-lg text-white"
                        style={{ backgroundColor: world.accentHex }}
                      >
                        โลกที่ {idx + 1} · {world.gradeLabel}
                      </span>
                      <span className="text-xs font-bold text-amber-600 flex items-center gap-1 font-mono-tabular">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        {worldStars}/36 ดาว
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900 mt-3">{world.thaiName}</h3>
                    <p className="text-xs font-semibold text-slate-500">{world.englishName}</p>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">{world.description}</p>
                    <div className="mt-3 text-xs text-slate-500">
                      จุดเด่น: {world.landmarks.join(' · ')}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                      <span>ความคืบหน้าด่าน {start}–{end}</span>
                      <span className="font-mono-tabular">{passed}/12 ด่าน</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.round((passed / 12) * 100)}%`,
                          backgroundColor: world.accentHex,
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectWorldFrom3D(idx as 0 | 1 | 2)}
                      className="btn-soft-3d w-full py-2.5 rounded-xl text-white font-display font-bold text-sm cursor-pointer"
                      style={{ backgroundColor: world.accentHex }}
                    >
                      สำรวจ {world.thaiName}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Preview Banner showing the illustrated reference world vision */}
        <section className="bg-white rounded-3xl border-2 border-sky-100 p-4 sm:p-5 flex flex-col md:flex-row items-center gap-5 shadow-sm">
          <img
            src="/assets/aistudio/____________________AI_3D_8230b94f.png"
            alt="ภาพแนวคิดศูนย์บัญชาการผจญภัย AI 3D"
            className="w-full md:w-72 aspect-video object-cover rounded-2xl border-2 border-sky-200 shrink-0"
          />
          <div className="space-y-2 text-center md:text-left">
            <h3 className="font-display text-lg font-bold text-slate-900">
              เรียนรู้ AI อย่างเป็นวิทยาศาสตร์ — ทดลองจริง บันทึกจริง ไม่ต้องเดาสุ่ม
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              ทุกด่านเดินตามเส้นทาง 9 ขั้นตอน (เรื่องราว → ภารกิจ → เรียนรู้ → ตั้งสมมติฐาน → ทดลอง 3 มิติ → แก้ปัญหา → บันทึกผล → ทดสอบ → รับรางวัล) พร้อมห้องปฏิบัติการเสมือนจริง 15 ห้อง ที่ใช้แบบจำลองฟาร์มอัจฉริยะ ระบบ Machine Learning จริงในเบราว์เซอร์ และการเขียนโปรแกรมแบบบล็อกภาษาไทย
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1 text-xs font-semibold text-slate-500">
              <span>โหมดผู้เยี่ยมชมเล่นได้ทันที</span>
              <span>·</span>
              <span>ไม่บังคับกรอกข้อมูลส่วนตัว</span>
              <span>·</span>
              <span>รองรับโหมด 2 มิติเมื่ออุปกรณ์ไม่รองรับ 3D</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
