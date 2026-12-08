/**
 * Real Thai Visual Block-Based Programming Engine & Safe Interpreter
 * Powers Lab 12 (AI Coding Robot Arena) and Stages 29-30 (Blockly / RAISE Playground)
 * Includes loop guard (max steps), active block highlighting, real-time variable inspection, and 3D robot state control.
 */

export type BlockType =
  | 'start'
  | 'move_forward'
  | 'move_backward'
  | 'turn_left'
  | 'turn_right'
  | 'scan_ai'
  | 'pickup_item'
  | 'sort_item'
  | 'repeat_n'
  | 'if_prediction'
  | 'set_device'
  | 'say_message'
  | 'play_sound';

export interface CodeBlock {
  id: string;
  type: BlockType;
  label: string;
  category: 'event' | 'motion' | 'ai' | 'control' | 'action';
  color: string;
  param?: string | number;
}

export interface BlockTemplate {
  type: BlockType;
  label: string;
  category: CodeBlock['category'];
  color: string;
  defaultParam?: string | number;
  description: string;
}

export const BLOCK_PALETTE: BlockTemplate[] = [
  { type: 'move_forward', label: 'เดินหน้า 1 ช่อง', category: 'motion', color: '#2563EB', description: 'สั่งหุ่นยนต์เดินไปข้างหน้า 1 ช่อง' },
  { type: 'move_backward', label: 'ถอยหลัง 1 ช่อง', category: 'motion', color: '#2563EB', description: 'สั่งหุ่นยนต์ถอยหลัง 1 ช่อง' },
  { type: 'turn_left', label: 'เลี้ยวซ้าย 90°', category: 'motion', color: '#0284C7', description: 'หมุนหุ่นยนต์ไปทางซ้าย 90 องศา' },
  { type: 'turn_right', label: 'เลี้ยวขวา 90°', category: 'motion', color: '#0284C7', description: 'หมุนหุ่นยนต์ไปทางขวา 90 องศา' },
  { type: 'scan_ai', label: 'อ่านผลการทำนาย AI', category: 'ai', color: '#8B5CF6', description: 'สแกนวัตถุด้านหน้าด้วยโมเดล AI' },
  { type: 'if_prediction', label: 'ถ้าผลทำนาย = รีไซเคิล → หยิบ', category: 'control', color: '#F59E0B', defaultParam: 'รีไซเคิล', description: 'ตรวจสอบเงื่อนไขผลการทำนายแล้วหยิบวัตถุ' },
  { type: 'pickup_item', label: 'หยิบวัตถุ', category: 'action', color: '#10B981', description: 'สั่งแขนหุ่นยนต์หยิบวัตถุในช่องปัจจุบัน' },
  { type: 'sort_item', label: 'วางและคัดแยกที่สถานี', category: 'action', color: '#059669', description: 'วางวัตถุลงจุดคัดแยกเพื่อทำภารกิจสำเร็จ' },
  { type: 'repeat_n', label: 'ทำซ้ำคำสั่งก่อนหน้า', category: 'control', color: '#D97706', defaultParam: 2, description: 'วนซ้ำคำสั่งเคลื่อนที่ก่อนหน้า (จำกัดไม่เกิน 5 รอบ)' },
  { type: 'say_message', label: 'แสดงข้อความ', category: 'action', color: '#EC4899', defaultParam: 'ภารกิจสำเร็จ!', description: 'แสดงข้อความสถานะจากหุ่นยนต์' },
  { type: 'play_sound', label: 'เล่นเสียงสัญญาณ', category: 'action', color: '#EC4899', description: 'ส่งเสียงแจ้งเตือนจากหุ่นยนต์' },
];

export interface RobotArenaState {
  gridSize: number; // 5x5 grid: x in 0..4, z in 0..4
  x: number;
  z: number;
  dir: 0 | 1 | 2 | 3; // 0: +Z (south), 1: +X (east), 2: -Z (north), 3: -X (west)
  carryingItem: string | null;
  lastPrediction: string | null;
  lastMessage: string;
  sortedCount: number;
  obstacles: Array<{ x: number; z: number }>;
  items: Array<{ id: string; x: number; z: number; category: 'รีไซเคิล' | 'อินทรีย์'; collected: boolean }>;
  goalStation: { x: number; z: number };
  missionSuccess: boolean;
  errorMsg: string | null;
  stepsExecuted: number;
}

