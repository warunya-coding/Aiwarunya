import React from 'react';
import {
  Accessibility,
  BookOpen,
  Monitor,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { audioEngine } from '../engines/audioEngine';

export const SettingsAndHelpModal: React.FC = () => {
  const {
    showSettingsModal,
    setShowSettingsModal,
    settingsTab,
    setSettingsTab,
    audioSettings,
    updateAudioSettings,
    graphicsSettings,
    updateGraphicsSettings,
    a11ySettings,
    updateA11ySettings,
    resetGuestData,
    profile,
  } = useApp();

  if (!showSettingsModal) return null;

  const tabs: Array<{ id: typeof settingsTab; label: string; icon: React.ReactNode }> = [
    { id: 'audio', label: 'ระบบเสียง', icon: <Volume2 className="w-4 h-4" /> },
    { id: 'graphics', label: 'กราฟิก 3D', icon: <Monitor className="w-4 h-4" /> },
    { id: 'accessibility', label: 'การเข้าถึง', icon: <Accessibility className="w-4 h-4" /> },
    { id: 'help', label: 'วิธีเล่น & คู่มือ', icon: <BookOpen className="w-4 h-4" /> },
  ];

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full border-4 border-sky-200 shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-sky-500 to-indigo-600 px-6 py-4 flex items-center justify-between text-white">
          <h2 id="settings-modal-title" className="font-display text-xl font-bold">
            ตั้งค่าระบบและคู่มือการใช้งาน
          </h2>
          <button
            type="button"
            onClick={() => setShowSettingsModal(false)}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
            aria-label="ปิดหน้าต่างตั้งค่า"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1.5 px-5 pt-4 border-b border-slate-100 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSettingsTab(t.id)}
              className={`px-3.5 py-2 rounded-t-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer border-b-2 transition-colors ${
                settingsTab === t.id
                  ? 'border-sky-500 text-sky-700 bg-sky-50/70'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-5 max-h-[68vh] overflow-y-auto">
          {/* AUDIO TAB */}
          {settingsTab === 'audio' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.unlock();
                    updateAudioSettings({ muted: !audioSettings.muted });
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    audioSettings.muted ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-800'
                  }`}
                >
                  {audioSettings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  {audioSettings.muted ? 'ปิดเสียงทั้งหมดอยู่ (กดเพื่อเปิด)' : 'เปิดเสียงอยู่ (กดเพื่อปิดทั้งหมด)'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    audioEngine.unlock();
                    audioEngine.speakMascot('aibot', 'สวัสดีครับ ระบบเสียงภาษาไทยและคำบรรยายพร้อมใช้งานแล้ว!');
                  }}
                  className="px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold cursor-pointer"
                >
                  ทดสอบเสียงพากย์ AIBOT
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={audioSettings.voiceOnly}
                    onChange={(e) => updateAudioSettings({ voiceOnly: e.target.checked })}
                    className="w-4 h-4 accent-sky-600"
                  />
                  โหมดเฉพาะเสียงพากย์ (Voice-Only สำหรับห้องเรียน)
                </label>

                <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={audioSettings.captionsEnabled}
                    onChange={(e) => updateAudioSettings({ captionsEnabled: e.target.checked })}
                    className="w-4 h-4 accent-sky-600"
                  />
                  แสดงแถบคำบรรยายภาษาไทย (Thai Captions)
                </label>
              </div>

              {/* 5 Volume Sliders */}
              <div className="space-y-3 pt-1">
                {[
                  { key: 'masterVolume', label: 'ระดับเสียงหลัก (Master)' },
                  { key: 'musicVolume', label: 'ดนตรีประกอบฉาก (Music)' },
                  { key: 'ambientVolume', label: 'บรรยากาศห้องทดลอง (Ambient)' },
                  { key: 'sfxVolume', label: 'เอฟเฟกต์ปุ่มและรางวัล (SFX)' },
                  { key: 'voiceVolume', label: 'เสียงพากย์หุ่นยนต์ (Voice)' },
                ].map((s) => {
                  const val = audioSettings[s.key as keyof typeof audioSettings] as number;
                  return (
                    <div key={s.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                        <span>{s.label}</span>
                        <span className="font-mono-tabular text-sky-700">{Math.round(val * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={val}
                        onChange={(e) => updateAudioSettings({ [s.key]: Number(e.target.value) })}
                        className="w-full accent-sky-500"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* GRAPHICS TAB */}
          {settingsTab === 'graphics' && (
            <div className="space-y-4">
              <div>
                <div className="text-sm font-bold text-slate-800 mb-2">ระดับคุณภาพกราฟิก 3 มิติ</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'auto', label: 'อัตโนมัติ (แนะนำ)' },
                      { id: 'low', label: 'ประหยัดพลังงาน' },
                      { id: 'medium', label: 'มาตรฐาน' },
                      { id: 'high', label: 'คมชัดสูง' },
                    ] as const
                  ).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => updateGraphicsSettings({ quality: q.id })}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold border-2 cursor-pointer ${
                        graphicsSettings.quality === q.id
                          ? 'bg-sky-500 text-white border-sky-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={graphicsSettings.use2DFallback}
                  onChange={(e) => updateGraphicsSettings({ use2DFallback: e.target.checked })}
                  className="w-4 h-4 mt-0.5 accent-amber-600"
                />
                <div className="text-xs text-slate-700">
                  <strong className="text-slate-900">เปิดโหมด 2 มิติแบบเบาสบาย (2D Accessible Fallback)</strong>
                  <p className="mt-0.5">
                    เหมาะสำหรับคอมพิวเตอร์โรงเรียนหรือแท็บเล็ตรุ่นเก่าที่ไม่รองรับ WebGL โดยยังคงทำกิจกรรมทดลองและเรียนได้ครบทั้ง 36 ด่าน
                  </p>
                </div>
              </label>
            </div>
          )}

          {/* ACCESSIBILITY TAB */}
          {settingsTab === 'accessibility' && (
            <div className="space-y-4">
              <div>
                <div className="text-sm font-bold text-slate-800 mb-2">ขนาดตัวอักษรภาษาไทย</div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'normal', label: 'ปกติ (100%)' },
                      { id: 'large', label: 'ใหญ่ (110%)' },
                      { id: 'xlarge', label: 'ใหญ่มาก (120%)' },
                    ] as const
                  ).map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => updateA11ySettings({ textScale: sc.id })}
                      className={`py-2.5 rounded-xl text-xs font-bold border-2 cursor-pointer ${
                        a11ySettings.textScale === sc.id
                          ? 'bg-indigo-500 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={a11ySettings.reduceMotion}
                  onChange={(e) => updateA11ySettings({ reduceMotion: e.target.checked })}
                  className="w-4 h-4 mt-0.5 accent-indigo-600"
                />
                <div className="text-xs text-slate-700">
                  <strong className="text-slate-900">ลดการเคลื่อนไหว (Reduce Motion)</strong> — ลดแอนิเมชันหมุน/ลอยของฉาก 3 มิติเพื่อความสบายตา
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={a11ySettings.clickToPlaceAlternative}
                  onChange={(e) => updateA11ySettings({ clickToPlaceAlternative: e.target.checked })}
                  className="w-4 h-4 mt-0.5 accent-indigo-600"
                />
                <div className="text-xs text-slate-700">
                  <strong className="text-slate-900">รองรับการคลิกเลือกแทนการลากวาง</strong> — ปุ่มในห้องทดลองและบล็อกคำสั่งรองรับการคลิก/แตะทุกจุด
                </div>
              </label>

              {profile.isGuest && (
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-500">ต้องการเริ่มความคืบหน้าใหม่ในโหมดผู้เยี่ยมชม?</div>
                  <button
                    type="button"
                    onClick={() => {
                      resetGuestData();
                      setShowSettingsModal(false);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    รีเซ็ตข้อมูลเครื่องนี้
                  </button>
                </div>
              )}
            </div>
          )}

          {/* HELP & MANUAL TAB */}
          {settingsTab === 'help' && (
            <div className="space-y-4 text-sm text-slate-700">
              <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-2">
                <h3 className="font-display font-bold text-sky-950">คู่มือสำหรับนักเรียน (4 ขั้นตอนง่าย ๆ)</h3>
                <ol className="list-decimal list-inside space-y-1 text-xs leading-relaxed">
                  <li>
                    <strong>เลือกโลกตามระดับชั้น:</strong> ป.4 (ด่าน 1–12), ป.5 (ด่าน 13–24) หรือ ป.6 (ด่าน 25–36)
                  </li>
                  <li>
                    <strong>เดินตามเส้นทาง 9 ขั้นตอน:</strong> อ่านเรื่องราว → เรียนรู้ → ตั้งสมมติฐาน → ทดลองในห้องแล็บ 3 มิติ → บันทึกผล → ทำแบบทดสอบ 10 ข้อ (ผ่านเกณฑ์ 80% ปลดล็อกด่านถัดไปและรับ Crystal!)
                  </li>
                  <li>
                    <strong>สะสมตราประทับและทำโครงงาน:</strong> เข้าทดลองในห้องปฏิบัติการ 15 ห้องเพื่อรับตราประทับในพาสปอร์ต และออกแบบโครงงานใน AI Project Studio
                  </li>
                  <li>
                    <strong>รับเกียรติบัตร:</strong> เมื่อผ่านครบด่านของระดับชั้น + แบบทดสอบหลังเรียน ≥ 80% + โครงงาน ≥ 80 คะแนน สามารถดาวน์โหลดเกียรติบัตร PNG / PDF ได้ทันที
                  </li>
                </ol>
              </div>

              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-2">
                <h3 className="font-display font-bold text-indigo-950">คู่มือสำหรับคุณครูและผู้ปกครอง</h3>
                <ul className="list-disc list-inside space-y-1 text-xs leading-relaxed">
                  <li>ไปที่เมนู <strong>สำหรับคุณครู</strong> เพื่อสร้างห้องเรียน รับรหัสห้อง (Join Code) ปรับเกณฑ์คะแนนผ่าน และดูตารางเชื่อมโยงหลักสูตร สสวท. พร้อมกิจกรรม Unplugged</li>
                  <li>กดปุ่ม <strong>ปิดเสียง</strong> หรือเลือกโหมด <strong>Voice-Only</strong> ในแท็บระบบเสียงได้ทุกเมื่อขณะสอนในห้องเรียน</li>
                  <li>หากเครื่องคอมพิวเตอร์ในห้องเรียนไม่รองรับ WebGL ให้เปิด <strong>โหมด 2 มิติ (2D Fallback)</strong> ในแท็บกราฟิก</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
