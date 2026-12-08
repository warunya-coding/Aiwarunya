export type GradeLevel = 'p4' | 'p5' | 'p6';

export type MascotId = 'aibot' | 'data' | 'pixi' | 'logic' | 'trainy' | 'shield';

export type MascotEmotion =
  | 'idle'
  | 'floating'
  | 'waving'
  | 'talking'
  | 'thinking'
  | 'surprised'
  | 'happy'
  | 'celebrating'
  | 'guiding';

export type AppView =
  | 'landing'
  | 'world_map'
  | 'stage_journey'
  | 'lab_hub'
  | 'virtual_lab'
  | 'quiz'
  | 'notebook'
  | 'passport'
  | 'project_studio'
  | 'student_dashboard'
  | 'certificates'
  | 'teacher_dashboard'
  | 'admin_dashboard';

export type QuizMode = 'pre_test' | 'stage_quiz' | 'post_test' | 'comprehensive';

export type QuestionFormat =
  | 'multiple_choice'
  | 'true_false'
  | 'scenario'
  | 'ordering'
  | 'code_predict'
  | 'experiment_analysis';

export type DifficultyLevel = 'remember' | 'understand' | 'apply' | 'analyze';

export interface MascotInfo {
  id: MascotId;
  code: string;
  thaiName: string;
  role: string;
  personality: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  voicePitch: number;
  voiceRate: number;
  greetings: string[];
  encouragements: string[];
  wrongAnswerSupport: string[];
  celebrations: string[];
}

export interface WorldInfo {
  id: 'world1' | 'world2' | 'world3';
  grade: GradeLevel;
  gradeLabel: string;
  englishName: string;
  thaiName: string;
  subtitle: string;
  themePrimary: string;
  themeSecondary: string;
  accentHex: string;
  stageRange: [number, number];
  mascotId: MascotId;
  description: string;
  landmarks: string[];
}

export interface LabInfo {
  id: string;
  number: number;
  englishName: string;
  thaiName: string;
  mascotId: MascotId;
  gradeFocus: GradeLevel;
  themeColor: string;
  engineMode: 'Simulation' | 'Rule-based System' | 'Real Machine Learning' | 'External AI Service';
  description: string;
  inquiryQuestion: string;
  objective: string;
  equipment: string[];
  variables: {
    independent: string;
    dependent: string;
    controlled: string;
  };
  steps: string[];
  reflectionPrompt: string;
  soundTheme: 'city' | 'lab' | 'factory' | 'forest' | 'farm' | 'space';
}

export interface LessonSlide {
  title: string;
  body: string;
  englishTerm?: string;
  keyTakeaway: string;
  visualBadge: string;
}

export interface StageInfo {
  id: number; // 1..36
  worldId: 'world1' | 'world2' | 'world3';
  grade: GradeLevel;
  title: string;
  englishSubtitle: string;
  curriculumTopic: string;
  isCoreIPST: boolean;
  mascotId: MascotId;
  labId: string;
  storyIntro: string;
  missionGoal: string;
  learningObjectives: string[];
  lessonSlides: LessonSlide[];
  predictionQuestion: string;
  predictionOptions: string[];
  experimentTask: string;
  challengePrompt: string;
  challengeOptions: string[];
  challengeCorrectIndex: number;
  challengeExplanation: string;
  recordPrompt: string;
  reflectionQuestion: string;
}

export interface QuizQuestion {
  id: string;
  grade: GradeLevel | 'all';
  stageId: number | null; // null for pre/post/comprehensive
  quizType: QuizMode;
  format: QuestionFormat;
  difficulty: DifficultyLevel;
  objective: string;
  topicRef: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint: string;
  points: number;
}

export interface StageProgressRecord {
  stageId: number;
  completedSteps: number[]; // 1..9
  lessonCompleted: boolean;
  experimentCompleted: boolean;
  challengeCompleted: boolean;
  recordCompleted: boolean;
  quizPassed: boolean;
  firstScore: number | null;
  latestScore: number | null;
  bestScore: number;
  stars: number; // 0..3, never decreases
  experimentAttempts: number;
  quizAttempts: number;
  predictionChoice?: string;
  reflectionNote?: string;
  completedAt?: string;
}