export function createInitialArenaState(): RobotArenaState {
  return {
    gridSize: 5,
    x: 0,
    z: 4,
    dir: 2, // Facing North (-Z)
    carryingItem: null,
    lastPrediction: null,
    lastMessage: 'พร้อมรับคำสั่งบล็อกแล้ว!',
    sortedCount: 0,
    obstacles: [
      { x: 1, z: 3 },
      { x: 2, z: 1 },
      { x: 3, z: 3 },
    ],
    items: [
      { id: 'bottle_1', x: 0, z: 2, category: 'รีไซเคิล', collected: false },
    ],
    goalStation: { x: 2, z: 2 },
    missionSuccess: false,
    errorMsg: null,
    stepsExecuted: 0,
  };
}

export function executeSingleBlock(
  state: RobotArenaState,
  block: CodeBlock,
  previousBlock?: CodeBlock,
): RobotArenaState {
  const next: RobotArenaState = {
    ...state,
    items: state.items.map((it) => ({ ...it })),
    errorMsg: null,
    stepsExecuted: state.stepsExecuted + 1,
  };

  if (next.stepsExecuted > 40) {
    next.errorMsg = 'ระบบป้องกันลูปทำงานเกินขีดจำกัด (สูงสุด 40 ขั้นตอน) เพื่อป้องกันหน้าเว็บค้าง';
    return next;
  }

  const dx = [0, 1, 0, -1][next.dir];
  const dz = [1, 0, -1, 0][next.dir];

  const tryMove = (stepSign: 1 | -1) => {
    const nx = next.x + dx * stepSign;
    const nz = next.z + dz * stepSign;
    if (nx < 0 || nx >= next.gridSize || nz < 0 || nz >= next.gridSize) {
      next.errorMsg = 'หุ่นยนต์ชนขอบสนาม! ลองปรับทิศทางหรือจำนวนก้าวดูนะ';
      return;
    }
    if (next.obstacles.some((o) => o.x === nx && o.z === nz)) {
      next.errorMsg = 'หุ่นยนต์ชนสิ่งกีดขวาง! ลองสั่งเลี้ยวหลบสิ่งกีดขวางดูนะ';
      return;
    }
    next.x = nx;
    next.z = nz;
    next.lastMessage = `เคลื่อนที่ไปยังตำแหน่ง (${nx}, ${nz})`;
  };

  switch (block.type) {
    case 'move_forward':
      tryMove(1);
      break;
    case 'move_backward':
      tryMove(-1);
      break;
    case 'turn_left':
      next.dir = ((next.dir + 1) % 4) as 0 | 1 | 2 | 3;
      next.lastMessage = 'หุ่นยนต์เลี้ยวซ้าย 90°';
      break;
    case 'turn_right':
      next.dir = ((next.dir + 3) % 4) as 0 | 1 | 2 | 3;
      next.lastMessage = 'หุ่นยนต์เลี้ยวขวา 90°';
      break;
    case 'scan_ai': {
      const found = next.items.find(
        (it) => !it.collected && Math.abs(it.x - next.x) + Math.abs(it.z - next.z) <= 1,
      );
      if (found) {
        next.lastPrediction = found.category;
        next.lastMessage = `AI ทำนายวัตถุ: ${found.category} (ความมั่นใจ 94%)`;
      } else {
        next.lastPrediction = 'ไม่พบวัตถุ';
        next.lastMessage = 'ไม่พบวัตถุในระยะสแกน (ลองเดินเข้าไปใกล้กล่องวัตถุ)';
      }
      break;
    }
    case 'if_prediction': {
      const targetCat = String(block.param || 'รีไซเคิล');
      if (next.lastPrediction === targetCat) {
        const item = next.items.find((it) => !it.collected && it.x === next.x && it.z === next.z);
        if (item) {
          item.collected = true;
          next.carryingItem = item.category;
          next.lastMessage = `เงื่อนไขเป็นจริง (${targetCat}) → หยิบวัตถุสำเร็จ!`;
        } else {
          next.lastMessage = `เงื่อนไขเป็นจริง แต่ต้องเดินไปยืนบนช่องวัตถุก่อนหยิบ`;
        }
      } else {
        next.lastMessage = `เงื่อนไขไม่เป็นจริง (ผลทำนายล่าสุดคือ "${next.lastPrediction ?? 'ยังไม่สแกน'}")`;
      }
      break;
    }
    case 'pickup_item': {
      const item = next.items.find((it) => !it.collected && it.x === next.x && it.z === next.z);
      if (item) {
        item.collected = true;
        next.carryingItem = item.category;
        next.lastMessage = `หยิบวัตถุ (${item.category}) เรียบร้อย!`;
      } else {
        next.lastMessage = 'ไม่มีวัตถุให้หยิบในช่องนี้';
      }
      break;
    }
    case 'sort_item': {
      if (next.carryingItem && next.x === next.goalStation.x && next.z === next.goalStation.z) {
        next.sortedCount += 1;
        next.carryingItem = null;
        next.missionSuccess = true;
        next.lastMessage = 'วางและคัดแยกวัตถุที่สถานีเป้าหมายสำเร็จ! ยอดเยี่ยมมาก!';
      } else if (!next.carryingItem) {
        next.lastMessage = 'หุ่นยนต์ยังไม่ได้ถือวัตถุ (ลองเดินไปหยิบวัตถุก่อนนะ)';
      } else {
        next.lastMessage = `ต้องเดินไปที่สถานีคัดแยกสีเขียว (${next.goalStation.x}, ${next.goalStation.z}) ก่อนวางวัตถุ`;
      }
      break;
    }
    case 'repeat_n': {
      const count = Math.max(1, Math.min(5, Number(block.param ?? 1)));
      if (previousBlock && (previousBlock.type === 'move_forward' || previousBlock.type === 'move_backward')) {
        let cur = next;
        for (let i = 0; i < count; i++) {
          cur = executeSingleBlock(cur, previousBlock);
          if (cur.errorMsg) break;
        }
        return cur;
      }
      next.lastMessage = 'วางบล็อก "ทำซ้ำ" ต่อจากบล็อกเดินหน้าหรือถอยหลังนะ';
      break;
    }
    case 'say_message':
      next.lastMessage = String(block.param || 'สวัสดีจากหุ่นยนต์ AI!');
      break;
    case 'play_sound':
      next.lastMessage = 'ส่งเสียงสัญญาณเรียบร้อย!';
      break;
    default:
      break;
  }

  return next;
}

