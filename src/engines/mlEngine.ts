/**
 * Real In-Browser Machine Learning Engine (Zero Fake Accuracy!)
 * Implements:
 * 1. K-Nearest Neighbors (KNN) with Min-Max Feature Normalization & real Train/Test Split evaluation
 * 2. Decision Tree Recursive Evaluator & Live Path Tracer
 * 3. Visual Image Feature Extractor (Color histogram + luminance + shape profile) for Computer Vision Lab
 */

export interface MLSample {
  id: string;
  label: string;
  name: string;
  features: number[]; // e.g. [redness 0..1, greenness 0..1, sizeCm 0..30, roundness 0..1]
}

export interface KNNPrediction {
  predictedLabel: string;
  confidence: number; // 0..100
  classScores: Record<string, number>;
  nearestIds: string[];
}

export interface TrainedKNNModel {
  k: number;
  classes: string[];
  trainSamples: MLSample[];
  testSamples: MLSample[];
  mins: number[];
  maxs: number[];
  testAccuracy: number; // real held-out test accuracy (0..100)
  correctCount: number;
  wrongCount: number;
  testResults: Array<{
    sample: MLSample;
    predicted: string;
    confidence: number;
    isCorrect: boolean;
  }>;
  classBalanceWarning: string | null;
}

function normalizeVector(vec: number[], mins: number[], maxs: number[]): number[] {
  return vec.map((v, i) => {
    const span = maxs[i] - mins[i];
    return span > 1e-6 ? (v - mins[i]) / span : 0.5;
  });
}

function euclideanDistance(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    sum += d * d;
  }
  return Math.sqrt(sum);
}

export function predictKNN(
  features: number[],
  trainSamples: MLSample[],
  mins: number[],
  maxs: number[],
  k: number,
  classes: string[],
): KNNPrediction {
  if (trainSamples.length === 0) {
    return { predictedLabel: 'ยังไม่มีข้อมูลฝึก', confidence: 0, classScores: {}, nearestIds: [] };
  }

  const normQuery = normalizeVector(features, mins, maxs);
  const scored = trainSamples.map((sample) => {
    const normSample = normalizeVector(sample.features, mins, maxs);
    const dist = euclideanDistance(normQuery, normSample);
    return { sample, dist };
  });

  scored.sort((a, b) => a.dist - b.dist);
  const effectiveK = Math.max(1, Math.min(k, scored.length));
  const neighbors = scored.slice(0, effectiveK);

  const weights: Record<string, number> = {};
  classes.forEach((c) => {
    weights[c] = 0;
  });

  let totalWeight = 0;
  neighbors.forEach(({ sample, dist }) => {
    const w = 1 / (dist + 0.08);
    weights[sample.label] = (weights[sample.label] ?? 0) + w;
    totalWeight += w;
  });

  const classScores: Record<string, number> = {};
  let bestLabel = classes[0] ?? neighbors[0].sample.label;
  let bestScore = -1;

  Object.entries(weights).forEach(([label, w]) => {
    const pct = totalWeight > 0 ? Math.round((w / totalWeight) * 100) : 0;
    classScores[label] = pct;
    if (pct > bestScore) {
      bestScore = pct;
      bestLabel = label;
    }
  });

  return {
    predictedLabel: bestLabel,
    confidence: Math.max(0, Math.min(100, bestScore)),
    classScores,
    nearestIds: neighbors.map((n) => n.sample.id),
  };
}

export function trainAndEvaluateKNN(
  allSamples: MLSample[],
  k = 3,
  trainRatio = 0.75,
): TrainedKNNModel {
  const classes = Array.from(new Set(allSamples.map((s) => s.label)));
  const grouped: Record<string, MLSample[]> = {};
  classes.forEach((c) => {
    grouped[c] = [];
  });
  allSamples.forEach((s) => {
    grouped[s.label].push(s);
  });

  // Stratified deterministic split so train & test are strictly separated!
  const trainSamples: MLSample[] = [];
  const testSamples: MLSample[] = [];

  classes.forEach((cls) => {
    const list = grouped[cls];
    const splitIdx = Math.max(1, Math.min(list.length - 1, Math.round(list.length * trainRatio)));
    if (list.length <= 1) {
      trainSamples.push(...list);
    } else {
      trainSamples.push(...list.slice(0, splitIdx));
      testSamples.push(...list.slice(splitIdx));
    }
  });

  // Compute normalization bounds strictly from Training Set (no data leakage!)
  const dim = trainSamples[0]?.features.length ?? 4;
  const mins = Array(dim).fill(Infinity);
  const maxs = Array(dim).fill(-Infinity);
  trainSamples.forEach((s) => {
    s.features.forEach((v, i) => {
      if (v < mins[i]) mins[i] = v;
      if (v > maxs[i]) maxs[i] = v;
    });
  });

  // Check balance across classes
  const counts = classes.map((c) => grouped[c].length);
  const minCount = Math.min(...counts);
  const maxCount = Math.max(...counts);
  let classBalanceWarning: string | null = null;
  if (classes.length < 2) {
    classBalanceWarning = 'ต้องมีอย่างน้อย 2 Class จึงจะจำแนกแยกประเภทได้';
  } else if (minCount < 3) {
    classBalanceWarning = 'บางกลุ่มมีข้อมูลน้อยกว่า 3 ตัวอย่าง อาจทำให้โมเดลทำนายผิดพลาดได้ง่าย';
  } else if (maxCount >= minCount * 2) {
    classBalanceWarning = 'ข้อมูลระหว่างกลุ่มไม่สมดุล (Class Imbalance) อาจทำให้เกิดอคติของ AI (AI Bias)';
  }

  // Evaluate on strictly held-out Test Set
  let correctCount = 0;
  const testResults = testSamples.map((sample) => {
    const pred = predictKNN(sample.features, trainSamples, mins, maxs, k, classes);
    const isCorrect = pred.predictedLabel === sample.label;
    if (isCorrect) correctCount += 1;
    return {
      sample,
      predicted: pred.predictedLabel,
      confidence: pred.confidence,
      isCorrect,
    };
  });

  const wrongCount = testSamples.length - correctCount;
  const testAccuracy =
    testSamples.length > 0 ? Math.round((correctCount / testSamples.length) * 100) : 0;

  return {
    k,
    classes,
    trainSamples,
    testSamples,
    mins,
    maxs,
    testAccuracy,
    correctCount,
    wrongCount,
    testResults,
    classBalanceWarning,
  };
}

