import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Child-safety prompt filter for elementary students (Grades 4-6)
const BLOCKED_TERMS = [
  'ความรุนแรง', 'อาวุธ', 'ยาเสพติด', 'การพนัน', 'ฆ่า', 'เลือด',
  'weapon', 'violence', 'drug', 'gambling', 'kill', 'nsfw', 'hack',
];

function isPromptSafeForKids(text: string): boolean {
  const lower = text.toLowerCase();
  return !BLOCKED_TERMS.some((term) => lower.includes(term));
}

async function startServer() {
  const app = express();
  const defaultJsonParser = express.json({ limit: '1mb' });
  app.use((req, res, next) => {
    if (req.path === '/api/apps-script/sync') return next();
    return defaultJsonParser(req, res, next);
  });

  // Health & AI service availability check
  app.get('/api/health', (_req, res) => {
    const hasGemini = Boolean(getGeminiClient());
    res.json({
      status: 'ok',
      externalAiAvailable: hasGemini,
      mode: hasGemini ? 'External AI Service (Gemini)' : 'Local Simulation Mode',
    });
  });

  // Safe, structured Generative AI Studio endpoint (Lab 13 — no unbounded chat)
  app.post('/api/genai/prompt-lab', async (req, res) => {
    try {
      const { role, task, context, style, detailLevel } = req.body ?? {};
      const combined = `${role ?? ''} ${task ?? ''} ${context ?? ''} ${style ?? ''}`.trim();

      if (!combined || combined.length > 600) {
        return res.status(400).json({
          error: 'กรุณาประกอบคำสั่ง (Prompt) ที่มีความยาวเหมาะสม (ไม่เกิน 600 ตัวอักษร)',
        });
      }

      if (!isPromptSafeForKids(combined)) {
        return res.status(400).json({
          error: 'ระบบความปลอดภัยสำหรับเด็กตรวจพบคำที่ไม่เหมาะสม กรุณาปรับคำสั่งให้สร้างสรรค์และปลอดภัยสำหรับวัยเรียน',
          safetyBlocked: true,
        });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ในระบบ เซิร์ฟเวอร์ไม่สามารถเรียก External AI Service ได้',
          fallbackAvailable: true,
        });
      }

      const systemInstruction = [
        'คุณคือผู้ช่วยสร้างสรรค์ผลงานเพื่อการเรียนรู้สำหรับนักเรียนประถมศึกษาปีที่ 4-6 (อายุ 9-12 ปี) ในห้องทดลอง Generative AI Studio',
        'ตอบเป็นภาษาไทยที่สุภาพ สดใส อ่านง่าย ปลอดภัยต่อเด็ก 100% ความยาวไม่เกิน 140 คำ',
        'ต้องย้ำเสมอว่าเนื้อหาที่สร้างขึ้นควรตรวจสอบข้อเท็จจริงและไม่คัดลอกผลงานผู้อื่นโดยไม่ได้รับอนุญาต',
        'ห้ามตอบเนื้อหาที่รุนแรง น่ากลัว หรือไม่เหมาะสมกับเด็กโดยเด็ดขาด',
      ].join(' ');

      const composedPrompt = [
        `บทบาท: ${String(role || 'นักเล่านิทานวิทยาศาสตร์')}`,
        `ภารกิจ: ${String(task || 'อธิบายเรื่อง AI อย่างง่าย')}`,
        `บริบท: ${String(context || 'สำหรับเด็กประถมในห้องเรียน')}`,
        `สไตล์: ${String(style || 'สนุกสนาน เข้าใจง่าย')}`,
        `ระดับรายละเอียด: ${String(detailLevel || 'ปานกลาง')}`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: composedPrompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      return res.json({
        mode: 'External AI Service',
        model: 'gemini-4-hydrogen',
        composedPrompt,
        output: response.text ?? 'ไม่สามารถสร้างข้อความได้ในขณะนี้',
        factCheckReminder:
          'คำเตือนจากน้องชิลด์: ผลงานนี้สร้างโดย Generative AI ควรตรวจสอบข้อเท็จจริงและปรับปรุงด้วยความคิดสร้างสรรค์ของตนเองเสมอ',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการเชื่อมต่อบริการ AI';
      console.error('Gemini API error:', msg);
      return res.status(502).json({
        error: 'ไม่สามารถเชื่อมต่อบริการ Generative AI ได้ในขณะนี้',
        details: msg,
        fallbackAvailable: true,
      });
    }
  });

  // === Google Apps Script (Google Sheets & Google Drive) Safe Server Proxy ===
  const ALLOWED_APPS_SCRIPT_ACTIONS = new Set([
    'ping',
    'sync_progress',
    'sync_notebook',
    'sync_project',
    'upload_certificate',
    'sync_all',
  ]);

  function validateAppsScriptUrl(rawUrl: string): URL | null {
    try {
      const parsed = new URL(rawUrl.trim());
      if (parsed.protocol !== 'https:') return null;
      if (parsed.hostname !== 'script.google.com') return null;
      const standardMatch = /^\/macros\/s\/[A-Za-z0-9_-]{10,200}\/exec$/.test(parsed.pathname);
      const workspaceMatch = /^\/a\/macros\/[a-zA-Z0-9.-]{2,120}\/s\/[A-Za-z0-9_-]{10,200}\/exec$/.test(parsed.pathname);
      if (!standardMatch && !workspaceMatch) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function isSafeGoogleRedirect(rawLocation: string): URL | null {
    try {
      const parsed = new URL(rawLocation);
      if (parsed.protocol !== 'https:') return null;
      if (parsed.hostname !== 'script.googleusercontent.com' && parsed.hostname !== 'script.google.com') {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  app.get('/api/apps-script/status', (_req, res) => {
    const serverUrl = process.env.GOOGLE_APPS_SCRIPT_URL?.trim() ?? '';
    const configuredOnServer = Boolean(validateAppsScriptUrl(serverUrl));
    res.json({
      configuredOnServer,
      hasSharedToken: Boolean(process.env.GOOGLE_APPS_SCRIPT_TOKEN?.trim()),
    });
  });

  app.post('/api/apps-script/sync', express.json({ limit: '5mb' }), async (req, res) => {
    try {
      const { scriptUrl, action, payload } = req.body ?? {};
      if (typeof action !== 'string' || !ALLOWED_APPS_SCRIPT_ACTIONS.has(action)) {
        return res.status(400).json({ ok: false, error: 'คำสั่ง action ไม่ถูกต้อง' });
      }

      const envUrl = process.env.GOOGLE_APPS_SCRIPT_URL?.trim() ?? '';
      const candidateUrl = typeof scriptUrl === 'string' && scriptUrl.trim() ? scriptUrl.trim() : envUrl;
      const validUrl = validateAppsScriptUrl(candidateUrl);

      if (!validUrl) {
        return res.status(400).json({
          ok: false,
          error: 'กรุณาระบุลิงก์ Google Apps Script Web App ที่ถูกต้อง (ต้องขึ้นต้นด้วย https://script.google.com/macros/s/... และลงท้ายด้วย /exec)',
        });
      }

      const bodyToSend = JSON.stringify({
        action,
        token: process.env.GOOGLE_APPS_SCRIPT_TOKEN?.trim() || undefined,
        sentAt: new Date().toISOString(),
        payload: payload ?? {},
      });

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);

      try {
        let response = await fetch(validUrl.toString(), {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: bodyToSend,
          redirect: 'manual',
          signal: controller.signal,
        });

        // Google Apps Script typically returns 302 to script.googleusercontent.com for GET retrieval of the response
        if (response.status >= 300 && response.status < 400) {
          const location = response.headers.get('location');
          const safeRedirect = location ? isSafeGoogleRedirect(location) : null;
          if (!safeRedirect) {
            return res.status(502).json({
              ok: false,
              error: 'ปลายทาง Redirect จาก Google Apps Script ไม่อยู่ในโดเมนที่อนุญาต',
            });
          }
          response = await fetch(safeRedirect.toString(), {
            method: 'GET',
            redirect: 'manual',
            signal: controller.signal,
          });
        }

        const text = await response.text();
        let parsedJson: Record<string, unknown> | null = null;
        try {
          parsedJson = JSON.parse(text) as Record<string, unknown>;
        } catch {
          parsedJson = null;
        }

        if (!response.ok) {
          return res.status(502).json({
            ok: false,
            error: 'Google Apps Script ตอบกลับไม่สำเร็จ กรุณาตรวจสอบว่า Deploy เป็น "ทุกคน (Anyone)" แล้ว',
            statusCode: response.status,
          });
        }

        if (parsedJson) {
          return res.json({
            ok: Boolean(parsedJson.ok ?? true),
            message: String(parsedJson.message ?? 'บันทึกข้อมูลไปยัง Google Sheet / Drive เรียบร้อยแล้ว'),
            sheetName: typeof parsedJson.sheetName === 'string' ? parsedJson.sheetName : undefined,
            driveFileUrl: typeof parsedJson.driveFileUrl === 'string' ? parsedJson.driveFileUrl : undefined,
            driveFolderUrl: typeof parsedJson.driveFolderUrl === 'string' ? parsedJson.driveFolderUrl : undefined,
            spreadsheetUrl: typeof parsedJson.spreadsheetUrl === 'string' ? parsedJson.spreadsheetUrl : undefined,
          });
        }

        return res.json({
          ok: true,
          message: 'ส่งข้อมูลไปยัง Google Apps Script เรียบร้อยแล้ว',
        });
      } finally {
        clearTimeout(timeout);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อ Google Apps Script ได้';
      console.error('Apps Script proxy error:', msg);
      return res.status(502).json({
        ok: false,
        error: 'เชื่อมต่อ Google Apps Script ไม่สำเร็จ (ตรวจสอบ URL และสิทธิ์การเผยแพร่เว็บแอป)',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI ADVENTURE & VIRTUAL LAB 3D server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
