import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Award,
  CheckCircle2,
  CloudUpload,
  Download,
  ExternalLink,
  Lock,
  Printer,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { CERTIFICATE_SPECS } from '../data/curriculum';
import type { CertificateRecord, CertificateType } from '../types/app';
import { GraduationHall3DScene } from '../three/scenes/GraduationHall3DScene';
import { audioEngine } from '../engines/audioEngine';
import { isSafeGoogleDocOrDriveUrl, uploadCertificateToDrive } from '../services/appsScriptService';

async function drawThaiCertificateCanvas(canvas: HTMLCanvasElement, cert: CertificateRecord) {
  try {
    await document.fonts.ready;
  } catch {}

  const W = 1754; // A4 Landscape @ 150 DPI crisp ratio
  const H = 1240;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const spec = CERTIFICATE_SPECS.find((s) => s.type === cert.certificateType);
  const accent = spec?.accentColor ?? '#0EA5E9';

  // Background cream-ivory paper gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#FFFDF7');
  bgGrad.addColorStop(0.5, '#F8FAFC');
  bgGrad.addColorStop(1, '#F0F9FF');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative circuit lines in corners
  ctx.strokeStyle = 'rgba(14, 165, 233, 0.14)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(60 + i * 36, 60);
    ctx.lineTo(60 + i * 36, 170 - i * 20);
    ctx.lineTo(180 + i * 36, 170 - i * 20);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(W - 60 - i * 36, H - 60);
    ctx.lineTo(W - 60 - i * 36, H - 170 + i * 20);
    ctx.lineTo(W - 180 - i * 36, H - 170 + i * 20);
    ctx.stroke();
  }

  // Outer Gold & Accent Double Frame
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 14;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.strokeRect(68, 68, W - 136, H - 136);

  // Top Emblem Circle
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(W / 2, 162, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px "Kodchasan", "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AI 3D', W / 2, 174);

  // Main Certificate Headings
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 54px "Kodchasan", "Noto Sans Thai", sans-serif';
  ctx.fillText('เกียรติบัตรแสดงความสำเร็จ', W / 2, 275);

  ctx.fillStyle = '#475569';
  ctx.font = '600 24px "Noto Sans Thai", sans-serif';
  ctx.fillText('AI ADVENTURE & VIRTUAL LAB 3D · CERTIFICATE OF ACHIEVEMENT', W / 2, 322);

  ctx.fillStyle = '#334155';
  ctx.font = '500 28px "Noto Sans Thai", sans-serif';
  ctx.fillText('ขอมอบเกียรติบัตรฉบับนี้ให้ไว้เพื่อแสดงว่า', W / 2, 392);

  // Student Full Name
  ctx.fillStyle = '#0369A1';
  ctx.font = 'bold 64px "Kodchasan", "Noto Sans Thai", sans-serif';
  ctx.fillText(cert.studentName, W / 2, 485);

  // Underline beneath name
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 360, 508);
  ctx.lineTo(W / 2 + 360, 508);
  ctx.stroke();

  // School Name
  ctx.fillStyle = '#334155';
  ctx.font = '600 30px "Noto Sans Thai", sans-serif';
  ctx.fillText(cert.schoolName, W / 2, 560);

  // Achievement Description
  ctx.fillStyle = '#1E293B';
  ctx.font = '500 28px "Noto Sans Thai", sans-serif';
  ctx.fillText('ได้ผ่านการเรียนรู้ ทดลองในห้องปฏิบัติการเสมือนจริง และประเมินผลตามเกณฑ์', W / 2, 628);

  // Certificate Rank Badge Box
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(W / 2 - 370, 660, 740, 88, 22);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px "Kodchasan", "Noto Sans Thai", sans-serif';
  ctx.fillText(
    `${spec?.thaiTitle ?? cert.certificateType} (${spec?.englishTitle ?? ''})`,
    W / 2,
    716,
  );

  // Grade & Score
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 26px "Noto Sans Thai", sans-serif';
  ctx.fillText(
    `ระดับชั้น: ${cert.gradeLabel}   ·   คะแนนรวมผ่านเกณฑ์: ${cert.scorePercent}%   ·   ออกให้ ณ วันที่ ${new Date(
      cert.issuedAt,
    ).toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' })}`,
    W / 2,
    808,
  );

  // Signer Area (Center-Left)
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 220, 965);
  ctx.lineTo(W / 2 + 220, 965);
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 28px "Noto Sans Thai", sans-serif';
  ctx.fillText(`(${cert.signerName})`, W / 2, 1012);

  ctx.fillStyle = '#475569';
  ctx.font = '500 23px "Noto Sans Thai", sans-serif';
  ctx.fillText(cert.signerTitle, W / 2, 1052);

  // Explicit Honest Issuer Disclaimer (Never claims official IPST endorsement)
  ctx.fillStyle = '#64748B';
  ctx.font = '500 18px "Noto Sans Thai", sans-serif';
  ctx.fillText(
    'เกียรติบัตรนี้ออกโดยแพลตฟอร์มการเรียนรู้และสถานศึกษาเพื่อรับรองผลการเรียนรู้ภายในห้องเรียน (มิใช่เอกสารรับรองอย่างเป็นทางการของ สสวท.)',
    W / 2,
    1122,
  );

  // Serial Number (Bottom Left)
  ctx.textAlign = 'left';
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 20px "IBM Plex Mono", monospace';
  ctx.fillText(`SERIAL: ${cert.serialNumber}`, 115, 1060);

  // Real QR Code (Bottom Right)
  try {
    const qrPayload = `AI-ADVENTURE-3D|${cert.serialNumber}|${cert.certificateType}|${cert.scorePercent}%|${cert.issuedAt.slice(0, 10)}`;
    const qrDataUrl = await QRCode.toDataURL(qrPayload, {
      width: 150,
      margin: 1,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    });
    const img = new Image();
    await new Promise<void>((resolve) => {
      img.onload = () => resolve();
      img.onerror = () => resolve();
      img.src = qrDataUrl;
    });
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(W - 265, 920, 152, 152);
    ctx.drawImage(img, W - 264, 921, 150, 150);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#475569';
    ctx.font = '500 16px "Noto Sans Thai", sans-serif';
    ctx.fillText('ตรวจสอบรหัสอ้างอิง', W - 189, 1096);
  } catch {
    // QR fallback ignored gracefully
  }
}