// === Decision Tree Engine ===
export interface DecisionTreeNode {
  id: string;
  question: string;
  featureKey?: 'sizeCm' | 'redness' | 'sweetness' | 'smoothSkin';
  threshold?: number;
  yesBranch?: DecisionTreeNode;
  noBranch?: DecisionTreeNode;
  leafLabel?: string;
}

export interface TreeTraceStep {
  nodeId: string;
  question: string;
  decision: 'yes' | 'no' | 'leaf';
  valueChecked?: string;
}

export interface FruitItem {
  id: string;
  name: string;
  actualClass: string;
  sizeCm: number;
  redness: number; // 0..100
  sweetness: number; // 0..100
  smoothSkin: number; // 1 = smooth, 0 = rough
  colorHex: string;
}

export const DEFAULT_DECISION_TREE: DecisionTreeNode = {
  id: 'root',
  question: 'ขนาดใหญ่กว่า 11 ซม. หรือไม่?',
  featureKey: 'sizeCm',
  threshold: 11,
  yesBranch: {
    id: 'yes_1',
    question: 'เปลือกผิวเรียบหรือไม่?',
    featureKey: 'smoothSkin',
    threshold: 0.5,
    yesBranch: { id: 'leaf_watermelon', question: 'คำตอบ', leafLabel: 'แตงโม' },
    noBranch: { id: 'leaf_pineapple', question: 'คำตอบ', leafLabel: 'สับปะรด' },
  },
  noBranch: {
    id: 'no_1',
    question: 'มีโทนสีแดงมากกว่า 60% หรือไม่?',
    featureKey: 'redness',
    threshold: 60,
    yesBranch: { id: 'leaf_apple', question: 'คำตอบ', leafLabel: 'แอปเปิลแดง' },
    noBranch: { id: 'leaf_banana', question: 'คำตอบ', leafLabel: 'กล้วย/มะนาว' },
  },
};

export function evaluateDecisionTree(
  tree: DecisionTreeNode,
  item: FruitItem,
): { predictedLabel: string; path: TreeTraceStep[] } {
  const path: TreeTraceStep[] = [];
  let current: DecisionTreeNode | undefined = tree;

  let guard = 0;
  while (current && guard < 12) {
    const node: DecisionTreeNode = current;
    guard += 1;
    if (node.leafLabel) {
      path.push({
        nodeId: node.id,
        question: `คำตอบ: ${node.leafLabel}`,
        decision: 'leaf',
      });
      return { predictedLabel: node.leafLabel, path };
    }
    const key: 'redness' | 'sizeCm' | 'smoothSkin' | 'sweetness' = node.featureKey ?? 'sizeCm';
    const threshold: number = node.threshold ?? 0;
    const val: number = item[key];
    const isYes: boolean = val > threshold;
    path.push({
      nodeId: node.id,
      question: node.question,
      decision: isYes ? 'yes' : 'no',
      valueChecked: `${key}=${val} (เกณฑ์ > ${threshold})`,
    });
    current = isYes ? node.yesBranch : node.noBranch;
  }

  return { predictedLabel: 'ไม่ทราบประเภท', path };
}

/**
 * Extracts real numeric color + brightness + edge contrast feature vector from a canvas/video element
 * for Computer Vision Lab (works on both 3D rendered object snapshots and optional live webcam frames).
 */
export function extractImageFeaturesFromCanvas(canvas: HTMLCanvasElement): number[] {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [0.5, 0.5, 0.5, 0.5, 0.5];
  const w = canvas.width;
  const h = canvas.height;
  if (w === 0 || h === 0) return [0.5, 0.5, 0.5, 0.5, 0.5];

  // Sample central 60% region where the subject sits
  const sx = Math.floor(w * 0.2);
  const sy = Math.floor(h * 0.2);
  const sw = Math.max(1, Math.floor(w * 0.6));
  const sh = Math.max(1, Math.floor(h * 0.6));
  const data = ctx.getImageData(sx, sy, sw, sh).data;

  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let edgeSum = 0;
  let count = 0;

  for (let i = 0; i < data.length; i += 16) {
    const r = data[i] / 255;
    const g = data[i + 1] / 255;
    const b = data[i + 2] / 255;
    rSum += r;
    gSum += g;
    bSum += b;
    if (i >= 16) {
      edgeSum += Math.abs(r - data[i - 16] / 255) + Math.abs(g - data[i - 15] / 255);
    }
    count += 1;
  }

  if (count === 0) return [0.5, 0.5, 0.5, 0.5, 0.5];
  const rAvg = rSum / count;
  const gAvg = gSum / count;
  const bAvg = bSum / count;
  const lum = 0.299 * rAvg + 0.587 * gAvg + 0.114 * bAvg;
  const edgeDensity = Math.min(1, (edgeSum / count) * 2.5);

  return [
    Number(rAvg.toFixed(3)),
    Number(gAvg.toFixed(3)),
    Number(bAvg.toFixed(3)),
    Number(lum.toFixed(3)),
    Number(edgeDensity.toFixed(3)),
  ];
}
