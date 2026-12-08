import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Save,
  SkipForward,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
import { LAB_MAP } from '../data/curriculum';
import { useApp } from '../store/AppContext';
import { VirtualLab3DScene, type Lab3DStatePayload } from '../three/scenes/VirtualLab3DScene';
import { MascotCompanion } from './MascotCompanion';
import { audioEngine } from '../engines/audioEngine';
import {
  DEFAULT_DECISION_TREE,
  evaluateDecisionTree,
  extractImageFeaturesFromCanvas,
  predictKNN,
  trainAndEvaluateKNN,
  type DecisionTreeNode,
  type FruitItem,
  type MLSample,
  type TrainedKNNModel,
} from '../engines/mlEngine';
import {
  BLOCK_PALETTE,
  createInitialArenaState,
  executeSingleBlock,
  SAMPLE_SOLUTION_BLOCKS,
  type CodeBlock,
} from '../engines/blocklyEngine';

interface VirtualLabWorkspaceProps {
  labId: string;
  embeddedStageId?: number;
  onExperimentCompleted?: (summary: { variablesSummary: string; resultSummary: string }) => void;
  onBack?: () => void;
}

const INITIAL_ML_SAMPLES: MLSample[] = [
  { id: 'm1', label: 'แอปเปิล', name: 'แอปเปิล #1', features: [0.9, 0.15, 8.2, 0.9] },
  { id: 'm2', label: 'แอปเปิล', name: 'แอปเปิล #2', features: [0.85, 0.2, 8.5, 0.88] },
  { id: 'm3', label: 'แอปเปิล', name: 'แอปเปิล #3', features: [0.88, 0.18, 7.8, 0.92] },
  { id: 'm4', label: 'แอปเปิล', name: 'แอปเปิล #4', features: [0.82, 0.22, 8.0, 0.87] },
  { id: 'm5', label: 'กล้วย', name: 'กล้วย #1', features: [0.85, 0.8, 16.5, 0.25] },
  { id: 'm6', label: 'กล้วย', name: 'กล้วย #2', features: [0.88, 0.84, 17.2, 0.22] },
  { id: 'm7', label: 'กล้วย', name: 'กล้วย #3', features: [0.82, 0.78, 15.8, 0.28] },
  { id: 'm8', label: 'กล้วย', name: 'กล้วย #4', features: [0.86, 0.82, 16.9, 0.24] },
  { id: 'm9', label: 'ส้ม', name: 'ส้ม #1', features: [0.95, 0.55, 7.6, 0.95] },
  { id: 'm10', label: 'ส้ม', name: 'ส้ม #2', features: [0.92, 0.52, 7.9, 0.93] },
  { id: 'm11', label: 'ส้ม', name: 'ส้ม #3', features: [0.94, 0.58, 7.4, 0.96] },
  { id: 'm12', label: 'ส้ม', name: 'ส้ม #4', features: [0.91, 0.5, 8.1, 0.92] },
];

const LAB01_DEVICES = [
  { id: 'dev_0', name: 'กล้องวงจรปิดจำแนกบุคคล', isAI: true, reason: 'เรียนรู้รูปแบบภาพเพื่อแยกแยะบุคคลหรือวัตถุได้' },
  { id: 'dev_1', name: 'พัดลมตั้งเวลาปิด', isAI: false, reason: 'ทำงานตามนาฬิกาจับเวลาตายตัว ไม่มีการเรียนรู้ข้อมูล' },
  { id: 'dev_2', name: 'ลำโพงผู้ช่วยเสียงอัจฉริยะ', isAI: true, reason: 'วิเคราะห์คลื่นเสียงและเข้าใจคำถามภาษาไทยด้วย AI' },
  { id: 'dev_3', name: 'หุ่นยนต์ดูดฝุ่นสร้างแผนที่ห้อง', isAI: true, reason: 'เรียนรู้แผนผังห้องและวางแผนเส้นทางหลบสิ่งกีดขวาง' },
  { id: 'dev_4', name: 'ประตูห้างเซนเซอร์อัตโนมัติ', isAI: false, reason: 'เปิดตามกฎคงที่เมื่อมีวัตถุตัดผ่าน ไม่ได้เรียนรู้แยกแยะ' },
];

const LAB05_DIRTY_ROWS = [
  { id: 'r1', item: 'แอปเปิลแดง · น้ำหนัก 160 กรัม', issue: 'ok' as const, label: 'ข้อมูลสมบูรณ์' },
  { id: 'r2', item: 'ส้มสายน้ำผึ้ง · น้ำหนัก -140 กรัม', issue: 'error' as const, label: 'ค่าติดลบผิดพลาด' },
  { id: 'r3', item: 'แอปเปิลแดง · น้ำหนัก 160 กรัม (ซ้ำ)', issue: 'duplicate' as const, label: 'ข้อมูลซ้ำซ้อน' },
  { id: 'r4', item: 'กล้วยหอม · น้ำหนัก (เว้นว่าง)', issue: 'missing' as const, label: 'ข้อมูลขาดหาย' },
  { id: 'r5', item: 'มะม่วงสุก · น้ำหนัก 280 กรัม', issue: 'ok' as const, label: 'ข้อมูลสมบูรณ์' },
];

const TREE_TEST_FRUITS: FruitItem[] = [
  { id: 'f1', name: 'แตงโมลูกใหญ่ (18 ซม., ผิวเรียบ)', actualClass: 'แตงโม', sizeCm: 18, redness: 20, sweetness: 85, smoothSkin: 1, colorHex: '#16a34a' },
  { id: 'f2', name: 'สับปะรด (15 ซม., ผิวขรุขระ)', actualClass: 'สับปะรด', sizeCm: 15, redness: 30, sweetness: 80, smoothSkin: 0, colorHex: '#eab308' },
  { id: 'f3', name: 'แอปเปิลแดง (8 ซม., สีแดง 90%)', actualClass: 'แอปเปิลแดง', sizeCm: 8, redness: 90, sweetness: 75, smoothSkin: 1, colorHex: '#ef4444' },
  { id: 'f4', name: 'มะนาวเขียว (5 ซม., สีแดง 10%)', actualClass: 'กล้วย/มะนาว', sizeCm: 5, redness: 10, sweetness: 15, smoothSkin: 1, colorHex: '#84cc16' },
];

