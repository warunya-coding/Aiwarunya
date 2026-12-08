import React, { useMemo, useState } from 'react';
import {
  Database,
  Download,
  FileText,
  Info,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { QUESTION_BANK } from '../data/questionBank';
import { STAGES } from '../data/stages';
import { VIRTUAL_LABS } from '../data/curriculum';

export const AdminDashboardView: React.FC = () => {
  const { isAdminUser, firebaseUser, firestoreConnected, profile, notebooks, projects, certificates, classrooms } = useApp();

  const [activeTab, setActiveTab] = useState<'questions' | 'backup' | 'diagnostics'>('questions');
  const [searchQuery, setSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState<'all' | 'p4' | 'p5' | 'p6'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'stage_quiz' | 'pre_test' | 'post_test' | 'comprehensive'>('all');

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return QUESTION_BANK.filter((item) => {
      if (gradeFilter !== 'all' && item.grade !== gradeFilter) return false;
      if (typeFilter !== 'all' && item.quizType !== typeFilter) return false;
      if (q && !item.question.toLowerCase().includes(q) && !item.id.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [searchQuery, gradeFilter, typeFilter]);

  const handleExportSystemBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: '1.0.0',
      summary: {
        stagesCount: STAGES.length,
        labsCount: VIRTUAL_LABS.length,
        questionBankCount: QUESTION_BANK.length,
      },
      profile,
      notebooks,
      projects,
      certificates,
      classrooms,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-adventure-3d-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isAdminUser) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl border-2 border-rose-200 max-w-lg w-full p-6 text-center space-y-3 shadow-sm">
          <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
          <h1 className="font-display text-xl font-bold text-slate-900">จำกัดสิทธิ์เฉพาะผู้ดูแลระบบ (Admin Only)</h1>
          <p className="text-sm text-slate-600">
            กรุณาเข้าสู่ระบบด้วยบัญชีผู้ดูแลระบบที่ได้รับอนุญาตเพื่อเข้าถึงเครื่องมือจัดการคลังข้อสอบและการสำรองข้อมูล
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 pb-12">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Header */}
        <div className="bg-white rounded-3xl border-2 border-violet-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-violet-600 text-white flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">แผงควบคุมผู้ดูแลระบบ (Admin Console)</h1>
              <p className="text-sm text-slate-600">
                ผู้ดูแล: {firebaseUser?.email ?? 'Admin'} · คลังข้อสอบทั้งหมด {QUESTION_BANK.length} ข้อ · 36 ด่าน · 15 ห้องปฏิบัติการ
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'questions', label: `คลังข้อสอบ (${QUESTION_BANK.length})`, icon: FileText },
              { id: 'backup', label: 'สำรองข้อมูล JSON', icon: Database },
              { id: 'diagnostics', label: 'สถานะและข้อจำกัดระบบ', icon: Info },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as typeof activeTab)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    activeTab === t.id ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-violet-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab 1: Question Bank Explorer */}
        {activeTab === 'questions' && (
          <div className="bg-white rounded-3xl border-2 border-slate-100 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาคำถามหรือรหัสข้อสอบ..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <select
                value={gradeFilter}
                onChange={(e) => setGradeFilter(e.target.value as typeof gradeFilter)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="all">ทุกระดับชั้น</option>
                <option value="p4">ป.4</option>
                <option value="p5">ป.5</option>
                <option value="p6">ป.6</option>
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="all">ทุกประเภท ({QUESTION_BANK.length})</option>
                <option value="stage_quiz">ท้ายด่าน (360)</option>
                <option value="pre_test">ก่อนเรียน Pre-test (60)</option>
                <option value="post_test">หลังเรียน Post-test (60)</option>
                <option value="comprehensive">ประมวลความรู้ (30)</option>
              </select>

              <span className="text-xs font-bold text-slate-500 font-mono-tabular">
                พบ {filteredQuestions.length} ข้อ
              </span>
            </div>

            <div className="max-h-[520px] overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-2xl">
              {filteredQuestions.slice(0, 120).map((item) => (
                <div key={item.id} className="p-3.5 text-sm space-y-1 hover:bg-slate-50">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono-tabular">
                    <strong className="text-violet-700">{item.id}</strong>
                    <span>· {item.grade}</span>
                    <span>· {item.quizType}</span>
                    <span>· {item.difficulty}</span>
                    {item.stageId && <span>· ด่าน {item.stageId}</span>}
                  </div>
                  <div className="font-bold text-slate-900">{item.question}</div>
                  <div className="text-xs text-emerald-700">
                    เฉลย: {item.options[item.correctIndex]}
                  </div>
                </div>
              ))}
              {filteredQuestions.length > 120 && (
                <div className="p-3 text-center text-xs text-slate-500">
                  แสดง 120 รายการแรกจากทั้งหมด {filteredQuestions.length} ข้อ — กรุณาใช้ช่องค้นหาเพื่อกรองเพิ่มเติม
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: JSON Backup */}
        {activeTab === 'backup' && (
          <div className="bg-white rounded-3xl border-2 border-slate-100 p-6 shadow-sm space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">สำรองข้อมูลระบบและผลงาน (JSON Export)</h2>
            <p className="text-sm text-slate-600">
              ดาวน์โหลดสำเนาโปรไฟล์ สมุดบันทึกการทดลอง โครงงาน AI เกียรติบัตร และห้องเรียนปัจจุบันเป็นไฟล์ JSON
            </p>
            <button
              type="button"
              onClick={handleExportSystemBackup}
              className="btn-soft-3d px-5 py-3 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-display text-sm font-bold flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              ดาวน์โหลดไฟล์สำรองข้อมูล (.json)
            </button>
          </div>
        )}

        {/* Tab 3: Honest Diagnostics & Limitations */}
        {activeTab === 'diagnostics' && (
          <div className="bg-white rounded-3xl border-2 border-slate-100 p-6 shadow-sm space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">รายงานความโปร่งใสและข้อจำกัดของระบบ</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-900">การเชื่อมต่อ Firebase Firestore</div>
                <div className="text-xs text-slate-600">
                  สถานะปัจจุบัน: <strong>{firestoreConnected ? 'พร้อมใช้งาน (เชื่อมต่อได้)' : 'โหมดออฟไลน์ / Guest LocalStorage'}</strong>
                </div>
                <p className="text-xs text-slate-500">
                  ผู้เรียนที่ยังไม่เข้าสู่ระบบสามารถใช้งานได้ครบถ้วนโดยบันทึกไว้ในเบราว์เซอร์ และซิงก์ขึ้นคลาวด์เมื่อลงชื่อเข้าใช้ Google
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-900">โหมดการทำงานของห้องปฏิบัติการ 15 ห้อง</div>
                <p className="text-xs text-slate-600">
                  Lab 08 ใช้แบบจำลองฟาร์มเชิงคำนวณจริง · Lab 09/10/11 ใช้ Decision Tree &amp; KNN ในเบราว์เซอร์จริง · Lab 12 ใช้ตัวแปลบล็อกภาษาไทยจริง · Lab 13 ใช้ API ฝั่งเซิร์ฟเวอร์ที่ปลอดภัยพร้อมโหมดจำลองสำรองหากยังไม่ได้ตั้งค่าคีย์
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-900">เสียงพากย์ภาษาไทยและกราฟิก 3 มิติ</div>
                <p className="text-xs text-slate-600">
                  เสียงพากย์ใช้ Web Speech API ของเบราว์เซอร์ (คุณภาพเสียงขึ้นกับอุปกรณ์) โดยมีแถบคำบรรยายภาษาไทยเสมอ ส่วนฉาก 3 มิติมีโหมด 2D Fallback สำหรับเครื่องที่ไม่มี WebGL
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-900">ขอบเขตการอ้างอิงหลักสูตรและเกียรติบัตร</div>
                <p className="text-xs text-slate-600">
                  เนื้อหาออกแบบให้สอดคล้องกับแนวทางวิทยาการคำนวณระดับประถมศึกษา (สสวท.) และทักษะ AI Literacy โดยเกียรติบัตรออกโดยสถานศึกษา/แพลตฟอร์ม ไม่ใช่เอกสารรับรองอย่างเป็นทางการของ สสวท.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
