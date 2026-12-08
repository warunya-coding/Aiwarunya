import React, { useState } from 'react';
import { CheckCircle2, Compass, FileCheck2, Sparkles, Volume2, X } from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { GradeLevel, StudentProfileState } from '../types/app';
import { audioEngine } from '../engines/audioEngine';
import { MascotAvatarBadge } from './MascotCompanion';

const AVATARS: Array<{ id: StudentProfileState['avatarId']; label: string; desc: string; emoji: string }> = [
  { id: 'explorer', label: 'นักสำรวจ AI', desc: 'ชอบค้นหาความลับในเมือง AI', emoji: '🧭' },
  { id: 'scientist', label: 'นักวิทยาศาสตร์น้อย', desc: 'ชอบตั้งสมมติฐานและทดลอง', emoji: '🔬' },
  { id: 'inventor', label: 'นักประดิษฐ์หุ่นยนต์', desc: 'ชอบสร้างและเขียนโค้ดสั่งงาน', emoji: '🛠️' },
  { id: 'astronaut', label: 'นักบินอวกาศ AI', desc: 'พร้อมตะลุยกาแล็กซีอนาคต', emoji: '🚀' },
];

const OUTFITS: Array<{ id: StudentProfileState['outfitId']; label: string; color: string }> = [
  { id: 'sky_coat', label: 'เสื้อกาวน์ฟ้าสดใส', color: '#38BDF8' },
  { id: 'mint_vest', label: 'ชุดนักสำรวจเขียวมิ้นต์', color: '#10B981' },
  { id: 'galaxy_suit', label: 'ชุดอวกาศม่วงกาแล็กซี', color: '#8B5CF6' },
  { id: 'sun_apron', label: 'ชุดนักประดิษฐ์สีตะวัน', color: '#F59E0B' },
];

