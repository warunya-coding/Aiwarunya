import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, FlaskConical, Stamp } from 'lucide-react';
import { VIRTUAL_LABS } from '../data/curriculum';
import { MASCOTS } from '../data/mascots';
import { useApp } from '../store/AppContext';
import { MascotAvatarBadge } from './MascotCompanion';
import type { GradeLevel } from '../types/app';

export const VirtualLabHub: React.FC = () => {
  const { profile, openLab, setView } = useApp();
  const [gradeFilter, setGradeFilter] = useState<'all' | GradeLevel>('all');

  const filteredLabs =
    gradeFilter === 'all' ? VIRTUAL_LABS : VIRTUAL_LABS.filter((l) => l.gradeFocus === gradeFilter);
  const stampedCount = Object.keys(profile.labStamps).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#2563EB] mb-1">
            ศูนย์กลางห้องปฏิบัติการเสมือนจริง · AI Virtual Lab Academy
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#1E3A8A]">
            ห้องทดลอง AI สามมิติ 15 ห้อง
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            คลิกประตูห้องทดลองเพื่อเข้าไปทดลอง หยิบจับอุปกรณ์ ปรับตัวแปร ฝึกโมเดล AI จริง และสะสมตราประทับใน Lab Passport
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-sky-100/80 rounded-xl">
            {([
              ['all', 'ทั้งหมด (15)'],
              ['p4', 'ป.4'],
              ['p5', 'ป.5'],
              ['p6', 'ป.6'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setGradeFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  gradeFilter === key ? 'bg-white text-[#1E3A8A] shadow-sm' : 'text-slate-600 hover:text-[#1E3A8A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setView('passport')}
            className="btn-soft-3d inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 text-[#1E3A8A] text-xs font-bold whitespace-nowrap"
          >
            <Stamp className="w-4 h-4" />
            <span>Lab Passport ({stampedCount}/15)</span>
          </button>
        </div>
      </div>

      {/* 15 Interactive Virtual Lab Doors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredLabs.map((lab) => {
          const stamp = profile.labStamps[lab.id];
          const mascot = MASCOTS[lab.mascotId];
          return (
            <div
              key={lab.id}
              className="group bg-white rounded-2xl border border-sky-100 p-5 shadow-sm hover:shadow-md hover:border-sky-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <MascotAvatarBadge mascotId={lab.mascotId} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-mono-tabular font-semibold text-slate-500">
                        LAB {String(lab.number).padStart(2, '0')} · {lab.gradeFocus.toUpperCase().replace('P', 'ป.')} · {lab.engineMode}
                      </div>
                      <h2 className="text-base font-display font-bold text-[#1E3A8A] truncate">
                        {lab.thaiName}
                      </h2>
                    </div>
                  </div>
                  {stamp ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                      <CheckCircle2 className="w-4 h-4" /> ผ่านแล้ว
                    </span>
                  ) : (
                    <FlaskConical className="w-5 h-5 text-sky-400 shrink-0" />
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed mb-3">{lab.description}</p>

                <div className="text-xs text-slate-500 mb-4">
                  มาสคอตประจำห้อง: <strong className="text-[#1E3A8A]">{mascot.thaiName}</strong>
                </div>
              </div>

              <button
                onClick={() => openLab(lab.id)}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-2 transition-transform group-hover:-translate-y-0.5"
                style={{ backgroundColor: lab.themeColor }}
              >
                <span>เปิดประตูเข้าห้องทดลอง 3 มิติ</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
