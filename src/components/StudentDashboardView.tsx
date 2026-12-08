import React from 'react';
import {
  Award,
  BookOpen,
  Compass,
  FlaskConical,
  Puzzle,
  Sparkles,
  Stamp,
  Star,
  Trophy,
  UserCog,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../store/AppContext';
import { BADGES, WORLDS } from '../data/curriculum';

export const StudentDashboardView: React.FC = () => {
  const {
    profile,
    notebooks,
    projects,
    certificates,
    setView,
    openStage,
    setShowOnboarding,
  } = useApp();

  const level = Math.floor(profile.xp / 250) + 1;
  const xpInLevel = profile.xp % 250;
  const passedStages = Object.values(profile.stages).filter((s) => s.quizPassed).length;
  const stampedLabs = Object.keys(profile.labStamps).length;

  const worldChartData = WORLDS.map((w) => {
    const [start, end] = w.stageRange;
    let passed = 0;
    for (let s = start; s <= end; s++) {
      if (profile.stages[s]?.quizPassed) passed += 1;
    }
    return {
      name: w.gradeLabel,
      preTest: profile.preTestScores[w.grade] ?? 0,
      postTest: profile.postTestScores[w.grade] ?? 0,
      stagePercent: Math.round((passed / 12) * 100),
    };
  });

  const avatarEmoji =
    profile.avatarId === 'scientist'
      ? '🔬'
      : profile.avatarId === 'inventor'
        ? '🛠️'
        : profile.avatarId === 'astronaut'
          ? '🚀'
          : '🧭';

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 pb-12">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Spaceship Control Room Profile Hero */}
        <section className="bg-gradient-to-r from-slate-900 via-indigo-950 to-sky-900 rounded-3xl p-6 text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div
              className="w-20 h-20 rounded-3xl flex items-center justify-center text-4xl border-4 border-white/40 shadow-lg shrink-0"
              style={{ backgroundColor: profile.accentColor }}
            >
              {avatarEmoji}
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-sky-300">
                SPACESHIP CONTROL ROOM · LEVEL {level}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold mt-0.5">{profile.nickname}</h1>
              <div className="text-sm text-sky-100 mt-0.5">
                ชั้น {profile.grade === 'p4' ? 'ป.4' : profile.grade === 'p5' ? 'ป.5' : 'ป.6'} · {profile.schoolName}
                {profile.classroomCode ? ` · ห้อง ${profile.classroomCode}` : ''}
              </div>
              <div className="mt-2.5 flex items-center gap-2 max-w-xs">
                <div className="flex-1 h-2.5 bg-white/20 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-500"
                    style={{ width: `${Math.round((xpInLevel / 250) * 100)}%` }}
                  />
                </div>
                <span className="text-xs font-mono-tabular font-bold text-amber-300">
                  {profile.xp} XP
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => openStage(profile.lastStageId || 1)}
              className="btn-soft-3d px-4 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-display text-sm font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              เรียนต่อด่านที่ {profile.lastStageId || 1}
            </button>
            <button
              type="button"
              onClick={() => setShowOnboarding(true)}
              className="px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white text-sm font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <UserCog className="w-4 h-4" />
              แก้ไขตัวละคร
            </button>
          </div>
        </section>

        {/* Key Metric Cards */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <div className="bg-white rounded-3xl border-2 border-amber-100 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>ดาวสะสมทั้งหมด</span>
              <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
            </div>
            <div className="font-display text-3xl font-extrabold text-slate-900 font-mono-tabular mt-1">
              {profile.stars} <span className="text-base text-slate-400">/ 108</span>
            </div>
            <div className="text-xs text-slate-500 mt-1">ผ่านด่านแล้ว {passedStages}/36 ด่าน</div>
          </div>

          <div className="bg-white rounded-3xl border-2 border-sky-100 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>AI Energy Crystals</span>
              <Sparkles className="w-4 h-4 text-sky-500" />
            </div>
            <div className="font-display text-3xl font-extrabold text-sky-700 font-mono-tabular mt-1">
              {profile.crystals} <span className="text-base text-slate-400">/ 36</span>
            </div>
            <div className="text-xs text-slate-500 mt-1">ฟื้นฟูพลังงานเมือง AI {Math.round((profile.crystals / 36) * 100)}%</div>
          </div>

          <div className="bg-white rounded-3xl border-2 border-teal-100 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>ตราประทับห้องทดลอง</span>
              <FlaskConical className="w-4 h-4 text-teal-600" />
            </div>
            <div className="font-display text-3xl font-extrabold text-teal-700 font-mono-tabular mt-1">
              {stampedLabs} <span className="text-base text-slate-400">/ 15</span>
            </div>
            <div className="text-xs text-slate-500 mt-1">สมุดบันทึก {notebooks.length} รายการ</div>
          </div>

          <div className="bg-white rounded-3xl border-2 border-violet-100 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>โครงงาน &amp; เกียรติบัตร</span>
              <Award className="w-4 h-4 text-violet-600" />
            </div>
            <div className="font-display text-3xl font-extrabold text-violet-700 font-mono-tabular mt-1">
              {certificates.length} <span className="text-base text-slate-400">/ 4 ใบ</span>
            </div>
            <div className="text-xs text-slate-500 mt-1">โครงงาน AI {projects.length} ชิ้น</div>
          </div>
        </section>

        {/* Chart + Shortcuts */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white rounded-3xl border-2 border-slate-100 p-5 shadow-sm">
            <h2 className="font-display text-lg font-bold text-slate-900 mb-1">
              กราฟเปรียบเทียบคะแนนก่อนเรียน–หลังเรียน และความคืบหน้าด่าน (%)
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              ติดตามพัฒนาการเรียนรู้ของหนูเองในแต่ละระดับชั้น (ไม่มีกระดานแข่งขันจัดอันดับเพื่อลดความเครียด)
            </p>
            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={worldChartData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#334155' }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="preTest" name="ก่อนเรียน (Pre-test %)" fill="#94A3B8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="postTest" name="หลังเรียน (Post-test %)" fill="#10B981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="stagePercent" name="ผ่านด่านแล้ว (%)" fill="#38BDF8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white rounded-3xl border-2 border-slate-100 p-5 shadow-sm flex flex-col justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">คลังผลงานของฉัน</h2>
              <p className="text-xs text-slate-500 mt-0.5">เข้าดูสมุดบันทึก พาสปอร์ต โครงงาน และเกียรติบัตร</p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setView('notebook')}
                className="w-full p-3 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 flex items-center justify-between text-sm font-bold cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-amber-600" />
                  สมุดบันทึกการทดลอง
                </span>
                <span className="font-mono-tabular text-xs">{notebooks.length} รายการ</span>
              </button>

              <button
                type="button"
                onClick={() => setView('passport')}
                className="w-full p-3 rounded-2xl bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 flex items-center justify-between text-sm font-bold cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Stamp className="w-4 h-4 text-teal-600" />
                  พาสปอร์ตห้องปฏิบัติการ
                </span>
                <span className="font-mono-tabular text-xs">{stampedLabs}/15 ห้อง</span>
              </button>

              <button
                type="button"
                onClick={() => setView('project_studio')}
                className="w-full p-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 flex items-center justify-between text-sm font-bold cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Puzzle className="w-4 h-4 text-emerald-600" />
                  โครงงาน AI Project Studio
                </span>
                <span className="font-mono-tabular text-xs">{projects.length} ชิ้น</span>
              </button>

              <button
                type="button"
                onClick={() => setView('certificates')}
                className="w-full p-3 rounded-2xl bg-violet-50 hover:bg-violet-100 text-violet-900 border border-violet-200 flex items-center justify-between text-sm font-bold cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-violet-600" />
                  หอเกียรติยศและเกียรติบัตร
                </span>
                <span className="font-mono-tabular text-xs">{certificates.length}/4 ใบ</span>
              </button>
            </div>
          </div>
        </section>

        {/* 15 Achievement Badges Gallery */}
        <section className="bg-white rounded-3xl border-2 border-slate-100 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                คลังเหรียญตรานักสำรวจ AI (Achievement Gallery)
              </h2>
              <p className="text-xs text-slate-500">
                สะสมได้แล้ว {profile.badges.length} จาก {BADGES.length} เหรียญตรา
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {BADGES.map((badge) => {
              const unlocked = profile.badges.includes(badge.id);
              return (
                <div
                  key={badge.id}
                  className={`rounded-2xl border-2 p-4 flex items-start gap-3 transition-all ${
                    unlocked ? 'bg-white border-amber-300 shadow-sm' : 'bg-slate-50 border-slate-200 opacity-75'
                  }`}
                >
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-sm"
                    style={{ backgroundColor: unlocked ? badge.color : '#94A3B8' }}
                  >
                    <Trophy className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-display text-sm font-bold text-slate-900 truncate">{badge.thaiName}</h3>
                      {unlocked && (
                        <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                          ได้รับแล้ว
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">{badge.englishName}</div>
                    <p className="text-xs text-slate-600 mt-1">{badge.description}</p>
                    <div className="text-[11px] text-slate-500 mt-1">เงื่อนไข: {badge.criteriaText}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