export const CertificateSystemView: React.FC = () => {
  const {
    profile,
    certificates,
    checkCertificateEligibility,
    issueCertificate,
    graphicsSettings,
    a11ySettings,
  } = useApp();

  const [studentName, setStudentName] = useState(profile.nickname);
  const [schoolName, setSchoolName] = useState(profile.schoolName || 'โรงเรียนหนองบัววิทยายน');
  const [signerName, setSignerName] = useState('ครูวรัญญา สกุณา');
  const [signerTitle, setSignerTitle] = useState('ครูผู้สอนวิชาวิทยาการคำนวณ โรงเรียนหนองบัววิทยายน');

  const [selectedCert, setSelectedCert] = useState<CertificateRecord | null>(certificates[0] ?? null);
  const [showCeremony, setShowCeremony] = useState(false);
  const [driveUploading, setDriveUploading] = useState(false);
  const [driveResult, setDriveResult] = useState<{ ok: boolean; message: string; url?: string } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (selectedCert && canvasRef.current) {
      drawThaiCertificateCanvas(canvasRef.current, selectedCert);
    }
  }, [selectedCert]);

  const handleIssue = (type: CertificateType) => {
    const rec = issueCertificate(type, studentName, schoolName, signerName, signerTitle);
    if (rec) {
      audioEngine.playSfx('fanfare');
      setSelectedCert(rec);
      setShowCeremony(true);
    }
  };

  const handleDownloadPng = () => {
    if (!canvasRef.current || !selectedCert) return;
    audioEngine.playSfx('click');
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `certificate-${selectedCert.certificateType}-${selectedCert.serialNumber}.png`;
    a.click();
  };

  const handleUploadDrive = async () => {
    if (!canvasRef.current || !selectedCert) return;
    setDriveUploading(true);
    setDriveResult(null);
    try {
      const pngDataUrl = canvasRef.current.toDataURL('image/png');
      const res = await uploadCertificateToDrive(selectedCert, pngDataUrl);
      setDriveResult({
        ok: res.ok,
        message: res.ok ? res.message || 'บันทึกลง Google Drive เรียบร้อยแล้ว' : res.error || 'อัปโหลดไม่สำเร็จ (ตั้งค่า Apps Script ที่เมนูสำหรับคุณครูก่อน)',
        url: res.driveFileUrl,
      });
      audioEngine.playSfx(res.ok ? 'stamp' : 'wrong');
    } catch {
      setDriveResult({ ok: false, message: 'ไม่สามารถเชื่อมต่อ Google Apps Script ได้ กรุณาตั้งค่า URL ในเมนูสำหรับคุณครู' });
    } finally {
      setDriveUploading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-amber-50/50 via-white to-violet-50/40 pb-12">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Header */}
        <div className="no-print bg-white rounded-3xl border-2 border-amber-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-sm">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">หอเกียรติยศและเกียรติบัตร</h1>
              <p className="text-sm text-slate-600">
                เกียรติบัตรจะปลดล็อกเฉพาะเมื่อผ่านเกณฑ์ครบทุกเงื่อนไขจริง (ด่าน + แบบทดสอบหลังเรียน + โครงงาน AI)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowCeremony(true)}
            className="px-4 py-2 rounded-2xl bg-violet-100 hover:bg-violet-200 text-violet-900 text-sm font-bold flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
          >
            <Sparkles className="w-4 h-4" />
            ชมหอพิธีมอบเกียรติบัตร 3 มิติ
          </button>
        </div>

        {/* Name & Signer Inputs */}
        <div className="no-print bg-white rounded-3xl border-2 border-slate-100 p-5 shadow-sm space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900">
            ข้อมูลสำหรับพิมพ์ลงบนเกียรติบัตร (กรอกเมื่อพร้อมรับเกียรติบัตร)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">ชื่อ–นามสกุล หรือ ชื่อเล่นนักเรียน</label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">ชื่อโรงเรียน / สถานศึกษา</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">ชื่อผู้ลงนาม (ครู/ผู้อำนวยการ)</label>
              <input
                type="text"
                value={signerName}
                onChange={(e) => setSignerName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">ตำแหน่งผู้ลงนาม</label>
              <input
                type="text"
                value={signerTitle}
                onChange={(e) => setSignerTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
            หมายเหตุ: เกียรติบัตรนี้ออกโดยแพลตฟอร์มการเรียนรู้และสถานศึกษาของท่าน มิใช่เอกสารรับรองอย่างเป็นทางการจาก สสวท.
          </p>
        </div>

        {/* 4 Certificate Cards with Strict Mastery Checklist */}
        <div className="no-print grid grid-cols-1 md:grid-cols-2 gap-4">
          {CERTIFICATE_SPECS.map((spec) => {
            const elig = checkCertificateEligibility(spec.type);
            const issued = certificates.find((c) => c.certificateType === spec.type);
            return (
              <div
                key={spec.type}
                className={`bg-white rounded-3xl border-2 p-5 shadow-sm flex flex-col justify-between gap-4 ${
                  issued ? 'border-emerald-300' : elig.eligible ? 'border-amber-300' : 'border-slate-200'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className="text-xs font-extrabold text-white px-2.5 py-1 rounded-lg"
                        style={{ backgroundColor: spec.accentColor }}
                      >
                        {spec.gradeLabel}
                      </span>
                      <h3 className="font-display text-lg font-bold text-slate-900 mt-2">{spec.thaiTitle}</h3>
                      <div className="text-xs font-semibold text-slate-500">{spec.englishTitle}</div>
                    </div>
                    {issued ? (
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-xl flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />
                        ออกแล้ว
                      </span>
                    ) : elig.eligible ? (
                      <span className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-xl">
                        พร้อมรับ!
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-xl flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        ยังไม่ครบเกณฑ์
                      </span>
                    )}
                  </div>

                  {/* Requirement Checklist */}
                  <div className="bg-slate-50 rounded-2xl p-3.5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span>ผ่านด่านประจำระดับ ({elig.stagesRequired} ด่าน)</span>
                      <strong className={elig.stagesPassedCount >= elig.stagesRequired ? 'text-emerald-700' : 'text-slate-600'}>
                        {elig.stagesPassedCount}/{elig.stagesRequired}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{spec.type === 'ai_grand_master' ? 'ข้อสอบประมวลความรู้ (≥80%)' : 'แบบทดสอบหลังเรียน Post-test (≥80%)'}</span>
                      <strong className={(elig.postTestScore ?? 0) >= 80 ? 'text-emerald-700' : 'text-slate-600'}>
                        {elig.postTestScore !== null ? `${elig.postTestScore}%` : 'ยังไม่ได้สอบ'}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>โครงงาน AI ผ่านเกณฑ์ (≥80 คะแนน)</span>
                      <strong className={(elig.projectScore ?? 0) >= 80 ? 'text-emerald-700' : 'text-slate-600'}>
                        {elig.projectScore !== null ? `${elig.projectScore}/100` : 'ยังไม่มีโครงงาน'}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {issued ? (
                    <button
                      type="button"
                      onClick={() => setSelectedCert(issued)}
                      className="btn-soft-3d w-full py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-display text-sm font-bold cursor-pointer"
                    >
                      เปิดดู / ดาวน์โหลดเกียรติบัตร
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!elig.eligible}
                      onClick={() => handleIssue(spec.type)}
                      className="btn-soft-3d w-full py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-display text-sm font-bold cursor-pointer disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed"
                    >
                      {elig.eligible ? 'ออกเกียรติบัตรและเข้าพิธีรับรางวัล' : 'ผ่านเงื่อนไขด้านบนให้ครบเพื่อปลดล็อก'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* High-Res Thai A4 Landscape Certificate Canvas Preview & Export */}
        {selectedCert && (
          <section className="certificate-print-area bg-white rounded-3xl border-2 border-amber-300 p-5 shadow-md space-y-4">
            <div className="no-print flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  ตัวอย่างเกียรติบัตร A4 แนวนอน (Serial: {selectedCert.serialNumber})
                </h2>
                <p className="text-xs text-slate-500">
                  เรนเดอร์ด้วยฟอนต์ภาษาไทย Kodchasan &amp; Noto Sans Thai คมชัดพร้อม QR Code อ้างอิง
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleUploadDrive}
                  disabled={driveUploading}
                  className="btn-soft-3d px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <CloudUpload className="w-4 h-4" />
                  {driveUploading ? 'กำลังบันทึก...' : 'บันทึกลง Google Drive'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="btn-soft-3d px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  ดาวน์โหลด PNG (A4)
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  พิมพ์ / บันทึก PDF
                </button>
              </div>
            </div>

            {driveResult && (
              <div
                className={`no-print p-3.5 rounded-2xl text-xs font-bold flex flex-wrap items-center justify-between gap-2 border ${
                  driveResult.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                <span>{driveResult.message}</span>
                {driveResult.url && isSafeGoogleDocOrDriveUrl(driveResult.url) && (
                  <a
                    href={driveResult.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sky-700 underline"
                  >
                    เปิดไฟล์ใน Google Drive <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}

            <div className="w-full overflow-x-auto flex justify-center">
              <canvas
                ref={canvasRef}
                className="w-full max-w-[1000px] h-auto rounded-2xl border border-slate-200 shadow-lg"
              />
            </div>
          </section>
        )}

        {/* 3D Graduation Hall Modal */}
        {showCeremony && (
          <div
            className="no-print fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="bg-white rounded-3xl max-w-4xl w-full border-4 border-amber-300 overflow-hidden shadow-2xl">
              <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-600 px-6 py-4 flex items-center justify-between text-white">
                <div>
                  <h3 className="font-display text-xl font-bold">
                    หอพิธีมอบเกียรติบัตร 3 มิติ (AI Graduation Hall)
                  </h3>
                  <p className="text-xs text-sky-100">
                    หุ่นยนต์ AI LAB FRIENDS ทั้ง 6 ตัวร่วมแสดงความยินดีกับความสำเร็จของนักสำรวจ AI!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCeremony(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  ข้าม / ปิด
                </button>
              </div>
              <div className="w-full h-[380px] sm:h-[440px]">
                <GraduationHall3DScene graphics={graphicsSettings} reduceMotion={a11ySettings.reduceMotion} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
