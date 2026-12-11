import { useCallback, useEffect, useRef, useState } from 'react';
import { BriefingModal } from './components/BriefingModal';
import { GameHud } from './components/GameHud';
import {
  GameOverModal,
  HowToPlayModal,
  PauseModal,
  PerkDraftModal,
  SettingsModal,
  StatsModal,
  UpgradesModal,
} from './components/Modals';
import { TitleScreen } from './components/TitleScreen';
import { quantumAudio } from './game/audio';
import { QuantumFleetEngine } from './game/engine';
import { QuantumSceneController } from './game/scene';
import {
  claimDailyBonus,
  loadProfile,
  loadSettings,
  resetUpgrades,
  saveSettings,
  upgradeStat,
} from './game/storage';
import { GameMode, GameSettings, HudSnapshot, PlayerProfile, UpgradeLevels } from './game/types';

type ActiveModal = null | 'upgrades' | 'stats' | 'howto' | 'settings';

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [selectedMode, setSelectedMode] = useState<GameMode>('standard');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [dockOpen, setDockOpen] = useState(true);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const calloutLayerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<QuantumSceneController | null>(null);
  const engineRef = useRef<QuantumFleetEngine | null>(null);

  if (!engineRef.current) {
    engineRef.current = new QuantumFleetEngine(
      profile,
      settings,
      (updated) => setProfile(updated),
      () => {
        if (engineRef.current) {
          setHud(engineRef.current.getSnapshot());
        }
      }
    );
  }

  const [hud, setHud] = useState<HudSnapshot>(() => engineRef.current!.getSnapshot());

  useEffect(() => {
    quantumAudio.configure(settings.masterVolume, settings.muted, settings.ambientPulse);
    saveSettings(settings);
    engineRef.current?.syncExternalState(profile, settings);
    sceneRef.current?.updateSettings(settings);
  }, [settings, profile]);

  useEffect(() => {
    const host = canvasHostRef.current;
    const engine = engineRef.current;
    if (!host || !engine) return;

    const controller = new QuantumSceneController(host, engine, settings, calloutLayerRef.current);
    sceneRef.current = controller;

    return () => {
      controller.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleMute = useCallback(() => {
    quantumAudio.unlock();
    setSettings((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const handleToggleAutoEngage = useCallback(() => {
    setSettings((prev) => ({ ...prev, autoEngage: !prev.autoEngage }));
    quantumAudio.playUiClick();
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const engine = engineRef.current;
      if (!engine) return;

      const key = e.key.toLowerCase();

      if (engine.screen === 'title' && !activeModal) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          quantumAudio.unlock();
          engine.openBriefing(selectedMode);
        }
        return;
      }

      if (engine.screen === 'briefing' && !activeModal) {
        if (e.code === 'Enter') {
          e.preventDefault();
          quantumAudio.unlock();
          engine.launchFromBriefing();
        } else if (e.code === 'Escape') {
          e.preventDefault();
          engine.returnToTitle();
        }
        return;
      }

      if (key === 'm') {
        handleToggleMute();
        return;
      }

      if (e.code === 'Escape' || key === 'p') {
        if (activeModal) {
          setActiveModal(null);
        } else if (engine.screen === 'playing' || engine.screen === 'paused') {
          engine.togglePause();
        }
        return;
      }

      if (engine.screen !== 'playing' || activeModal) return;

      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          e.preventDefault();
          engine.moveActivePiece(0, -1);
          break;
        case 'KeyS':
        case 'ArrowDown':
          e.preventDefault();
          engine.moveActivePiece(0, 1);
          break;
        case 'KeyA':
        case 'ArrowLeft':
          e.preventDefault();
          engine.moveActivePiece(-1, 0);
          break;
        case 'KeyD':
        case 'ArrowRight':
          e.preventDefault();
          engine.moveActivePiece(1, 0);
          break;
        case 'KeyR':
          e.preventDefault();
          engine.rotateActivePiece();
          break;
        case 'KeyC':
          e.preventDefault();
          engine.holdCurrentPiece();
          break;
        case 'KeyT':
          e.preventDefault();
          engine.cycleStance();
          break;
        case 'Space':
          e.preventDefault();
          if (!e.repeat) engine.slamActivePiece();
          break;
        case 'Digit1':
          engine.setOrdnanceMode('sonar');
          break;
        case 'Digit2':
          engine.setOrdnanceMode('strike');
          break;
        case 'Digit3':
          engine.setOrdnanceMode('barrage');
          break;
        case 'Digit4':
          engine.setOrdnanceMode('overdrive');
          break;
        case 'Digit5':
          engine.setOrdnanceMode('stasis');
          break;
        case 'Digit6':
          engine.setOrdnanceMode('barrier');
          break;
        case 'KeyQ':
          engine.cycleCameraPreset();
          break;
        case 'KeyU':
          engine.upgradeSelectedShip();
          break;
        case 'KeyF':
          engine.toggleFocusFire();
          break;
        case 'KeyH':
          setDockOpen((v) => !v);
          break;
        case 'KeyX':
          e.preventDefault();
          engine.activateSovereignNova();
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, handleToggleMute, selectedMode]);

  const today = new Date().toISOString().slice(0, 10);
  const canClaimDaily = profile.lastDailyBonus !== today;

  const handleClaimDaily = () => {
    quantumAudio.unlock();
    const res = claimDailyBonus(profile);
    if (res.claimed) {
      setProfile(res.profile);
      quantumAudio.playBeaconCollect();
    }
  };

  const handleUpgrade = (key: keyof UpgradeLevels) => {
    quantumAudio.unlock();
    const updated = upgradeStat(profile, key);
    if (updated !== profile) {
      setProfile(updated);
      quantumAudio.playDeploy();
    }
  };

  const handleResetUpgrades = () => {
    quantumAudio.playUiClick();
    setProfile(resetUpgrades(profile));
  };

  const engine = engineRef.current!;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#040711]">
      <div ref={canvasHostRef} className="fixed inset-0 z-0 h-full w-full" />
      <div ref={calloutLayerRef} className="pointer-events-none fixed inset-0 z-[5] overflow-hidden" />

      {hud.screen === 'title' && (
        <TitleScreen
          profile={profile}
          selectedMode={selectedMode}
          canClaimDaily={canClaimDaily}
          onSelectMode={(m) => {
            quantumAudio.unlock();
            quantumAudio.playUiClick();
            setSelectedMode(m);
          }}
          onPlay={() => {
            quantumAudio.unlock();
            engine.openBriefing(selectedMode);
          }}
          onClaimDaily={handleClaimDaily}
          onOpenModal={(m) => {
            quantumAudio.unlock();
            quantumAudio.playUiClick();
            setActiveModal(m);
          }}
        />
      )}

      {hud.screen === 'briefing' && hud.briefing && !activeModal && (
        <BriefingModal
          briefing={hud.briefing}
          profile={profile}
          onUpdate={(patch) => {
            quantumAudio.unlock();
            engine.updateBriefingSelection(patch);
          }}
          onLaunch={() => {
            quantumAudio.unlock();
            engine.launchFromBriefing();
          }}
          onOpenUpgrades={() => {
            quantumAudio.unlock();
            quantumAudio.playUiClick();
            setActiveModal('upgrades');
          }}
          onBack={() => engine.returnToTitle()}
        />
      )}

      {(hud.screen === 'playing' || hud.screen === 'paused') && (
        <GameHud
          hud={hud}
          engine={engine}
          muted={settings.muted}
          dockOpen={dockOpen}
          onToggleDock={() => setDockOpen((v) => !v)}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleAutoEngage={handleToggleAutoEngage}
          onOpenHelp={() => {
            quantumAudio.playUiClick();
            setActiveModal('howto');
          }}
        />
      )}

      {hud.screen === 'playing' && hud.pendingPerkChoices && (
        <PerkDraftModal perks={hud.pendingPerkChoices} onPick={(id) => engine.chooseSynergyPerk(id)} />
      )}

      {hud.screen === 'paused' && !activeModal && (
        <PauseModal
          onResume={() => engine.togglePause()}
          onRestart={() => engine.startNewMatch(hud.mode, hud.sectorId, hud.skillTier, hud.doctrineId)}
          onSettings={() => setActiveModal('settings')}
          onMainMenu={() => engine.returnToTitle()}
        />
      )}

      {hud.screen === 'gameover' && !activeModal && (
        <GameOverModal
          hud={hud}
          onBriefing={() => engine.openBriefing(hud.mode)}
          onPlayAgain={() => engine.startNewMatch(hud.mode, hud.sectorId, hud.skillTier, hud.doctrineId)}
          onUpgrades={() => setActiveModal('upgrades')}
          onMainMenu={() => engine.returnToTitle()}
        />
      )}

      {activeModal === 'upgrades' && (
        <UpgradesModal
          profile={profile}
          onUpgrade={handleUpgrade}
          onReset={handleResetUpgrades}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'stats' && <StatsModal profile={profile} onClose={() => setActiveModal(null)} />}
      {activeModal === 'howto' && <HowToPlayModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'settings' && (
        <SettingsModal
          settings={settings}
          onUpdate={(next) => setSettings(next)}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
