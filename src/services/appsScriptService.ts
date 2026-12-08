import type {
  AIProject,
  CertificateRecord,
  LabNotebookEntry,
  StudentProfileState,
} from '../types/app';
import { LAB_MAP } from '../data/curriculum';

const STORAGE_KEY_APPS_SCRIPT = 'ai_adventure_3d_apps_script_cfg_v1';

export interface AppsScriptConfig {
  scriptUrl: string;
  autoSync: boolean;
  lastSyncAt?: string;
  lastDriveFolderUrl?: string;
  lastSpreadsheetUrl?: string;
}

export interface AppsScriptResponse {
  ok: boolean;
  message?: string;
  error?: string;
  sheetName?: string;
  driveFileUrl?: string;
  driveFolderUrl?: string;
  spreadsheetUrl?: string;
}

export function loadAppsScriptConfig(): AppsScriptConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_APPS_SCRIPT);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppsScriptConfig>;
      return {
        scriptUrl: typeof parsed.scriptUrl === 'string' ? parsed.scriptUrl : '',
        autoSync: Boolean(parsed.autoSync),
        lastSyncAt: parsed.lastSyncAt,
        lastDriveFolderUrl: parsed.lastDriveFolderUrl,
        lastSpreadsheetUrl: parsed.lastSpreadsheetUrl,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { scriptUrl: '', autoSync: false };
}

export function saveAppsScriptConfig(cfg: AppsScriptConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY_APPS_SCRIPT, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export function isSafeGoogleDocOrDriveUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'drive.google.com' || parsed.hostname === 'docs.google.com')
    );
  } catch {
    return false;
  }
}

export async function getServerAppsScriptStatus(): Promise<{ configuredOnServer: boolean; hasSharedToken: boolean }> {
  try {
    const res = await fetch('/api/apps-script/status');
    if (!res.ok) return { configuredOnServer: false, hasSharedToken: false };
    return (await res.json()) as { configuredOnServer: boolean; hasSharedToken: boolean };
  } catch {
    return { configuredOnServer: false, hasSharedToken: false };
  }
}

async function callAppsScript(
  action: 'ping' | 'sync_progress' | 'sync_notebook' | 'sync_project' | 'upload_certificate' | 'sync_all',
  payload: Record<string, unknown>,
  overrideUrl?: string,
): Promise<AppsScriptResponse> {
  const cfg = loadAppsScriptConfig();
  const scriptUrl = (overrideUrl ?? cfg.scriptUrl).trim();

  const res = await fetch('/api/apps-script/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scriptUrl, action, payload }),
  });

  const data = (await res.json()) as AppsScriptResponse;
  if (data.ok) {
    saveAppsScriptConfig({
      ...cfg,
      scriptUrl: scriptUrl || cfg.scriptUrl,
      lastSyncAt: new Date().toISOString(),
      lastDriveFolderUrl: data.driveFolderUrl || cfg.lastDriveFolderUrl,
      lastSpreadsheetUrl: data.spreadsheetUrl || cfg.lastSpreadsheetUrl,
    });
  }
  return data;
}

export async function testAppsScriptConnection(overrideUrl?: string): Promise<AppsScriptResponse> {
  return callAppsScript('ping', { app: 'AI ADVENTURE & VIRTUAL LAB 3D' }, overrideUrl);
}

export async function syncStudentProgressToSheet(
  profile: StudentProfileState,
  overrideUrl?: string,
): Promise<AppsScriptResponse> {
  const passedStages = Object.values(profile.stages).filter((s) => s.quizPassed).length;
  return callAppsScript(
    'sync_progress',
    {
      uid: profile.uid,
      nickname: profile.nickname,
      schoolName: profile.schoolName,
      grade: profile.grade === 'p4' ? 'ป.4' : profile.grade === 'p5' ? 'ป.5' : 'ป.6',
      classroomCode: profile.classroomCode || '-',
      xp: profile.xp,
      stars: profile.stars,
      crystals: profile.crystals,
      passedStages,
      stampedLabs: Object.keys(profile.labStamps).length,
      badgesCount: profile.badges.length,
      preTest: JSON.stringify(profile.preTestScores),
      postTest: JSON.stringify(profile.postTestScores),
      comprehensiveScore: profile.comprehensiveScore ?? '',
      updatedAt: profile.updatedAt,
    },
    overrideUrl,
  );
}

