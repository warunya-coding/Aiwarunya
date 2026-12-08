import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCopy,
  CloudUpload,
  Download,
  GraduationCap,
  Plus,
  Settings2,
  Upload,
  Users,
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
import type { GradeLevel } from '../types/app';
import { CURRICULUM_MAPPING, LAB_MAP } from '../data/curriculum';
import { audioEngine } from '../engines/audioEngine';
import { AppsScriptConnectorPanel } from './AppsScriptConnectorPanel';

export const TeacherDashboardView: React.FC = () => {
  const {
    classrooms,
    classroomMembers,
    createClassroom,
    updateClassroomSettings,
    addClassroomMembers,
    projects,
    gradeProjectAsTeacher,
    notebooks,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'classrooms' | 'analytics' | 'curriculum' | 'apps_script'>('classrooms');
  const [selectedClassId, setSelectedClassId] = useState<string>(classrooms[0]?.id ?? '');

  // Create classroom form
  const [newClassName, setNewClassName] = useState('');
  const [newSchoolName, setNewSchoolName] = useState('โรงเรียนหนองบัววิทยายน');
  const [newGrade, setNewGrade] = useState<GradeLevel>('p5');

  // Roster paste/import
  const [rosterInput, setRosterInput] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Project grading form state
  const [gradeInputs, setGradeInputs] = useState<Record<string, { score: number; feedback: string }>>({});

  const activeClass = classrooms.find((c) => c.id === selectedClassId) ?? classrooms[0] ?? null;
  const activeMembers = useMemo(
    () => (activeClass ? classroomMembers.filter((m) => m.classroomId === activeClass.id) : []),
    [classroomMembers, activeClass],
  );

  const handleCreateClassroom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    const created = createClassroom(newClassName, newSchoolName, newGrade);
    setSelectedClassId(created.id);
    setNewClassName('');
    audioEngine.playSfx('stamp');
  };

  const handleImportRoster = () => {
    if (!activeClass || !rosterInput.trim()) return;
    const names = rosterInput
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length > 0) {
      addClassroomMembers(activeClass.id, names);
      setRosterInput('');
      audioEngine.playSfx('stamp');
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {}
  };

  const handleExportClassroomCSV = () => {
    if (!activeClass) return;
    const headers = ['ชื่อนักเรียน', 'ระดับชั้น', 'XP', 'ดาวสะสม', 'ด่านที่ผ่าน', 'Pre-test (%)', 'Post-test (%)', 'พัฒนาการ (+%)'];
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = activeMembers.map((m) => [
      m.nickname,
      m.grade === 'p4' ? 'ป.4' : m.grade === 'p5' ? 'ป.5' : 'ป.6',
      m.xp,
      m.stars,
      m.completedStagesCount,
      m.preTestPercent,
      m.postTestPercent,
      m.postTestPercent - m.preTestPercent,
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map(esc).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `classroom-report-${activeClass.joinCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const chartData = activeMembers.map((m) => ({
    name: m.nickname.replace(' (ตัวอย่าง)', ''),
    PreTest: m.preTestPercent,
    PostTest: m.postTestPercent,
  }));

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 pb-12">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Header */}
        <div className="bg-white rounded-3xl border-2 border-indigo-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">ศูนย์บริหารการสอนสำหรับคุณครู</h1>
              <p className="text-sm text-slate-600">
                จัดการห้องเรียน กำหนดเกณฑ์ผ่านด่าน ติดตามคะแนน Pre/Post-test ตรวจโครงงาน AI และคู่มือหลักสูตร สสวท.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'classrooms', label: 'ห้องเรียนและรายชื่อ', icon: Users },
              { id: 'analytics', label: 'วิเคราะห์ผล & ตรวจงาน', icon: BarChart3 },
              { id: 'curriculum', label: 'หลักสูตร สสวท. & คู่มือ', icon: BookOpen },
              { id: 'apps_script', label: 'Google Sheet & Drive', icon: CloudUpload },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as typeof activeTab)}
                  className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer ${
                    activeTab === t.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-indigo-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: CLASSROOMS & ROSTER */}
        {activeTab === 'classrooms' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Create & Select Classroom */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white rounded-3xl border-2 border-slate-100 p-5 shadow-sm space-y-3">
                <h2 className="font-display text-base font-bold text-slate-900">ห้องเรียนของฉัน ({classrooms.length})</h2>
                <div className="space-y-2">
                  {classrooms.map((cls) => (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() => setSelectedClassId(cls.id)}
                      className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                        activeClass?.id === cls.id
                          ? 'border-indigo-500 bg-indigo-50'
                          : 'border-slate-200 hover:border-indigo-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display font-bold text-slate-900 text-sm">{cls.name}</span>
                        <span className="font-mono-tabular text-xs font-extrabold text-indigo-700 bg-white px-2 py-0.5 rounded-lg border border-indigo-200">
                          {cls.joinCode}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        {cls.grade === 'p4' ? 'ป.4' : cls.grade === 'p5' ? 'ป.5' : 'ป.6'} · เกณฑ์ผ่าน {cls.passThreshold}%
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Create Classroom Form */}
              <form
                onSubmit={handleCreateClassroom}
                className="bg-white rounded-3xl border-2 border-indigo-100 p-5 shadow-sm space-y-3"
              >
                <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-indigo-600" />
                  สร้างห้องเรียนใหม่
                </h3>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">ชื่อห้องเรียน *</label>
                  <input
                    type="text"
                    required
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                    placeholder="เช่น ห้องวิทยาการคำนวณ ป.6/2"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">ชื่อโรงเรียน</label>
                  <input
                    type="text"
                    value={newSchoolName}
                    onChange={(e) => setNewSchoolName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">ระดับชั้น</label>
                  <select
                    value={newGrade}
                    onChange={(e) => setNewGrade(e.target.value as GradeLevel)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="p4">ประถมศึกษาปีที่ 4 (ป.4)</option>
                    <option value="p5">ประถมศึกษาปีที่ 5 (ป.5)</option>
                    <option value="p6">ประถมศึกษาปีที่ 6 (ป.6)</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="btn-soft-3d w-full py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-display text-sm font-bold cursor-pointer"
                >
                  สร้างห้องเรียนและสุ่มรหัสเข้าห้อง
                </button>
              </form>
            </div>

            {/* Right: Active Classroom Controls & Roster */}
            <div className="lg:col-span-8 space-y-4">
              {activeClass && (
                <>
                  <div className="bg-white rounded-3xl border-2 border-indigo-100 p-5 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-xl font-bold text-slate-900">{activeClass.name}</h2>
                        <div className="text-xs text-slate-500">{activeClass.schoolName}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyCode(activeClass.joinCode)}
                          className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <ClipboardCopy className="w-4 h-4" />
                          {copiedCode === activeClass.joinCode ? 'คัดลอกรหัสแล้ว!' : `รหัสเข้าห้อง: ${activeClass.joinCode}`}
                        </button>
                        <button
                          type="button"
                          onClick={handleExportClassroomCSV}
                          className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                          ส่งออกรายงาน CSV
                        </button>
                      </div>
                    </div>

                    {/* Teacher Pass Threshold & Stage Unlock Controls */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 rounded-2xl p-4 border border-slate-200">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                          <span className="flex items-center gap-1">
                            <Settings2 className="w-3.5 h-3.5 text-indigo-600" />
                            เกณฑ์คะแนนผ่านด่าน (Pass Threshold)
                          </span>
                          <span className="font-mono-tabular text-indigo-700">{activeClass.passThreshold}%</span>
                        </div>
                        <input
                          type="range"
                          min={60}
                          max={100}
                          step={5}
                          value={activeClass.passThreshold}
                          onChange={(e) =>
                            updateClassroomSettings(activeClass.id, { passThreshold: Number(e.target.value) })
                          }
                          className="w-full accent-indigo-600"
                        />
                        <div className="text-[11px] text-slate-500">ค่าเริ่มต้น 80% (ปรับได้ตั้งแต่ 60%–100%)</div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                          <span>จำนวนด่านสูงสุดที่เปิดให้เข้าถึง</span>
                          <span className="font-mono-tabular text-indigo-700">
                            ด่าน 1–{activeClass.unlockedStagesMax}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={36}
                          step={1}
                          value={activeClass.unlockedStagesMax}
                          onChange={(e) =>
                            updateClassroomSettings(activeClass.id, { unlockedStagesMax: Number(e.target.value) })
                          }
                          className="w-full accent-indigo-600"
                        />
                        <div className="text-[11px] text-slate-500">ควบคุมขอบเขตบทเรียนรายสัปดาห์ได้ตามแผนการสอน</div>
                      </div>
                    </div>

                    {/* Add / Import CSV Roster */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-700">
                        เพิ่มรายชื่อนักเรียน (พิมพ์ชื่อเล่นคั่นด้วยขึ้นบรรทัดใหม่ หรือคัดลอกจาก CSV)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <textarea
                          rows={2}
                          value={rosterInput}
                          onChange={(e) => setRosterInput(e.target.value)}
                          placeholder="ตัวอย่าง: น้องใบเฟิร์น, น้องกัปตัน, น้องข้าวหอม"
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
                        />
                        <button
                          type="button"
                          onClick={handleImportRoster}
                          className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <Upload className="w-4 h-4" />
                          เพิ่มรายชื่อ
                        </button>
                      </div>
                    </div>

                    {/* Roster Table */}
                    <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 text-slate-700">
                          <tr>
                            <th className="p-3 font-bold">นักเรียน</th>
                            <th className="p-3 font-bold">ด่านที่ผ่าน</th>
                            <th className="p-3 font-bold">ดาว</th>
                            <th className="p-3 font-bold">Pre-test</th>
                            <th className="p-3 font-bold">Post-test</th>
                            <th className="p-3 font-bold">พัฒนาการ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {activeMembers.map((m) => {
                            const diff = m.postTestPercent - m.preTestPercent;
                            return (
                              <tr key={m.id} className="hover:bg-slate-50">
                                <td className="p-3 font-bold text-slate-900">{m.nickname}</td>
                                <td className="p-3 font-mono-tabular">{m.completedStagesCount} ด่าน</td>
                                <td className="p-3 font-mono-tabular text-amber-600 font-bold">{m.stars} ★</td>
                                <td className="p-3 font-mono-tabular">{m.preTestPercent}%</td>
                                <td className="p-3 font-mono-tabular font-bold text-emerald-700">{m.postTestPercent}%</td>
                                <td className="p-3 font-mono-tabular font-bold text-sky-700">
                                  {diff >= 0 ? `+${diff}%` : `${diff}%`}
                                </td>
                              </tr>
                            );
                          })}
                          {activeMembers.length === 0 && (
                            <tr>
                              <td colSpan={6} className="p-6 text-center text-slate-400">
                                ยังไม่มีรายชื่อนักเรียนในห้องนี้
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: ANALYTICS & PROJECT GRADING */}
        {activeTab === 'analytics' && (
          <div className="space-y-5">
            {/* Pre vs Post Chart */}
            <div className="bg-white rounded-3xl border-2 border-slate-100 p-5 shadow-sm">
              <h2 className="font-display text-lg font-bold text-slate-900 mb-1">
                กราฟเปรียบเทียบผลสัมฤทธิ์ก่อนเรียน–หลังเรียนรายบุคคล ({activeClass?.name ?? 'ห้องเรียน'})
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                แสดงคะแนน Pre-test เทียบกับ Post-test ของสมาชิกในห้องเรียน
              </p>
              <div className="w-full h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="PreTest" name="ก่อนเรียน (%)" fill="#94A3B8" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="PostTest" name="หลังเรียน (%)" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Project Grading & Notebook Inspection */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white rounded-3xl border-2 border-slate-100 p-5 shadow-sm space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  ตรวจและให้คะแนนโครงงาน AI ของนักเรียน ({projects.length})
                </h2>
                {projects.length === 0 ? (
                  <p className="text-sm text-slate-500">ยังไม่มีโครงงานที่นักเรียนส่งเข้ามาในเซสชันนี้</p>
                ) : (
                  <div className="space-y-3">
                    {projects.map((p) => {
                      const draft = gradeInputs[p.id] ?? {
                        score: p.teacherScore ?? p.selfScore,
                        feedback: p.teacherFeedback ?? '',
                      };
                      return (
                        <div key={p.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                          <div className="flex items-center justify-between">
                            <strong className="text-sm text-slate-900">{p.title}</strong>
                            <span className="font-bold text-indigo-700">
                              ประเมินตนเอง {p.selfScore}/100 · สถานะ: {p.status}
                            </span>
                          </div>
                          <p className="text-slate-600">{p.problem}</p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={draft.score}
                              onChange={(e) =>
                                setGradeInputs((prev) => ({
                                  ...prev,
                                  [p.id]: { ...draft, score: Number(e.target.value) },
                                }))
                              }
                              className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white font-mono-tabular font-bold"
                              placeholder="คะแนน /100"
                            />
                            <input
                              type="text"
                              value={draft.feedback}
                              onChange={(e) =>
                                setGradeInputs((prev) => ({
                                  ...prev,
                                  [p.id]: { ...draft, feedback: e.target.value },
                                }))
                              }
                              className="sm:col-span-2 px-3 py-1.5 rounded-xl border border-slate-300 bg-white"
                              placeholder="ข้อเสนอแนะจากคุณครู..."
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              gradeProjectAsTeacher(p.id, draft.score, draft.feedback, true);
                              audioEngine.playSfx('stamp');
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            บันทึกคะแนนและอนุมัติโครงงาน
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-3xl border-2 border-slate-100 p-5 shadow-sm space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  ตรวจสอบสมุดบันทึกการทดลอง ({notebooks.length})
                </h2>
                {notebooks.length === 0 ? (
                  <p className="text-sm text-slate-500">ยังไม่มีสมุดบันทึกการทดลองที่บันทึกไว้</p>
                ) : (
                  <div className="space-y-2.5 max-h-[380px] overflow-y-auto">
                    {notebooks.map((nb) => (
                      <div key={nb.id} className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200 text-xs space-y-1">
                        <div className="font-bold text-slate-900">
                          {nb.title} ({LAB_MAP[nb.labId]?.thaiName ?? nb.labId})
                        </div>
                        <div className="text-slate-700">
                          <strong>สมมติฐาน:</strong> {nb.hypothesis}
                        </div>
                        <div className="text-emerald-800">
                          <strong>ข้อสรุป:</strong> {nb.conclusion}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: IPST CURRICULUM MAPPING & TEACHING GUIDES */}
        {activeTab === 'curriculum' && (
          <div className="bg-white rounded-3xl border-2 border-indigo-100 p-5 sm:p-6 shadow-sm space-y-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                ตารางเชื่อมโยงหลักสูตรตามแนวทาง สสวท. (ป.4–ป.6) และกิจกรรม Unplugged
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                แยกประเภทระหว่างเนื้อหาหลักที่อ้างอิงแนวทางวิทยาการคำนวณ/ปัญญาประดิษฐ์ สสวท. กับเนื้อหาเสริม AI Literacy อย่างโปร่งใส (แพลตฟอร์มนี้เป็นสื่อการเรียนรู้เสริม มิใช่เอกสารรับรองอย่างเป็นทางการของ สสวท.)
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-indigo-50 text-indigo-950">
                  <tr>
                    <th className="p-3 font-bold">หน่วย / หัวข้อ</th>
                    <th className="p-3 font-bold">ประเภท</th>
                    <th className="p-3 font-bold">ชั้น</th>
                    <th className="p-3 font-bold">ด่าน &amp; ห้องแล็บ</th>
                    <th className="p-3 font-bold">ผลลัพธ์การเรียนรู้</th>
                    <th className="p-3 font-bold">กิจกรรม Unplugged ในห้องเรียน</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {CURRICULUM_MAPPING.map((row) => (
                    <tr key={row.unitNumber} className="hover:bg-slate-50 align-top">
                      <td className="p-3">
                        <div className="font-bold text-slate-900">
                          หน่วยที่ {row.unitNumber}: {row.topicName}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{row.keyConcepts}</div>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-lg font-bold text-[11px] ${
                            row.category.includes('หลัก')
                              ? 'bg-sky-100 text-sky-800'
                              : 'bg-violet-100 text-violet-800'
                          }`}
                        >
                          {row.category.includes('หลัก') ? 'แนวทางหลัก สสวท.' : 'เสริม AI Literacy'}
                        </span>
                      </td>
                      <td className="p-3 font-bold whitespace-nowrap">{row.grade}</td>
                      <td className="p-3 whitespace-nowrap font-mono-tabular">
                        <div>{row.stages}</div>
                        <div className="text-slate-500">{row.labs}</div>
                      </td>
                      <td className="p-3 text-slate-700">{row.learningOutcomes}</td>
                      <td className="p-3 text-emerald-800 bg-emerald-50/30">{row.unpluggedActivity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: GOOGLE APPS SCRIPT (SHEETS & DRIVE) */}
        {activeTab === 'apps_script' && <AppsScriptConnectorPanel />}
      </div>
    </div>
  );
};
