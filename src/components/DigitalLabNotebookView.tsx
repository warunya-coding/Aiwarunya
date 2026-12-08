import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CloudUpload,
  Columns2,
  Download,
  FlaskConical,
  Plus,
  Printer,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { LAB_MAP, VIRTUAL_LABS } from '../data/curriculum';
import { MascotAvatarBadge } from './MascotCompanion';
import { audioEngine } from '../engines/audioEngine';
import { syncNotebookToSheet } from '../services/appsScriptService';

export const DigitalLabNotebookView: React.FC = () => {
  const { notebooks, saveNotebookEntry, deleteNotebookEntry, profile, openLab } = useApp();

  const [selectedLabFilter, setSelectedLabFilter] = useState<string>('all');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showNewForm, setShowNewForm] = useState(false);
  const [syncingSheet, setSyncingSheet] = useState(false);
  const [syncNotice, setSyncNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Manual entry form state
  const [labId, setLabId] = useState('lab08');
  const [title, setTitle] = useState('');
  const [hypothesis, setHypothesis] = useState('');
  const [variablesSummary, setVariablesSummary] = useState('');
  const [observations, setObservations] = useState('');
  const [resultSummary, setResultSummary] = useState('');
  const [conclusion, setConclusion] = useState('');

  const filtered = useMemo(
    () => (selectedLabFilter === 'all' ? notebooks : notebooks.filter((n) => n.labId === selectedLabFilter)),
    [notebooks, selectedLabFilter],
  );

  const toggleCompare = (id: string) => {
    audioEngine.playSfx('click');
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    saveNotebookEntry({
      labId,
      title: title.trim(),
      hypothesis: hypothesis.trim() || 'ตั้งสมมติฐานก่อนทดลอง',
      variablesSummary: variablesSummary.trim() || 'บันทึกตัวแปรต้นและตัวแปรตาม',
      observations: observations.trim() || 'สังเกตผลจากการทดลองเสมือนจริง',
      resultSummary: resultSummary.trim() || 'สรุปข้อมูลที่วัดได้',
      conclusion: conclusion.trim() || 'สรุปผลการทดลองเทียบกับสมมติฐาน',
    });
    audioEngine.playSfx('stamp');
    setShowNewForm(false);
    setTitle('');
    setHypothesis('');
    setVariablesSummary('');
    setObservations('');
    setResultSummary('');
    setConclusion('');
  };

  const handleExportCSV = () => {
    audioEngine.playSfx('click');
    const headers = ['วันที่', 'ห้องทดลอง', 'ชื่อการทดลอง', 'สมมติฐาน', 'ตัวแปร', 'สิ่งที่สังเกต', 'ผลลัพธ์', 'ข้อสรุป'];
    const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = notebooks.map((n) => [
      new Date(n.createdAt).toLocaleString('th-TH'),
      LAB_MAP[n.labId]?.thaiName ?? n.labId,
      n.title,
      n.hypothesis,
      n.variablesSummary,
      n.observations,
      n.resultSummary,
      n.conclusion,
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map(esc).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-lab-notebook-${profile.nickname}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSyncLatestToSheet = async () => {
    if (notebooks.length === 0) return;
    setSyncingSheet(true);
    setSyncNotice(null);
    try {
      const res = await syncNotebookToSheet(notebooks[0], profile.nickname, profile.schoolName);
      setSyncNotice({
        ok: res.ok,
        text: res.ok
          ? res.message || 'ส่งสมุดบันทึกล่าสุดลง Google Sheet เรียบร้อยแล้ว'
          : res.error || 'กรุณาตั้งค่าลิงก์ Apps Script ในหน้าสำหรับคุณครูก่อน',
      });
      audioEngine.playSfx(res.ok ? 'stamp' : 'wrong');
    } catch {
      setSyncNotice({ ok: false, text: 'ไม่สามารถเชื่อมต่อ Google Apps Script ได้' });
    } finally {
      setSyncingSheet(false);
    }
  };

  const comparedEntries = compareIds
    .map((id) => notebooks.find((n) => n.id === id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-amber-50/40 pb-12">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Notebook Header */}
        <div className="bg-white rounded-3xl border-2 border-amber-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-900 flex items-center justify-center shadow-sm">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">สมุดบันทึกการทดลองดิจิทัล</h1>
              <p className="text-sm text-slate-600">
                Digital Lab Notebook ของ {profile.nickname} · บันทึกแล้ว {notebooks.length} การทดลอง
              </p>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm((s) => !s)}
              className="btn-soft-3d px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              เพิ่มบันทึกใหม่
            </button>
            <button
              type="button"
              onClick={handleSyncLatestToSheet}
              disabled={notebooks.length === 0 || syncingSheet}
              className="px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-sm font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <CloudUpload className="w-4 h-4" />
              {syncingSheet ? 'กำลังซิงก์...' : 'ส่งลง Google Sheet'}
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={notebooks.length === 0}
              className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-sm font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              ส่งออก CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              พิมพ์ / บันทึก PDF
            </button>
          </div>
        </div>

        {syncNotice && (
          <div
            className={`no-print p-3.5 rounded-2xl border text-xs font-bold ${
              syncNotice.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {syncNotice.text}
          </div>
        )}

        {/* Optional Add New Entry Drawer */}
        {showNewForm && (
          <form
            onSubmit={handleSaveManual}
            className="no-print bg-white rounded-3xl border-2 border-sky-200 p-5 shadow-md space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">เขียนบันทึกการทดลองใหม่</h2>
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ห้องปฏิบัติการ</label>
                <select
                  value={labId}
                  onChange={(e) => setLabId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {VIRTUAL_LABS.map((l) => (
                    <option key={l.id} value={l.id}>
                      ห้องที่ {l.number}: {l.thaiName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ชื่อหัวข้อการทดลอง *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="เช่น ทดลองปรับเกณฑ์ความชื้นดินในฟาร์มอัจฉริยะ"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">สมมติฐาน (คาดการณ์ก่อนทดลอง)</label>
                <textarea
                  rows={2}
                  value={hypothesis}
                  onChange={(e) => setHypothesis(e.target.value)}
                  placeholder="ฉันคิดว่าเมื่อ..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ตัวแปรที่ปรับและค่าที่วัดได้</label>
                <textarea
                  rows={2}
                  value={variablesSummary}
                  onChange={(e) => setVariablesSummary(e.target.value)}
                  placeholder="เช่น เกณฑ์ความชื้น 40%, อุณหภูมิ 30°C"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">สิ่งที่สังเกตเห็นระหว่างทดลอง</label>
                <textarea
                  rows={2}
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  placeholder="สังเกตเห็นปั๊มน้ำทำงานและสุขภาพพืชเพิ่มขึ้น..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ข้อสรุปผลการทดลอง</label>
                <textarea
                  rows={2}
                  value={conclusion}
                  onChange={(e) => setConclusion(e.target.value)}
                  placeholder="สรุปได้ว่า..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="btn-soft-3d px-5 py-2 rounded-xl bg-sky-500 text-white text-sm font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                บันทึกลงสมุด
              </button>
            </div>
          </form>
        )}

        {/* Filter & Compare Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600">กรองตามห้องแล็บ:</span>
            <select
              value={selectedLabFilter}
              onChange={(e) => setSelectedLabFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-sm font-medium"
            >
              <option value="all">ทั้งหมด ({notebooks.length})</option>
              {VIRTUAL_LABS.map((l) => (
                <option key={l.id} value={l.id}>
                  ห้อง {l.number}: {l.thaiName}
                </option>
              ))}
            </select>
          </div>
          <div className="text-xs text-slate-600 flex items-center gap-1.5">
            <Columns2 className="w-4 h-4 text-indigo-500" />
            เลือกได้สูงสุด 2 บันทึกเพื่อเปรียบเทียบผลข้างกัน ({compareIds.length}/2)
            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="text-rose-600 underline ml-1 cursor-pointer"
              >
                ล้างการเปรียบเทียบ
              </button>
            )}
          </div>
        </div>

        {/* Side-by-side Comparison View */}
        {comparedEntries.length === 2 && (
          <section className="bg-indigo-50 rounded-3xl border-2 border-indigo-200 p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-indigo-950 flex items-center gap-2">
              <Columns2 className="w-5 h-5 text-indigo-600" />
              ตารางเปรียบเทียบผลการทดลอง (2 รายการ)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {comparedEntries.map((entry, idx) => (
                <div key={entry.id} className="bg-white rounded-2xl p-4 border border-indigo-100 space-y-2 text-sm">
                  <div className="text-xs font-bold text-indigo-600">
                    การทดลอง #{idx + 1} · {LAB_MAP[entry.labId]?.thaiName ?? entry.labId}
                  </div>
                  <h3 className="font-display font-bold text-slate-900">{entry.title}</h3>
                  <div className="text-xs text-slate-700">
                    <strong>สมมติฐาน:</strong> {entry.hypothesis}
                  </div>
                  <div className="text-xs text-slate-700">
                    <strong>ตัวแปร:</strong> {entry.variablesSummary}
                  </div>
                  <div className="text-xs text-slate-700">
                    <strong>ผลลัพธ์:</strong> {entry.resultSummary}
                  </div>
                  <div className="text-xs text-emerald-800 bg-emerald-50 rounded-xl p-2">
                    <strong>ข้อสรุป:</strong> {entry.conclusion}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Notebook Entries List */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border-2 border-dashed border-amber-300 p-10 text-center space-y-3">
            <FlaskConical className="w-12 h-12 text-amber-400 mx-auto" />
            <h3 className="font-display text-lg font-bold text-slate-800">ยังไม่มีบันทึกการทดลองในสมุด</h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              เข้าทดลองในห้องปฏิบัติการเสมือนจริง 3 มิติ แล้วกดปุ่ม &ldquo;บันทึกลงสมุดทดลอง&rdquo; หรือกดเพิ่มบันทึกใหม่ด้านบน
            </p>
            <button
              type="button"
              onClick={() => openLab('lab08')}
              className="btn-soft-3d px-5 py-2.5 rounded-2xl bg-sky-500 text-white text-sm font-bold cursor-pointer"
            >
              ไปทดลองในห้องฟาร์มอัจฉริยะเลย
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((entry) => {
              const lab = LAB_MAP[entry.labId];
              const isSelectedForCompare = compareIds.includes(entry.id);
              return (
                <article
                  key={entry.id}
                  className={`bg-white rounded-3xl border-2 p-5 shadow-sm space-y-3 transition-all ${
                    isSelectedForCompare ? 'border-indigo-400 ring-2 ring-indigo-100' : 'border-amber-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      {lab && <MascotAvatarBadge mascotId={lab.mascotId} size="sm" />}
                      <div>
                        <div className="text-xs font-bold text-sky-700">
                          {lab ? `ห้อง ${lab.number}: ${lab.thaiName}` : entry.labId}
                          {entry.stageId ? ` · ด่านที่ ${entry.stageId}` : ''}
                        </div>
                        <h3 className="font-display text-base font-bold text-slate-900">{entry.title}</h3>
                        <div className="text-[11px] text-slate-400">
                          {new Date(entry.createdAt).toLocaleString('th-TH')}
                        </div>
                      </div>
                    </div>

                    <div className="no-print flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleCompare(entry.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                          isSelectedForCompare
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                        }`}
                      >
                        {isSelectedForCompare ? 'เลือกเทียบแล้ว' : 'เปรียบเทียบ'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteNotebookEntry(entry.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        title="ลบบันทึกนี้"
                        aria-label="ลบบันทึกนี้"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="bg-amber-50/70 rounded-xl p-2.5">
                      <div className="font-bold text-amber-900">สมมติฐาน</div>
                      <p className="text-slate-700 mt-0.5">{entry.hypothesis}</p>
                    </div>
                    <div className="bg-sky-50/70 rounded-xl p-2.5">
                      <div className="font-bold text-sky-900">ตัวแปรที่ทดลอง</div>
                      <p className="text-slate-700 mt-0.5">{entry.variablesSummary}</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-2.5">
                      <div className="font-bold text-slate-800">สิ่งที่สังเกตและผลลัพธ์</div>
                      <p className="text-slate-700 mt-0.5">{entry.observations}</p>
                      {entry.resultSummary && (
                        <p className="text-sky-700 font-semibold mt-1">{entry.resultSummary}</p>
                      )}
                    </div>
                    <div className="bg-emerald-50/80 rounded-xl p-2.5">
                      <div className="font-bold text-emerald-900">ข้อสรุปทางวิทยาศาสตร์</div>
                      <p className="text-slate-700 mt-0.5">{entry.conclusion}</p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
