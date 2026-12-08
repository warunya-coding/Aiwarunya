import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { GradeLevel, MascotId, QuizMode, QuizQuestion } from '../types/app';
import {
  getComprehensiveQuestions,
  getPostTestQuestions,
  getPreTestQuestions,
  getStageQuestions,
} from '../data/questionBank';
import { useApp } from '../store/AppContext';
import { MascotCompanion } from './MascotCompanion';
import { audioEngine } from '../engines/audioEngine';

interface ShuffledQuestion extends QuizQuestion {
  shuffledOptions: string[];
  mappedCorrectIndex: number;
}

function shuffleQuestionOptions(questions: QuizQuestion[], seedSalt: number): ShuffledQuestion[] {
  return questions.map((q, qIdx) => {
    const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
    // Deterministic-yet-varied Fisher-Yates per attempt
    let seed = (qIdx + 1) * 9301 + seedSalt * 49297 + q.id.length * 233;
    for (let i = indexed.length - 1; i > 0; i--) {
      seed = (seed * 16807) % 2147483647;
      const j = seed % (i + 1);
      [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
    }
    return {
      ...q,
      shuffledOptions: indexed.map((x) => x.text),
      mappedCorrectIndex: indexed.findIndex((x) => x.isCorrect),
    };
  });
}

interface QuizEngineViewProps {
  mode: QuizMode;
  grade: GradeLevel;
  stageId?: number;
  mascotId?: MascotId;
  embedded?: boolean;
  onFinishEmbedded?: (result: { scorePercent: number; passed: boolean; starsEarned: number }) => void;
  onBack?: () => void;
}

export const QuizEngineView: React.FC<QuizEngineViewProps> = ({
  mode,
  grade,
  stageId,
  mascotId = 'aibot',
  embedded = false,
  onFinishEmbedded,
  onBack,
}) => {
  const { passThreshold, completeStageQuiz, completeAssessmentQuiz, setView } = useApp();

  const [attemptNo, setAttemptNo] = useState(1);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showHint, setShowHint] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [resultSummary, setResultSummary] = useState<{
    correctCount: number;
    total: number;
    scorePercent: number;
    passed: boolean;
    starsEarned: number;
    unlockedNext: boolean;
  } | null>(null);

  const questions = useMemo(() => {
    let raw: QuizQuestion[] = [];
    if (mode === 'stage_quiz' && stageId) raw = getStageQuestions(stageId);
    else if (mode === 'pre_test') raw = getPreTestQuestions(grade);
    else if (mode === 'post_test') raw = getPostTestQuestions(grade);
    else raw = getComprehensiveQuestions();
    return shuffleQuestionOptions(raw, attemptNo);
  }, [mode, grade, stageId, attemptNo]);

  const currentQ = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === questions.length && questions.length > 0;

  const titleLabel =
    mode === 'stage_quiz'
      ? `แบบทดสอบท้ายด่านที่ ${stageId} (10 ข้อ · เกณฑ์ผ่าน ${passThreshold}%)`
      : mode === 'pre_test'
        ? `แบบทดสอบก่อนเรียน (Pre-test) ระดับ ${grade === 'p4' ? 'ป.4' : grade === 'p5' ? 'ป.5' : 'ป.6'}`
        : mode === 'post_test'
          ? `แบบทดสอบหลังเรียน (Post-test) ระดับ ${grade === 'p4' ? 'ป.4' : grade === 'p5' ? 'ป.5' : 'ป.6'}`
          : 'แบบทดสอบประมวลความรู้ ป.4–ป.6 (AI Grand Master 30 ข้อ)';

  const handleSelectOption = (optIdx: number) => {
    if (submitted) return;
    audioEngine.playSfx('click');
    setAnswers((prev) => ({ ...prev, [currentIdx]: optIdx }));
  };

  const handleSubmitQuiz = () => {
    if (questions.length === 0) return;
    let correctCount = 0;
    questions.forEach((q, idx) => {
      if (answers[idx] === q.mappedCorrectIndex) correctCount += 1;
    });
    const scorePercent = Math.round((correctCount / questions.length) * 100);
    const requiredPct = mode === 'pre_test' ? 0 : mode === 'stage_quiz' ? passThreshold : 80;

    let passed = scorePercent >= requiredPct;
    let starsEarned = 0;
    let unlockedNext = false;

    if (mode === 'stage_quiz' && stageId) {
      const res = completeStageQuiz(stageId, scorePercent);
      passed = res.passed;
      starsEarned = res.starsEarned;
      unlockedNext = res.unlockedNext;
    } else if (mode !== 'stage_quiz') {
      completeAssessmentQuiz(mode, grade, scorePercent);
    }

    if (passed || mode === 'pre_test') {
      audioEngine.playSfx('celebration');
    } else {
      audioEngine.playSfx('wrong');
    }

    setResultSummary({
      correctCount,
      total: questions.length,
      scorePercent,
      passed,
      starsEarned,
      unlockedNext,
    });
    setSubmitted(true);
    if (onFinishEmbedded) {
      onFinishEmbedded({ scorePercent, passed, starsEarned });
    }
  };

  const handleRetry = () => {
    audioEngine.playSfx('click');
    setAttemptNo((a) => a + 1);
    setCurrentIdx(0);
    setAnswers({});
    setShowHint(false);
    setSubmitted(false);
    setResultSummary(null);
  };

  if (!currentQ) {
    return (
      <div className="p-8 text-center text-slate-600">
        ไม่พบข้อสอบสำหรับชุดนี้
      </div>
    );
  }

  return (
    <div className={embedded ? 'space-y-4' : 'min-h-[calc(100vh-4rem)] bg-slate-50 py-6 px-4'}>
      <div className={embedded ? '' : 'max-w-4xl mx-auto space-y-5'}>
        {/* Header Bar */}
        <div className="bg-white rounded-3xl border-2 border-sky-100 p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-sky-600 uppercase">AI ASSESSMENT ENGINE</div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">{titleLabel}</h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold font-mono-tabular px-3 py-1.5 rounded-xl bg-sky-50 text-sky-800 border border-sky-200">
              ตอบแล้ว {answeredCount} / {questions.length} ข้อ
            </span>
            {!embedded && (
              <button
                type="button"
                onClick={() => (onBack ? onBack() : setView('world_map'))}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                กลับแผนที่
              </button>
            )}
          </div>
        </div>

        {/* Result & Review Panel after submission */}
        {submitted && resultSummary ? (
          <div className="space-y-5">
            <div
              className={`rounded-3xl border-2 p-6 text-center space-y-3 shadow-sm ${
                resultSummary.passed || mode === 'pre_test'
                  ? 'bg-emerald-50 border-emerald-300'
                  : 'bg-amber-50 border-amber-300'
              }`}
            >
              <div className="flex justify-center">
                {resultSummary.passed || mode === 'pre_test' ? (
                  <Trophy className="w-12 h-12 text-amber-500" />
                ) : (
                  <Sparkles className="w-12 h-12 text-amber-500" />
                )}
              </div>

              <h3 className="font-display text-2xl font-extrabold text-slate-900">
                {mode === 'pre_test'
                  ? `บันทึกคะแนนก่อนเรียนเรียบร้อย: ${resultSummary.scorePercent}%`
                  : resultSummary.passed
                    ? `ยอดเยี่ยมมาก! ผ่านเกณฑ์ด้วยคะแนน ${resultSummary.scorePercent}%`
                    : `ได้คะแนน ${resultSummary.scorePercent}% — ลองดูเฉลยแล้วฝึกอีกครั้งนะ!`}
              </h3>

              <p className="text-sm text-slate-700">
                ตอบถูก <strong>{resultSummary.correctCount}</strong> จาก <strong>{resultSummary.total}</strong> ข้อ
                {mode === 'stage_quiz' && resultSummary.passed && (
                  <>
                    {' '}
                    · ได้รับ{' '}
                    <strong className="text-amber-700">{resultSummary.starsEarned} ดาว</strong>
                    {resultSummary.unlockedNext && ' และปลดล็อกด่านถัดไป + AI Energy Crystal แล้ว!'}
                  </>
                )}
              </p>

              {mode === 'stage_quiz' && (
                <div className="flex items-center justify-center gap-1.5">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-8 h-8 ${
                        resultSummary.starsEarned >= n
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300 fill-slate-100'
                      }`}
                    />
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="btn-soft-3d px-5 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-display text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  ลองทำแบบทดสอบอีกครั้ง (สุ่มตัวเลือกใหม่)
                </button>
                {!embedded && (
                  <button
                    type="button"
                    onClick={() => setView('world_map')}
                    className="px-5 py-2.5 rounded-2xl bg-white border-2 border-slate-200 hover:border-sky-300 text-slate-800 text-sm font-bold cursor-pointer"
                  >
                    กลับสู่แผนที่ผจญภัย
                  </button>
                )}
              </div>
            </div>

            {/* Detailed Question-by-Question Explanation Review */}
            <div className="bg-white rounded-3xl border-2 border-slate-100 p-5 space-y-3 shadow-sm">
              <h4 className="font-display text-base font-bold text-slate-900">
                เฉลยพร้อมคำอธิบายอย่างละเอียด ({questions.length} ข้อ)
              </h4>
              <div className="space-y-3">
                {questions.map((q, idx) => {
                  const chosen = answers[idx];
                  const isRight = chosen === q.mappedCorrectIndex;
                  return (
                    <div
                      key={q.id}
                      className={`p-4 rounded-2xl border-2 text-sm space-y-1.5 ${
                        isRight ? 'bg-emerald-50/50 border-emerald-200' : 'bg-amber-50/60 border-amber-200'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {isRight ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                        )}
                        <div className="font-bold text-slate-900">
                          ข้อ {idx + 1}. {q.question}
                        </div>
                      </div>
                      <div className="pl-7 text-xs space-y-1">
                        <div>
                          คำตอบที่เลือก:{' '}
                          <strong className={isRight ? 'text-emerald-700' : 'text-rose-700'}>
                            {chosen !== undefined ? q.shuffledOptions[chosen] : 'ไม่ได้เลือก'}
                          </strong>
                        </div>
                        {!isRight && (
                          <div>
                            คำตอบที่ถูกต้อง:{' '}
                            <strong className="text-emerald-700">{q.shuffledOptions[q.mappedCorrectIndex]}</strong>
                          </div>
                        )}
                        <div className="text-slate-700 bg-white/80 rounded-xl p-2 border border-slate-100">
                          <strong>คำอธิบาย:</strong> {q.explanation}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* Active Question Card */
          <div className="bg-white rounded-3xl border-2 border-sky-100 p-5 sm:p-6 shadow-sm space-y-5">
            {/* Progress dots */}
            <div className="flex flex-wrap items-center gap-1.5">
              {questions.map((q, idx) => {
                const isCur = idx === currentIdx;
                const isAns = answers[idx] !== undefined;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setCurrentIdx(idx);
                      setShowHint(false);
                    }}
                    className={`w-8 h-8 rounded-xl text-xs font-bold font-mono-tabular transition-all cursor-pointer border ${
                      isCur
                        ? 'bg-sky-500 text-white border-sky-600 shadow-sm'
                        : isAns
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-sky-300'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-500">
                ข้อที่ {currentIdx + 1} จาก {questions.length} · ระดับความท้าทาย:{' '}
                {currentQ.difficulty === 'remember'
                  ? 'ความจำ'
                  : currentQ.difficulty === 'understand'
                    ? 'ความเข้าใจ'
                    : currentQ.difficulty === 'apply'
                      ? 'การประยุกต์'
                      : 'การวิเคราะห์'}
              </div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                {currentQ.question}
              </h3>
            </div>

            {/* Shuffled Answer Choices */}
            <div className="space-y-2.5">
              {currentQ.shuffledOptions.map((opt, oIdx) => {
                const selected = answers[currentIdx] === oIdx;
                const labelChar = ['ก', 'ข', 'ค', 'ง'][oIdx] ?? String(oIdx + 1);
                return (
                  <button
                    key={oIdx}
                    type="button"
                    onClick={() => handleSelectOption(oIdx)}
                    className={`w-full text-left p-4 rounded-2xl border-2 transition-all flex items-start gap-3 cursor-pointer ${
                      selected
                        ? 'border-sky-500 bg-sky-50 text-sky-950 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-sky-300 text-slate-800'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 ${
                        selected ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {labelChar}
                    </span>
                    <span className="text-sm sm:text-base font-medium leading-snug pt-0.5">{opt}</span>
                  </button>
                );
              })}
            </div>

            {/* Mascot Hint Drawer */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playSfx('click');
                  setShowHint((h) => !h);
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <HelpCircle className="w-4 h-4" />
                {showHint ? 'ซ่อนคำใบ้' : 'ขอคำใบ้จากหุ่นยนต์เพื่อนซี้'}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => {
                    setCurrentIdx((i) => Math.max(0, i - 1));
                    setShowHint(false);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  ข้อก่อนหน้า
                </button>

                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
                      setShowHint(false);
                    }}
                    className="btn-soft-3d px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    ข้อถัดไป
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!allAnswered}
                    onClick={handleSubmitQuiz}
                    className="btn-soft-3d px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-display text-sm font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    ส่งคำตอบตรวจคะแนน ({answeredCount}/{questions.length})
                  </button>
                )}
              </div>
            </div>

            {showHint && (
              <MascotCompanion mascotId={mascotId} message={`คำใบ้: ${currentQ.hint}`} compact />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
