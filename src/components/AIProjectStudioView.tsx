import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FolderKanban,
  Lightbulb,
  Plus,
  Puzzle,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { AIProject, GradeLevel } from '../types/app';
import { MascotCompanion } from './MascotCompanion';
import { audioEngine } from '../engines/audioEngine';

const PROJECT_TEMPLATES: Record<
  GradeLevel,
  {
    title: string;
    problem: string;
    goal: string;
    targetUsers: string;
    dataPlan: string;
    modelDesign: string;
    testResult: string;
    ethicsSafety: string;
  }
> = {
  p4: {
    title: 'โครงงาน AI ผู้ช่วยจำแนกผลไม้และอุปกรณ์การเรียน (ป.4)',
    problem: 'นักเรียนใหม่ในโรงอาหารหรือห้องเรียนมักสับสนชนิดผลไม้และแยกขยะไม่ถูกถัง',
    goal: 'ออกแบบแนวคิด AI จำแนกสิ่งของจากสีและรูปร่างให้แยกได้ถูกต้องอย่างน้อย 80%',
    targetUsers: 'นักเรียนระดับประถมศึกษา ป.1–ป.6 และคุณครูประจำชั้น',
    dataPlan: 'เก็บข้อมูลภาพและคุณลักษณะสิ่งของ 30 ตัวอย่าง (สี รูปร่าง ขนาด) โดยไม่ถ่ายติดใบหน้าบุคคล',
    modelDesign: 'Input: ภาพ/สี/รูปร่าง → Process: เปรียบเทียบลักษณะเด่น → Output: แสดงชื่อหมวดหมู่พร้อมคำแนะนำ',
    testResult: 'ทดลองจำแนกตัวอย่างใหม่ 10 ชิ้น แยกถูกต้อง 9 ชิ้น (90%) และพบว่าควรเพิ่มภาพมุมเอียง',
    ethicsSafety: 'ไม่เก็บข้อมูลส่วนตัวหรือภาพใบหน้านักเรียน และให้มนุษย์ตรวจสอบผลสุดท้ายเสมอ',
  },
  p5: {
    title: 'โครงงาน AI ฟาร์มอัจฉริยะและคัดแยกขยะรีไซเคิล (ป.5)',
    problem: 'แปลงผักโรงเรียนบางวันดินแห้งเกินไปและขยะขวดพลาสติกถูกทิ้งปนกับขยะทั่วไป',
    goal: 'สร้างโมเดล Decision Tree / KNN ที่แนะนำการรดน้ำและจำแนกขยะได้อย่างแม่นยำ >= 85%',
    targetUsers: 'ชุมนุมเกษตรโรงเรียนและนักเรียนในโรงเรียน',
    dataPlan: 'เก็บข้อมูลความชื้นดิน อุณหภูมิ แสงแดด และคุณลักษณะขยะ 4 หมวด พร้อมทำความสะอาดข้อมูลซ้ำและค่าผิดพลาด',
    modelDesign: 'ใช้เงื่อนไขต้นไม้ตัดสินใจสำหรับฟาร์มอัจฉริยะ และโมเดล KNN (K=3) สำหรับคัดแยกประเภทสิ่งของ',
    testResult: 'ทดสอบเปรียบเทียบ K=3 กับ K=5 และทดสอบเกณฑ์ความชื้นดิน 40% ทำให้พืชสุขภาพดีขึ้นและประหยัดน้ำ',
    ethicsSafety: 'ตรวจสอบความสมดุลของข้อมูลทุกประเภทไม่ให้เกิดอคติ และออกแบบระบบหยุดฉุกเฉินเมื่อปั๊มน้ำขัดข้อง',
  },
  p6: {
    title: 'โครงงานนวัตกรรม AI Vision & หุ่นยนต์ผู้ช่วยโรงเรียนปลอดภัย (ป.6)',
    problem: 'การตรวจคัดแยกวัสดุในห้องวิทย์และการแจ้งเตือนพื้นที่ปลอดภัยในโรงเรียนต้องใช้เวลาตรวจสอบมาก',
    goal: 'สร้างต้นแบบระบบรู้จำภาพร่วมกับชุดคำสั่งบล็อกควบคุมหุ่นยนต์ และแนวทางการใช้ Generative AI อย่างรับผิดชอบ',
    targetUsers: 'นักเรียน คุณครู และเจ้าหน้าที่ห้องปฏิบัติการโรงเรียน',
    dataPlan: 'สร้างชุดข้อมูลภาพ 3–4 คลาสในแสงสว่างหลากหลายมุม พร้อมแยกข้อมูล Train 80% / Test 20%',
    modelDesign: 'สกัดคุณลักษณะสีและความสว่างส่งเข้าตัวจำแนก KNN เชื่อมต่อเงื่อนไขคำสั่งหุ่นยนต์อัตโนมัติ',
    testResult: 'ทดสอบด้วยภาพใหม่ในหลายสภาพแสง วัดความแม่นยำและวิเคราะห์ข้อผิดพลาดจากแสงสะท้อน',
    ethicsSafety: 'เคารพความเป็นส่วนตัว ไม่ใช้ภาพบุคคลโดยไม่ได้รับอนุญาต ตรวจสอบข้อเท็จจริงจาก GenAI และอ้างอิงแหล่งที่มา',
  },
};

