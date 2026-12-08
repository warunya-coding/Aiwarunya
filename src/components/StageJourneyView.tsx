import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FlaskConical,
  HelpCircle,
  Lightbulb,
  Save,
  Sparkles,
  Star,
  Target,
  Trophy,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { STAGE_MAP } from '../data/stages';
import { LAB_MAP } from '../data/curriculum';
import { MascotCompanion } from './MascotCompanion';
import { VirtualLabWorkspace } from './VirtualLabWorkspace';
import { QuizEngineView } from './QuizEngineView';
import { audioEngine } from '../engines/audioEngine';

const STEP_LABELS = [
  { step: 1, short: 'เรื่องราว', icon: Sparkles },
  { step: 2, short: 'ภารกิจ', icon: Target },
  { step: 3, short: 'เรียนรู้', icon: BookOpen },
  { step: 4, short: 'คาดการณ์', icon: HelpCircle },
  { step: 5, short: 'ทดลอง 3D', icon: FlaskConical },
  { step: 6, short: 'ท้าทาย', icon: Lightbulb },
  { step: 7, short: 'บันทึกผล', icon: Save },
  { step: 8, short: 'ทดสอบ', icon: ClipboardCheck },
  { step: 9, short: 'รับรางวัล', icon: Trophy },
];