export async function syncNotebookToSheet(
  entry: LabNotebookEntry,
  studentNickname: string,
  schoolName: string,
  overrideUrl?: string,
): Promise<AppsScriptResponse> {
  return callAppsScript(
    'sync_notebook',
    {
      id: entry.id,
      studentNickname,
      schoolName,
      labId: entry.labId,
      labName: LAB_MAP[entry.labId]?.thaiName ?? entry.labId,
      stageId: entry.stageId ?? '',
      title: entry.title,
      hypothesis: entry.hypothesis,
      variablesSummary: entry.variablesSummary,
      observations: entry.observations,
      resultSummary: entry.resultSummary,
      conclusion: entry.conclusion,
      createdAt: entry.createdAt,
    },
    overrideUrl,
  );
}

export async function syncProjectToSheet(
  project: AIProject,
  studentNickname: string,
  schoolName: string,
  overrideUrl?: string,
): Promise<AppsScriptResponse> {
  return callAppsScript(
    'sync_project',
    {
      id: project.id,
      studentNickname,
      schoolName,
      grade: project.grade === 'p4' ? 'ป.4' : project.grade === 'p5' ? 'ป.5' : 'ป.6',
      title: project.title,
      problem: project.problem,
      goal: project.goal,
      targetUsers: project.targetUsers,
      dataPlan: project.dataPlan,
      modelDesign: project.modelDesign,
      testResult: project.testResult,
      ethicsSafety: project.ethicsSafety,
      selfScore: project.selfScore,
      teacherScore: project.teacherScore ?? '',
      teacherFeedback: project.teacherFeedback ?? '',
      status: project.status,
      updatedAt: project.updatedAt,
    },
    overrideUrl,
  );
}

export async function uploadCertificateToDrive(
  cert: CertificateRecord,
  pngDataUrl: string,
  overrideUrl?: string,
): Promise<AppsScriptResponse> {
  const base64 = pngDataUrl.replace(/^data:image\/png;base64,/, '');
  return callAppsScript(
    'upload_certificate',
    {
      id: cert.id,
      serialNumber: cert.serialNumber,
      certificateType: cert.certificateType,
      studentName: cert.studentName,
      schoolName: cert.schoolName,
      gradeLabel: cert.gradeLabel,
      scorePercent: cert.scorePercent,
      signerName: cert.signerName,
      issuedAt: cert.issuedAt,
      fileName: `Certificate_${cert.serialNumber}_${cert.studentName.replace(/\s+/g, '_')}.png`,
      pngBase64: base64,
    },
    overrideUrl,
  );
}