export const AIProjectStudioView: React.FC = () => {
  const { profile, projects, saveProject, sayAsMascot } = useApp();
  const [activeTab, setActiveTab] = useState<'builder' | 'gallery'>('builder');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);

  const [grade, setGrade] = useState<GradeLevel>(profile.grade);
  const [title, setTitle] = useState('');
  const [problem, setProblem] = useState('');
  const [goal, setGoal] = useState('');
  const [targetUsers, setTargetUsers] = useState('');
  const [dataPlan, setDataPlan] = useState('');
  const [modelDesign, setModelDesign] = useState('');
  const [testResult, setTestResult] = useState('');
  const [ethicsSafety, setEthicsSafety] = useState('');

  // 100-point 6-criteria Self-Evaluation Rubric
  const [rubric, setRubric] = useState({
    problem: 12, // /15
    data: 16, // /20
    design: 16, // /20
    testing: 16, // /20
    ethics: 12, // /15
    presentation: 8, // /10
  });

  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const selfScore = useMemo(
    () => rubric.problem + rubric.data + rubric.design + rubric.testing + rubric.ethics + rubric.presentation,
    [rubric],
  );

  const applyTemplate = (g: GradeLevel) => {
    audioEngine.playSfx('click');
    const tpl = PROJECT_TEMPLATES[g];
    setGrade(g);
    setTitle(tpl.title);
    setProblem(tpl.problem);
    setGoal(tpl.goal);
    setTargetUsers(tpl.targetUsers);
    setDataPlan(tpl.dataPlan);
    setModelDesign(tpl.modelDesign);
    setTestResult(tpl.testResult);
    setEthicsSafety(tpl.ethicsSafety);
    setRubric({ problem: 14, data: 17, design: 17, testing: 17, ethics: 14, presentation: 9 });
    setSavedNotice('เติมแนวทางโครงงานตัวอย่างแล้ว! หนูสามารถแก้ไขให้เป็นไอเดียของตัวเองได้เลย');
  };

  const loadForEdit = (p: AIProject) => {
    setEditingId(p.id);
    setGrade(p.grade);
    setTitle(p.title);
    setProblem(p.problem);
    setGoal(p.goal);
    setTargetUsers(p.targetUsers);
    setDataPlan(p.dataPlan);
    setModelDesign(p.modelDesign);
    setTestResult(p.testResult);
    setEthicsSafety(p.ethicsSafety);
    setRubric(p.rubric);
    setActiveTab('builder');
  };

  const resetBuilder = () => {
    setEditingId(undefined);
    setTitle('');
    setProblem('');
    setGoal('');
    setTargetUsers('');
    setDataPlan('');
    setModelDesign('');
    setTestResult('');
    setEthicsSafety('');
    setRubric({ problem: 12, data: 16, design: 16, testing: 16, ethics: 12, presentation: 8 });
  };

  const handleSave = (status: 'draft' | 'submitted') => {
    if (!title.trim() || !problem.trim()) {
      setSavedNotice('กรุณากรอกอย่างน้อย "ชื่อโครงงาน" และ "ปัญหาที่อยากแก้ไข" ก่อนบันทึกนะ');
      return;
    }
    const saved = saveProject({
      id: editingId,
      grade,
      title: title.trim(),
      problem: problem.trim(),
      goal: goal.trim(),
      targetUsers: targetUsers.trim(),
      dataPlan: dataPlan.trim(),
      modelDesign: modelDesign.trim(),
      testResult: testResult.trim(),
      ethicsSafety: ethicsSafety.trim(),
      rubric,
      selfScore,
      status,
    });
    setEditingId(saved.id);
    if (status === 'submitted') {
      audioEngine.playSfx('celebration');
      sayAsMascot(
        'aibot',
        `สุดยอดเลย! ส่งโครงงาน "${saved.title}" เรียบร้อยแล้ว คะแนนประเมินตนเอง ${selfScore}/100 คะแนน`,
        'celebrating',
      );
      setSavedNotice(`ส่งโครงงานเรียบร้อยแล้ว! (คะแนนประเมินตนเอง ${selfScore}/100 คะแนน)`);
    } else {
      audioEngine.playSfx('stamp');
      setSavedNotice('บันทึกร่างโครงงานเรียบร้อยแล้ว');
    }
  };

  const rubricFields: Array<{
    key: keyof typeof rubric;
    label: string;
    max: number;
    desc: string;
  }> = [
    { key: 'problem', label: '1. ความชัดเจนของปัญหาและเป้าหมาย', max: 15, desc: 'ระบุปัญหาใกล้ตัวและผู้ใช้ชัดเจน' },
    { key: 'data', label: '2. คุณภาพและการเตรียมข้อมูล', max: 20, desc: 'เก็บข้อมูลตรงประเด็น สะอาด หลากหลาย' },
    { key: 'design', label: '3. การออกแบบแนวคิด/โมเดล AI', max: 20, desc: 'อธิบาย Input → Process → Output ชัดเจน' },
    { key: 'testing', label: '4. การทดสอบและการปรับปรุงผล', max: 20, desc: 'มีการทดลองจริง วิเคราะห์จุดผิดพลาด' },
    { key: 'ethics', label: '5. จริยธรรม ความปลอดภัย และความเป็นส่วนตัว', max: 15, desc: 'ไม่ละเมิดข้อมูลส่วนบุคคล ลดอคติ' },
    { key: 'presentation', label: '6. การนำเสนอและการสื่อสาร', max: 10, desc: 'เรียบเรียงอ่านเข้าใจง่าย เห็นคุณค่า' },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-emerald-50/40 pb-12">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Header */}
        <div className="bg-white rounded-3xl border-2 border-emerald-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-sm">
              <Puzzle className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">AI Project Studio</h1>
              <p className="text-sm text-slate-600">
                สตูดิโอออกแบบโครงงานปัญญาประดิษฐ์สำหรับ ป.4–ป.6 พร้อมเกณฑ์รูบริก 100 คะแนน (เกณฑ์รับเกียรติบัตร ≥ 80 คะแนน)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('builder')}
              className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'builder' ? 'bg-emerald-500 text-white shadow-sm' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <Plus className="w-4 h-4" />
              ออกแบบโครงงาน
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('gallery')}
              className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'gallery' ? 'bg-emerald-500 text-white shadow-sm' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <FolderKanban className="w-4 h-4" />
              คลังโครงงานของฉัน ({projects.length})
            </button>
          </div>
        </div>

        {activeTab === 'builder' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Guided Project Builder Form */}
            <div className="lg:col-span-8 bg-white rounded-3xl border-2 border-emerald-100 p-5 sm:p-6 shadow-sm space-y-5">
              {/* Grade & Template Quick Fill */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-600">ระดับชั้นโครงงาน:</span>
                  {(['p4', 'p5', 'p6'] as GradeLevel[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGrade(g)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                        grade === g
                          ? 'bg-emerald-500 text-white border-emerald-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {g === 'p4' ? 'ป.4' : g === 'p5' ? 'ป.5' : 'ป.6'}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => applyTemplate(grade)}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lightbulb className="w-4 h-4" />
                    ใช้โครงร่างตัวอย่าง ({grade === 'p4' ? 'ป.4' : grade === 'p5' ? 'ป.5' : 'ป.6'})
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetBuilder}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer"
                    >
                      สร้างโครงงานใหม่
                    </button>
                  )}
                </div>
              </div>

              {savedNotice && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>{savedNotice}</span>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1">1. ชื่อโครงงาน AI *</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="เช่น AI ผู้ช่วยคัดแยกขยะรีไซเคิลประจำโรงเรียน"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 focus:border-emerald-400 focus:outline-none text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1">2. ปัญหาที่พบในชีวิตประจำวัน *</label>
                    <textarea
                      rows={3}
                      value={problem}
                      onChange={(e) => setProblem(e.target.value)}
                      placeholder="ปัญหาอะไรที่หนูอยากใช้ AI เข้ามาช่วยแก้?"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-emerald-400 focus:outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1">3. เป้าหมายและกลุ่มผู้ใช้</label>
                    <textarea
                      rows={2}
                      value={goal}
                      onChange={(e) => setGoal(e.target.value)}
                      placeholder="เป้าหมายความสำเร็จของโครงงาน"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-emerald-400 focus:outline-none text-sm mb-2"
                    />
                    <input
                      type="text"
                      value={targetUsers}
                      onChange={(e) => setTargetUsers(e.target.value)}
                      placeholder="กลุ่มผู้ใช้ เช่น เพื่อนในห้องเรียน คุณครู ครอบครัว"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1">4. แผนการเก็บและทำความสะอาดข้อมูล</label>
                    <textarea
                      rows={3}
                      value={dataPlan}
                      onChange={(e) => setDataPlan(e.target.value)}
                      placeholder="ใช้ข้อมูลอะไรบ้าง? กี่ตัวอย่าง? ตรวจสอบความถูกต้องอย่างไร?"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1">
                      5. การออกแบบระบบ (Input → Process → Output)
                    </label>
                    <textarea
                      rows={3}
                      value={modelDesign}
                      onChange={(e) => setModelDesign(e.target.value)}
                      placeholder="รับข้อมูลเข้าอะไร? ใช้กฎ/Decision Tree/KNN อย่างไร? แสดงผลอะไร?"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1">6. ผลการทดสอบและแนวทางปรับปรุง</label>
                    <textarea
                      rows={3}
                      value={testResult}
                      onChange={(e) => setTestResult(e.target.value)}
                      placeholder="ทดลองแล้วแม่นกี่เปอร์เซ็นต์? พบข้อผิดพลาดอะไรและจะปรับปรุงอย่างไร?"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-teal-600" />
                      7. จริยธรรม ความเป็นส่วนตัว และความปลอดภัย
                    </label>
                    <textarea
                      rows={3}
                      value={ethicsSafety}
                      onChange={(e) => setEthicsSafety(e.target.value)}
                      placeholder="ปกป้องข้อมูลส่วนบุคคลและลดอคติของ AI อย่างไร?"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleSave('draft')}
                  className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  บันทึกร่าง
                </button>
                <button
                  type="button"
                  onClick={() => handleSave('submitted')}
                  className="btn-soft-3d px-6 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-display font-bold text-sm flex items-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  ส่งโครงงานและบันทึกคะแนน ({selfScore}/100)
                </button>
              </div>
            </div>

            {/* Right: 100-Point Self-Evaluation Rubric */}
            <div className="lg:col-span-4 space-y-4">
              <MascotCompanion
                mascotId="shield"
                message="อย่าลืมตรวจสอบข้อ 7 เรื่องความปลอดภัยและความเป็นส่วนตัวนะ โครงงาน AI ที่ดีต้องช่วยคนได้จริงและไม่ละเมิดสิทธิ์ใคร!"
                compact
              />

              <div className="bg-white rounded-3xl border-2 border-emerald-200 p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    ประเมินตนเองตามเกณฑ์รูบริก
                  </h2>
                  <span
                    className={`font-display text-xl font-extrabold font-mono-tabular ${
                      selfScore >= 80 ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {selfScore} / 100
                  </span>
                </div>

                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      selfScore >= 80 ? 'bg-emerald-500' : 'bg-amber-400'
                    }`}
                    style={{ width: `${selfScore}%` }}
                  />
                </div>

                <div className="space-y-3">
                  {rubricFields.map((f) => (
                    <div key={f.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">{f.label}</span>
                        <span className="font-mono-tabular font-bold text-emerald-700">
                          {rubric[f.key]}/{f.max}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={f.max}
                        value={rubric[f.key]}
                        onChange={(e) => setRubric((prev) => ({ ...prev, [f.key]: Number(e.target.value) }))}
                        className="w-full accent-emerald-500"
                      />
                      <div className="text-[11px] text-slate-500">{f.desc}</div>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl bg-slate-50 p-3 text-xs text-slate-600">
                  {selfScore >= 80 ? (
                    <span className="text-emerald-700 font-bold flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      ผ่านเกณฑ์โครงงาน ≥ 80 คะแนน (ใช้ประกอบการขอรับเกียรติบัตรได้!)
                    </span>
                  ) : (
                    <span>ปรับปรุงรายละเอียดโครงงานและประเมินให้ได้อย่างน้อย 80 คะแนนเพื่อผ่านเกณฑ์รับเกียรติบัตร</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Project Gallery */
          <div className="space-y-4">
            {projects.length === 0 ? (
              <div className="bg-white rounded-3xl border-2 border-dashed border-emerald-300 p-10 text-center space-y-3">
                <Puzzle className="w-12 h-12 text-emerald-400 mx-auto" />
                <h3 className="font-display text-lg font-bold text-slate-800">ยังไม่มีโครงงานที่บันทึกไว้</h3>
                <p className="text-sm text-slate-600">
                  เริ่มออกแบบโครงงาน AI แรกของหนูได้เลย มีโครงร่างตัวอย่างให้ทั้ง ป.4, ป.5 และ ป.6
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('builder')}
                  className="btn-soft-3d px-5 py-2.5 rounded-2xl bg-emerald-500 text-white text-sm font-bold cursor-pointer"
                >
                  ไปหน้าออกแบบโครงงาน
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {projects.map((p) => {
                  const finalScore = p.teacherScore ?? p.selfScore;
                  const statusLabel =
                    p.status === 'approved' ? 'คุณครูรับรองแล้ว' : p.status === 'submitted' ? 'ส่งแล้ว' : 'ฉบับร่าง';
                  return (
                    <div
                      key={p.id}
                      className="bg-white rounded-3xl border-2 border-emerald-100 p-5 shadow-sm flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-emerald-700">
                            {p.grade === 'p4' ? 'ป.4' : p.grade === 'p5' ? 'ป.5' : 'ป.6'} · {statusLabel}
                          </span>
                          <span className="font-mono-tabular text-sm font-extrabold text-amber-600 flex items-center gap-1">
                            <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                            {finalScore}/100
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-slate-900">{p.title}</h3>
                        <p className="text-xs text-slate-600 line-clamp-2">
                          <strong>ปัญหา:</strong> {p.problem}
                        </p>
                        {p.modelDesign && (
                          <p className="text-xs text-slate-600 line-clamp-2">
                            <strong>การออกแบบ:</strong> {p.modelDesign}
                          </p>
                        )}
                        {p.teacherFeedback && (
                          <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-xs text-indigo-900">
                            <strong>คำแนะนำจากคุณครู:</strong> {p.teacherFeedback}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <span className="text-[11px] text-slate-400">
                          อัปเดต {new Date(p.updatedAt).toLocaleDateString('th-TH')}
                        </span>
                        <button
                          type="button"
                          onClick={() => loadForEdit(p)}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold cursor-pointer"
                        >
                          เปิดดู / แก้ไข
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
