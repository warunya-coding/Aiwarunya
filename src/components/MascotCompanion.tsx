import React from 'react';
import { Volume2, X } from 'lucide-react';
import type { MascotEmotion, MascotId } from '../types/app';
import { MASCOTS } from '../data/mascots';
import { audioEngine } from '../engines/audioEngine';

interface MascotAvatarProps {
  mascotId: MascotId;
  size?: 'sm' | 'md' | 'lg';
}

export const MascotAvatarBadge: React.FC<MascotAvatarProps> = ({ mascotId, size = 'md' }) => {
  const m = MASCOTS[mascotId];
  const dim = size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-16 h-16' : 'w-12 h-12';

  return (
    <div
      className={`${dim} rounded-2xl flex items-center justify-center shrink-0 border-2 border-white shadow-sm`}
      style={{ backgroundColor: m.secondaryColor }}
      title={`${m.thaiName} (${m.code})`}
    >
      <svg viewBox="0 0 64 64" className="w-4/5 h-4/5" aria-hidden="true">
        {/* Cute Chibi Robot Vector matching the 3D Mascot */}
        <line x1="32" y1="6" x2="32" y2="15" stroke={m.accentColor} strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="32" cy="6" r="4.5" fill={m.accentColor} />
        <rect x="12" y="15" width="40" height="30" rx="14" fill={m.primaryColor} stroke="#1E3A8A" strokeWidth="2.5" />
        <rect x="17" y="21" width="30" height="17" rx="8" fill="#0F172A" />
        {mascotId === 'pixi' ? (
          <>
            <circle cx="32" cy="29.5" r="6" fill="none" stroke={m.accentColor} strokeWidth="2.5" />
            <circle cx="32" cy="29.5" r="3" fill="#FB7185" />
          </>
        ) : (
          <>
            <circle cx="25" cy="29.5" r="3.4" fill="#38BDF8" />
            <circle cx="39" cy="29.5" r="3.4" fill="#38BDF8" />
            <path d="M28 34 Q32 37 36 34" stroke="#38BDF8" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        )}
        <rect x="20" y="46" width="24" height="12" rx="6" fill={m.primaryColor} stroke="#1E3A8A" strokeWidth="2.2" />
      </svg>
    </div>
  );
};

interface MascotCompanionProps {
  mascotId: MascotId;
  text?: string;
  message?: string;
  emotion?: MascotEmotion;
  onDismiss?: () => void;
  compact?: boolean;
}

export const MascotCompanion: React.FC<MascotCompanionProps> = ({
  mascotId,
  text,
  message,
  onDismiss,
  compact = false,
}) => {
  const mascot = MASCOTS[mascotId];
  const content = text ?? message ?? '';

  const handleSpeak = () => {
    audioEngine.unlockAudio();
    audioEngine.speakMascot(mascotId, content);
  };

  return (
    <div className={`flex items-start gap-3 bg-[#FFFDF5] border border-sky-200 rounded-2xl shadow-md ${compact ? 'p-3' : 'p-4'}`}>
      <MascotAvatarBadge mascotId={mascotId} size={compact ? 'sm' : 'md'} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="text-xs font-semibold text-[#2563EB]">
            <span>{mascot.thaiName}</span>
            <span className="text-slate-400 mx-1.5">·</span>
            <span className="text-slate-500 font-normal">{mascot.code}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleSpeak}
              className="p-1.5 rounded-lg text-[#2563EB] hover:bg-sky-50 transition-colors cursor-pointer"
              title="ฟังเสียงมาสคอตอีกครั้ง"
              aria-label="ฟังเสียงมาสคอตอีกครั้ง"
            >
              <Volume2 className="w-4 h-4" />
            </button>
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
                title="ปิดกล่องคำพูด"
                aria-label="ปิดกล่องคำพูด"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
        <p className={`${compact ? 'text-xs' : 'text-sm'} text-[#1E3A8A] leading-relaxed`}>{content}</p>
      </div>
    </div>
  );
};
