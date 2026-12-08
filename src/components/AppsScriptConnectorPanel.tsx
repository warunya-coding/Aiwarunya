import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FolderOpen,
  Link2,
  RefreshCw,
  Sheet,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import {
  GOOGLE_APPS_SCRIPT_TEMPLATE,
  getServerAppsScriptStatus,
  isSafeGoogleDocOrDriveUrl,
  loadAppsScriptConfig,
  saveAppsScriptConfig,
  syncAllDataToAppsScript,
  testAppsScriptConnection,
  type AppsScriptConfig,
} from '../services/appsScriptService';
import { audioEngine } from '../engines/audioEngine';

export const AppsScriptConnectorPanel: React.FC = () => {
  const { profile, notebooks, projects, certificates } = useApp();

  const [config, setConfig] = useState<AppsScriptConfig>(() => loadAppsScriptConfig());
  const [serverStatus, setServerStatus] = useState<{ configuredOnServer: boolean; hasSharedToken: boolean }>({
    configuredOnServer: false,
    hasSharedToken: false,
  });
  const [busyAction, setBusyAction] = useState<'test' | 'sync' | null>(null);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
    driveFileUrl?: string;
    driveFolderUrl?: string;
    spreadsheetUrl?: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showCode, setShowCode] = useState(false);

  useEffect(() => {
    getServerAppsScriptStatus().then(setServerStatus);
  }, []);

  const handleSaveConfig = (partial: Partial<AppsScriptConfig>) => {
    const next = { ...config, ...partial };
    setConfig(next);
    saveAppsScriptConfig(next);
  };

  const handleTest = async () => {
    setBusyAction('test');
    setFeedback(null);
    try {
      const res = await testAppsScriptConnection(config.scriptUrl);
      setConfig(loadAppsScriptConfig());
      setFeedback({
        ok: res.ok,
        message: res.ok ? res.message || 'เชื่อมต่อสำเร็จ!' : res.error || 'เชื่อมต่อไม่สำเร็จ',
        driveFolderUrl: res.driveFolderUrl,
        spreadsheetUrl: res.spreadsheetUrl,
      });
      audioEngine.playSfx(res.ok ? 'stamp' : 'wrong');
    } catch {
      setFeedback({ ok: false, message: 'ไม่สามารถติดต่อเซิร์ฟเวอร์เพื่อทดสอบการเชื่อมต่อได้' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSyncAll = async () => {
    setBusyAction('sync');
    setFeedback(null);
    try {
      const res = await syncAllDataToAppsScript({ profile, notebooks, projects, certificates }, config.scriptUrl);
      setConfig(loadAppsScriptConfig());
      setFeedback({
        ok: res.ok,
        message: res.ok ? res.message || 'ซิงก์ข้อมูลทั้งหมดเรียบร้อยแล้ว!' : res.error || 'ซิงก์ข้อมูลไม่สำเร็จ',
        driveFileUrl: res.driveFileUrl,
        driveFolderUrl: res.driveFolderUrl,
        spreadsheetUrl: res.spreadsheetUrl,
      });
      audioEngine.playSfx(res.ok ? 'celebration' : 'wrong');
    } catch {
      setFeedback({ ok: false, message: 'เกิดข้อผิดพลาดระหว่างส่งข้อมูลไปยัง Google Sheet & Drive' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_TEMPLATE);
      setCopiedCode(true);
      audioEngine.playSfx('click');
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {}
  };

  const handleDownloadCodeGs = () => {
    audioEngine.playSfx('click');
    const blob = new Blob([GOOGLE_APPS_SCRIPT_TEMPLATE], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Code.gs';
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeSpreadsheetUrl = feedback?.spreadsheetUrl || config.lastSpreadsheetUrl;
  const activeDriveFolderUrl = feedback?.driveFolderUrl || config.lastDriveFolderUrl;

  return (
    <div className="space-y-5">
      {/* Main Connector Card */}
      <div className="bg-white rounded-3xl border-2 border-emerald-200 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
              <Sheet className="w-6 h-6 text-emerald-600" />
              เชื่อมต่อ Google Apps Script (Google Sheets &amp; Google Drive)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              เก็บสถิตินักเรียน สมุดบันทึกการทดลอง โครงงาน AI ลงตาราง Google Sheet และบันทึกไฟล์เกียรติบัตร PNG / ไฟล์สำรองลงโฟลเดอร์ Google Drive อัตโนมัติ
            </p>
          </div>
          {serverStatus.configuredOnServer && (
            <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl flex items-center gap-1.5 self-start md:self-auto shrink-0">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              ตั้งค่า URL บนเซิร์ฟเวอร์แล้ว
            </span>
          )}
        </div>

        {/* Web App URL Input */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700">
            ลิงก์ Google Apps Script Web App URL (ลงท้ายด้วย <code className="font-mono-tabular">/exec</code>)
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Link2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                value={config.scriptUrl}
                onChange={(e) => handleSaveConfig({ scriptUrl: e.target.value })}
                placeholder={
                  serverStatus.configuredOnServer
                    ? 'ใช้ค่าเริ่มต้นจากเซิร์ฟเวอร์ (หรือวาง URL ใหม่เพื่อแทนที่)'
                    : 'https://script.google.com/macros/s/AKfycb.../exec'
                }
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border-2 border-slate-200 focus:border-emerald-400 focus:outline-none text-sm font-mono-tabular"
              />
            </div>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={handleTest}
              className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${busyAction === 'test' ? 'animate-spin' : ''}`} />
              {busyAction === 'test' ? 'กำลังทดสอบ...' : 'ทดสอบการเชื่อมต่อ'}
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={handleSyncAll}
              className="btn-soft-3d px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
            >
              <CloudUpload className="w-4 h-4" />
              {busyAction === 'sync' ? 'กำลังซิงก์...' : 'ซิงก์ลง Sheet & Drive ทันที'}
            </button>
          </div>
        </div>

        {/* Auto-sync toggle + Last Sync Info */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 rounded-2xl p-3.5 border border-slate-200">
          <label className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={config.autoSync}
              onChange={(e) => handleSaveConfig({ autoSync: e.target.checked })}
              className="w-4 h-4 accent-emerald-600"
            />
            เปิดซิงก์อัตโนมัติ (ส่งข้อมูลเข้า Google Sheet ทันทีเมื่อนักเรียนผ่านด่าน บันทึกสมุดทดลอง หรือส่งโครงงาน)
          </label>
          {config.lastSyncAt && (
            <span className="text-xs text-slate-500 font-mono-tabular">
              ซิงก์ล่าสุด: {new Date(config.lastSyncAt).toLocaleString('th-TH')}
            </span>
          )}
        </div>

        {/* Status Feedback + Direct Links to Sheet & Drive */}
        {feedback && (
          <div
            className={`p-4 rounded-2xl border-2 text-sm space-y-2 ${
              feedback.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-rose-50 border-rose-200 text-rose-950'
            }`}
          >
            <div className="flex items-start gap-2 font-bold">
              {feedback.ok ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span>{feedback.message}</span>
            </div>
            {feedback.driveFileUrl && isSafeGoogleDocOrDriveUrl(feedback.driveFileUrl) && (
              <div className="pl-7">
                <a
                  href={feedback.driveFileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 underline hover:text-sky-900"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  เปิดดูไฟล์ที่บันทึกลง Google Drive
                </a>
              </div>
            )}
          </div>
        )}

        {/* Quick Open Sheet & Drive Folder buttons */}
        {(isSafeGoogleDocOrDriveUrl(activeSpreadsheetUrl) || isSafeGoogleDocOrDriveUrl(activeDriveFolderUrl)) && (
          <div className="flex flex-wrap items-center gap-2.5">
            {isSafeGoogleDocOrDriveUrl(activeSpreadsheetUrl) && (
              <a
                href={activeSpreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Sheet className="w-4 h-4" />
                เปิด Google Sheet ของโรงเรียน
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {isSafeGoogleDocOrDriveUrl(activeDriveFolderUrl) && (
              <a
                href={activeDriveFolderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <FolderOpen className="w-4 h-4" />
                เปิดโฟลเดอร์ Google Drive
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}
      </div>

      {/* 4-Step Setup Guide & Ready-to-Deploy Code.gs */}
      <div className="bg-white rounded-3xl border-2 border-indigo-100 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <Code2 className="w-5 h-5 text-indigo-600" />
              โค้ด Google Apps Script สำเร็จรูป (Code.gs) สำหรับ Google Sheet + Drive
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              สร้าง 4 แท็บใน Google Sheet อัตโนมัติ (Student_Progress, Lab_Notebooks, AI_Projects, Certificates_Log) และสร้างโฟลเดอร์เก็บรูปเกียรติบัตรใน Google Drive
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCode}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              {copiedCode ? 'คัดลอกโค้ด Code.gs แล้ว!' : 'คัดลอกโค้ด Code.gs'}
            </button>
            <button
              type="button"
              onClick={handleDownloadCodeGs}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              ดาวน์โหลดไฟล์ Code.gs
            </button>
            <button
              type="button"
              onClick={() => setShowCode((s) => !s)}
              className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold cursor-pointer"
            >
              {showCode ? 'ซ่อนโค้ด' : 'ดูโค้ดทั้งหมด'}
            </button>
          </div>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <li className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-slate-700 space-y-1">
            <strong className="text-sky-900 block">ขั้นที่ 1: เปิด Google Sheet</strong>
            สร้าง Google Sheet ใหม่ในบัญชี Google ของครู แล้วคลิกเมนู <strong>ส่วนขยาย (Extensions) → Apps Script</strong>
          </li>
          <li className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-slate-700 space-y-1">
            <strong className="text-indigo-900 block">ขั้นที่ 2: วางโค้ด Code.gs</strong>
            กดปุ่ม &ldquo;คัดลอกโค้ด Code.gs&rdquo; ด้านบน ลบโค้ดเดิมในหน้า Apps Script แล้ววางแทน กดบันทึก
          </li>
          <li className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-slate-700 space-y-1">
            <strong className="text-emerald-900 block">ขั้นที่ 3: ทำให้ใช้งานได้ (Deploy)</strong>
            กด <strong>ทำให้ใช้งานได้ → รายการใหม่ → เว็บแอป</strong> ตั้งค่าผู้เข้าถึงเป็น <strong>ทุกคน (Anyone)</strong> แล้วกดอนุญาตสิทธิ์ Sheet &amp; Drive
          </li>
          <li className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-slate-700 space-y-1">
            <strong className="text-amber-900 block">ขั้นที่ 4: นำ URL มาวาง</strong>
            คัดลอกลิงก์เว็บแอป (<code className="font-mono-tabular">.../exec</code>) มาวางในช่องด้านบน แล้วกด <strong>ทดสอบการเชื่อมต่อ</strong>
          </li>
        </ol>

        {showCode && (
          <pre className="bg-slate-900 text-slate-100 rounded-2xl p-4 text-xs font-mono-tabular overflow-x-auto max-h-[380px] overflow-y-auto leading-relaxed">
            {GOOGLE_APPS_SCRIPT_TEMPLATE}
          </pre>
        )}
      </div>
    </div>
  );
};