export const OnboardingModal: React.FC = () => {
  const {
    showOnboarding,
    setShowOnboarding,
    profile,
    updateProfile,
    setView,
    openQuiz,
    sayAsMascot,
  } = useApp();

  const [nickname, setNickname] = useState(profile.nickname || 'น้องนักสำรวจ AI');
  const [schoolName, setSchoolName] = useState(profile.schoolName || '');
  const [grade, setGrade] = useState<GradeLevel>(profile.grade);
  const [avatarId, setAvatarId] = useState<StudentProfileState['avatarId']>(profile.avatarId);
  const [outfitId, setOutfitId] = useState<StudentProfileState['outfitId']>(profile.outfitId);
  const [classroomCode, setClassroomCode] = useState(profile.classroomCode || '');
  const [enableSound, setEnableSound] = useState(true);

  if (!showOnboarding) return null;

  const selectedOutfit = OUTFITS.find((o) => o.id === outfitId) ?? OUTFITS[0];

  const handleSave = (goToPreTest: boolean) => {
    if (enableSound) {
      audioEngine.unlock();
      audioEngine.playSfx('celebration');
    }
    updateProfile({
      nickname: nickname.trim().slice(0, 60) || 'น้องนักสำรวจ AI',
      schoolName: schoolName.trim().slice(0, 120) || 'โรงเรียนแห่งการเรียนรู้ AI',
      grade,
      avatarId,
      outfitId,
      accentColor: selectedOutfit.color,
      classroomCode: classroomCode.trim().toUpperCase().slice(0, 16),
      onboarded: true,
    });
    setShowOnboarding(false);

    const mascotForGrade = grade === 'p4' ? 'aibot' : grade === 'p5' ? 'trainy' : 'pixi';
    sayAsMascot(
      mascotForGrade,
      `สวัสดี ${nickname.trim() || 'นักสำรวจตัวน้อย'}! พร้อมเริ่มต้นการผจญภัย AI ระดับ ${
        grade === 'p4' ? 'ป.4' : grade === 'p5' ? 'ป.5' : 'ป.6'
      } แล้วนะ`,
      'happy',
    );

    if (goToPreTest) {
      openQuiz('pre_test', grade);
    } else {
      try {
        sessionStorage.setItem(
          'ai_adventure_selected_world',
          grade === 'p4' ? 'world1' : grade === 'p5' ? 'world2' : 'world3',
        );
      } catch {}
      setView('world_map');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full border-4 border-sky-200 shadow-2xl overflow-hidden my-auto">
        <div className="bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-600 px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <MascotAvatarBadge mascotId="aibot" size="md" />
            <div>
              <h2 id="onboarding-title" className="font-display text-xl font-bold">
                สร้างตัวละครนักสำรวจ AI ของหนู
              </h2>
              <p className="text-xs text-sky-100">
                ตั้งชื่อเล่น (ไม่ต้องใส่ชื่อจริงก็ได้) เลือกระดับชั้น และพร้อมออกเดินทางทันที!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowOnboarding(false)}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Nickname & Grade */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1.5">
                ชื่อเล่นนักสำรวจ (ไม่บังคับชื่อจริง)
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                maxLength={60}
                placeholder="เช่น น้องต้นกล้า AI"
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 focus:border-sky-400 focus:outline-none text-sm font-medium"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1.5">ระดับชั้นที่กำลังเรียน</label>
              <div className="grid grid-cols-3 gap-2">
                {(['p4', 'p5', 'p6'] as GradeLevel[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGrade(g)}
                    className={`py-2.5 rounded-xl text-sm font-bold border-2 transition-colors cursor-pointer ${
                      grade === g
                        ? 'bg-sky-500 text-white border-sky-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300'
                    }`}
                  >
                    {g === 'p4' ? 'ป.4' : g === 'p5' ? 'ป.5' : 'ป.6'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Avatar Picker */}
          <div>
            <label className="block text-sm font-bold text-slate-800 mb-2">เลือกบทบาทตัวละคร</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {AVATARS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setAvatarId(av.id)}
                  className={`p-3 rounded-2xl border-2 text-center transition-all cursor-pointer ${
                    avatarId === av.id
                      ? 'border-sky-500 bg-sky-50 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-sky-200'
                  }`}
                >
                  <div className="text-2xl mb-1">{av.emoji}</div>
                  <div className="font-display text-xs font-bold text-slate-900">{av.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-tight">{av.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Outfit Accent Picker */}
          <div>
            <label className="block text-sm font-bold text-slate-800 mb-2">เลือกชุดประจำทีมห้องทดลอง</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {OUTFITS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setOutfitId(o.id)}
                  className={`p-2.5 rounded-xl border-2 flex items-center gap-2 text-left cursor-pointer ${
                    outfitId === o.id ? 'border-slate-900 bg-slate-50' : 'border-slate-200 bg-white'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full shrink-0 border border-white shadow-sm" style={{ backgroundColor: o.color }} />
                  <span className="text-xs font-semibold text-slate-800 leading-tight">{o.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Optional School & Classroom Code */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                ชื่อโรงเรียน (ไม่บังคับ — ใช้แสดงในเกียรติบัตรภายหลัง)
              </label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="เช่น โรงเรียนอนุบาลแห่งการเรียนรู้"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                รหัสห้องเรียนจากคุณครู (ถ้ามี เช่น AI501)
              </label>
              <input
                type="text"
                value={classroomCode}
                onChange={(e) => setClassroomCode(e.target.value)}
                placeholder="ไม่จำเป็นต้องกรอก"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm uppercase font-mono-tabular"
              />
            </div>
          </div>

          {/* Sound Unlock Checkbox */}
          <label className="flex items-center gap-3 p-3 rounded-2xl bg-sky-50 border border-sky-200 cursor-pointer">
            <input
              type="checkbox"
              checked={enableSound}
              onChange={(e) => setEnableSound(e.target.checked)}
              className="w-4 h-4 accent-sky-600"
            />
            <Volume2 className="w-5 h-5 text-sky-600 shrink-0" />
            <div className="text-xs text-slate-700">
              <strong className="text-slate-900">เปิดเสียงพากย์หุ่นยนต์และเสียงประกอบห้องทดลอง</strong> — มีคำบรรยายภาษาไทยทุกข้อความ และปิดเสียงได้ทุกเมื่อ
            </div>
          </label>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="btn-soft-3d px-4 py-3 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-2 border-indigo-200 font-display text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileCheck2 className="w-4 h-4" />
              ทำแบบทดสอบก่อนเรียน (Pre-test)
            </button>
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="btn-soft-3d px-6 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-display text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              บันทึกและเข้าสู่แผนที่โลก 3 มิติ
            </button>
          </div>
          <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            ปลอดภัยสำหรับเด็ก: ข้อมูลการเรียนบันทึกอัตโนมัติในเครื่อง และซิงก์ขึ้นคลาวด์ได้เมื่อเข้าสู่ระบบ
          </p>
        </div>
      </div>
    </div>
  );
};