export const VirtualLabWorkspace: React.FC<VirtualLabWorkspaceProps> = ({
  labId,
  embeddedStageId,
  onExperimentCompleted,
  onBack,
}) => {
  const lab = LAB_MAP[labId] ?? LAB_MAP.lab01;
  const {
    graphicsSettings,
    a11ySettings,
    saveNotebookEntry,
    stampLabPassport,
    sayAsMascot,
    setView,
  } = useApp();

  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<'iso' | 'front' | 'top'>('iso');
  const [running, setRunning] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [mascotNote, setMascotNote] = useState(
    `ยินดีต้อนรับสู่ ${lab.thaiName}! ลองปรับตัวแปรและกด "เริ่มทดลอง" เพื่อสังเกตผลจริงในห้องแล็บ 3 มิติได้เลย!`,
  );
  const [mascotEmotion, setMascotEmotion] = useState<Lab3DStatePayload['mascotEmotion']>('guiding');
  const [hypothesis, setHypothesis] = useState('');

  // === LAB-SPECIFIC REAL INTERACTIVE STATES ===
  // Lab 01 Discovery
  const [selectedDevIdx, setSelectedDevIdx] = useState(0);
  const [devAnswers, setDevAnswers] = useState<Record<string, boolean>>({});

  // Lab 02 AI Brain
  const [brainInput, setBrainInput] = useState<'camera' | 'mic' | 'sensor'>('camera');
  const [brainProcess, setBrainProcess] = useState<'vision' | 'speech' | 'rule'>('vision');

  // Lab 03 Digital Data
  const dataCubes = useMemo(
    () => [
      { id: 'd1', label: '"สวัสดีโลก AI"', type: 'text' },
      { id: 'd2', label: 'ความชื้น 48.5%', type: 'number' },
      { id: 'd3', label: 'ภาพถ่ายใบไม้.png', type: 'image' },
      { id: 'd4', label: 'เสียงนกร้อง.wav', type: 'audio' },
    ],
    [],
  );
  const [dataGuesses, setDataGuesses] = useState<Record<string, string>>({});

  // Lab 04 Pixel Art
  const [rgb, setRgb] = useState({ r: 56, g: 189, b: 248 });
  const [pixelGrid, setPixelGrid] = useState<string[]>(() => Array(64).fill('#ffffff'));

  // Lab 05 Data Cleaning
  const [cleanedRows, setCleanedRows] = useState<Record<string, 'kept' | 'fixed' | 'removed'>>({});

  // Lab 06 Feature Hunter
  const [featureObj, setFeatureObj] = useState<'apple' | 'banana' | 'orange' | 'pineapple'>('apple');
  const [selectedFeatures, setSelectedFeatures] = useState<{ color: boolean; shape: boolean; size: boolean; texture: boolean }>({
    color: true,
    shape: false,
    size: false,
    texture: false,
  });

  // Lab 07 Classification Factory
  const [sizeThreshold, setSizeThreshold] = useState(9);
  const [colorRule, setColorRule] = useState<'warm' | 'all'>('all');
  const [armBin, setArmBin] = useState<0 | 1 | 2>(1);

  // Lab 08 Smart Farm Automation (Full Deterministic Simulation Engine!)
  const [farmMode, setFarmMode] = useState<'manual' | 'automatic' | 'ai_predict'>('automatic');
  const [farmMoisture, setFarmMoisture] = useState(28);
  const [farmTemp, setFarmTemp] = useState(33);
  const [farmTankLevel, setFarmTankLevel] = useState(75);
  const [farmOnThreshold, setFarmOnThreshold] = useState(30);
  const [farmOffThreshold, setFarmOffThreshold] = useState(60);
  const [farmManualPump, setFarmManualPump] = useState(false);
  const [farmPumpOn, setFarmPumpOn] = useState(false);
  const [farmWaterUsed, setFarmWaterUsed] = useState(0);
  const [farmSafetyTripped, setFarmSafetyTripped] = useState(false);
  const [farmHistory, setFarmHistory] = useState<Array<{ tick: number; moisture: number; tank: number }>>([
    { tick: 0, moisture: 28, tank: 75 },
  ]);

  // Lab 09 Decision Tree Forest
  const [treeRootThreshold, setTreeRootThreshold] = useState(11);
  const [treeRedThreshold, setTreeRedThreshold] = useState(60);
  const [selectedFruitIdx, setSelectedFruitIdx] = useState(0);
  const [treeStepIdx, setTreeStepIdx] = useState(0);

  // Lab 10 Machine Learning (Real KNN!)
  const [mlSamples, setMlSamples] = useState<MLSample[]>(INITIAL_ML_SAMPLES);
  const [mlK, setMlK] = useState(3);
  const [mlTrainRatio, setMlTrainRatio] = useState(0.75);
  const [trainedModel, setTrainedModel] = useState<TrainedKNNModel | null>(() =>
    trainAndEvaluateKNN(INITIAL_ML_SAMPLES, 3, 0.75),
  );
  const [mlTestQuery, setMlTestQuery] = useState({ red: 0.88, green: 0.2, size: 8.3, round: 0.9 });

  // Lab 11 Computer Vision (Real Canvas Feature Extractor + KNN!)
  const [cvObject, setCvObject] = useState<'apple' | 'banana' | 'leaf' | 'bottle'>('apple');
  const [cvLight, setCvLight] = useState(1.0);
  const [cvAngle, setCvAngle] = useState(0);
  const [cvBgColor, setCvBgColor] = useState('#e0f2fe');
  const [cvSamples, setCvSamples] = useState<MLSample[]>([]);
  const [cvModel, setCvModel] = useState<TrainedKNNModel | null>(null);
  const [cvPrediction, setCvPrediction] = useState<{ label: string; confidence: number; scores: Record<string, number> } | null>(null);
  const capture3DCanvasRef = useRef<(() => HTMLCanvasElement | null) | null>(null);

  // Lab 12 Robot Arena (Real Thai Blockly Interpreter!)
  const [blocks, setBlocks] = useState<CodeBlock[]>(SAMPLE_SOLUTION_BLOCKS.slice(0, 4));
  const [robotState, setRobotState] = useState(() => createInitialArenaState());
  const [activeBlockIdx, setActiveBlockIdx] = useState<number | null>(null);

  // Lab 13 Generative AI Studio (Safe server-side Gemini API + explicit Simulation fallback)
  const [promptRole, setPromptRole] = useState('นักวิทยาศาสตร์ AI ใจดี');
  const [promptTask, setPromptTask] = useState('อธิบายวิธีแยกขยะด้วย AI ให้เพื่อน ป.6 เข้าใจง่าย');
  const [promptContext, setPromptContext] = useState('สำหรับจัดบอร์ดนิทรรศการในโรงเรียน');
  const [promptStyle, setPromptStyle] = useState('สนุกสนาน เป็นข้อ ๆ สั้นกระชับ');
  const [genaiLoading, setGenaiLoading] = useState(false);
  const [genaiOutput, setGenaiOutput] = useState<{ mode: string; text: string; reminder: string } | null>(null);
  const [factChecks, setFactChecks] = useState({ accuracy: false, copyright: false, privacy: false });

  // Lab 14 AI Ethics Guardian (Real Bias Simulation + Ethical Scenarios)
  const [biasGroupAPct, setBiasGroupAPct] = useState(85);
  const [ethicsScenarioIdx, setEthicsScenarioIdx] = useState(0);
  const [ethicsChoices, setEthicsChoices] = useState<Record<number, number>>({});

  // Lab 15 Maker Space
  const [makerTemplate, setMakerTemplate] = useState<'trash' | 'garden' | 'leaf'>('trash');
  const [makerModules, setMakerModules] = useState<string[]>(['camera', 'ml_model', 'sorter_arm']);

  // Scene audio theme sync
  useEffect(() => {
    const theme =
      lab.soundTheme === 'farm'
        ? 'farm'
        : lab.soundTheme === 'factory'
          ? 'factory'
          : 'lab';
    audioEngine.setSceneTheme(theme);
    return () => {
      audioEngine.stopSimulationSound();
    };
  }, [lab.soundTheme]);

  // === LAB 08 SMART FARM REAL SIMULATION LOOP ===
  useEffect(() => {
    if (labId !== 'lab08' || !running) {
      audioEngine.stopSimulationSound();
      return;
    }

    const timer = window.setInterval(() => {
      setFarmMoisture((prevM) => {
        // Real evaporation increases with temperature
        const evap = 0.6 + Math.max(0, (farmTemp - 25) * 0.12);
        let nextPump = farmPumpOn;
        let safetyStop = false;

        if (farmTankLevel < 15) {
          nextPump = false;
          safetyStop = true;
        } else if (farmMode === 'manual') {
          nextPump = farmManualPump;
        } else if (farmMode === 'automatic') {
          if (prevM < farmOnThreshold) nextPump = true;
          else if (prevM >= farmOffThreshold) nextPump = false;
        } else {
          // AI Water Need Predictor: considers both temperature & moisture forecast
          const predictedDryness = prevM - evap * 4;
          if (predictedDryness < farmOnThreshold + 4) nextPump = true;
          else if (prevM >= farmOffThreshold - 4) nextPump = false;
        }

        setFarmSafetyTripped(safetyStop);
        setFarmPumpOn(nextPump);
        if (nextPump) audioEngine.startSimulationSound('pump');
        else audioEngine.stopSimulationSound();

        const waterAdded = nextPump ? 3.8 : 0;
        const nextM = Math.max(5, Math.min(100, Number((prevM - evap + waterAdded).toFixed(1))));

        if (nextPump) {
          setFarmTankLevel((t) => Math.max(0, Number((t - 1.8).toFixed(1))));
          setFarmWaterUsed((u) => Number((u + 1.5).toFixed(1)));
        }

        setFarmHistory((hist) => [
          ...hist.slice(-18),
          { tick: (hist[hist.length - 1]?.tick ?? 0) + 1, moisture: nextM, tank: Math.round(farmTankLevel) },
        ]);

        return nextM;
      });
    }, 850);

    return () => {
      clearInterval(timer);
      audioEngine.stopSimulationSound();
    };
  }, [labId, running, farmTemp, farmTankLevel, farmMode, farmManualPump, farmOnThreshold, farmOffThreshold, farmPumpOn]);

  // === LAB 12 ROBOT ARENA EXECUTION ===
  const runBlockProgram = () => {
    audioEngine.playSfx('click');
    const initial = createInitialArenaState();
    setRobotState(initial);
    setRunning(true);
    let idx = 0;
    let curState = initial;

    const stepTimer = window.setInterval(() => {
      if (idx >= blocks.length) {
        clearInterval(stepTimer);
        setRunning(false);
        setActiveBlockIdx(null);
        if (curState.missionSuccess) {
          audioEngine.playSfx('celebrate');
          setMascotEmotion('celebrating');
          setMascotNote('ยอดเยี่ยมมาก! หุ่นยนต์ 3 มิติทำภารกิจคัดแยกสำเร็จตามโปรแกรมบล็อกแล้ว!');
        }
        return;
      }
      setActiveBlockIdx(idx);
      const blk = blocks[idx];
      const prevBlk = idx > 0 ? blocks[idx - 1] : undefined;
      curState = executeSingleBlock(curState, blk, prevBlk);
      setRobotState(curState);
      audioEngine.playSfx(blk.type === 'scan_ai' ? 'scan' : blk.type === 'sort_item' ? 'success' : 'servo');
      if (curState.errorMsg) {
        clearInterval(stepTimer);
        setRunning(false);
        audioEngine.playSfx('gentle_try');
        setMascotEmotion('thinking');
        setMascotNote(curState.errorMsg);
      }
      idx += 1;
    }, 650);
  };

  const stepBlockProgram = () => {
    const nextIdx = activeBlockIdx === null ? 0 : activeBlockIdx + 1;
    if (nextIdx >= blocks.length) {
      setActiveBlockIdx(null);
      return;
    }
    const base = nextIdx === 0 ? createInitialArenaState() : robotState;
    const updated = executeSingleBlock(base, blocks[nextIdx], nextIdx > 0 ? blocks[nextIdx - 1] : undefined);
    setRobotState(updated);
    setActiveBlockIdx(nextIdx);
    audioEngine.playSfx('servo');
  };

  // === LAB 09 DECISION TREE EVALUATION ===
  const customTree: DecisionTreeNode = useMemo(
    () => ({
      ...DEFAULT_DECISION_TREE,
      threshold: treeRootThreshold,
      question: `ขนาดใหญ่กว่า ${treeRootThreshold} ซม. หรือไม่?`,
      noBranch: {
        ...DEFAULT_DECISION_TREE.noBranch!,
        threshold: treeRedThreshold,
        question: `มีโทนสีแดงมากกว่า ${treeRedThreshold}% หรือไม่?`,
      },
    }),
    [treeRootThreshold, treeRedThreshold],
  );
  const treeEvaluation = useMemo(
    () => evaluateDecisionTree(customTree, TREE_TEST_FRUITS[selectedFruitIdx]),
    [customTree, selectedFruitIdx],
  );

  // === LAB 11 CV CAPTURE & PREDICT ===
  const handleCaptureCvSample = (label: string) => {
    audioEngine.playSfx('shutter');
    const canvas = capture3DCanvasRef.current?.();
    let features: number[];
    if (canvas) {
      features = extractImageFeaturesFromCanvas(canvas);
    } else {
      // Deterministic color/angle/light profile when in 2D mode
      const baseMap = {
        apple: [0.88, 0.22, 0.22],
        banana: [0.92, 0.84, 0.2],
        leaf: [0.22, 0.78, 0.3],
        bottle: [0.25, 0.65, 0.9],
      }[cvObject];
      features = [
        Math.min(1, baseMap[0] * cvLight),
        Math.min(1, baseMap[1] * cvLight),
        Math.min(1, baseMap[2] * cvLight),
        Number((cvLight * 0.5).toFixed(2)),
        Number(((cvAngle % 90) / 180 + 0.2).toFixed(2)),
      ];
    }
    const sample: MLSample = {
      id: `cv_${Date.now()}`,
      label,
      name: `${label} (${cvAngle}°, แสง ${Math.round(cvLight * 100)}%)`,
      features,
    };
    const next = [...cvSamples, sample];
    setCvSamples(next);
    setMascotNote(`เก็บภาพเข้ากลุ่ม "${label}" เรียบร้อย (ทั้งหมด ${next.length} ภาพ) ลองเปลี่ยนมุมกล้องหรือแสงแล้วเก็บเพิ่มนะ!`);
  };

  const handleTrainCvModel = () => {
    if (cvSamples.length < 4) {
      setMascotNote('ต้องเก็บภาพตัวอย่างอย่างน้อย 4 ภาพ (และอย่างน้อย 2 Class) ก่อนฝึกโมเดลนะ!');
      return;
    }
    const model = trainAndEvaluateKNN(cvSamples, 3, 0.75);
    setCvModel(model);
    audioEngine.playSfx('success');
    setMascotEmotion('happy');
    setMascotNote(`ฝึกโมเดล Computer Vision จริงสำเร็จ! ความแม่นยำชุดทดสอบจริง ${model.testAccuracy}%`);
  };

  const handleScanCvPredict = () => {
    if (!cvModel) {
      setMascotNote('กดปุ่ม "ฝึกสอนโมเดลภาพจริง" ก่อนสแกนทำนายผลนะ!');
      return;
    }
    audioEngine.playSfx('scan');
    const canvas = capture3DCanvasRef.current?.();
    const features = canvas
      ? extractImageFeaturesFromCanvas(canvas)
      : [cvObject === 'apple' ? 0.85 : 0.3, cvObject === 'leaf' ? 0.75 : 0.4, cvObject === 'bottle' ? 0.88 : 0.25, cvLight * 0.5, 0.3];
    const pred = predictKNN(features, cvModel.trainSamples, cvModel.mins, cvModel.maxs, cvModel.k, cvModel.classes);
    setCvPrediction({ label: pred.predictedLabel, confidence: pred.confidence, scores: pred.classScores });
    setMascotNote(`ผลทำนายจากโมเดลจริง: "${pred.predictedLabel}" (ความมั่นใจ ${pred.confidence}%) — อย่าลืมว่าความมั่นใจสูงไม่ได้แปลว่าถูกเสมอไปนะ!`);
  };

  // === LAB 13 GENERATIVE AI CALL (REAL SERVER ROUTE + CLEAR SIMULATION DISCLOSURE) ===
  const handleRunGenAI = async () => {
    setGenaiLoading(true);
    audioEngine.playSfx('scan');
    try {
      const resp = await fetch('/api/genai/prompt-lab', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: promptRole,
          task: promptTask,
          context: promptContext,
          style: promptStyle,
          detailLevel: 'ปานกลาง เหมาะกับ ป.6',
        }),
      });
      const data = await resp.json();
      if (resp.ok && data.output) {
        setGenaiOutput({
          mode: `External AI Service (${data.model})`,
          text: data.output,
          reminder: data.factCheckReminder,
        });
        audioEngine.playSfx('success');
      } else if (data.safetyBlocked) {
        setGenaiOutput({
          mode: 'Child Safety Guard',
          text: data.error,
          reminder: 'ระบบความปลอดภัยสำหรับเด็กช่วยคัดกรองคำที่ไม่เหมาะสมให้อัตโนมัติ',
        });
        audioEngine.playSfx('shield');
      } else {
        // Explicit, honest Local Simulation disclosure when GEMINI_API_KEY is not configured
        setGenaiOutput({
          mode: 'Local Simulation (โหมดจำลอง — ยังไม่ได้เชื่อมต่อ External AI API)',
          text: `[ตัวอย่างผลลัพธ์จำลองตามโครงสร้าง Prompt]\nบทบาท: ${promptRole}\n1) เป้าหมาย: ${promptTask}\n2) ปรับให้เหมาะกับบริบท: ${promptContext}\n3) แนวทางนำเสนอ (${promptStyle}): เริ่มต้นจากการเก็บตัวอย่างที่สะอาด ตรวจสอบความสมดุลของข้อมูล และทดสอบกับตัวอย่างใหม่เสมอ!`,
          reminder: 'หมายเหตุโปร่งใส: ขณะนี้ระบบแสดงผลในโหมด Local Simulation เนื่องจากเซิร์ฟเวอร์ยังไม่เชื่อมต่อ External AI API — โปรดตรวจสอบข้อเท็จจริงทุกครั้ง',
        });
      }
    } catch {
      setGenaiOutput({
        mode: 'Local Simulation (ออฟไลน์/จำลอง)',
        text: `[ผลลัพธ์จำลอง] จาก Prompt "${promptTask}" ในบทบาท "${promptRole}" (${promptStyle}): ยิ่งระบุบริบท "${promptContext}" ชัดเจน ผลลัพธ์ก็ยิ่งตรงเป้าหมายมากขึ้น`,
        reminder: 'โปรดตรวจสอบข้อเท็จจริงและลิขสิทธิ์ก่อนนำไปใช้งานจริงเสมอ',
      });
    } finally {
      setGenaiLoading(false);
    }
  };

  // === BUILD 3D STATE PAYLOAD ===
  const lab3DState: Lab3DStatePayload = {
    running,
    mascotEmotion,
    selectedDeviceIdx: selectedDevIdx,
    brainInput,
    pixelGrid,
    featureObject: featureObj,
    conveyorRunning: running,
    armTargetBin: armBin,
    farmMoisture,
    farmTankLevel,
    farmPumpOn,
    farmTemp,
    treeHighlightNode: treeEvaluation.path[Math.min(treeStepIdx, treeEvaluation.path.length - 1)]?.nodeId ?? 'root',
    mlAccuracy: trainedModel?.testAccuracy ?? 0,
    cvObject,
    cvLight,
    cvAngle,
    cvBgColor,
    robotState,
    genaiActive: genaiLoading,
    ethicsFairness: 100 - Math.abs(biasGroupAPct - 50) * 1.6,
    makerModules,
  };

  const handle3DObjectClick = (clickId: string) => {
    audioEngine.playSfx('pickup');
    if (labId === 'lab01' && clickId.startsWith('dev_')) {
      const idx = Number(clickId.replace('dev_', ''));
      setSelectedDevIdx(idx);
      setMascotNote(`กำลังตรวจสอบ "${LAB01_DEVICES[idx].name}" — อุปกรณ์นี้ใช้ AI หรือเป็นระบบอัตโนมัติทั่วไปนะ?`);
    } else if (labId === 'lab04' && clickId.startsWith('px_')) {
      const idx = Number(clickId.replace('px_', ''));
      const hex = `#${[rgb.r, rgb.g, rgb.b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
      setPixelGrid((prev) => prev.map((c, i) => (i === idx ? hex : c)));
    }
  };

  const summarizeExperiment = (): { variablesSummary: string; resultSummary: string } => {
    if (labId === 'lab08') {
      return {
        variablesSummary: `โหมด=${farmMode}, เปิดปั๊ม<${farmOnThreshold}%, หยุด>=${farmOffThreshold}%, อุณหภูมิ=${farmTemp}°C, น้ำในถัง=${farmTankLevel}%`,
        resultSummary: `ความชื้นดินปัจจุบัน ${farmMoisture}%, น้ำที่ใช้ ${farmWaterUsed} ลิตร, หยุดนิรภัย=${farmSafetyTripped ? 'ทำงาน' : 'ปกติ'}`,
      };
    }
    if (labId === 'lab10' && trainedModel) {
      return {
        variablesSummary: `จำนวนตัวอย่าง=${mlSamples.length}, K=${mlK}, Train/Test=${Math.round(mlTrainRatio * 100)}/${Math.round((1 - mlTrainRatio) * 100)}`,
        resultSummary: `ความแม่นยำชุดทดสอบจริง ${trainedModel.testAccuracy}% (ถูก ${trainedModel.correctCount}/${trainedModel.testSamples.length})`,
      };
    }
    if (labId === 'lab12') {
      return {
        variablesSummary: `จำนวนบล็อก=${blocks.length} บล็อก`,
        resultSummary: `สถานะภารกิจ=${robotState.missionSuccess ? 'สำเร็จ' : 'กำลังทดลอง'}, คัดแยกได้ ${robotState.sortedCount} ชิ้น`,
      };
    }
    return {
      variablesSummary: lab.variables.independent,
      resultSummary: `ทดลองใน ${lab.thaiName} (${lab.engineMode}) สำเร็จและสังเกตการเปลี่ยนแปลงตามตัวแปรจริง`,
    };
  };

  const handleSaveToNotebook = () => {
    const summary = summarizeExperiment();
    saveNotebookEntry({
      labId: lab.id,
      stageId: embeddedStageId,
      title: `บันทึกการทดลอง: ${lab.thaiName}`,
      hypothesis: hypothesis.trim() || `คาดการณ์ว่าเมื่อเปลี่ยนตัวแปรใน ${lab.thaiName} ผลลัพธ์จะเปลี่ยนตามหลักการจริง`,
      variablesSummary: summary.variablesSummary,
      resultSummary: summary.resultSummary,
      observations: mascotNote,
      conclusion: `สรุปจากการทดลองจริง: ${summary.resultSummary}`,
    });
    stampLabPassport(lab.id, 100);
    audioEngine.playSfx('star');
    setMascotEmotion('celebrating');
    setSavedToast('บันทึกผลลงสมุดบันทึกการทดลองและประทับตรา Lab Passport เรียบร้อยแล้ว!');
    sayAsMascot(lab.mascotId, 'เยี่ยมมาก! บันทึกผลลงสมุดทดลองและรับตราประทับ Lab Passport เรียบร้อยแล้ว!', 'celebrating');
    if (onExperimentCompleted) {
      onExperimentCompleted(summary);
    }
    window.setTimeout(() => setSavedToast(null), 4000);
  };

  const handleResetLab = () => {
    audioEngine.playSfx('click');
    setRunning(false);
    setFarmMoisture(28);
    setFarmTankLevel(75);
    setFarmWaterUsed(0);
    setFarmHistory([{ tick: 0, moisture: 28, tank: 75 }]);
    setPixelGrid(Array(64).fill('#ffffff'));
    setRobotState(createInitialArenaState());
    setActiveBlockIdx(null);
    setCleanedRows({});
    setMascotEmotion('idle');
    setMascotNote('คืนค่าเริ่มต้นเรียบร้อย พร้อมเริ่มการทดลองรอบใหม่แล้ว!');
  };

  // === RIGHT PANEL SPECIALIZED INTERACTIVE CONTROLS PER LAB ===
  const renderLabControls = () => {
    switch (labId) {
      case 'lab01': {
        const cur = LAB01_DEVICES[selectedDevIdx];
        const answered = devAnswers[cur.id];
        return (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-500">เลือกอุปกรณ์ในเมือง 3 มิติ ({Object.keys(devAnswers).length}/{LAB01_DEVICES.length})</div>
            <div className="grid grid-cols-1 gap-1.5">
              {LAB01_DEVICES.map((d, idx) => (
                <button
                  key={d.id}
                  onClick={() => {
                    setSelectedDevIdx(idx);
                    audioEngine.playSfx('click');
                  }}
                  className={`px-3 py-2 rounded-xl text-left text-xs font-medium border transition-colors ${
                    selectedDevIdx === idx ? 'bg-blue-50 border-[#2563EB] text-[#1E3A8A]' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {idx + 1}. {d.name} {devAnswers[d.id] !== undefined ? '✓' : ''}
                </button>
              ))}
            </div>
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
              <div className="text-sm font-bold text-[#1E3A8A] mb-2">{cur.name}</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    const correct = cur.isAI === true;
                    setDevAnswers((p) => ({ ...p, [cur.id]: true }));
                    audioEngine.playSfx(correct ? 'success' : 'gentle_try');
                    setMascotEmotion(correct ? 'happy' : 'thinking');
                    setMascotNote(correct ? `ถูกต้อง! ${cur.reason}` : `ลองคิดอีกนิดนะ: ${cur.reason}`);
                  }}
                  className="py-2 px-3 rounded-xl bg-[#2563EB] text-white text-xs font-bold"
                >
                  ใช้ AI
                </button>
                <button
                  onClick={() => {
                    const correct = cur.isAI === false;
                    setDevAnswers((p) => ({ ...p, [cur.id]: false }));
                    audioEngine.playSfx(correct ? 'success' : 'gentle_try');
                    setMascotEmotion(correct ? 'happy' : 'thinking');
                    setMascotNote(correct ? `ถูกต้อง! ${cur.reason}` : `ลองคิดอีกนิดนะ: ${cur.reason}`);
                  }}
                  className="py-2 px-3 rounded-xl bg-slate-700 text-white text-xs font-bold"
                >
                  ระบบทั่วไป
                </button>
              </div>
              {answered !== undefined && (
                <p className="text-xs text-slate-700 mt-2 leading-relaxed">{cur.reason}</p>
              )}
            </div>
          </div>
        );
      }

      case 'lab02':
        return (
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">1. Input (เซนเซอร์รับข้อมูล)</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['camera', 'mic', 'sensor'] as const).map((k) => (
                  <button
                    key={k}
                    onClick={() => {
                      setBrainInput(k);
                      audioEngine.playSfx('connect');
                    }}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold border ${brainInput === k ? 'bg-[#2563EB] text-white border-[#2563EB]' : 'bg-white border-slate-200'}`}
                  >
                    {k === 'camera' ? 'กล้องภาพ' : k === 'mic' ? 'ไมโครโฟน' : 'เซนเซอร์แสง'}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">2. Process (สมองกลประมวลผล)</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['vision', 'speech', 'rule'] as const).map((k) => (
                  <button
                    key={k}
                    onClick={() => {
                      setBrainProcess(k);
                      audioEngine.playSfx('connect');
                    }}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold border ${brainProcess === k ? 'bg-violet-600 text-white border-violet-600' : 'bg-white border-slate-200'}`}
                  >
                    {k === 'vision' ? 'วิเคราะห์ภาพ' : k === 'speech' ? 'วิเคราะห์เสียง' : 'เทียบเกณฑ์แสง'}
                  </button>
                ))}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1">
              <div className="font-bold text-emerald-900">3. Output (ผลลัพธ์จริงจากการเชื่อมต่อ)</div>
              {(brainInput === 'camera' && brainProcess === 'vision') ||
              (brainInput === 'mic' && brainProcess === 'speech') ||
              (brainInput === 'sensor' && brainProcess === 'rule') ? (
                <p className="text-emerald-800">
                  เชื่อมต่อตรงคู่สำเร็จ! ระบบสามารถแสดงผล {brainInput === 'camera' ? 'ชื่อผลไม้บนจอ' : brainInput === 'mic' ? 'คำตอบภาษาไทย' : 'เปิดไฟสนามอัตโนมัติ'} ได้แม่นยำ
                </p>
              ) : (
                <p className="text-amber-800">
                  เซนเซอร์ Input ยังไม่ตรงกับโมดูล Process! ลองจับคู่เซนเซอร์ให้ตรงกับวิธีประมวลผลดูนะ
                </p>
              )}
            </div>
          </div>
        );

      case 'lab03':
        return (
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-500">จัดกลุ่มลูกบาศก์ข้อมูลทั้ง 4 ประเภท</div>
            {dataCubes.map((cube) => {
              const g = dataGuesses[cube.id];
              const ok = g === cube.type;
              return (
                <div key={cube.id} className="p-2.5 rounded-xl bg-white border border-slate-200">
                  <div className="text-xs font-bold text-[#1E3A8A] mb-1.5">{cube.label}</div>
                  <div className="grid grid-cols-4 gap-1">
                    {(['text', 'number', 'image', 'audio'] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => {
                          setDataGuesses((p) => ({ ...p, [cube.id]: t }));
                          audioEngine.playSfx(t === cube.type ? 'success' : 'gentle_try');
                        }}
                        className={`py-1 rounded-lg text-[11px] font-semibold border ${
                          g === t
                            ? ok
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-amber-500 text-white border-amber-500'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {t === 'text' ? 'ข้อความ' : t === 'number' ? 'ตัวเลข' : t === 'image' ? 'ภาพ' : 'เสียง'}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        );

      case 'lab04': {
        const hex = `#${[rgb.r, rgb.g, rgb.b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
        return (
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-slate-200">
              <div className="w-10 h-10 rounded-xl border border-slate-300 shrink-0" style={{ backgroundColor: hex }} />
              <div className="text-xs font-mono-tabular">
                <div className="font-bold text-[#1E3A8A]">RGB({rgb.r}, {rgb.g}, {rgb.b})</div>
                <div className="text-slate-500">{hex.toUpperCase()}</div>
              </div>
            </div>
            {(['r', 'g', 'b'] as const).map((ch) => (
              <div key={ch}>
                <div className="flex justify-between text-xs font-medium mb-0.5">
                  <span>{ch === 'r' ? 'Red (แดง)' : ch === 'g' ? 'Green (เขียว)' : 'Blue (น้ำเงิน)'}</span>
                  <span className="font-mono-tabular">{rgb[ch]}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={255}
                  value={rgb[ch]}
                  onChange={(e) => setRgb((p) => ({ ...p, [ch]: Number(e.target.value) }))}
                  className="w-full accent-[#2563EB]"
                />
              </div>
            ))}
            <div>
              <div className="text-xs font-semibold text-slate-600 mb-1">ตารางระบายพิกเซล 8×8 (คลิกช่องหรือคลิกบนบอร์ด 3 มิติ)</div>
              <div className="grid grid-cols-8 gap-0.5 p-1.5 bg-slate-900 rounded-xl">
                {pixelGrid.map((c, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      audioEngine.playSfx('click');
                      setPixelGrid((prev) => prev.map((val, i) => (i === idx ? hex : val)));
                    }}
                    className="aspect-square rounded-[2px] border border-white/10"
                    style={{ backgroundColor: c }}
                    aria-label={`พิกเซลช่อง ${idx + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
        );
      }

      case 'lab05': {
        const score = Math.round(
          (LAB05_DIRTY_ROWS.filter((row) => {
            const act = cleanedRows[row.id];
            if (row.issue === 'ok') return act === 'kept' || !act;
            return act === 'fixed' || act === 'removed';
          }).length /
            LAB05_DIRTY_ROWS.length) *
            100,
        );
        return (
          <div className="space-y-2.5">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-900">คะแนนคุณภาพข้อมูลจริง</span>
              <span className="text-lg font-mono-tabular font-bold text-emerald-700">{score}%</span>
            </div>
            {LAB05_DIRTY_ROWS.map((row) => (
              <div key={row.id} className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs">
                <div className="font-semibold text-[#1E3A8A]">{row.item}</div>
                <div className="text-[11px] text-slate-500 mb-1.5">สถานะตรวจพบ: {row.label}</div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      setCleanedRows((p) => ({ ...p, [row.id]: 'kept' }));
                      audioEngine.playSfx(row.issue === 'ok' ? 'success' : 'gentle_try');
                    }}
                    className={`px-2.5 py-1 rounded-lg font-semibold ${cleanedRows[row.id] === 'kept' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}`}
                  >
                    เก็บไว้
                  </button>
                  <button
                    onClick={() => {
                      setCleanedRows((p) => ({ ...p, [row.id]: 'fixed' }));
                      audioEngine.playSfx(row.issue !== 'ok' ? 'success' : 'gentle_try');
                    }}
                    className={`px-2.5 py-1 rounded-lg font-semibold ${cleanedRows[row.id] === 'fixed' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}
                  >
                    ซ่อม/คัดออก
                  </button>
                </div>
              </div>
            ))}
          </div>
        );
      }

      case 'lab06': {
        const activeCount = Object.values(selectedFeatures).filter(Boolean).length;
        const separability = Math.min(100, activeCount === 0 ? 15 : activeCount === 1 ? 52 : activeCount === 2 ? 84 : 98);
        return (
          <div className="space-y-3">
            <div>
              <div className="text-xs font-semibold text-slate-600 mb-1">เลือกวัตถุ 3 มิติเพื่อหมุนสำรวจ 360°</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['apple', 'banana', 'orange', 'pineapple'] as const).map((o) => (
                  <button
                    key={o}
                    onClick={() => {
                      setFeatureObj(o);
                      audioEngine.playSfx('scan');
                    }}
                    className={`py-1.5 px-2 rounded-xl text-xs font-semibold border ${featureObj === o ? 'bg-[#2563EB] text-white border-[#2563EB]' : 'bg-white border-slate-200'}`}
                  >
                    {o === 'apple' ? 'แอปเปิล' : o === 'banana' ? 'กล้วย' : o === 'orange' ? 'ส้ม' : 'สับปะรด'}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-600">เปิด–ปิดคุณลักษณะ (Feature) ที่ใช้จำแนก</div>
              {([
                ['color', 'สีเปลือก (Color)'],
                ['shape', 'รูปร่าง (Shape)'],
                ['size', 'ขนาด (Size)'],
                ['texture', 'พื้นผิวเรียบ/ขรุขระ (Texture)'],
              ] as const).map(([key, label]) => (
                <label key={key} className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200 text-xs cursor-pointer">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={selectedFeatures[key]}
                    onChange={(e) => setSelectedFeatures((p) => ({ ...p, [key]: e.target.checked }))}
                    className="w-4 h-4 accent-[#2563EB]"
                  />
                </label>
              ))}
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs">
              <div className="flex justify-between font-bold text-amber-900">
                <span>ประสิทธิภาพการแยกกลุ่ม</span>
                <span className="font-mono-tabular">{separability}%</span>
              </div>
              <p className="text-amber-800 mt-1">
                {activeCount <= 1 ? 'ใช้เพียง 1 Feature อาจทำให้ผลไม้สีคล้ายกันปะปนกันได้ ลองเปิด Feature เพิ่ม!' : 'ยอดเยี่ยม! การรวมหลายคุณลักษณะช่วยให้จำแนกได้แม่นยำขึ้นมาก'}
              </p>
            </div>
          </div>
        );
      }

      case 'lab07': {
        const items = [
          { name: 'แอปเปิล (8 ซม.)', size: 8, warm: true, target: 0 },
          { name: 'กล้วย (16 ซม.)', size: 16, warm: true, target: 1 },
          { name: 'แตงโม (18 ซม.)', size: 18, warm: false, target: 2 },
          { name: 'ส้ม (7 ซม.)', size: 7, warm: true, target: 0 },
        ];
        const correct = items.filter((it) => {
          const pred = it.size < sizeThreshold ? 0 : colorRule === 'all' && !it.warm ? 2 : 1;
          return pred === it.target;
        }).length;
        const pct = Math.round((correct / items.length) * 100);
        return (
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>เกณฑ์แยกขนาดผลไม้เล็ก/ใหญ่</span>
                <span className="font-mono-tabular">{sizeThreshold} ซม.</span>
              </div>
              <input
                type="range"
                min={5}
                max={18}
                value={sizeThreshold}
                onChange={(e) => setSizeThreshold(Number(e.target.value))}
                className="w-full accent-[#2563EB]"
              />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-600 mb-1">เกณฑ์ตรวจสีของกล้องสายพาน</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => {
                    setColorRule('warm');
                    setArmBin(0);
                  }}
                  className={`py-2 px-2 rounded-xl text-xs font-semibold border ${colorRule === 'warm' ? 'bg-blue-600 text-white' : 'bg-white border-slate-200'}`}
                >
                  แยกเฉพาะขนาด
                </button>
                <button
                  onClick={() => {
                    setColorRule('all');
                    setArmBin(2);
                  }}
                  className={`py-2 px-2 rounded-xl text-xs font-semibold border ${colorRule === 'all' ? 'bg-blue-600 text-white' : 'bg-white border-slate-200'}`}
                >
                  แยกขนาด + สี
                </button>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs space-y-1">
              <div className="flex justify-between font-bold text-[#1E3A8A]">
                <span>ความถูกต้องของแขนกลจริง</span>
                <span className="font-mono-tabular">{pct}% ({correct}/4 ชิ้น)</span>
              </div>
              <p className="text-slate-600">แขนกล 3 มิติจะหยิบลงกล่องตามเกณฑ์ขนาด {sizeThreshold} ซม. และโหมดสีที่กำหนด</p>
            </div>
          </div>
        );
      }

      case 'lab08':
        return (
          <div className="space-y-3">
            <div>
              <div className="text-xs font-semibold text-slate-600 mb-1">โหมดควบคุม Smart Farm 4 โซน</div>
              <div className="grid grid-cols-3 gap-1">
                {([
                  ['manual', 'Manual'],
                  ['automatic', 'กฎ IF-THEN'],
                  ['ai_predict', 'AI ทำนาย'],
                ] as const).map(([m, label]) => (
                  <button
                    key={m}
                    onClick={() => {
                      setFarmMode(m);
                      audioEngine.playSfx('click');
                    }}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border ${farmMode === m ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white border-slate-200'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {farmMode === 'automatic'
                  ? 'ระบบอัตโนมัติตามกฎคงที่ (ไม่ใช่ AI): Sensor → Controller → Pump → Feedback'
                  : farmMode === 'ai_predict'
                    ? 'จำลอง AI ทำนายความต้องการน้ำล่วงหน้าจากอุณหภูมิและอัตราการระเหย'
                    : 'โหมดเปิด–ปิดปั๊มด้วยมือเพื่อเปรียบเทียบการใช้น้ำ'}
              </p>
            </div>

            {farmMode === 'manual' && (
              <button
                onClick={() => setFarmManualPump((p) => !p)}
                className={`w-full py-2 rounded-xl text-xs font-bold ${farmManualPump ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-800'}`}
              >
                {farmManualPump ? 'ปั๊มน้ำ: เปิดอยู่ (กดเพื่อปิด)' : 'ปั๊มน้ำ: ปิดอยู่ (กดเพื่อเปิด)'}
              </button>
            )}

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 rounded-xl bg-sky-50 border border-sky-200">
                <div className="text-slate-500">ความชื้นดิน</div>
                <div className="text-base font-mono-tabular font-bold text-[#0284C7]">{farmMoisture}%</div>
              </div>
              <div className="p-2 rounded-xl bg-blue-50 border border-blue-200">
                <div className="text-slate-500">น้ำในถัง (ปลอดภัย ≥15%)</div>
                <div className={`text-base font-mono-tabular font-bold ${farmTankLevel < 15 ? 'text-rose-600' : 'text-[#2563EB]'}`}>
                  {farmTankLevel}%
                </div>
              </div>
            </div>

            {farmSafetyTripped && (
              <div className="p-2 rounded-xl bg-rose-50 border border-rose-300 text-xs font-semibold text-rose-800">
                แจ้งเตือนนิรภัย: น้ำในถังต่ำกว่า 15%! ระบบหยุดปั๊มทันทีเพื่อป้องกันปั๊มเสียหาย
              </div>
            )}

            <div className="space-y-2 text-xs">
              <div>
                <div className="flex justify-between"><span>อุณหภูมิอากาศ</span><span className="font-mono-tabular">{farmTemp}°C</span></div>
                <input type="range" min={20} max={42} value={farmTemp} onChange={(e) => setFarmTemp(Number(e.target.value))} className="w-full accent-amber-500" />
              </div>
              <div>
                <div className="flex justify-between"><span>ระดับน้ำในถัง</span><span className="font-mono-tabular">{farmTankLevel}%</span></div>
                <input type="range" min={0} max={100} value={farmTankLevel} onChange={(e) => setFarmTankLevel(Number(e.target.value))} className="w-full accent-sky-500" />
              </div>
              <div>
                <div className="flex justify-between"><span>เงื่อนไขเปิดปั๊ม (ความชื้น &lt;)</span><span className="font-mono-tabular">{farmOnThreshold}%</span></div>
                <input type="range" min={15} max={45} value={farmOnThreshold} onChange={(e) => setFarmOnThreshold(Number(e.target.value))} className="w-full accent-emerald-600" />
              </div>
              <div>
                <div className="flex justify-between"><span>เงื่อนไขหยุดปั๊ม (ความชื้น ≥)</span><span className="font-mono-tabular">{farmOffThreshold}%</span></div>
                <input type="range" min={50} max={85} value={farmOffThreshold} onChange={(e) => setFarmOffThreshold(Number(e.target.value))} className="w-full accent-emerald-600" />
              </div>
            </div>

            <div className="h-28 w-full bg-white rounded-xl border border-slate-200 p-1.5">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={farmHistory}>
                  <XAxis dataKey="tick" hide />
                  <YAxis domain={[0, 100]} width={24} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="moisture" stroke="#0284C7" strokeWidth={2} dot={false} name="ความชื้น%" />
                  <Line type="monotone" dataKey="tank" stroke="#10B981" strokeWidth={2} dot={false} name="น้ำในถัง%" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        );

      case 'lab09':
        return (
          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-semibold"><span>โหนดราก: เกณฑ์ขนาด (&gt;)</span><span className="font-mono-tabular">{treeRootThreshold} ซม.</span></div>
              <input type="range" min={6} max={16} value={treeRootThreshold} onChange={(e) => setTreeRootThreshold(Number(e.target.value))} className="w-full accent-emerald-600" />
            </div>
            <div>
              <div className="flex justify-between font-semibold"><span>โหนดสี: เกณฑ์โทนแดง (&gt;)</span><span className="font-mono-tabular">{treeRedThreshold}%</span></div>
              <input type="range" min={20} max={85} value={treeRedThreshold} onChange={(e) => setTreeRedThreshold(Number(e.target.value))} className="w-full accent-rose-500" />
            </div>
            <div>
              <div className="font-semibold text-slate-600 mb-1">เลือกผลไม้ทดสอบเดินตามกิ่งจริง</div>
              <div className="space-y-1">
                {TREE_TEST_FRUITS.map((f, idx) => (
                  <button
                    key={f.id}
                    onClick={() => {
                      setSelectedFruitIdx(idx);
                      setTreeStepIdx(0);
                      audioEngine.playSfx('click');
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg border ${selectedFruitIdx === idx ? 'bg-emerald-50 border-emerald-500 font-bold' : 'bg-white border-slate-200'}`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-emerald-200 space-y-1.5">
              <div className="font-bold text-emerald-900">เส้นทางเดินจริงบนต้นไม้:</div>
              {treeEvaluation.path.map((st, idx) => (
                <div
                  key={st.nodeId}
                  onClick={() => setTreeStepIdx(idx)}
                  className={`p-1.5 rounded-lg cursor-pointer ${idx === treeStepIdx ? 'bg-amber-100 font-bold' : 'bg-slate-50'}`}
                >
                  {idx + 1}. {st.question} {st.decision !== 'leaf' ? `→ ${st.decision === 'yes' ? 'ใช่' : 'ไม่ใช่'}` : ''}
                </div>
              ))}
              <div className="pt-1 font-bold text-[#1E3A8A]">
                ผลทำนาย: {treeEvaluation.predictedLabel}{' '}
                ({treeEvaluation.predictedLabel === TREE_TEST_FRUITS[selectedFruitIdx].actualClass ? 'ตรงกับเฉลย!' : 'ลองปรับเกณฑ์โหนดดูนะ'})
              </div>
            </div>
          </div>
        );

      case 'lab10': {
        const livePred = trainedModel
          ? predictKNN([mlTestQuery.red, mlTestQuery.green, mlTestQuery.size, mlTestQuery.round], trainedModel.trainSamples, trainedModel.mins, trainedModel.maxs, trainedModel.k, trainedModel.classes)
          : null;
        return (
          <div className="space-y-3 text-xs">
            <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
              <div className="font-bold text-[#1E3A8A]">Real Machine Learning (KNN จริง)</div>
              <div className="text-slate-600 mt-0.5">
                ข้อมูลทั้งหมด {mlSamples.length} ตัวอย่าง · ฝึก {trainedModel?.trainSamples.length ?? 0} · ทดสอบจริง {trainedModel?.testSamples.length ?? 0}
              </div>
              {trainedModel?.classBalanceWarning && (
                <div className="mt-1.5 text-amber-800 font-semibold">{trainedModel.classBalanceWarning}</div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="flex justify-between"><span>ค่า K (เพื่อนบ้าน)</span><span className="font-mono-tabular">{mlK}</span></div>
                <input type="range" min={1} max={7} step={2} value={mlK} onChange={(e) => setMlK(Number(e.target.value))} className="w-full accent-[#2563EB]" />
              </div>
              <div>
                <div className="flex justify-between"><span>Training Split</span><span className="font-mono-tabular">{Math.round(mlTrainRatio * 100)}%</span></div>
                <input type="range" min={50} max={85} step={5} value={Math.round(mlTrainRatio * 100)} onChange={(e) => setMlTrainRatio(Number(e.target.value) / 100)} className="w-full accent-[#2563EB]" />
              </div>
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={() => {
                  const id = `m_${Date.now()}`;
                  const add: MLSample = { id, label: 'ส้ม', name: `ส้มเพิ่มใหม่`, features: [0.93, 0.54, 7.7, 0.94] };
                  const next = [...mlSamples, add];
                  setMlSamples(next);
                  setTrainedModel(trainAndEvaluateKNN(next, mlK, mlTrainRatio));
                  audioEngine.playSfx('pickup');
                }}
                className="flex-1 py-1.5 px-2 rounded-lg bg-amber-100 text-amber-900 font-semibold border border-amber-300"
              >
                + เพิ่มตัวอย่างส้ม
              </button>
              <button
                onClick={() => {
                  const model = trainAndEvaluateKNN(mlSamples, mlK, mlTrainRatio);
                  setTrainedModel(model);
                  audioEngine.playSfx('success');
                  setMascotNote(`ฝึกโมเดล KNN จริงแล้ว! ความแม่นยำบน Test Set จริงคือ ${model.testAccuracy}% (ถูก ${model.correctCount}/${model.testSamples.length})`);
                }}
                className="flex-1 py-1.5 px-2 rounded-lg bg-[#2563EB] text-white font-bold"
              >
                ฝึกโมเดลจริง
              </button>
            </div>
            {trainedModel && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                <span className="font-semibold text-emerald-900">Real Test Accuracy</span>
                <span className="text-lg font-mono-tabular font-bold text-emerald-700">{trainedModel.testAccuracy}%</span>
              </div>
            )}
            <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1.5">
              <div className="font-bold text-[#1E3A8A]">ทดสอบทำนายผลไม้ชิ้นใหม่</div>
              <div>
                <div className="flex justify-between"><span>ขนาด (ซม.)</span><span className="font-mono-tabular">{mlTestQuery.size}</span></div>
                <input type="range" min={5} max={20} step={0.5} value={mlTestQuery.size} onChange={(e) => setMlTestQuery((p) => ({ ...p, size: Number(e.target.value) }))} className="w-full accent-blue-600" />
              </div>
              <div>
                <div className="flex justify-between"><span>ความเขียว/เหลือง</span><span className="font-mono-tabular">{Math.round(mlTestQuery.green * 100)}%</span></div>
                <input type="range" min={10} max={90} value={Math.round(mlTestQuery.green * 100)} onChange={(e) => setMlTestQuery((p) => ({ ...p, green: Number(e.target.value) / 100 }))} className="w-full accent-emerald-600" />
              </div>
              {livePred && (
                <div className="pt-1 font-bold text-[#2563EB]">
                  ทำนาย: {livePred.predictedLabel} (ความมั่นใจ {livePred.confidence}%)
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'lab11':
        return (
          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-4 gap-1">
              {([
                ['apple', 'แอปเปิล'],
                ['banana', 'กล้วย'],
                ['leaf', 'ใบไม้'],
                ['bottle', 'ขวดน้ำ'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setCvObject(id)}
                  className={`py-1.5 rounded-lg font-semibold border ${cvObject === id ? 'bg-violet-600 text-white border-violet-600' : 'bg-white border-slate-200'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div>
              <div className="flex justify-between"><span>มุมกล้องหมุนวัตถุ</span><span className="font-mono-tabular">{cvAngle}°</span></div>
              <input type="range" min={0} max={360} value={cvAngle} onChange={(e) => setCvAngle(Number(e.target.value))} className="w-full accent-violet-600" />
            </div>
            <div>
              <div className="flex justify-between"><span>ความสว่างแสง</span><span className="font-mono-tabular">{Math.round(cvLight * 100)}%</span></div>
              <input type="range" min={35} max={150} value={Math.round(cvLight * 100)} onChange={(e) => setCvLight(Number(e.target.value) / 100)} className="w-full accent-amber-500" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-600">พื้นหลัง:</span>
              {['#e0f2fe', '#fef9c3', '#dcfce7', '#f1f5f9'].map((bg) => (
                <button
                  key={bg}
                  onClick={() => setCvBgColor(bg)}
                  className={`w-6 h-6 rounded-full border-2 ${cvBgColor === bg ? 'border-[#1E3A8A]' : 'border-slate-300'}`}
                  style={{ backgroundColor: bg }}
                  aria-label={`เปลี่ยนพื้นหลัง ${bg}`}
                />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {['แอปเปิล', 'กล้วย', 'ใบไม้', 'ขวดน้ำ'].map((cls) => (
                <button
                  key={cls}
                  onClick={() => handleCaptureCvSample(cls)}
                  className="py-1.5 px-2 rounded-lg bg-white border border-violet-300 text-violet-900 font-semibold hover:bg-violet-50 flex items-center justify-center gap-1"
                >
                  <Camera className="w-3.5 h-3.5" /> เก็บภาพ {cls} ({cvSamples.filter((s) => s.label === cls).length})
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button onClick={handleTrainCvModel} className="py-2 rounded-xl bg-violet-600 text-white font-bold">
                ฝึกโมเดลภาพจริง
              </button>
              <button onClick={handleScanCvPredict} className="py-2 rounded-xl bg-[#2563EB] text-white font-bold">
                สแกนทำนายภาพ
              </button>
            </div>
            {cvPrediction && (
              <div className="p-2.5 rounded-xl bg-violet-50 border border-violet-200 space-y-1">
                <div className="font-bold text-violet-900">
                  ผลทำนาย: {cvPrediction.label} ({cvPrediction.confidence}%)
                </div>
                {Object.entries(cvPrediction.scores).map(([k, v]) => (
                  <div key={k} className="flex items-center gap-2">
                    <span className="w-14 truncate">{k}</span>
                    <div className="flex-1 h-2 bg-white rounded-full overflow-hidden">
                      <div className="h-full bg-violet-500" style={{ width: `${v}%` }} />
                    </div>
                    <span className="font-mono-tabular w-8 text-right">{v}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'lab12':
        return (
          <div className="space-y-2.5 text-xs">
            <div className="text-slate-600 font-semibold">คลิกเพิ่มบล็อกคำสั่งภาษาไทย (รองรับแทนการลากวาง)</div>
            <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto">
              {BLOCK_PALETTE.map((tpl) => (
                <button
                  key={tpl.type}
                  onClick={() => {
                    audioEngine.playSfx('connect');
                    setBlocks((p) => [
                      ...p,
                      {
                        id: `b_${Date.now()}_${Math.random()}`,
                        type: tpl.type,
                        label: tpl.label,
                        category: tpl.category,
                        color: tpl.color,
                        param: tpl.defaultParam,
                      },
                    ]);
                  }}
                  className="px-2 py-1 rounded-lg text-[11px] font-semibold text-white"
                  style={{ backgroundColor: tpl.color }}
                  title={tpl.description}
                >
                  + {tpl.label}
                </button>
              ))}
            </div>

            <div className="p-2 rounded-xl bg-slate-900 text-white space-y-1 max-h-40 overflow-y-auto">
              <div className="flex items-center justify-between text-[11px] text-sky-300 mb-1">
                <span>โปรแกรมของฉัน ({blocks.length} บล็อก)</span>
                <div className="flex gap-2">
                  <button onClick={() => setBlocks(SAMPLE_SOLUTION_BLOCKS)} className="underline text-amber-300">
                    โหลดตัวอย่างผ่านด่าน
                  </button>
                  <button onClick={() => setBlocks([])} className="underline text-rose-300">
                    ล้าง
                  </button>
                </div>
              </div>
              {blocks.map((b, idx) => (
                <div
                  key={b.id}
                  className={`flex items-center justify-between px-2 py-1 rounded-lg text-[11px] font-semibold ${
                    activeBlockIdx === idx ? 'ring-2 ring-amber-300' : ''
                  }`}
                  style={{ backgroundColor: b.color }}
                >
                  <span>{idx + 1}. {b.label}</span>
                  <button onClick={() => setBlocks((p) => p.filter((_, i) => i !== idx))} className="text-white/80 hover:text-white px-1">
                    ×
                  </button>
                </div>
              ))}
            </div>

            <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-200 text-[11px] space-y-0.5">
              <div className="font-bold text-indigo-900">สถานะหุ่นยนต์ Real-time</div>
              <div>พิกัด: ({robotState.x}, {robotState.z}) · ผลทำนาย: {robotState.lastPrediction ?? 'ยังไม่สแกน'}</div>
              <div className={robotState.errorMsg ? 'text-rose-700 font-semibold' : 'text-indigo-800'}>
                {robotState.errorMsg ?? robotState.lastMessage}
              </div>
            </div>
          </div>
        );

      case 'lab13':
        return (
          <div className="space-y-2.5 text-xs">
            <div className="p-2 rounded-xl bg-pink-50 border border-pink-200 text-pink-900 font-semibold">
              โต๊ะประกอบ Prompt ปลอดภัยสำหรับเด็ก (มีตัวกรองความปลอดภัย)
            </div>
            <div>
              <label className="text-slate-600 font-semibold">บทบาท (Role)</label>
              <input value={promptRole} onChange={(e) => setPromptRole(e.target.value)} className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white" />
            </div>
            <div>
              <label className="text-slate-600 font-semibold">ภารกิจ (Task)</label>
              <textarea rows={2} value={promptTask} onChange={(e) => setPromptTask(e.target.value)} className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white" />
            </div>
            <div>
              <label className="text-slate-600 font-semibold">บริบท &amp; สไตล์</label>
              <input value={promptContext} onChange={(e) => setPromptContext(e.target.value)} className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white" />
            </div>
            <button
              onClick={handleRunGenAI}
              disabled={genaiLoading}
              className="w-full py-2 rounded-xl bg-pink-600 text-white font-bold disabled:opacity-60"
            >
              {genaiLoading ? 'กำลังสร้างผลงาน...' : 'สร้างผลงานจาก Prompt'}
            </button>
            {genaiOutput && (
              <div className="p-2.5 rounded-xl bg-white border border-pink-200 space-y-1.5">
                <div className="text-[11px] font-bold text-pink-700">โหมดการทำงาน: {genaiOutput.mode}</div>
                <p className="text-slate-800 whitespace-pre-line leading-relaxed">{genaiOutput.text}</p>
                <p className="text-[11px] text-amber-800 bg-amber-50 p-1.5 rounded-lg">{genaiOutput.reminder}</p>
              </div>
            )}
            <div className="space-y-1">
              <div className="font-semibold text-slate-600">เช็กลิสต์จริยธรรมก่อนใช้งาน</div>
              {([
                ['accuracy', 'ตรวจสอบข้อเท็จจริงจากแหล่งเชื่อถือได้แล้ว'],
                ['copyright', 'ไม่ละเมิดลิขสิทธิ์และระบุการใช้ AI อย่างโปร่งใส'],
                ['privacy', 'ไม่ได้ใส่ข้อมูลส่วนบุคคลลงใน Prompt'],
              ] as const).map(([k, text]) => (
                <label key={k} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={factChecks[k]} onChange={(e) => setFactChecks((p) => ({ ...p, [k]: e.target.checked }))} />
                  <span>{text}</span>
                </label>
              ))}
            </div>
          </div>
        );

      case 'lab14': {
        const groupB = 100 - biasGroupAPct;
        const fairness = Math.max(20, Math.round(100 - Math.abs(biasGroupAPct - 50) * 1.6));
        const scenarios = [
          {
            q: 'แอปขอให้กรอกชื่อจริง ที่อยู่บ้าน และถ่ายภาพใบหน้าก่อนใช้งาน ควรทำอย่างไร?',
            opts: ['ไม่กรอกข้อมูลส่วนตัวและปรึกษาครูหรือผู้ปกครอง', 'กรอกทั้งหมดเพื่อเข้าเล่นทันที'],
            good: 0,
          },
          {
            q: 'พบภาพข่าวปลอมที่สร้างด้วย AI กำลังแชร์กันในห้องแชต ควรทำอย่างไร?',
            opts: ['ตรวจสอบจากแหล่งข่าวที่เชื่อถือได้และไม่แชร์ต่อ', 'รีบแชร์ให้เพื่อนทุกคนทันที'],
            good: 0,
          },
        ];
        const sc = scenarios[ethicsScenarioIdx];
        return (
          <div className="space-y-3 text-xs">
            <div className="p-2.5 rounded-xl bg-cyan-50 border border-cyan-200 space-y-1.5">
              <div className="font-bold text-cyan-900">ทดลองอคติของ AI (AI Bias Simulator)</div>
              <div className="flex justify-between">
                <span>กลุ่ม A: {biasGroupAPct}%</span>
                <span>กลุ่ม B: {groupB}%</span>
              </div>
              <input type="range" min={10} max={90} value={biasGroupAPct} onChange={(e) => setBiasGroupAPct(Number(e.target.value))} className="w-full accent-cyan-600" />
              <div className="flex justify-between font-bold">
                <span>ความเป็นธรรมของโมเดล (Fairness)</span>
                <span className={fairness >= 80 ? 'text-emerald-700' : 'text-rose-700'}>{fairness}%</span>
              </div>
              <p className="text-[11px] text-slate-600">
                {fairness >= 80 ? 'ชุดข้อมูลสมดุล! โมเดลทำนายอย่างเป็นธรรมทั้งสองกลุ่ม' : 'เกิด AI Bias! กลุ่มที่มีข้อมูลน้อยถูกทำนายผิดพลาดสูง ลองปรับให้สมดุลใกล้ 50/50'}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-2">
              <div className="font-bold text-[#1E3A8A]">สถานการณ์จริยธรรม #{ethicsScenarioIdx + 1}: {sc.q}</div>
              {sc.opts.map((opt, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setEthicsChoices((p) => ({ ...p, [ethicsScenarioIdx]: idx }));
                    audioEngine.playSfx(idx === sc.good ? 'shield' : 'gentle_try');
                    setMascotNote(idx === sc.good ? 'ถูกต้อง! โล่จริยธรรมเปิดเต็มพลัง!' : 'ลองพิจารณาผลกระทบด้านความปลอดภัยอีกครั้งนะ!');
                  }}
                  className={`w-full text-left p-2 rounded-lg border ${
                    ethicsChoices[ethicsScenarioIdx] === idx
                      ? idx === sc.good
                        ? 'bg-emerald-50 border-emerald-500 font-bold'
                        : 'bg-amber-50 border-amber-400'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  {opt}
                </button>
              ))}
              <button
                onClick={() => setEthicsScenarioIdx((i) => (i + 1) % scenarios.length)}
                className="text-[#2563EB] font-semibold underline"
              >
                เปลี่ยนสถานการณ์ถัดไป →
              </button>
            </div>
          </div>
        );
      }

      default:
        // LAB 15 Maker Space
        return (
          <div className="space-y-3 text-xs">
            <div>
              <div className="font-semibold text-slate-600 mb-1">เลือกโจทย์นวัตกรรมต้นแบบ</div>
              <div className="grid grid-cols-3 gap-1">
                {([
                  ['trash', 'คัดแยกขยะ'],
                  ['garden', 'ดูแลสวน'],
                  ['leaf', 'จำแนกใบไม้'],
                ] as const).map(([t, label]) => (
                  <button
                    key={t}
                    onClick={() => setMakerTemplate(t)}
                    className={`py-1.5 rounded-lg font-bold border ${makerTemplate === t ? 'bg-violet-600 text-white' : 'bg-white border-slate-200'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-slate-600">เชื่อมต่อโมดูลบนโต๊ะประดิษฐ์ 3 มิติ</div>
              {[
                ['camera', 'กล้อง AI (Input)'],
                ['moisture', 'เซนเซอร์ความชื้น (Input)'],
                ['ml_model', 'โมเดลจำแนก ML (Process)'],
                ['sorter_arm', 'แขนกล/ปั๊มน้ำ (Output)'],
                ['ethics_guard', 'ตัวกรองความเป็นส่วนตัว (Safety)'],
              ].map(([id, label]) => {
                const on = makerModules.includes(id);
                return (
                  <label key={id} className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 cursor-pointer">
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => {
                        audioEngine.playSfx('connect');
                        setMakerModules((p) => (on ? p.filter((x) => x !== id) : [...p, id]));
                      }}
                    />
                  </label>
                );
              })}
            </div>
            <button
              onClick={() => setView('project_studio')}
              className="w-full py-2 rounded-xl bg-violet-600 text-white font-bold"
            >
              ส่งต้นแบบไปสร้างโครงงานใน AI Project Studio →
            </button>
          </div>
        );
    }
  };

  return (
    <div className="flex flex-col h-full min-h-[640px] bg-[#FFFDF5] rounded-2xl border border-sky-200 overflow-hidden shadow-sm">
      {/* Lab Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-white border-b border-sky-100">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-50 text-[#1E3A8A] text-xs font-bold hover:bg-sky-100 whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" /> กลับ
            </button>
          )}
          <div className="min-w-0">
            <div className="text-sm font-display font-bold text-[#1E3A8A] truncate">
              LAB {String(lab.number).padStart(2, '0')}: {lab.thaiName}
            </div>
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <span>{lab.englishName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#2563EB]">{lab.engineMode}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs">
            {(['iso', 'front', 'top'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setCameraPreset(p)}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${cameraPreset === p ? 'bg-white text-[#1E3A8A] shadow-sm' : 'text-slate-600'}`}
              >
                {p === 'iso' ? 'มุม Isometric' : p === 'front' ? 'ด้านหน้า' : 'มุมบน'}
              </button>
            ))}
          </div>
          <button
            onClick={() => setLeftOpen((o) => !o)}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            title="พับ/เปิดแผงภารกิจ"
          >
            {leftOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setRightOpen((o) => !o)}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            title="พับ/เปิดแผงตัวแปร"
          >
            {rightOpen ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main 3-Zone 16:9 Workbench Area (Center 3D Viewport takes 60-75%!) */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Left Scientific Inquiry Panel */}
        {leftOpen && (
          <aside className="lg:w-72 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-sky-100 p-3.5 overflow-y-auto space-y-3">
            <div>
              <div className="text-xs font-bold text-[#2563EB] mb-1">คำถามการทดลอง</div>
              <p className="text-xs text-[#1E3A8A] leading-relaxed">{lab.inquiryQuestion}</p>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-600 mb-1">สมมติฐานของฉัน (ก่อนทดลอง)</div>
              <textarea
                rows={2}
                value={hypothesis}
                onChange={(e) => setHypothesis(e.target.value)}
                placeholder="ลองคาดการณ์ผลที่จะเกิดขึ้น..."
                className="w-full text-xs p-2 rounded-xl border border-slate-200 bg-sky-50/40"
              />
            </div>
            <div className="text-xs space-y-1">
              <div className="font-bold text-slate-600">ตัวแปรการทดลอง</div>
              <p className="text-slate-600"><strong>ตัวแปรต้น:</strong> {lab.variables.independent}</p>
              <p className="text-slate-600"><strong>ตัวแปรตาม:</strong> {lab.variables.dependent}</p>
              <p className="text-slate-600"><strong>ตัวแปรควบคุม:</strong> {lab.variables.controlled}</p>
            </div>
            <div className="text-xs">
              <div className="font-bold text-slate-600 mb-1">ขั้นตอนการทดลอง</div>
              <ol className="list-decimal list-inside space-y-1 text-slate-700">
                {lab.steps.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ol>
            </div>
          </aside>
        )}

        {/* Center 3D Viewport (Dominant 60-75% area) */}
        <div className="flex-1 relative min-h-[360px] lg:min-h-[480px] bg-sky-50">
          <VirtualLab3DScene
            labId={lab.id}
            mascotId={lab.mascotId}
            labState={lab3DState}
            graphics={graphicsSettings}
            reduceMotion={a11ySettings.reduceMotion}
            cameraPreset={cameraPreset}
            onObjectClick={handle3DObjectClick}
            onCaptureCanvasReady={(getter) => {
              capture3DCanvasRef.current = getter;
            }}
          />

          {/* Compact Mascot Bubble Overlay at Bottom-Left (No backdrop-blur over WebGL!) */}
          <div className="absolute bottom-3 left-3 right-3 max-w-md pointer-events-auto">
            <MascotCompanion mascotId={lab.mascotId} text={mascotNote} emotion={mascotEmotion} compact />
          </div>

          {savedToast && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-lg flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{savedToast}</span>
            </div>
          )}
        </div>

        {/* Right Interactive Variables & Real-Time Data Panel */}
        {rightOpen && (
          <aside className="lg:w-80 shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-sky-100 p-3.5 overflow-y-auto">
            <div className="text-xs font-bold text-[#1E3A8A] mb-2.5 flex items-center justify-between">
              <span>แผงควบคุมตัวแปรและผลทดลอง</span>
              <span className="font-mono-tabular text-[11px] text-slate-500">{lab.engineMode}</span>
            </div>
            {renderLabControls()}
          </aside>
        )}
      </div>

      {/* Bottom Experiment Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white border-t border-sky-100">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              audioEngine.unlockAudio();
              if (labId === 'lab12') {
                runBlockProgram();
              } else {
                audioEngine.playSfx('click');
                setRunning((r) => !r);
                setMascotEmotion(!running ? 'happy' : 'idle');
                setMascotNote(!running ? 'เริ่มการทดลองแล้ว! สังเกตการเปลี่ยนแปลงในฉาก 3 มิติและกราฟได้เลย!' : 'หยุดการทดลองชั่วคราวแล้ว');
              }
            }}
            className="btn-soft-3d inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold whitespace-nowrap"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{running ? 'หยุดชั่วคราว' : 'เริ่มทดลอง'}</span>
          </button>

          {(labId === 'lab12' || labId === 'lab09') && (
            <button
              onClick={() => {
                if (labId === 'lab12') stepBlockProgram();
                else setTreeStepIdx((i) => (i + 1) % Math.max(1, treeEvaluation.path.length));
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 text-[#1E3A8A] border border-sky-200 text-xs font-bold whitespace-nowrap"
            >
              <SkipForward className="w-4 h-4" /> ดูทีละขั้น
            </button>
          )}

          <button
            onClick={handleResetLab}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" /> ทดลองใหม่
          </button>

          <button
            onClick={() => {
              audioEngine.playSfx('click');
              const hint = `คำใบ้จากมาสคอต: ${lab.steps[0]} แล้วสังเกตการเปลี่ยนแปลงของ "${lab.variables.dependent}"`;
              setMascotNote(hint);
              sayAsMascot(lab.mascotId, hint, 'guiding');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold whitespace-nowrap"
          >
            <HelpCircle className="w-4 h-4" /> ขอคำใบ้
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => audioEngine.replayLastVoice()}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold whitespace-nowrap"
          >
            <Volume2 className="w-4 h-4" /> ฟังซ้ำ
          </button>
          <button
            onClick={handleSaveToNotebook}
            className="btn-soft-3d inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold whitespace-nowrap"
          >
            <Save className="w-4 h-4" /> บันทึกผล &amp; รับตราประทับ
          </button>
          {!embeddedStageId && (
            <button
              onClick={() => setView('notebook')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-bold whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" /> สมุดบันทึก
            </button>
          )}
          {!embeddedStageId && (
            <button
              onClick={() => setView('world_map')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 text-[#1E3A8A] text-xs font-bold whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" /> แผนที่ด่าน
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