export interface LabPassportStamp {
  labId: string;
  earnedAt: string;
  score: number;
  activitiesCompleted: number;
}

export interface LabNotebookEntry {
  id: string;
  ownerId: string;
  labId: string;
  stageId?: number;
  title: string;
  hypothesis: string;
  variablesSummary: string;
  resultSummary: string;
  observations: string;
  conclusion: string;
  dataRows?: Array<{ label: string; value: string }>;
  createdAt: string;
  updatedAt: string;
}

export interface AIProject {
  id: string;
  ownerId: string;
  grade: GradeLevel;
  title: string;
  problem: string;
  goal: string;
  targetUsers: string;
  dataPlan: string;
  modelDesign: string;
  testResult: string;
  ethicsSafety: string;
  rubric: {
    problem: number; // /15
    data: number; // /20
    design: number; // /20
    testing: number; // /20
    ethics: number; // /15
    presentation: number; // /10
  };
  selfScore: number;
  teacherScore?: number;
  teacherFeedback?: string;
  status: 'draft' | 'submitted' | 'approved';
  createdAt: string;
  updatedAt: string;
}

export type CertificateType = 'ai_explorer' | 'ai_trainer' | 'ai_creator' | 'ai_grand_master';

export interface CertificateRecord {
  id: string;
  ownerId: string;
  certificateType: CertificateType;
  studentName: string;
  schoolName: string;
  gradeLabel: string;
  scorePercent: number;
  serialNumber: string;
  signerName: string;
  signerTitle: string;
  issuedAt: string;
}

export interface ClassroomRecord {
  id: string;
  teacherId: string;
  name: string;
  schoolName: string;
  grade: GradeLevel;
  joinCode: string;
  passThreshold: number;
  unlockedStagesMax: number;
  assignedLabs: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ClassroomMember {
  id: string;
  classroomId: string;
  teacherId: string;
  studentUid?: string;
  nickname: string;
  grade: GradeLevel;
  xp: number;
  stars: number;
  completedStagesCount: number;
  preTestPercent: number;
  postTestPercent: number;
  createdAt: string;
  updatedAt: string;
}

export interface BadgeInfo {
  id: string;
  englishName: string;
  thaiName: string;
  description: string;
  color: string;
  iconKey: string;
  criteriaText: string;
}

export interface AudioSettings {
  muted: boolean;
  voiceOnly: boolean;
  captionsEnabled: boolean;
  masterVolume: number; // 0..1
  musicVolume: number;
  ambientVolume: number;
  sfxVolume: number;
  voiceVolume: number;
}

export interface GraphicsSettings {
  quality: 'auto' | 'low' | 'medium' | 'high';
  use2DFallback: boolean;
}

export interface AccessibilitySettings {
  textScale: 'normal' | 'large' | 'xlarge';
  reduceMotion: boolean;
  highContrastLabels: boolean;
  clickToPlaceAlternative: boolean;
}

export interface StudentProfileState {
  uid: string;
  isGuest: boolean;
  onboarded: boolean;
  nickname: string;
  schoolName: string;
  grade: GradeLevel;
  role: 'student' | 'teacher' | 'admin';
  avatarId: 'explorer' | 'scientist' | 'inventor' | 'astronaut';
  outfitId: 'sky_coat' | 'mint_vest' | 'galaxy_suit' | 'sun_apron';
  accentColor: string;
  xp: number;
  stars: number; // max 108
  crystals: number; // max 36
  lastStageId: number;
  classroomCode: string;
  stages: Record<number, StageProgressRecord>;
  labStamps: Record<string, LabPassportStamp>;
  badges: string[];
  preTestScores: Partial<Record<GradeLevel, number>>;
  postTestScores: Partial<Record<GradeLevel, number>>;
  comprehensiveScore: number | null;
  awardedXpKeys: string[]; // anti-duplicate XP protection
  createdAt: string;
  updatedAt: string;
}
