import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FlaskConical,
  Lock,
  Play,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { LAB_MAP, WORLDS } from '../data/curriculum';
import { STAGE_MAP, STAGES } from '../data/stages';
import { WorldMap3DScene } from '../three/scenes/WorldMap3DScene';
import { MascotCompanion } from './MascotCompanion';
import { audioEngine } from '../engines/audioEngine';

export const WorldMapView: React.FC = () => {
  const {
    profile,
    isStageUnlocked,
    openStage,
    openLab,
    openQuiz,
    passThreshold,
    graphicsSettings,
    a11ySettings,
  } = useApp();

  const [selectedWorldId, setSelectedWorldId] = useState<'world1' | 'world2' | 'world3'>(() => {
    try {
      const saved = sessionStorage.getItem('ai_adventure_selected_world');
      if (saved === 'world1' || saved === 'world2' || saved === 'world3') return saved;
    } catch {}
    return profile.grade === 'p4' ? 'world1' : profile.grade === 'p5' ? 'world2' : 'world3';
  });

  const activeWorld = WORLDS.find((w) => w.id === selectedWorldId) ?? WORLDS[0];
  const worldStages = STAGES.filter((s) => s.worldId === activeWorld.id);

  const [selectedStageId, setSelectedStageId] = useState<number>(activeWorld.stageRange[0]);

  useEffect(() => {
    // Keep selected stage within current world
    const [start, end] = activeWorld.stageRange;
    if (selectedStageId < start || selectedStageId > end) {
      // Pick first unlocked unpassed stage, or start
      const nextTodo = worldStages.find((s) => isStageUnlocked(s.id) && !profile.stages[s.id]?.quizPassed);
      setSelectedStageId(nextTodo?.id ?? start);
    }
    audioEngine.setSceneTheme(activeWorld.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedWorldId]);

  const selectedStage = STAGE_MAP[selectedStageId] ?? worldStages[0];
  const selectedRec = profile.stages[selectedStage.id];
  const selectedUnlocked = isStageUnlocked(selectedStage.id);
  const linkedLab = LAB_MAP[selectedStage.labId];

  const worldPassedCount = worldStages.filter((s) => profile.stages[s.id]?.quizPassed).length;
  const preScore = profile.preTestScores[activeWorld.grade];
  const postScore = profile.postTestScores[activeWorld.grade];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 pb-12">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 pt-5 space-y-5">
        {/* World Switcher Header */}
        <div className="bg-white rounded-3xl border-2 border-sky-100 p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Compass className="w-6 h-6 text-sky-500" />
              แผนที่ผจญภัยเกาะลอยฟ้า 3 มิติ
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              คลิกแท่นด่านบนเกาะลอยฟ้าหรือเลือกจากรายชื่อด่านด้านล่าง · เกณฑ์ผ่านด่านเพื่อปลดล็อกด่านถัดไป: {passThreshold}%
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {WORLDS.map((w, idx) => {
              const isAct = w.id === activeWorld.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    audioEngine.playSfx('click');
                    setSelectedWorldId(w.id);
                    try {
                      sessionStorage.setItem('ai_adventure_selected_world', w.id);
                    } catch {}
                  }}
                  className={`px-4 py-2.5 rounded-2xl text-sm font-bold transition-all cursor-pointer border-2 ${
                    isAct
                      ? 'text-white shadow-md border-transparent'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300'
                  }`}
                  style={isAct ? { backgroundColor: w.accentHex } : undefined}
                >
                  โลกที่ {idx + 1}: {w.gradeLabel} ({w.thaiName})
                </button>
              );
            })}
          </div>
        </div>

        {/* Main 3D Map + Stage Inspector Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: 3D Floating Islands Map */}
          <div className="lg:col-span-8 bg-white rounded-3xl border-2 border-sky-100 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-display font-bold text-slate-900">{activeWorld.thaiName}</span>
                <span className="text-xs text-slate-500 ml-2">
                  ({activeWorld.englishName} · ผ่านแล้ว {worldPassedCount}/12 ด่าน)
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold text-slate-600">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> ผ่านแล้ว
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-500 inline-block" /> พร้อมเล่น
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-400 inline-block" /> ล็อกอยู่
                </span>
              </div>
            </div>

            <div className="w-full h-[380px] sm:h-[440px]">
              <WorldMap3DScene
                world={activeWorld}
                stagesProgress={profile.stages}
                isStageUnlocked={isStageUnlocked}
                selectedStageId={selectedStage.id}
                graphics={graphicsSettings}
                reduceMotion={a11ySettings.reduceMotion}
                onSelectStage={(id) => {
                  audioEngine.playSfx('click');
                  setSelectedStageId(id);
                }}
              />
            </div>

            {/* Accessible 12-Stage Strip (Color + Icon + Text — never color-only) */}
            <div className="p-4 border-t border-slate-100 bg-slate-50">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {worldStages.map((st) => {
                  const rec = profile.stages[st.id];
                  const unlocked = isStageUnlocked(st.id);
                  const passed = Boolean(rec?.quizPassed);
                  const isSel = st.id === selectedStage.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        setSelectedStageId(st.id);
                      }}
                      className={`p-2.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        isSel
                          ? 'border-sky-500 bg-sky-50 shadow-sm'
                          : passed
                            ? 'border-emerald-200 bg-emerald-50/60 hover:border-emerald-400'
                            : unlocked
                              ? 'border-slate-200 bg-white hover:border-sky-300'
                              : 'border-slate-200 bg-slate-100/80 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold font-mono-tabular">ด่าน {st.id}</span>
                        {passed ? (
                          <span className="flex items-center gap-0.5 text-[11px] font-bold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {rec.stars}★
                          </span>
                        ) : unlocked ? (
                          <span className="text-[11px] font-bold text-sky-600">พร้อม</span>
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </div>
                      <div className="text-xs font-bold text-slate-800 truncate mt-1">{st.title}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Selected Stage Detail Card & Assessments */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-3xl border-2 border-sky-200 p-5 shadow-sm space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-sky-600">
                    ด่านที่ {selectedStage.id} · {activeWorld.gradeLabel} ·{' '}
                    {selectedStage.isCoreIPST ? 'เชื่อมโยงแกนกลาง สสวท.' : 'เสริมทักษะ AI Literacy'}
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900 mt-1">{selectedStage.title}</h2>
                  <p className="text-xs text-slate-500">{selectedStage.englishSubtitle}</p>
                </div>
                <div className="flex items-center gap-0.5 shrink-0" aria-label={`ได้ ${selectedRec?.stars ?? 0} จาก 3 ดาว`}>
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-5 h-5 ${
                        (selectedRec?.stars ?? 0) >= n
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-200 fill-slate-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <MascotCompanion mascotId={selectedStage.mascotId} message={selectedStage.storyIntro} compact />

              <div className="bg-slate-50 rounded-2xl p-3.5 space-y-2 text-sm">
                <div>
                  <span className="text-xs font-bold text-slate-500 uppercase">ภารกิจประจำด่าน</span>
                  <p className="text-slate-800 font-medium mt-0.5">{selectedStage.missionGoal}</p>
                </div>
                <div className="pt-1 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-600 flex items-center gap-1.5">
                    <FlaskConical className="w-4 h-4 text-sky-500" />
                    ห้องทดลอง: <strong>{linkedLab?.thaiName}</strong>
                  </span>
                </div>
                {selectedRec && (
                  <div className="pt-1 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                    <span>คะแนนดีที่สุด: <strong className="font-mono-tabular text-sky-700">{selectedRec.bestScore}%</strong></span>
                    <span>ขั้นที่ทำแล้ว: <strong className="font-mono-tabular">{selectedRec.completedSteps.length}/9</strong></span>
                  </div>
                )}
              </div>

              {selectedUnlocked ? (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => openStage(selectedStage.id)}
                    className="btn-soft-3d w-full py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    {selectedRec?.quizPassed ? 'เข้าทบทวนด่านนี้อีกครั้ง' : 'เริ่มเดินทาง 9 ขั้นตอน'}
                  </button>
                  {linkedLab && (
                    <button
                      type="button"
                      onClick={() => openLab(linkedLab.id)}
                      className="w-full py-2.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <FlaskConical className="w-4 h-4" />
                      ฝึกทดลองอิสระใน {linkedLab.thaiName}
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 text-sm text-amber-900 flex items-start gap-2.5">
                  <Lock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong>ด่านนี้ยังล็อกอยู่</strong>
                    <p className="text-xs text-amber-800 mt-0.5">
                      ผ่านด่านที่ {selectedStage.id - 1} ด้วยคะแนนอย่างน้อย {passThreshold}% เพื่อปลดล็อกด่านนี้และรับ AI Energy Crystal!
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Grade Assessments Panel (Pre-test / Post-test / Comprehensive) */}
            <div className="bg-white rounded-3xl border-2 border-indigo-100 p-5 shadow-sm space-y-3">
              <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-indigo-500" />
                แบบทดสอบวัดความก้าวหน้า ({activeWorld.gradeLabel})
              </h3>

              <div className="space-y-2">
                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <div>
                    <div className="text-sm font-bold text-slate-800">แบบทดสอบก่อนเรียน (Pre-test)</div>
                    <div className="text-xs text-slate-500">
                      20 ข้อ · คะแนนเดิม: {preScore !== undefined ? `${preScore}%` : 'ยังไม่ได้ทำ'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openQuiz('pre_test', activeWorld.grade)}
                    className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
                  >
                    ทำแบบทดสอบ
                  </button>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <div>
                    <div className="text-sm font-bold text-slate-800">แบบทดสอบหลังเรียน (Post-test)</div>
                    <div className="text-xs text-slate-500">
                      20 ข้อ (เกณฑ์เกียรติบัตร ≥80%) · สูงสุด: {postScore !== undefined ? `${postScore}%` : 'ยังไม่ได้ทำ'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openQuiz('post_test', activeWorld.grade)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    ทำแบบทดสอบ
                  </button>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-violet-50 border border-violet-200">
                  <div>
                    <div className="text-sm font-bold text-violet-900 flex items-center gap-1">
                      <Trophy className="w-4 h-4 text-violet-600" />
                      แบบทดสอบประมวลความรู้ ป.4–ป.6
                    </div>
                    <div className="text-xs text-violet-700">
                      30 ข้อ (AI Grand Master) · สูงสุด:{' '}
                      {profile.comprehensiveScore !== null ? `${profile.comprehensiveScore}%` : 'ยังไม่ได้ทำ'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openQuiz('comprehensive', activeWorld.grade)}
                    className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold cursor-pointer"
                  >
                    เข้าสอบ
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                ทำซ้ำได้ไม่จำกัดเพื่อฝึกฝน ดาวที่เคยได้แล้วจะไม่ถูกลดลง
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