export async function syncAllDataToAppsScript(
  bundle: {
    profile: StudentProfileState;
    notebooks: LabNotebookEntry[];
    projects: AIProject[];
    certificates: CertificateRecord[];
  },
  overrideUrl?: string,
): Promise<AppsScriptResponse> {
  const passedStages = Object.values(bundle.profile.stages).filter((s) => s.quizPassed).length;
  return callAppsScript(
    'sync_all',
    {
      profile: {
        uid: bundle.profile.uid,
        nickname: bundle.profile.nickname,
        schoolName: bundle.profile.schoolName,
        grade: bundle.profile.grade === 'p4' ? 'ป.4' : bundle.profile.grade === 'p5' ? 'ป.5' : 'ป.6',
        classroomCode: bundle.profile.classroomCode || '-',
        xp: bundle.profile.xp,
        stars: bundle.profile.stars,
        crystals: bundle.profile.crystals,
        passedStages,
        stampedLabs: Object.keys(bundle.profile.labStamps).length,
        badgesCount: bundle.profile.badges.length,
        preTest: JSON.stringify(bundle.profile.preTestScores),
        postTest: JSON.stringify(bundle.profile.postTestScores),
        comprehensiveScore: bundle.profile.comprehensiveScore ?? '',
      },
      notebooks: bundle.notebooks.map((n) => ({
        id: n.id,
        labName: LAB_MAP[n.labId]?.thaiName ?? n.labId,
        stageId: n.stageId ?? '',
        title: n.title,
        hypothesis: n.hypothesis,
        variablesSummary: n.variablesSummary,
        observations: n.observations,
        resultSummary: n.resultSummary,
        conclusion: n.conclusion,
        createdAt: n.createdAt,
      })),
      projects: bundle.projects.map((p) => ({
        id: p.id,
        grade: p.grade === 'p4' ? 'ป.4' : p.grade === 'p5' ? 'ป.5' : 'ป.6',
        title: p.title,
        problem: p.problem,
        modelDesign: p.modelDesign,
        ethicsSafety: p.ethicsSafety,
        selfScore: p.selfScore,
        teacherScore: p.teacherScore ?? '',
        status: p.status,
      })),
      certificatesCount: bundle.certificates.length,
    },
    overrideUrl,
  );
}

/**
 * Ready-to-deploy Google Apps Script (Code.gs) for Google Sheets + Google Drive.
 * Teachers simply paste this into Extensions -> Apps Script of any Google Sheet and Deploy as Web App.
 */