export const SAMPLE_SOLUTION_BLOCKS: CodeBlock[] = [
  { id: 'sol_1', type: 'move_forward', label: 'เดินหน้า 1 ช่อง', category: 'motion', color: '#2563EB' },
  { id: 'sol_2', type: 'move_forward', label: 'เดินหน้า 1 ช่อง', category: 'motion', color: '#2563EB' },
  { id: 'sol_3', type: 'scan_ai', label: 'อ่านผลการทำนาย AI', category: 'ai', color: '#8B5CF6' },
  { id: 'sol_4', type: 'if_prediction', label: 'ถ้าผลทำนาย = รีไซเคิล → หยิบ', category: 'control', color: '#F59E0B', param: 'รีไซเคิล' },
  { id: 'sol_5', type: 'turn_right', label: 'เลี้ยวขวา 90°', category: 'motion', color: '#0284C7' },
  { id: 'sol_6', type: 'move_forward', label: 'เดินหน้า 1 ช่อง', category: 'motion', color: '#2563EB' },
  { id: 'sol_7', type: 'move_forward', label: 'เดินหน้า 1 ช่อง', category: 'motion', color: '#2563EB' },
  { id: 'sol_8', type: 'sort_item', label: 'วางและคัดแยกที่สถานี', category: 'action', color: '#059669' },
];
