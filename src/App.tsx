/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './store/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { LandingPage } from './components/LandingPage';
import { WorldMapView } from './components/WorldMapView';
import { StageJourneyView } from './components/StageJourneyView';
import { VirtualLabHub } from './components/VirtualLabHub';
import { VirtualLabWorkspace } from './components/VirtualLabWorkspace';
import { QuizEngineView } from './components/QuizEngineView';
import { DigitalLabNotebookView } from './components/DigitalLabNotebookView';
import { LabPassportView } from './components/LabPassportView';
import { AIProjectStudioView } from './components/AIProjectStudioView';
import { StudentDashboardView } from './components/StudentDashboardView';
import { CertificateSystemView } from './components/CertificateSystemView';
import { TeacherDashboardView } from './components/TeacherDashboardView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { OnboardingModal } from './components/OnboardingModal';
import { SettingsAndHelpModal } from './components/SettingsAndHelpModal';
import { MascotAvatarBadge } from './components/MascotCompanion';
import { MASCOTS } from './data/mascots';

const AppShell: React.FC = () => {
  const { view, setView, activeLabId, activeQuiz, activeCaption } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar />

      <main className="flex-1">
        {view === 'landing' && <LandingPage />}
        {view === 'world_map' && <WorldMapView />}
        {view === 'stage_journey' && <StageJourneyView />}
        {view === 'lab_hub' && <VirtualLabHub />}
        {view === 'virtual_lab' && (
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-5">
            <VirtualLabWorkspace labId={activeLabId} onBack={() => setView('lab_hub')} />
          </div>
        )}
        {view === 'quiz' && activeQuiz && (
          <QuizEngineView
            mode={activeQuiz.mode}
            grade={activeQuiz.grade}
            stageId={activeQuiz.stageId}
            onBack={() => setView('world_map')}
          />
        )}
        {view === 'notebook' && <DigitalLabNotebookView />}
        {view === 'passport' && <LabPassportView />}
        {view === 'project_studio' && <AIProjectStudioView />}
        {view === 'student_dashboard' && <StudentDashboardView />}
        {view === 'certificates' && <CertificateSystemView />}
        {view === 'teacher_dashboard' && <TeacherDashboardView />}
        {view === 'admin_dashboard' && <AdminDashboardView />}
      </main>

      {/* App Footer Credit */}
      <footer className="no-print bg-white border-t-2 border-sky-100 py-4 px-4 text-center">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-3 text-xs sm:text-sm text-slate-600">
          <span className="font-display font-bold text-slate-800">
            พัฒนาโดย ครูวรัญญา สกุณา โรงเรียนหนองบัววิทยายน
          </span>
          <span className="hidden sm:inline text-slate-300">·</span>
          <span className="text-slate-500">AI ADVENTURE &amp; VIRTUAL LAB 3D</span>
        </div>
      </footer>

      {/* Global Live Thai Caption Bar for Mascot Speech */}
      {activeCaption && (
        <div
          className="no-print fixed bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-2xl w-[calc(100%-2rem)] bg-slate-900/95 text-white rounded-2xl px-4 py-3 shadow-2xl border-2 border-sky-400 flex items-center gap-3"
          role="status"
          aria-live="polite"
        >
          <MascotAvatarBadge mascotId={activeCaption.mascotId} size="sm" />
          <div className="text-xs sm:text-sm leading-snug">
            <strong className="text-sky-300 mr-1.5">{MASCOTS[activeCaption.mascotId].thaiName}:</strong>
            <span>{activeCaption.text}</span>
          </div>
        </div>
      )}

      <OnboardingModal />
      <SettingsAndHelpModal />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