export const GOOGLE_APPS_SCRIPT_TEMPLATE = `/**
 * AI ADVENTURE & VIRTUAL LAB 3D — Google Sheets & Google Drive Connector
 * พัฒนาโดย ครูวรัญญา สกุณา โรงเรียนหนองบัววิทยายน
 *
 * วิธีติดตั้ง (4 ขั้นตอน):
 * 1. สร้าง Google Sheet ใหม่ -> ไปที่เมนู ส่วนขยาย (Extensions) > Apps Script
 * 2. ลบโค้ดเดิมทั้งหมด แล้ววางโค้ดนี้ลงไป กดบันทึก (Ctrl+S)
 * 3. กด "ทำให้ใช้งานได้" (Deploy) > "การทำให้ใช้งานได้รายการใหม่" (New deployment) > เลือกประเภท "เว็บแอป" (Web app)
 *    - ดำเนินการในฐานะ (Execute as): ฉัน (Me)
 *    - ผู้ที่มีสิทธิ์เข้าถึง (Who has access): ทุกคน (Anyone)
 * 4. คัดลอก URL เว็บแอป (ลงท้ายด้วย /exec) ไปวางในหน้า "สำหรับคุณครู > เชื่อมต่อ Google Sheet & Drive"
 */

var FOLDER_NAME = 'AI_Adventure_3D_NongBuaWitthayayon';
// หากต้องการรหัสผ่านยืนยันตัวตนระหว่างเซิร์ฟเวอร์กับสคริปต์ สามารถตั้งค่าใน Script Properties ชื่อ SHARED_TOKEN
var SHARED_TOKEN = PropertiesService.getScriptProperties().getProperty('SHARED_TOKEN') || '';

function getOrCreateFolder_(parent, name) {
  var it = parent ? parent.getFoldersByName(name) : DriveApp.getFoldersByName(name);
  if (it.hasNext()) return it.next();
  return parent ? parent.createFolder(name) : DriveApp.createFolder(name);
}

function getOrCreateSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#E0F2FE');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var rootFolder = getOrCreateFolder_(null, FOLDER_NAME);
  return jsonOut_({
    ok: true,
    message: 'AI Adventure 3D Apps Script พร้อมใช้งาน',
    spreadsheetUrl: ss.getUrl(),
    driveFolderUrl: rootFolder.getUrl(),
  });
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents || '{}');
    if (SHARED_TOKEN && body.token !== SHARED_TOKEN) {
      return jsonOut_({ ok: false, message: 'Token ไม่ถูกต้อง' });
    }

    var action = body.action || 'ping';
    var data = body.payload || {};
    var now = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss');
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var rootFolder = getOrCreateFolder_(null, FOLDER_NAME);

    if (action === 'ping') {
      return jsonOut_({
        ok: true,
        message: 'เชื่อมต่อ Google Sheet และ Google Drive สำเร็จพร้อมใช้งาน!',
        spreadsheetUrl: ss.getUrl(),
        driveFolderUrl: rootFolder.getUrl(),
      });
    }

    if (action === 'sync_progress') {
      var sh = getOrCreateSheet_(ss, 'Student_Progress', [
        'เวลาบันทึก', 'รหัสผู้ใช้', 'ชื่อนักเรียน', 'โรงเรียน', 'ระดับชั้น', 'รหัสห้องเรียน',
        'XP', 'ดาว (/108)', 'Crystals (/36)', 'ด่านที่ผ่าน', 'ตราประทับแล็บ', 'เหรียญตรา',
        'Pre-test', 'Post-test', 'ประมวลความรู้'
      ]);
      sh.appendRow([
        now, data.uid || '', data.nickname || '', data.schoolName || '', data.grade || '', data.classroomCode || '',
        data.xp || 0, data.stars || 0, data.crystals || 0, data.passedStages || 0, data.stampedLabs || 0, data.badgesCount || 0,
        data.preTest || '', data.postTest || '', data.comprehensiveScore || ''
      ]);
      return jsonOut_({
        ok: true,
        sheetName: 'Student_Progress',
        message: 'บันทึกความก้าวหน้านักเรียนลง Google Sheet เรียบร้อยแล้ว',
        spreadsheetUrl: ss.getUrl(),
        driveFolderUrl: rootFolder.getUrl(),
      });
    }

    if (action === 'sync_notebook') {
      var nbSheet = getOrCreateSheet_(ss, 'Lab_Notebooks', [
        'เวลาบันทึก', 'รหัสบันทึก', 'ชื่อนักเรียน', 'โรงเรียน', 'ห้องทดลอง', 'ด่าน',
        'หัวข้อการทดลอง', 'สมมติฐาน', 'ตัวแปร', 'สิ่งที่สังเกต', 'ผลลัพธ์', 'ข้อสรุป'
      ]);
      nbSheet.appendRow([
        now, data.id || '', data.studentNickname || '', data.schoolName || '', data.labName || data.labId || '', data.stageId || '',
        data.title || '', data.hypothesis || '', data.variablesSummary || '', data.observations || '', data.resultSummary || '', data.conclusion || ''
      ]);
      return jsonOut_({
        ok: true,
        sheetName: 'Lab_Notebooks',
        message: 'บันทึกสมุดการทดลองลง Google Sheet เรียบร้อยแล้ว',
        spreadsheetUrl: ss.getUrl(),
      });
    }

    if (action === 'sync_project') {
      var prjSheet = getOrCreateSheet_(ss, 'AI_Projects', [
        'เวลาบันทึก', 'รหัสโครงงาน', 'ชื่อนักเรียน', 'โรงเรียน', 'ระดับชั้น', 'ชื่อโครงงาน',
        'ปัญหา', 'เป้าหมาย', 'แผนข้อมูล', 'การออกแบบโมเดล', 'ผลทดสอบ', 'จริยธรรม',
        'คะแนนประเมินตนเอง', 'คะแนนคุณครู', 'ข้อเสนอแนะครู', 'สถานะ'
      ]);
      prjSheet.appendRow([
        now, data.id || '', data.studentNickname || '', data.schoolName || '', data.grade || '', data.title || '',
        data.problem || '', data.goal || '', data.dataPlan || '', data.modelDesign || '', data.testResult || '', data.ethicsSafety || '',
        data.selfScore || 0, data.teacherScore || '', data.teacherFeedback || '', data.status || 'submitted'
      ]);
      return jsonOut_({
        ok: true,
        sheetName: 'AI_Projects',
        message: 'บันทึกโครงงาน AI ลง Google Sheet เรียบร้อยแล้ว',
        spreadsheetUrl: ss.getUrl(),
      });
    }

    if (action === 'upload_certificate') {
      var certFolder = getOrCreateFolder_(rootFolder, 'Certificates');
      var fileName = data.fileName || ('Certificate_' + (data.serialNumber || Date.now()) + '.png');
      var blob = Utilities.newBlob(Utilities.base64Decode(data.pngBase64 || ''), 'image/png', fileName);
      var file = certFolder.createFile(blob);

      var certSheet = getOrCreateSheet_(ss, 'Certificates_Log', [
        'เวลาออกเกียรติบัตร', 'Serial Number', 'ประเภท', 'ชื่อนักเรียน', 'โรงเรียน',
        'ระดับชั้น', 'คะแนน (%)', 'ผู้ลงนาม', 'ลิงก์ไฟล์ใน Google Drive'
      ]);
      certSheet.appendRow([
        now, data.serialNumber || '', data.certificateType || '', data.studentName || '', data.schoolName || '',
        data.gradeLabel || '', data.scorePercent || 0, data.signerName || '', file.getUrl()
      ]);

      return jsonOut_({
        ok: true,
        sheetName: 'Certificates_Log',
        driveFileUrl: file.getUrl(),
        driveFolderUrl: certFolder.getUrl(),
        spreadsheetUrl: ss.getUrl(),
        message: 'อัปโหลดไฟล์เกียรติบัตรไปยัง Google Drive และบันทึกลง Sheet เรียบร้อยแล้ว',
      });
    }

    if (action === 'sync_all') {
      var p = data.profile || {};
      var pSheet = getOrCreateSheet_(ss, 'Student_Progress', [
        'เวลาบันทึก', 'รหัสผู้ใช้', 'ชื่อนักเรียน', 'โรงเรียน', 'ระดับชั้น', 'รหัสห้องเรียน',
        'XP', 'ดาว (/108)', 'Crystals (/36)', 'ด่านที่ผ่าน', 'ตราประทับแล็บ', 'เหรียญตรา',
        'Pre-test', 'Post-test', 'ประมวลความรู้'
      ]);
      pSheet.appendRow([
        now, p.uid || '', p.nickname || '', p.schoolName || '', p.grade || '', p.classroomCode || '',
        p.xp || 0, p.stars || 0, p.crystals || 0, p.passedStages || 0, p.stampedLabs || 0, p.badgesCount || 0,
        p.preTest || '', p.postTest || '', p.comprehensiveScore || ''
      ]);

      // Backup full JSON snapshot into Google Drive folder
      var backupFolder = getOrCreateFolder_(rootFolder, 'Student_Backups');
      var snapName = 'Backup_' + (p.nickname || 'student') + '_' + Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMdd_HHmm') + '.json';
      var snapFile = backupFolder.createFile(snapName, JSON.stringify(data, null, 2), MimeType.PLAIN_TEXT);

      return jsonOut_({
        ok: true,
        sheetName: 'Student_Progress',
        driveFileUrl: snapFile.getUrl(),
        driveFolderUrl: rootFolder.getUrl(),
        spreadsheetUrl: ss.getUrl(),
        message: 'ซิงก์ข้อมูลทั้งหมดลง Google Sheet และสำรองไฟล์ JSON ลง Google Drive เรียบร้อยแล้ว',
      });
    }

    return jsonOut_({ ok: false, message: 'ไม่รองรับคำสั่ง action นี้: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, message: 'เกิดข้อผิดพลาดในสคริปต์: ' + err.toString() });
  }
}
`;