export const StageJourneyView: React.FC = () => {
  const {
    activeStageId,
    profile,
    recordStageStep,
    saveNotebookEntry,
    setView,
    openStage,
    isStageUnlocked,
    sayAsMascot,
    passThreshold,
  } = useApp();

  const stage = STAGE_MAP[activeStageId] ?? STAGE_MAP[1];
  const lab = LAB_MAP[stage.labId];
  const rec = profile.stages[stage.id];

  const [step, setStep] = useState<number>(1);
  const [slideIdx, setSlideIdx] = useState(0);
  const [predictionChoice, setPredictionChoice] = useState<string>(rec?.predictionChoice ?? '');
  const [expSummary, setExpSummary] = useState<{ variablesSummary: string; resultSummary: string } | null>(null);
  const [challengePick, setChallengePick] = useState<number | null>(null);
  const [challengeSubmitted, setChallengeSubmitted] = useState(false);

  // Step 7 Notebook fields
  const [recordObs, setRecordObs] = useState('');
  const [recordConclusion, setRecordConclusion] = useState('');
  const [recordSaved, setRecordSaved] = useState(false);

  // Step 9 Reflection
  const [reflectionText, setReflectionText] = useState(rec?.reflectionNote ?? '');
  const [reflectionSaved, setReflectionSaved] = useState(false);

  // Reset local state when switching to a different stage
  useEffect(() => {
    setStep(1);
    setSlideIdx(0);
    setPredictionChoice(profile.stages[stage.id]?.predictionChoice ?? '');
    setExpSummary(null);
    setChallengePick(null);
    setChallengeSubmitted(false);
    setRecordObs('');
    setRecordConclusion('');
    setRecordSaved(false);
    setReflectionText(profile.stages[stage.id]?.reflectionNote ?? '');
    setReflectionSaved(false);
    recordStageStep(stage.id, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage.id]);

  const goToStep = (nextStep: number) => {
    audioEngine.playSfx('click');
    setStep(nextStep);
    recordStageStep(stage.id, nextStep);
  };

  const handleSaveRecord = () => {
    saveNotebookEntry({
      labId: stage.labId,
      stageId: stage.id,
      title: `บันทึกด่านที่ ${stage.id}: ${stage.title}`,
      hypothesis: predictionChoice || stage.predictionQuestion,
      variablesSummary: expSummary?.variablesSummary || lab?.variables.independent || 'ทดลองตามภารกิจประจำด่าน',
      resultSummary: expSummary?.resultSummary || 'บันทึกผลจากการทดลองเสมือนจริงเรียบร้อย',
      observations: recordObs.trim() || 'สังเกตผลลัพธ์จากการทดลองในห้องปฏิบัติการ 3 มิติ',
      conclusion: recordConclusion.trim() || stage.lessonSlides[stage.lessonSlides.length - 1]?.keyTakeaway || 'สรุปผลการเรียนรู้ประจำด่าน',
    });
    recordStageStep(stage.id, 7, { recordCompleted: true });
    audioEngine.playSfx('stamp');
    setRecordSaved(true);
  };

  const handleSaveReflection = () => {
    recordStageStep(stage.id, 9, { reflectionNote: reflectionText.trim() });
    audioEngine.playSfx('celebration');
    setReflectionSaved(true);
    sayAsMascot(
      stage.mascotId,
      `เก่งมากเลย! บันทึกการสะท้อนคิดของด่านที่ ${stage.id} เรียบร้อยแล้ว พร้อมเดินทางสู่ด่านถัดไปได้เลย`,
      'celebrating',
    );
  };

  const completedSteps = new Set(rec?.completedSteps ?? [1]);
  const nextStageId = stage.id < 36 ? stage.id + 1 : null;
  const canOpenNext = nextStageId !== null && isStageUnlocked(nextStageId);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 pb-12">
      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 pt-5 space-y-5">
        {/* Top Stage Banner & 9-Step Stepper */}
        <div className="bg-white rounded-3xl border-2 border-sky-100 p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setView('world_map')}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                title="กลับสู่แผนที่ผจญภัย"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <div className="text-xs font-bold text-sky-600">
                  ด่านที่ {stage.id} / 36 · {stage.grade === 'p4' ? 'ป.4' : stage.grade === 'p5' ? 'ป.5' : 'ป.6'} ·{' '}
                  {stage.curriculumTopic}
                </div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900">{stage.title}</h1>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`w-5 h-5 ${
                      (rec?.stars ?? 0) >= n ? 'fill-amber-400 text-amber-500' : 'text-slate-200 fill-slate-100'
                    }`}
                  />
                ))}
              </div>
              {rec?.quizPassed && (
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  ผ่านด่านแล้ว ({rec.bestScore}%)
                </span>
              )}
            </div>
          </div>

          {/* 9-Step Journey Stepper */}
          <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5">
            {STEP_LABELS.map((item) => {
              const Icon = item.icon;
              const isCur = step === item.step;
              const isDone = completedSteps.has(item.step);
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => goToStep(item.step)}
                  className={`p-2 rounded-2xl border-2 text-center transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                    isCur
                      ? 'bg-sky-500 text-white border-sky-600 shadow-sm'
                      : isDone
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:border-emerald-400'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-sky-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[11px] font-bold leading-none">
                    {item.step}. {item.short}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step Content Area */}
        <div className="bg-white rounded-3xl border-2 border-sky-100 p-5 sm:p-6 shadow-sm">
          {/* STEP 1: STORY */}
          {step === 1 && (
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="text-xs font-bold text-sky-600 uppercase">STEP 1 · เรื่องราวเปิดด่าน (STORY INTRO)</div>
              <h2 className="font-display text-2xl font-bold text-slate-900">{stage.title}</h2>
              <MascotCompanion mascotId={stage.mascotId} message={stage.storyIntro} />
              <div className="bg-sky-50 rounded-2xl p-4 border border-sky-200 text-sm text-slate-700 leading-relaxed">
                <strong>ห้องปฏิบัติการที่จะได้ใช้งานในด่านนี้:</strong> {lab?.thaiName} ({lab?.englishName}) —{' '}
                {lab?.description}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className="btn-soft-3d px-6 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-display font-bold flex items-center gap-2 cursor-pointer"
                >
                  รับทราบภารกิจ (ขั้นที่ 2)
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: MISSION */}
          {step === 2 && (
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="text-xs font-bold text-sky-600 uppercase">STEP 2 · เป้าหมายภารกิจ (MISSION BRIEFING)</div>
              <h2 className="font-display text-2xl font-bold text-slate-900">ภารกิจของนักสำรวจ AI</h2>
              <div className="p-5 rounded-2xl bg-amber-50 border-2 border-amber-200 text-base font-bold text-amber-950">
                {stage.missionGoal}
              </div>
              <div className="space-y-2">
                <div className="text-sm font-bold text-slate-800">จุดประสงค์การเรียนรู้ในด่านนี้:</div>
                <ul className="space-y-2">
                  {stage.learningObjectives.map((obj, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700"
                    >
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="px-4 py-2.5 rounded-2xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer"
                >
                  ย้อนกลับ
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="btn-soft-3d px-6 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-display font-bold flex items-center gap-2 cursor-pointer"
                >
                  เริ่มเรียนรู้บทเรียน (ขั้นที่ 3)
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: INTERACTIVE LESSON SLIDES */}
          {step === 3 && (
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-sky-600 uppercase">
                  STEP 3 · บทเรียนโต้ตอบ ({slideIdx + 1} / {stage.lessonSlides.length})
                </div>
                <div className="flex items-center gap-1.5">
                  {stage.lessonSlides.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSlideIdx(i)}
                      className={`h-2.5 rounded-full transition-all cursor-pointer ${
                        i === slideIdx ? 'w-8 bg-sky-500' : 'w-2.5 bg-slate-200'
                      }`}
                      aria-label={`สไลด์ที่ ${i + 1}`}
                    />
                  ))}
                </div>
              </div>

              {(() => {
                const slide = stage.lessonSlides[slideIdx] ?? stage.lessonSlides[0];
                return (
                  <div className="rounded-3xl bg-gradient-to-br from-sky-50 to-indigo-50 border-2 border-sky-200 p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold px-3 py-1 rounded-xl bg-white text-sky-700 border border-sky-200">
                        {slide.visualBadge}
                      </span>
                      {slide.englishTerm && (
                        <span className="text-xs font-bold text-indigo-700 font-mono-tabular">
                          {slide.englishTerm}
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-2xl font-bold text-slate-900">{slide.title}</h2>
                    <p className="text-base text-slate-700 leading-relaxed">{slide.body}</p>
                    <div className="bg-white rounded-2xl p-4 border-l-4 border-emerald-500 text-sm text-emerald-900">
                      <strong>หัวใจสำคัญที่ควรจำ:</strong> {slide.keyTakeaway}
                    </div>
                  </div>
                );
              })()}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => (slideIdx > 0 ? setSlideIdx(slideIdx - 1) : goToStep(2))}
                  className="px-4 py-2.5 rounded-2xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer"
                >
                  {slideIdx > 0 ? 'สไลด์ก่อนหน้า' : 'กลับไปขั้นที่ 2'}
                </button>
                {slideIdx < stage.lessonSlides.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      setSlideIdx(slideIdx + 1);
                    }}
                    className="btn-soft-3d px-6 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-display font-bold flex items-center gap-2 cursor-pointer"
                  >
                    สไลด์ถัดไป
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      recordStageStep(stage.id, 3, { lessonCompleted: true });
                      goToStep(4);
                    }}
                    className="btn-soft-3d px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-display font-bold flex items-center gap-2 cursor-pointer"
                  >
                    ไปตั้งสมมติฐาน (ขั้นที่ 4)
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: PREDICT / HYPOTHESIS */}
          {step === 4 && (
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="text-xs font-bold text-sky-600 uppercase">
                STEP 4 · ตั้งสมมติฐานก่อนทดลอง (PREDICT)
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900">{stage.predictionQuestion}</h2>
              <p className="text-sm text-slate-600">
                เลือกคำตอบที่หนูคาดการณ์ว่าจะเกิดขึ้น ไม่มีถูกผิดในขั้นนี้ — จากนั้นเราจะไปพิสูจน์ในห้องปฏิบัติการ 3 มิติกัน!
              </p>
              <div className="space-y-2.5">
                {stage.predictionOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      setPredictionChoice(opt);
                      recordStageStep(stage.id, 4, { predictionChoice: opt });
                    }}
                    className={`w-full text-left p-4 rounded-2xl border-2 text-sm font-semibold transition-all cursor-pointer ${
                      predictionChoice === opt
                        ? 'border-sky-500 bg-sky-50 text-sky-950 shadow-sm'
                        : 'border-slate-200 hover:border-sky-300 text-slate-800'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="px-4 py-2.5 rounded-2xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer"
                >
                  ย้อนกลับ
                </button>
                <button
                  type="button"
                  disabled={!predictionChoice}
                  onClick={() => goToStep(5)}
                  className="btn-soft-3d px-6 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-display font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  เข้าสู่ห้องทดลอง 3 มิติ (ขั้นที่ 5)
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: 3D VIRTUAL LAB EXPERIMENT */}
          {step === 5 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-sky-50 border border-sky-200 rounded-2xl p-3.5">
                <div className="text-sm text-sky-950">
                  <strong>ภารกิจทดลองขั้นที่ 5:</strong> {stage.experimentTask}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    recordStageStep(stage.id, 5, {
                      experimentCompleted: true,
                      experimentAttempts: (rec?.experimentAttempts ?? 0) + 1,
                    });
                    goToStep(6);
                  }}
                  className="btn-soft-3d px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  ทดลองเสร็จแล้ว → ขั้นที่ 6
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <VirtualLabWorkspace
                labId={stage.labId}
                embeddedStageId={stage.id}
                onExperimentCompleted={(summary) => {
                  setExpSummary(summary);
                  recordStageStep(stage.id, 5, {
                    experimentCompleted: true,
                    experimentAttempts: (rec?.experimentAttempts ?? 0) + 1,
                  });
                }}
              />
            </div>
          )}

          {/* STEP 6: INTERACTIVE CHALLENGE */}
          {step === 6 && (
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="text-xs font-bold text-sky-600 uppercase">
                STEP 6 · แก้ภารกิจท้าทาย (APPLIED CHALLENGE)
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900">{stage.challengePrompt}</h2>
              <div className="space-y-2.5">
                {stage.challengeOptions.map((opt, idx) => {
                  const isPicked = challengePick === idx;
                  const isCorrect = idx === stage.challengeCorrectIndex;
                  let style = 'border-slate-200 bg-white hover:border-sky-300 text-slate-800';
                  if (challengeSubmitted) {
                    if (isCorrect) style = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                    else if (isPicked) style = 'border-amber-400 bg-amber-50 text-amber-950';
                  } else if (isPicked) {
                    style = 'border-sky-500 bg-sky-50 text-sky-950';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={challengeSubmitted}
                      onClick={() => {
                        audioEngine.playSfx('click');
                        setChallengePick(idx);
                      }}
                      className={`w-full text-left p-4 rounded-2xl border-2 text-sm font-semibold transition-all cursor-pointer ${style}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {challengeSubmitted && (
                <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-sm text-indigo-950">
                  <strong>
                    {challengePick === stage.challengeCorrectIndex
                      ? 'ถูกต้องเลย! ยอดเยี่ยมมาก'
                      : 'ไม่เป็นไรนะ มาดูเหตุผลกันเลย:'}
                  </strong>{' '}
                  {stage.challengeExplanation}
                </div>
              )}

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(5)}
                  className="px-4 py-2.5 rounded-2xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer"
                >
                  กลับไปทดลองอีกครั้ง
                </button>
                {!challengeSubmitted ? (
                  <button
                    type="button"
                    disabled={challengePick === null}
                    onClick={() => {
                      setChallengeSubmitted(true);
                      if (challengePick === stage.challengeCorrectIndex) audioEngine.playSfx('correct');
                      else audioEngine.playSfx('wrong');
                      recordStageStep(stage.id, 6, { challengeCompleted: true });
                    }}
                    className="btn-soft-3d px-6 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-display font-bold cursor-pointer disabled:opacity-50"
                  >
                    ตรวจคำตอบภารกิจ
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => goToStep(7)}
                    className="btn-soft-3d px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-display font-bold flex items-center gap-2 cursor-pointer"
                  >
                    ไปบันทึกผลการทดลอง (ขั้นที่ 7)
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STEP 7: RECORD IN DIGITAL LAB NOTEBOOK */}
          {step === 7 && (
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="text-xs font-bold text-sky-600 uppercase">
                STEP 7 · บันทึกผลการทดลองลงสมุดดิจิทัล (RECORD)
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900">{stage.recordPrompt}</h2>

              <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200 text-xs text-amber-950 space-y-1">
                <div>
                  <strong>สมมติฐานที่หนูเลือกไว้:</strong> {predictionChoice || 'ยังไม่ได้เลือก'}
                </div>
                {expSummary && (
                  <div>
                    <strong>ผลจากห้องทดลอง 3 มิติ:</strong> {expSummary.resultSummary}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1">
                    สิ่งที่หนูสังเกตเห็นจากการทดลอง
                  </label>
                  <textarea
                    rows={3}
                    value={recordObs}
                    onChange={(e) => setRecordObs(e.target.value)}
                    placeholder="พิมพ์สิ่งที่สังเกตเห็นในห้องทดลอง..."
                    className="w-full px-3.5 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-sky-400 focus:outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1">
                    ข้อสรุปผลการทดลอง (ตรงกับสมมติฐานหรือไม่ เพราะเหตุใด?)
                  </label>
                  <textarea
                    rows={3}
                    value={recordConclusion}
                    onChange={(e) => setRecordConclusion(e.target.value)}
                    placeholder="สรุปสิ่งที่ได้เรียนรู้จากด่านนี้..."
                    className="w-full px-3.5 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-sky-400 focus:outline-none text-sm"
                  />
                </div>
              </div>

              {recordSaved && (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5" />
                  บันทึกลงสมุดบันทึกการทดลองดิจิทัลเรียบร้อยแล้ว!
                </div>
              )}

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(6)}
                  className="px-4 py-2.5 rounded-2xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer"
                >
                  ย้อนกลับ
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveRecord}
                    className="btn-soft-3d px-5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-display text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    บันทึกลงสมุดทดลอง
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!recordSaved) handleSaveRecord();
                      goToStep(8);
                    }}
                    className="btn-soft-3d px-6 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-display text-sm font-bold flex items-center gap-2 cursor-pointer"
                  >
                    ทำแบบทดสอบท้ายด่าน (ขั้นที่ 8)
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 8: 10-QUESTION STAGE QUIZ */}
          {step === 8 && (
            <div className="space-y-4">
              <QuizEngineView
                mode="stage_quiz"
                grade={stage.grade}
                stageId={stage.id}
                mascotId={stage.mascotId}
                embedded
                onFinishEmbedded={(res) => {
                  if (res.passed) {
                    sayAsMascot(
                      stage.mascotId,
                      `ไชโย! ผ่านด่านที่ ${stage.id} ด้วยคะแนน ${res.scorePercent}% กดไปขั้นที่ 9 เพื่อรับรางวัลและสะท้อนคิดกันเลย!`,
                      'celebrating',
                    );
                  }
                }}
              />

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(7)}
                  className="px-4 py-2.5 rounded-2xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer"
                >
                  กลับไปดูบันทึกผล
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(9)}
                  className="btn-soft-3d px-6 py-2.5 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-display text-sm font-bold flex items-center gap-2 cursor-pointer"
                >
                  ไปหน้ารับรางวัลและสะท้อนคิด (ขั้นที่ 9)
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 9: REWARD & REFLECTION */}
          {step === 9 && (
            <div className="max-w-3xl mx-auto space-y-5 text-center">
              <div className="text-xs font-bold text-violet-600 uppercase">
                STEP 9 · รับรางวัลและสะท้อนผลการเรียนรู้ (REWARD &amp; REFLECTION)
              </div>

              <div className="rounded-3xl bg-gradient-to-br from-amber-50 via-white to-sky-50 border-2 border-amber-200 p-6 space-y-3">
                <Trophy className="w-14 h-14 text-amber-500 mx-auto" />
                <h2 className="font-display text-2xl font-extrabold text-slate-900">
                  {rec?.quizPassed
                    ? `ยินดีด้วย! หนูพิชิตด่านที่ ${stage.id} สำเร็จแล้ว`
                    : `ใกล้สำเร็จแล้ว! ผ่านแบบทดสอบขั้นที่ 8 อย่างน้อย ${passThreshold}% เพื่อปลดล็อกด่านถัดไป`}
                </h2>

                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-9 h-9 ${
                        (rec?.stars ?? 0) >= n ? 'fill-amber-400 text-amber-500' : 'text-slate-200 fill-slate-100'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 text-sm font-bold">
                  <span className="px-3.5 py-1.5 rounded-xl bg-sky-100 text-sky-800">
                    คะแนนสูงสุด: {rec?.bestScore ?? 0}%
                  </span>
                  <span className="px-3.5 py-1.5 rounded-xl bg-indigo-100 text-indigo-800">
                    AI Energy Crystals สะสม: {profile.crystals}/36
                  </span>
                </div>
              </div>

              <div className="text-left space-y-2">
                <label className="block text-sm font-bold text-slate-800">
                  คำถามสะท้อนคิด: {stage.reflectionQuestion}
                </label>
                <textarea
                  rows={3}
                  value={reflectionText}
                  onChange={(e) => setReflectionText(e.target.value)}
                  placeholder="เขียนสิ่งที่หนูประทับใจหรืออยากนำไปใช้จริง..."
                  className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-violet-400 focus:outline-none text-sm"
                />
                <div className="flex items-center justify-between">
                  {reflectionSaved ? (
                    <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      บันทึกคำสะท้อนคิดเรียบร้อยแล้ว
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">การสะท้อนคิดช่วยให้เข้าใจลึกซึ้งขึ้น</span>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveReflection}
                    className="px-4 py-2 rounded-xl bg-violet-100 hover:bg-violet-200 text-violet-900 text-xs font-bold cursor-pointer"
                  >
                    บันทึกคำสะท้อนคิด
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setView('world_map')}
                  className="px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Compass className="w-4 h-4" />
                  กลับแผนที่โลก 3 มิติ
                </button>
                {canOpenNext && nextStageId && (
                  <button
                    type="button"
                    onClick={() => openStage(nextStageId)}
                    className="btn-soft-3d px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-display font-bold text-sm flex items-center gap-2 cursor-pointer"
                  >
                    ไปด่านถัดไป (ด่านที่ {nextStageId})
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
