import React from 'react';
import { Award, CheckCircle2, FlaskConical, Play, Stamp } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { VIRTUAL_LABS } from '../data/curriculum';
import { MascotAvatarBadge } from './MascotCompanion';

export const LabPassportView: React.FC = () => {
  const { profile, openLab } = useApp();
  const stampedCount = Object.keys(profile.labStamps).length;
  const pct = Math.round((stampedCount / VIRTUAL_LABS.length) * 100);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-teal-50 via-white to-sky-50 pb-12">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Passport Cover Header */}
        <div className="bg-gradient-to-r from-teal-600 via-sky-600 to-indigo-600 rounded-3xl p-6 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/20 border-2 border-white/40 flex items-center justify-center shrink-0">
              <Stamp className="w-8 h-8 text-amber-300" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-teal-100">
                AI VIRTUAL LAB PASSPORT
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold mt-0.5">
                พาสปอร์ตห้องปฏิบัติการของ {profile.nickname}
              </h1>
              <p className="text-sm text-sky-100 mt-1">
                เข้าทดลองและบันทึกผลในห้องปฏิบัติการเสมือนจริงเพื่อรับตราประทับครบทั้ง 15 ห้อง (ครบ 5 ห้องรับเหรียญ Virtual Lab Scientist)
              </p>
            </div>
          </div>

          <div className="bg-white/15 border border-white/30 rounded-2xl px-5 py-3 text-center shrink-0">
            <div className="text-xs text-sky-100 font-semibold">ตราประทับที่สะสมได้</div>
            <div className="font-display text-3xl font-extrabold font-mono-tabular">
              {stampedCount} / {VIRTUAL_LABS.length}
            </div>
            <div className="w-36 h-2 bg-white/20 rounded-full overflow-hidden mt-1.5 mx-auto">
              <div className="h-full bg-amber-300 transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>

        {/* Badge Callout */}
        <div className="bg-white rounded-2xl border-2 border-teal-100 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Award className={`w-7 h-7 ${stampedCount >= 5 ? 'text-amber-500' : 'text-slate-300'}`} />
            <div>
              <div className="font-display text-sm font-bold text-slate-900">
                เหรียญตรา Virtual Lab Scientist {stampedCount >= 5 ? '— ปลดล็อกแล้ว!' : `— อีก ${5 - stampedCount} ห้อง`}
              </div>
              <div className="text-xs text-slate-500">
                ทดลองและประทับตราครบอย่างน้อย 5 ห้องปฏิบัติการเสมือนจริง
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-teal-700 font-mono-tabular">{pct}% ของพาสปอร์ตทั้งหมด</span>
        </div>

        {/* 15 Passport Stamp Slots */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {VIRTUAL_LABS.map((lab) => {
            const stamp = profile.labStamps[lab.id];
            const gradeLabel = lab.gradeFocus === 'p4' ? 'ป.4' : lab.gradeFocus === 'p5' ? 'ป.5' : 'ป.6';
            return (
              <div
                key={lab.id}
                className={`rounded-3xl border-2 p-5 transition-all flex flex-col justify-between gap-4 ${
                  stamp
                    ? 'bg-white border-emerald-300 shadow-sm'
                    : 'bg-slate-50/80 border-dashed border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <MascotAvatarBadge mascotId={lab.mascotId} size="sm" />
                    <div>
                      <div className="text-xs font-bold text-slate-500">
                        ห้องที่ {lab.number} · {gradeLabel} · {lab.engineMode}
                      </div>
                      <h2 className="font-display text-base font-bold text-slate-900">{lab.thaiName}</h2>
                      <div className="text-[11px] text-slate-500">{lab.englishName}</div>
                    </div>
                  </div>

                  {stamp ? (
                    <div
                      className="w-14 h-14 rounded-full border-4 border-emerald-500 bg-emerald-50 flex flex-col items-center justify-center text-emerald-700 shrink-0 -rotate-6 shadow-sm"
                      title="ประทับตราแล้ว"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      <span className="text-[10px] font-extrabold">PASSED</span>
                    </div>
                  ) : (
                    <div className="w-14 h-14 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-300 shrink-0">
                      <FlaskConical className="w-5 h-5" />
                    </div>
                  )}
                </div>

                {stamp ? (
                  <div className="bg-emerald-50 rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-xs text-emerald-900">
                    <span>
                      ประทับตราเมื่อ: <strong>{new Date(stamp.earnedAt).toLocaleDateString('th-TH')}</strong>
                    </span>
                    <span className="font-mono-tabular font-bold">
                      ทดลอง {stamp.activitiesCompleted} ครั้ง
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">{lab.objective}</p>
                )}

                <button
                  type="button"
                  onClick={() => openLab(lab.id)}
                  className={`w-full py-2.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    stamp
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                      : 'btn-soft-3d bg-sky-500 hover:bg-sky-600 text-white'
                  }`}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {stamp ? 'เข้าทดลองซ้ำในห้องนี้' : 'เข้าห้องทดลองเพื่อรับตราประทับ'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
