import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AIProject,
  AccessibilitySettings,
  AppView,
  AudioSettings,
  CertificateRecord,
  CertificateType,
  ClassroomMember,
  ClassroomRecord,
  GradeLevel,
  GraphicsSettings,
  LabNotebookEntry,
  MascotEmotion,
  MascotId,
  QuizMode,
  StageProgressRecord,
  StudentProfileState,
} from '../types/app';
import { audioEngine } from '../engines/audioEngine';
import {
  auth,
  collection,
  db,
  doc,
  getDoc,
  getDocs,
  handleFirestoreError,
  limit,
  onAuthStateChanged,
  OperationType,
  query,
  setDoc,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
  where,
  type User,
} from '../services/firebase';
import { CERTIFICATE_SPECS } from '../data/curriculum';
import {
  loadAppsScriptConfig,
  syncNotebookToSheet,
  syncProjectToSheet,
  syncStudentProgressToSheet,
} from '../services/appsScriptService';

const STORAGE_KEY_PROFILE = 'ai_adventure_3d_profile_v1';
const STORAGE_KEY_NOTEBOOKS = 'ai_adventure_3d_notebooks_v1';
const STORAGE_KEY_PROJECTS = 'ai_adventure_3d_projects_v1';
const STORAGE_KEY_CERTS = 'ai_adventure_3d_certs_v1';
const STORAGE_KEY_CLASSROOMS = 'ai_adventure_3d_classrooms_v1';
const STORAGE_KEY_MEMBERS = 'ai_adventure_3d_members_v1';
const STORAGE_KEY_GRAPHICS = 'ai_adventure_3d_graphics_v1';
const STORAGE_KEY_A11Y = 'ai_adventure_3d_a11y_v1';

const ADMIN_EMAIL = 'warunya.naja@gmail.com';

function createDefaultProfile(uid = 'guest_explorer'): StudentProfileState {
  const now = new Date().toISOString();
  return {
    uid,
    isGuest: uid === 'guest_explorer',
    onboarded: false,
    nickname: 'น้องนักสำรวจ AI',
    schoolName: 'โรงเรียนหนองบัววิทยายน',
    grade: 'p4',
    role: 'student',
    avatarId: 'explorer',
    outfitId: 'sky_coat',
    accentColor: '#38BDF8',
    xp: 0,
    stars: 0,
    crystals: 0,
    lastStageId: 1,
    classroomCode: '',
    stages: {},
    labStamps: {},
    badges: [],
    preTestScores: {},
    postTestScores: {},
    comprehensiveScore: null,
    awardedXpKeys: [],
    createdAt: now,
    updatedAt: now,
  };
}

function safeLoad<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function computeBadges(profile: StudentProfileState, projects: AIProject[]): string[] {
  const earned = new Set<string>(profile.badges);
  const passed = (id: number) => Boolean(profile.stages[id]?.quizPassed);
  const stamped = (labId: string) => Boolean(profile.labStamps[labId]);

  if ([1, 2, 3, 4].every(passed)) earned.add('ai_explorer');
  if ([5, 6, 7].every(passed)) earned.add('data_detective');
  if (passed(8) || stamped('lab04')) earned.add('pixel_master');
  if (passed(9) || passed(15) || stamped('lab05')) earned.add('data_cleaner');
  if (passed(16) || stamped('lab06')) earned.add('feature_hunter');
  if (passed(17) || passed(18) || stamped('lab07')) earned.add('classification_hero');
  if (stamped('lab08')) earned.add('automation_engineer');
  if (passed(19) || passed(20) || stamped('lab09')) earned.add('decision_tree_master');
  if (passed(21) || passed(22) || passed(23) || stamped('lab10')) earned.add('ml_trainer');
  if (passed(25) || passed(27) || stamped('lab11')) earned.add('cv_hero');
  if (passed(29) || passed(30) || stamped('lab12')) earned.add('ai_coding_master');
  if (passed(11) || passed(33) || passed(34) || stamped('lab14')) earned.add('ai_ethics_guardian');
  if (Object.keys(profile.labStamps).length >= 5) earned.add('virtual_lab_scientist');
  if (projects.some((p) => (p.teacherScore ?? p.selfScore) >= 80)) earned.add('ai_innovator');
  if (profile.crystals >= 36 && (profile.comprehensiveScore ?? 0) >= 80) earned.add('ai_grand_master');

  return Array.from(earned);
}

export interface CertificateEligibility {
  eligible: boolean;
  reasons: string[];
  stagesPassedCount: number;
  stagesRequired: number;
  postTestScore: number | null;
  projectScore: number | null;
  overallScore: number;
}

interface AppContextValue {
  // Navigation
  view: AppView;
  setView: (v: AppView) => void;
  activeStageId: number;
  setActiveStageId: (id: number) => void;
  activeLabId: string;
  setActiveLabId: (id: string) => void;
  activeQuiz: { mode: QuizMode; grade: GradeLevel; stageId?: number } | null;
  openQuiz: (mode: QuizMode, grade: GradeLevel, stageId?: number) => void;
  openStage: (stageId: number) => void;
  openLab: (labId: string) => void;

  // Modals
  showOnboarding: boolean;
  setShowOnboarding: (v: boolean) => void;
  showSettingsModal: boolean;
  setShowSettingsModal: (v: boolean) => void;
  settingsTab: 'audio' | 'graphics' | 'accessibility' | 'help';
  setSettingsTab: (t: 'audio' | 'graphics' | 'accessibility' | 'help') => void;

