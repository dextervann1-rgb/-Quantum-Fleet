import React from 'react';
import { Award, CheckCircle2, GraduationCap, Play, SkipForward, X } from 'lucide-react';
import { TutorialState } from '../game/types';

interface TutorialOverlayProps {
  tutorial: TutorialState;
  onSkipStep: () => void;
  onExit: (launchCampaign?: boolean) => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  tutorial,
  onSkipStep,
  onExit,
}) => {
  const { step, stepIndex, totalSteps, completed, subProgress } = tutorial;

  if (completed) {
    return (
      <div className="pointer-events-auto qf-surface-strong w-full max-w-md rounded-xl border border-emerald-400/70 p-3.5 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 shrink-0 text-emerald-300" />
            <div>
              <div className="font-display text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                Flight School Complete
              </div>
              <h3 className="font-display text-sm font-extrabold text-white">
                You&apos;re Ready for Battle!
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onExit(false)}
            aria-label="Close Tutorial"
            className="qf-btn rounded-lg border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onExit(true)}
            className="qf-btn flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-300/75 bg-gradient-to-r from-emerald-500 to-cyan-600 px-3 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-white"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Play Sector 01
          </button>
          <button
            type="button"
            onClick={() => onExit(false)}
            className="qf-btn rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-display text-xs font-bold uppercase text-slate-200"
          >
            Title
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="pointer-events-auto qf-surface-strong w-full max-w-lg rounded-xl border px-3 py-2.5 shadow-xl"
      style={{ borderColor: `${step.accent}88` }}
    >
      {/* Compact Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 truncate">
          <GraduationCap className="h-4 w-4 shrink-0" style={{ color: step.accent }} />
          <h3 className="truncate font-display text-xs font-extrabold text-white sm:text-sm">{step.title}</h3>
          <span className="shrink-0 font-mono-num text-[10px] font-bold text-slate-400">
            ({stepIndex + 1}/{totalSteps})
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onSkipStep}
            className="qf-btn flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-display text-[10px] font-bold uppercase text-slate-300 hover:border-cyan-400"
          >
            <SkipForward className="h-3 w-3" />
            Next
          </button>
          <button
            type="button"
            onClick={() => onExit(false)}
            aria-label={tutorial.quickIntro ? 'Skip intro and fight live' : 'Exit Tutorial'}
            className="qf-btn rounded border border-rose-500/40 bg-rose-950/40 px-1.5 py-0.5 font-display text-[10px] font-bold uppercase text-rose-200 hover:border-rose-400"
          >
            {tutorial.quickIntro ? 'Fight' : <X className="h-3 w-3" />}
          </button>
        </div>
      </div>

      {/* Slim Segmented Progress Bar */}
      <div className="mt-1.5 flex gap-1">
        {Array.from({ length: totalSteps }, (_, idx) => (
          <div
            key={idx}
            className="h-1 flex-1 rounded-xs"
            style={{
              backgroundColor:
                idx < stepIndex ? '#34d399' : idx === stepIndex ? step.accent : 'rgba(30,41,59,0.9)',
            }}
          />
        ))}
      </div>

      {/* Clear Action + Live Sub-Progress */}
      <p className="mt-1.5 text-xs leading-snug text-white">{step.action}</p>

      {subProgress && (
        <div className="mt-1 flex items-center gap-1 font-mono-num text-[10px] font-bold text-emerald-300">
          <CheckCircle2 className="h-3 w-3 shrink-0" />
          <span>{subProgress}</span>
        </div>
      )}

      {/* Concise Effect Line (clean hairline box, no thick left bar) */}
      <div className="mt-1.5 rounded-lg border border-slate-800 bg-[#050b18] px-2.5 py-1.5 text-[11px] leading-snug text-slate-300">
        <span className="font-semibold text-cyan-300">Why: </span>
        {step.actualEffect}
      </div>
    </div>
  );
};