  // Auth & Profile
  firebaseUser: User | null;
  authReady: boolean;
  isAdminUser: boolean;
  firestoreConnected: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  profile: StudentProfileState;
  updateProfile: (partial: Partial<StudentProfileState>) => void;
  resetGuestData: () => void;

  // Learning & Progression
  passThreshold: number;
  isStageUnlocked: (stageId: number) => boolean;
  recordStageStep: (stageId: number, step: number, extra?: Partial<StageProgressRecord>) => void;
  completeStageQuiz: (stageId: number, scorePercent: number) => { passed: boolean; starsEarned: number; unlockedNext: boolean };
  completeAssessmentQuiz: (mode: Exclude<QuizMode, 'stage_quiz'>, grade: GradeLevel, scorePercent: number) => void;
  stampLabPassport: (labId: string, score: number) => void;

  // Notebooks, Projects, Certificates
  notebooks: LabNotebookEntry[];
  saveNotebookEntry: (entry: Omit<LabNotebookEntry, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }) => LabNotebookEntry;
  deleteNotebookEntry: (id: string) => void;

  projects: AIProject[];
  saveProject: (proj: Omit<AIProject, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }) => AIProject;
  gradeProjectAsTeacher: (projectId: string, score: number, feedback: string, approve: boolean) => void;

  certificates: CertificateRecord[];
  checkCertificateEligibility: (type: CertificateType) => CertificateEligibility;
  issueCertificate: (type: CertificateType, studentFullName: string, schoolName: string, signerName: string, signerTitle: string) => CertificateRecord | null;

  // Teacher Classrooms
  classrooms: ClassroomRecord[];
  classroomMembers: ClassroomMember[];
  createClassroom: (name: string, schoolName: string, grade: GradeLevel) => ClassroomRecord;
  updateClassroomSettings: (classroomId: string, partial: Partial<ClassroomRecord>) => void;
  addClassroomMembers: (classroomId: string, nicknames: string[]) => void;

  // Mascot & Settings
  mascotSpeech: { mascotId: MascotId; text: string; emotion: MascotEmotion } | null;
  sayAsMascot: (mascotId: MascotId, text: string, emotion?: MascotEmotion) => void;
  audioSettings: AudioSettings;
  updateAudioSettings: (p: Partial<AudioSettings>) => void;
  graphicsSettings: GraphicsSettings;
  updateGraphicsSettings: (p: Partial<GraphicsSettings>) => void;
  a11ySettings: AccessibilitySettings;
  updateA11ySettings: (p: Partial<AccessibilitySettings>) => void;
  activeCaption: { mascotId: MascotId; text: string } | null;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [view, setViewState] = useState<AppView>('landing');
  const [activeStageId, setActiveStageId] = useState<number>(1);
  const [activeLabId, setActiveLabId] = useState<string>('lab01');
  const [activeQuiz, setActiveQuiz] = useState<{ mode: QuizMode; grade: GradeLevel; stageId?: number } | null>(null);

  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'audio' | 'graphics' | 'accessibility' | 'help'>('audio');

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [firestoreConnected, setFirestoreConnected] = useState(false);

  const [profile, setProfile] = useState<StudentProfileState>(() =>
    safeLoad<StudentProfileState>(STORAGE_KEY_PROFILE, createDefaultProfile()),
  );
  const [notebooks, setNotebooks] = useState<LabNotebookEntry[]>(() =>
    safeLoad<LabNotebookEntry[]>(STORAGE_KEY_NOTEBOOKS, []),
  );
  const [projects, setProjects] = useState<AIProject[]>(() =>
    safeLoad<AIProject[]>(STORAGE_KEY_PROJECTS, []),
  );
  const [certificates, setCertificates] = useState<CertificateRecord[]>(() =>
    safeLoad<CertificateRecord[]>(STORAGE_KEY_CERTS, []),
  );
  const [classrooms, setClassrooms] = useState<ClassroomRecord[]>(() =>
    safeLoad<ClassroomRecord[]>(STORAGE_KEY_CLASSROOMS, [
      {
        id: 'class_demo_p5',
        teacherId: 'demo_teacher',
        name: 'ห้องเรียน AI ป.5/1',
        schoolName: 'โรงเรียนหนองบัววิทยายน',
        grade: 'p5',
        joinCode: 'AI501',
        passThreshold: 80,
        unlockedStagesMax: 36,
        assignedLabs: ['lab05', 'lab06', 'lab07', 'lab08', 'lab09', 'lab10'],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]),
  );
  const [classroomMembers, setClassroomMembers] = useState<ClassroomMember[]>(() =>
    safeLoad<ClassroomMember[]>(STORAGE_KEY_MEMBERS, [
      {
        id: 'mem_1',
        classroomId: 'class_demo_p5',
        teacherId: 'demo_teacher',
        nickname: 'ต้นกล้า (ตัวอย่าง)',
        grade: 'p5',
        xp: 1450,
        stars: 24,
        completedStagesCount: 9,
        preTestPercent: 55,
        postTestPercent: 90,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'mem_2',
        classroomId: 'class_demo_p5',
        teacherId: 'demo_teacher',
        nickname: 'มะลิ (ตัวอย่าง)',
        grade: 'p5',
        xp: 1820,
        stars: 31,
        completedStagesCount: 11,
        preTestPercent: 60,
        postTestPercent: 95,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'mem_3',
        classroomId: 'class_demo_p5',
        teacherId: 'demo_teacher',
        nickname: 'ภูผา (ตัวอย่าง)',
        grade: 'p5',
        xp: 980,
        stars: 16,
        completedStagesCount: 6,
        preTestPercent: 45,
        postTestPercent: 80,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]),
  );

  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => audioEngine.getSettings());
  const [graphicsSettings, setGraphicsSettings] = useState<GraphicsSettings>(() =>
    safeLoad<GraphicsSettings>(STORAGE_KEY_GRAPHICS, { quality: 'auto', use2DFallback: false }),
  );
  const [a11ySettings, setA11ySettings] = useState<AccessibilitySettings>(() =>
    safeLoad<AccessibilitySettings>(STORAGE_KEY_A11Y, {
      textScale: 'normal',
      reduceMotion: false,
      highContrastLabels: false,
      clickToPlaceAlternative: true,
    }),
  );

  const [mascotSpeech, setMascotSpeech] = useState<{ mascotId: MascotId; text: string; emotion: MascotEmotion } | null>({
    mascotId: 'aibot',
    text: 'สวัสดีนักสำรวจตัวน้อย วันนี้เราจะไปฟื้นฟูเมือง AI ให้กลับมาสว่างไสวอีกครั้ง ไปผจญภัยด้วยกันนะ!',
    emotion: 'waving',
  });
  const [activeCaption, setActiveCaption] = useState<{ mascotId: MascotId; text: string } | null>(null);

  const syncTimerRef = useRef<number | null>(null);

  // Apply Accessibility classes to <html>
  useEffect(() => {
    const html = document.documentElement;
    html.classList.remove('text-scale-lg', 'text-scale-xl', 'reduce-motion');
    if (a11ySettings.textScale === 'large') html.classList.add('text-scale-lg');
    if (a11ySettings.textScale === 'xlarge') html.classList.add('text-scale-xl');
    if (a11ySettings.reduceMotion) html.classList.add('reduce-motion');
  }, [a11ySettings]);

  // Subscribe to Thai captions from audioEngine
  useEffect(() => {
    return audioEngine.onSubtitle((cap) => setActiveCaption(cap));
  }, []);

  // Boot Firestore connection check & auth listener
  useEffect(() => {
    testFirestoreConnection().then(setFirestoreConnected);

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        try {
          const userDocRef = doc(db, 'users', user.uid);
          const snap = await getDoc(userDocRef);
          if (snap.exists()) {
            const data = snap.data() as Record<string, unknown>;
            const savedProgress = (data.progressData as Partial<StudentProfileState> | undefined) ?? {};
            setProfile((prev) => ({
              ...prev,
              ...savedProgress,
              uid: user.uid,
              isGuest: false,
              nickname: String(data.nickname ?? user.displayName ?? prev.nickname),
              grade: (data.grade as GradeLevel) ?? prev.grade,
              role: (data.role as StudentProfileState['role']) ?? 'student',
              xp: Number(data.xp ?? prev.xp),
              stars: Number(data.stars ?? prev.stars),
              crystals: Number(data.crystals ?? prev.crystals),
            }));
          } else {
            // Initialize cloud profile document
            const now = new Date().toISOString();
            const mergedProfile: StudentProfileState = {
              ...profile,
              uid: user.uid,
              isGuest: false,
              nickname: (user.displayName || profile.nickname).slice(0, 60),
              role: 'student',
              createdAt: now,
              updatedAt: now,
            };
            setProfile(mergedProfile);
            await setDoc(userDocRef, {
              uid: user.uid,
              nickname: mergedProfile.nickname,
              grade: mergedProfile.grade,
              role: 'student',
              avatarId: mergedProfile.avatarId,
              outfitId: mergedProfile.outfitId,
              accentColor: mergedProfile.accentColor,
              xp: mergedProfile.xp,
              stars: mergedProfile.stars,
              crystals: mergedProfile.crystals,
              completedStagesCount: Object.values(mergedProfile.stages).filter((s) => s.quizPassed).length,
              completedLabsCount: Object.keys(mergedProfile.labStamps).length,
              badgesCount: mergedProfile.badges.length,
              classroomCode: mergedProfile.classroomCode,
              progressData: {
                stages: mergedProfile.stages,
                labStamps: mergedProfile.labStamps,
                badges: mergedProfile.badges,
                preTestScores: mergedProfile.preTestScores,
                postTestScores: mergedProfile.postTestScores,
                comprehensiveScore: mergedProfile.comprehensiveScore,
                lastStageId: mergedProfile.lastStageId,
                onboarded: mergedProfile.onboarded,
                schoolName: mergedProfile.schoolName,
                awardedXpKeys: mergedProfile.awardedXpKeys,
              },
              createdAt: now,
              updatedAt: now,
            });
          }

          // Load user notebooks, projects, certificates
          const nbSnap = await getDocs(query(collection(db, 'users', user.uid, 'notebooks'), limit(40)));
          if (!nbSnap.empty) {
            setNotebooks(nbSnap.docs.map((d) => d.data() as LabNotebookEntry));
          }
          const projSnap = await getDocs(query(collection(db, 'users', user.uid, 'projects'), limit(20)));
          if (!projSnap.empty) {
            setProjects(projSnap.docs.map((d) => d.data() as AIProject));
          }
          const certSnap = await getDocs(query(collection(db, 'users', user.uid, 'certificates'), limit(10)));
          if (!certSnap.empty) {
            setCertificates(certSnap.docs.map((d) => d.data() as CertificateRecord));
          }
          const clsSnap = await getDocs(
            query(collection(db, 'classrooms'), where('teacherId', '==', user.uid), limit(20)),
          );
          if (!clsSnap.empty) {
            setClassrooms(clsSnap.docs.map((d) => d.data() as ClassroomRecord));
          }
        } catch (err) {
          console.warn('Firestore sync note:', err);
        }
      }
    });

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist locally & debounced Firestore sync when signed in
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
    } catch {
      // ignore
    }

    if (firebaseUser && !profile.isGuest) {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      syncTimerRef.current = window.setTimeout(async () => {
        try {
          const now = new Date().toISOString();
          await setDoc(
            doc(db, 'users', firebaseUser.uid),
            {
              uid: firebaseUser.uid,
              nickname: profile.nickname.slice(0, 60) || 'นักสำรวจ AI',
              grade: profile.grade,
              role: profile.role === 'student' ? 'student' : profile.role,
              avatarId: profile.avatarId,
              outfitId: profile.outfitId,
              accentColor: profile.accentColor,
              xp: Math.min(1000000, Math.max(0, profile.xp)),
              stars: Math.min(108, Math.max(0, profile.stars)),
              crystals: Math.min(36, Math.max(0, profile.crystals)),
              completedStagesCount: Object.values(profile.stages).filter((s) => s.quizPassed).length,
              completedLabsCount: Object.keys(profile.labStamps).length,
              badgesCount: profile.badges.length,
              classroomCode: profile.classroomCode.slice(0, 24),
              progressData: {
                stages: profile.stages,
                labStamps: profile.labStamps,
                badges: profile.badges,
                preTestScores: profile.preTestScores,
                postTestScores: profile.postTestScores,
                comprehensiveScore: profile.comprehensiveScore,
                lastStageId: profile.lastStageId,
                onboarded: profile.onboarded,
                schoolName: profile.schoolName,
                awardedXpKeys: profile.awardedXpKeys,
              },
              createdAt: profile.createdAt || now,
              updatedAt: now,
            },
            { merge: true },
          );
        } catch (err) {
          console.warn('Background profile sync warning:', err);
        }
      }, 1500);
    }
  }, [profile, firebaseUser]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_NOTEBOOKS, JSON.stringify(notebooks));
    } catch {}
  }, [notebooks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PROJECTS, JSON.stringify(projects));
    } catch {}
  }, [projects]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CERTS, JSON.stringify(certificates));
    } catch {}
  }, [certificates]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CLASSROOMS, JSON.stringify(classrooms));
    } catch {}
  }, [classrooms]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_MEMBERS, JSON.stringify(classroomMembers));
    } catch {}
  }, [classroomMembers]);

  // Scene Music Sync
  const setView = useCallback((nextView: AppView) => {
    audioEngine.playSfx('click');
    setViewState(nextView);
    if (nextView === 'landing') audioEngine.setSceneTheme('landing');
    else if (nextView === 'world_map') audioEngine.setSceneTheme('world1');
    else if (nextView === 'certificates') audioEngine.setSceneTheme('graduation');
    else if (nextView === 'lab_hub' || nextView === 'virtual_lab') audioEngine.setSceneTheme('lab');
  }, []);

  const sayAsMascot = useCallback((mascotId: MascotId, text: string, emotion: MascotEmotion = 'talking') => {
    setMascotSpeech({ mascotId, text, emotion });
    audioEngine.speakMascot(mascotId, text);
  }, []);

  const updateProfile = useCallback((partial: Partial<StudentProfileState>) => {
    setProfile((prev) => {
      const next = { ...prev, ...partial, updatedAt: new Date().toISOString() };
      next.badges = computeBadges(next, projects);
      return next;
    });
  }, [projects]);

  const loginWithGoogle = useCallback(async () => {
    await signInWithGoogle();
  }, []);

  const logout = useCallback(async () => {
    await signOutUser();
    setProfile(createDefaultProfile());
  }, []);

  const resetGuestData = useCallback(() => {
    const fresh = createDefaultProfile();
    setProfile(fresh);
    setNotebooks([]);
    setProjects([]);
    setCertificates([]);
  }, []);

  const activeClassroom = useMemo(
    () => classrooms.find((c) => c.joinCode === profile.classroomCode),
    [classrooms, profile.classroomCode],
  );
  const passThreshold = activeClassroom?.passThreshold ?? 80;

  const isStageUnlocked = useCallback(
    (stageId: number): boolean => {
      // First stage of each World (1 for ป.4, 13 for ป.5, 25 for ป.6) is unlocked so any grade level can start right away!
      if (stageId === 1 || stageId === 13 || stageId === 25) return true;
      // Teacher classroom unlock override
      if (activeClassroom && stageId <= activeClassroom.unlockedStagesMax && stageId <= 36) {
        if (profile.stages[stageId - 1]?.quizPassed) return true;
      }
      return Boolean(profile.stages[stageId - 1]?.quizPassed);
    },
    [profile.stages, activeClassroom],
  );

  const openStage = useCallback((stageId: number) => {
    setActiveStageId(stageId);
    setProfile((prev) => ({ ...prev, lastStageId: stageId }));
    setView('stage_journey');
  }, [setView]);

  const openLab = useCallback((labId: string) => {
    setActiveLabId(labId);
    setView('virtual_lab');
  }, [setView]);

  const openQuiz = useCallback((mode: QuizMode, grade: GradeLevel, stageId?: number) => {
    setActiveQuiz({ mode, grade, stageId });
    setView('quiz');
  }, [setView]);

  const recordStageStep = useCallback(
    (stageId: number, step: number, extra?: Partial<StageProgressRecord>) => {
      setProfile((prev) => {
        const existing: StageProgressRecord = prev.stages[stageId] ?? {
          stageId,
          completedSteps: [],
          lessonCompleted: false,
          experimentCompleted: false,
          challengeCompleted: false,
          recordCompleted: false,
          quizPassed: false,
          firstScore: null,
          latestScore: null,
          bestScore: 0,
          stars: 0,
          experimentAttempts: 0,
          quizAttempts: 0,
        };
        const stepsSet = new Set([...existing.completedSteps, step]);
        const updatedRecord: StageProgressRecord = {
          ...existing,
          ...extra,
          completedSteps: Array.from(stepsSet).sort((a, b) => a - b),
          lessonCompleted: existing.lessonCompleted || step === 3 || Boolean(extra?.lessonCompleted),
          experimentCompleted: existing.experimentCompleted || step === 5 || Boolean(extra?.experimentCompleted),
          challengeCompleted: existing.challengeCompleted || step === 6 || Boolean(extra?.challengeCompleted),
          recordCompleted: existing.recordCompleted || step === 7 || Boolean(extra?.recordCompleted),
        };

        // Anti-duplicate XP award per stage step
        const xpKey = `stage_${stageId}_step_${step}`;
        let xpGain = 0;
        const awarded = [...prev.awardedXpKeys];
        if (!awarded.includes(xpKey)) {
          awarded.push(xpKey);
          xpGain = step === 5 ? 35 : step === 6 ? 30 : 15;
        }

        const next: StudentProfileState = {
          ...prev,
          xp: prev.xp + xpGain,
          awardedXpKeys: awarded,
          stages: { ...prev.stages, [stageId]: updatedRecord },
          updatedAt: new Date().toISOString(),
        };
        next.badges = computeBadges(next, projects);
        return next;
      });
    },
    [projects],
  );

  const completeStageQuiz = useCallback(
    (stageId: number, scorePercent: number) => {
      const passed = scorePercent >= passThreshold;
      const newStars = scorePercent >= 100 ? 3 : scorePercent >= 90 ? 2 : passed ? 1 : 0;
      let unlockedNext = false;

      setProfile((prev) => {
        const existing: StageProgressRecord = prev.stages[stageId] ?? {
          stageId,
          completedSteps: [1, 2, 3, 4, 5, 6, 7],
          lessonCompleted: true,
          experimentCompleted: true,
          challengeCompleted: true,
          recordCompleted: true,
          quizPassed: false,
          firstScore: null,
          latestScore: null,
          bestScore: 0,
          stars: 0,
          experimentAttempts: 1,
          quizAttempts: 0,
        };

        const wasPassed = existing.quizPassed;
        // Never deduct earned stars when retaking with a lower score!
        const finalStars = Math.max(existing.stars, newStars);
        const nowPassed = wasPassed || passed;
        if (!wasPassed && passed) unlockedNext = true;

        const updatedRec: StageProgressRecord = {
          ...existing,
          completedSteps: Array.from(new Set([...existing.completedSteps, 8, ...(nowPassed ? [9] : [])])).sort(
            (a, b) => a - b,
          ),
          quizPassed: nowPassed,
          firstScore: existing.firstScore === null ? scorePercent : existing.firstScore,
          latestScore: scorePercent,
          bestScore: Math.max(existing.bestScore, scorePercent),
          stars: finalStars,
          quizAttempts: existing.quizAttempts + 1,
          completedAt: nowPassed ? existing.completedAt ?? new Date().toISOString() : existing.completedAt,
        };

        const nextStages = { ...prev.stages, [stageId]: updatedRec };
        const totalStars = Math.min(
          108,
          Object.values(nextStages).reduce((acc, s) => acc + s.stars, 0),
        );
        const totalCrystals = Math.min(
          36,
          Object.values(nextStages).filter((s) => s.quizPassed).length,
        );

        const awarded = [...prev.awardedXpKeys];
        let xpGain = 0;
        const passKey = `stage_${stageId}_passed`;
        if (nowPassed && !awarded.includes(passKey)) {
          awarded.push(passKey);
          xpGain += 120;
        }
        const star3Key = `stage_${stageId}_3stars`;
        if (finalStars === 3 && !awarded.includes(star3Key)) {
          awarded.push(star3Key);
          xpGain += 50;
        }

        const next: StudentProfileState = {
          ...prev,
          xp: prev.xp + xpGain,
          stars: totalStars,
          crystals: totalCrystals,
          stages: nextStages,
          awardedXpKeys: awarded,
          updatedAt: new Date().toISOString(),
        };
        next.badges = computeBadges(next, projects);
        const asCfg = loadAppsScriptConfig();
        if (asCfg.autoSync) {
          syncStudentProgressToSheet(next).catch(() => {});
        }
        return next;
      });

      return { passed, starsEarned: newStars, unlockedNext };
    },
    [passThreshold, projects],
  );

  const completeAssessmentQuiz = useCallback(
    (mode: Exclude<QuizMode, 'stage_quiz'>, grade: GradeLevel, scorePercent: number) => {
      setProfile((prev) => {
        const awarded = [...prev.awardedXpKeys];
        let xpGain = 0;
        const key = `${mode}_${grade}`;
        if (!awarded.includes(key)) {
          awarded.push(key);
          xpGain = mode === 'comprehensive' ? 250 : 100;
        }

        const next: StudentProfileState = {
          ...prev,
          xp: prev.xp + xpGain,
          awardedXpKeys: awarded,
          preTestScores:
            mode === 'pre_test'
              ? { ...prev.preTestScores, [grade]: prev.preTestScores[grade] ?? scorePercent }
              : prev.preTestScores,
          postTestScores:
            mode === 'post_test'
              ? { ...prev.postTestScores, [grade]: Math.max(prev.postTestScores[grade] ?? 0, scorePercent) }
              : prev.postTestScores,
          comprehensiveScore:
            mode === 'comprehensive'
              ? Math.max(prev.comprehensiveScore ?? 0, scorePercent)
              : prev.comprehensiveScore,
          updatedAt: new Date().toISOString(),
        };
        next.badges = computeBadges(next, projects);
        return next;
      });
    },
    [projects],
  );

  const stampLabPassport = useCallback(
    (labId: string, score: number) => {
      setProfile((prev) => {
        const cur = prev.labStamps[labId];
        const nextStamp = {
          labId,
          earnedAt: cur?.earnedAt ?? new Date().toISOString(),
          score: Math.max(cur?.score ?? 0, score),
          activitiesCompleted: (cur?.activitiesCompleted ?? 0) + 1,
        };
        const awarded = [...prev.awardedXpKeys];
        let xpGain = 0;
        const key = `lab_stamp_${labId}`;
        if (!awarded.includes(key)) {
          awarded.push(key);
          xpGain = 60;
        }

        const next: StudentProfileState = {
          ...prev,
          xp: prev.xp + xpGain,
          awardedXpKeys: awarded,
          labStamps: { ...prev.labStamps, [labId]: nextStamp },
          updatedAt: new Date().toISOString(),
        };
        next.badges = computeBadges(next, projects);
        return next;
      });
    },
    [projects],
  );

  const saveNotebookEntry = useCallback(
    (input: Omit<LabNotebookEntry, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }): LabNotebookEntry => {
      const now = new Date().toISOString();
      const id = input.id ?? `nb_${Date.now()}`;
      const entry: LabNotebookEntry = {
        ...input,
        id,
        ownerId: profile.uid,
        title: input.title.slice(0, 160),
        hypothesis: input.hypothesis.slice(0, 800),
        observations: input.observations.slice(0, 1500),
        conclusion: input.conclusion.slice(0, 1000),
        variablesSummary: input.variablesSummary.slice(0, 1000),
        resultSummary: input.resultSummary.slice(0, 1000),
        createdAt: now,
        updatedAt: now,
      };

      setNotebooks((prev) => {
        const idx = prev.findIndex((n) => n.id === id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...entry, createdAt: prev[idx].createdAt };
          return copy;
        }
        return [entry, ...prev];
      });

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/notebooks/${id}`;
        setDoc(doc(db, 'users', firebaseUser.uid, 'notebooks', id), {
          id: entry.id,
          ownerId: firebaseUser.uid,
          labId: entry.labId,
          stageId: entry.stageId ?? 0,
          title: entry.title,
          hypothesis: entry.hypothesis,
          observations: entry.observations,
          conclusion: entry.conclusion,
          variablesSummary: entry.variablesSummary,
          resultSummary: entry.resultSummary,
          createdAt: entry.createdAt,
          updatedAt: entry.updatedAt,
        }).catch((err) => {
          try {
            handleFirestoreError(err, OperationType.WRITE, path);
          } catch {}
        });
      }

      const asCfg = loadAppsScriptConfig();
      if (asCfg.autoSync) {
        syncNotebookToSheet(entry, profile.nickname, profile.schoolName).catch(() => {});
      }

      return entry;
    },
    [profile.uid, profile.nickname, profile.schoolName, firebaseUser],
  );

  const deleteNotebookEntry = useCallback((id: string) => {
    setNotebooks((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const saveProject = useCallback(
    (input: Omit<AIProject, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }): AIProject => {
      const now = new Date().toISOString();
      const id = input.id ?? `proj_${Date.now()}`;
      const project: AIProject = {
        ...input,
        id,
        ownerId: profile.uid,
        title: input.title.slice(0, 160),
        problem: input.problem.slice(0, 1000),
        createdAt: now,
        updatedAt: now,
      };
      setProjects((prev) => {
        const idx = prev.findIndex((p) => p.id === id);
        const nextList = idx >= 0 ? prev.map((p, i) => (i === idx ? { ...project, createdAt: p.createdAt } : p)) : [project, ...prev];
        setProfile((cur) => ({ ...cur, badges: computeBadges(cur, nextList) }));
        return nextList;
      });

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/projects/${id}`;
        setDoc(doc(db, 'users', firebaseUser.uid, 'projects', id), {
          id: project.id,
          ownerId: firebaseUser.uid,
          grade: project.grade,
          title: project.title,
          problem: project.problem,
          goal: project.goal.slice(0, 800),
          targetUsers: project.targetUsers.slice(0, 400),
          dataPlan: project.dataPlan.slice(0, 1000),
          modelDesign: project.modelDesign.slice(0, 1000),
          testResult: project.testResult.slice(0, 1000),
          ethicsSafety: project.ethicsSafety.slice(0, 1000),
          selfScore: project.selfScore,
          status: project.status,
          createdAt: project.createdAt,
          updatedAt: project.updatedAt,
        }).catch((err) => {
          try {
            handleFirestoreError(err, OperationType.WRITE, path);
          } catch {}
        });
      }
      const asCfg = loadAppsScriptConfig();
      if (asCfg.autoSync) {
        syncProjectToSheet(project, profile.nickname, profile.schoolName).catch(() => {});
      }

      return project;
    },
    [profile.uid, profile.nickname, profile.schoolName, firebaseUser],
  );

  const gradeProjectAsTeacher = useCallback((projectId: string, score: number, feedback: string, approve: boolean) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              teacherScore: Math.max(0, Math.min(100, score)),
              teacherFeedback: feedback,
              status: approve ? 'approved' : p.status,
              updatedAt: new Date().toISOString(),
            }
          : p,
      ),
    );
  }, []);

  const checkCertificateEligibility = useCallback(
    (type: CertificateType): CertificateEligibility => {
      const spec = CERTIFICATE_SPECS.find((c) => c.type === type)!;
      const [start, end] = spec.stageRange;
      const stagesRequired = end - start + 1;
      let passedCount = 0;
      let scoreSum = 0;
      for (let s = start; s <= end; s++) {
        const rec = profile.stages[s];
        if (rec?.quizPassed) {
          passedCount += 1;
          scoreSum += rec.bestScore;
        }
      }

      const reasons: string[] = [];
      if (passedCount < stagesRequired) {
        reasons.push(`ต้องผ่านด่านครบ ${stagesRequired} ด่าน (ผ่านแล้ว ${passedCount}/${stagesRequired} ด่าน)`);
      }

      let postScore: number | null = null;
      let projScore: number | null = null;

      if (type === 'ai_grand_master') {
        postScore = profile.comprehensiveScore;
        if ((postScore ?? 0) < 80) {
          reasons.push(`ต้องทำแบบทดสอบประมวลความรู้ >= 80% (ปัจจุบัน ${postScore ?? 0}%)`);
        }
        const bestProj = projects.reduce((m, p) => Math.max(m, p.teacherScore ?? p.selfScore), 0);
        projScore = projects.length > 0 ? bestProj : null;
        if ((projScore ?? 0) < 80) {
          reasons.push(`ต้องมีโครงงาน AI ผ่านเกณฑ์ >= 80 คะแนน`);
        }
      } else {
        const g = spec.gradeKey as GradeLevel;
        postScore = profile.postTestScores[g] ?? null;
        if ((postScore ?? 0) < 80) {
          reasons.push(`ต้องทำแบบทดสอบหลังเรียน ${spec.gradeLabel} >= 80% (ปัจจุบัน ${postScore ?? 0}%)`);
        }
        const gradeProjs = projects.filter((p) => p.grade === g);
        const bestProj = gradeProjs.reduce((m, p) => Math.max(m, p.teacherScore ?? p.selfScore), 0);
        projScore = gradeProjs.length > 0 ? bestProj : null;
        if ((projScore ?? 0) < 80) {
          reasons.push(`ต้องส่งโครงงาน AI ระดับ ${spec.gradeLabel} ผ่านเกณฑ์ >= 80 คะแนน`);
        }
      }

      const stageAvg = passedCount > 0 ? Math.round(scoreSum / passedCount) : 0;
      const overallScore = Math.round(((stageAvg || 0) + (postScore ?? 0) + (projScore ?? 0)) / 3);

      return {
        eligible: reasons.length === 0,
        reasons,
        stagesPassedCount: passedCount,
        stagesRequired,
        postTestScore: postScore,
        projectScore: projScore,
        overallScore,
      };
    },
    [profile, projects],
  );

  const issueCertificate = useCallback(
    (
      type: CertificateType,
      studentFullName: string,
      schoolName: string,
      signerName: string,
      signerTitle: string,
    ): CertificateRecord | null => {
      // Strictly enforce mastery criteria before issuing!
      const check = checkCertificateEligibility(type);
      if (!check.eligible) return null;

      const spec = CERTIFICATE_SPECS.find((c) => c.type === type)!;
      const now = new Date().toISOString();
      const id = `cert_${type}_${Date.now()}`;
      const serial = `AILAB-${type.slice(0, 3).toUpperCase()}-${new Date().getFullYear()}-${String(Math.floor(10000 + Math.random() * 89999))}`;

      const record: CertificateRecord = {
        id,
        ownerId: profile.uid,
        certificateType: type,
        studentName: studentFullName.trim() || profile.nickname,
        schoolName: schoolName.trim() || profile.schoolName,
        gradeLabel: spec.gradeLabel,
        scorePercent: Math.max(80, check.overallScore),
        serialNumber: serial,
        signerName: signerName.trim() || 'ผู้อำนวยการสถานศึกษา',
        signerTitle: signerTitle.trim() || 'ผู้รับรองผลการเรียนรู้ประจำสถานศึกษา',
        issuedAt: now,
      };

      setCertificates((prev) => [record, ...prev.filter((c) => c.certificateType !== type)]);

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/certificates/${id}`;
        setDoc(doc(db, 'users', firebaseUser.uid, 'certificates', id), {
          id: record.id,
          ownerId: firebaseUser.uid,
          certificateType: record.certificateType,
          studentName: record.studentName.slice(0, 120),
          schoolName: record.schoolName.slice(0, 160),
          gradeLabel: record.gradeLabel.slice(0, 40),
          scorePercent: record.scorePercent,
          serialNumber: record.serialNumber,
          issuedAt: record.issuedAt,
        }).catch((err) => {
          try {
            handleFirestoreError(err, OperationType.WRITE, path);
          } catch {}
        });
      }

      return record;
    },
    [checkCertificateEligibility, profile, firebaseUser],
  );

  const createClassroom = useCallback(
    (name: string, schoolName: string, grade: GradeLevel): ClassroomRecord => {
      const now = new Date().toISOString();
      const id = `cls_${Date.now()}`;
      const joinCode = `AI${grade.toUpperCase()}${Math.floor(100 + Math.random() * 899)}`;
      const rec: ClassroomRecord = {
        id,
        teacherId: firebaseUser?.uid ?? 'demo_teacher',
        name: name.trim().slice(0, 120),
        schoolName: schoolName.trim().slice(0, 160),
        grade,
        joinCode,
        passThreshold: 80,
        unlockedStagesMax: grade === 'p4' ? 12 : grade === 'p5' ? 24 : 36,
        assignedLabs: [],
        createdAt: now,
        updatedAt: now,
      };
      setClassrooms((prev) => [rec, ...prev]);

      if (firebaseUser) {
        const path = `classrooms/${id}`;
        setDoc(doc(db, 'classrooms', id), {
          id: rec.id,
          teacherId: firebaseUser.uid,
          name: rec.name,
          schoolName: rec.schoolName,
          grade: rec.grade,
          joinCode: rec.joinCode,
          passThreshold: rec.passThreshold,
          unlockedStagesMax: rec.unlockedStagesMax,
          createdAt: rec.createdAt,
          updatedAt: rec.updatedAt,
        }).catch((err) => {
          try {
            handleFirestoreError(err, OperationType.CREATE, path);
          } catch {}
        });
      }
      return rec;
    },
    [firebaseUser],
  );

  const updateClassroomSettings = useCallback((classroomId: string, partial: Partial<ClassroomRecord>) => {
    setClassrooms((prev) =>
      prev.map((c) => (c.id === classroomId ? { ...c, ...partial, updatedAt: new Date().toISOString() } : c)),
    );
  }, []);

  const addClassroomMembers = useCallback(
    (classroomId: string, nicknames: string[]) => {
      const cls = classrooms.find((c) => c.id === classroomId);
      if (!cls) return;
      const now = new Date().toISOString();
      const added: ClassroomMember[] = nicknames
        .map((n) => n.trim())
        .filter(Boolean)
        .map((nickname, idx) => ({
          id: `mem_${Date.now()}_${idx}`,
          classroomId,
          teacherId: cls.teacherId,
          nickname: nickname.slice(0, 80),
          grade: cls.grade,
          xp: 0,
          stars: 0,
          completedStagesCount: 0,
          preTestPercent: 0,
          postTestPercent: 0,
          createdAt: now,
          updatedAt: now,
        }));
      setClassroomMembers((prev) => [...added, ...prev]);
    },
    [classrooms],
  );

  const updateAudioSettings = useCallback((p: Partial<AudioSettings>) => {
    audioEngine.updateSettings(p);
    setAudioSettings(audioEngine.getSettings());
  }, []);

  const updateGraphicsSettings = useCallback((p: Partial<GraphicsSettings>) => {
    setGraphicsSettings((prev) => {
      const next = { ...prev, ...p };
      try {
        localStorage.setItem(STORAGE_KEY_GRAPHICS, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const updateA11ySettings = useCallback((p: Partial<AccessibilitySettings>) => {
    setA11ySettings((prev) => {
      const next = { ...prev, ...p };
      try {
        localStorage.setItem(STORAGE_KEY_A11Y, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const isAdminUser = Boolean(
    (firebaseUser?.email === ADMIN_EMAIL && firebaseUser.emailVerified) || profile.role === 'admin',
  );

  const value: AppContextValue = {
    view,
    setView,
    activeStageId,
    setActiveStageId,
    activeLabId,
    setActiveLabId,
    activeQuiz,
    openQuiz,
    openStage,
    openLab,
    showOnboarding,
    setShowOnboarding,
    showSettingsModal,
    setShowSettingsModal,
    settingsTab,
    setSettingsTab,
    firebaseUser,
    authReady,
    isAdminUser,
    firestoreConnected,
    loginWithGoogle,
    logout,
    profile,
    updateProfile,
    resetGuestData,
    passThreshold,
    isStageUnlocked,
    recordStageStep,
    completeStageQuiz,
    completeAssessmentQuiz,
    stampLabPassport,
    notebooks,
    saveNotebookEntry,
    deleteNotebookEntry,
    projects,
    saveProject,
    gradeProjectAsTeacher,
    certificates,
    checkCertificateEligibility,
    issueCertificate,
    classrooms,
    classroomMembers,
    createClassroom,
    updateClassroomSettings,
    addClassroomMembers,
    mascotSpeech,
    sayAsMascot,
    audioSettings,
    updateAudioSettings,
    graphicsSettings,
    updateGraphicsSettings,
    a11ySettings,
    updateA11ySettings,
    activeCaption,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
