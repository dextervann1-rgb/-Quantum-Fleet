import { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { BriefingModal } from './components/BriefingModal';
import { GameHud } from './components/GameHud';
import { LeaderboardModal } from './components/LeaderboardModal';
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
import { WeaponsCodexModal } from './components/WeaponsCodexModal';
import { quantumAudio } from './game/audio';
import {
  loadCloudProfile,
  mergeProfiles,
  saveCloudProfile,
  signInWithGoogle,
  signOutCommander,
  submitLeaderboardScore,
  subscribeAuth,
} from './game/cloud';
import { QuantumFleetEngine } from './game/engine';
import { QuantumSceneController } from './game/scene';
import {
  claimDailyBonus,
  loadProfile,
  loadSettings,
  resetFullProfile,
  resetUpgrades,
  saveProfile,
  saveSettings,
  upgradeStat,
} from './game/storage';
import { GameMode, GameSettings, HudSnapshot, MatchRecord, PlayerProfile, SectorId, UpgradeLevels } from './game/types';

type ActiveModal = null | 'upgrades' | 'stats' | 'howto' | 'settings' | 'weapons' | 'leaderboard';

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [selectedMode, setSelectedMode] = useState<GameMode>('standard');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  // Keep the 3D battlefield wide open on launch with the 1-tap thumb rail ready below.
  const [dockOpen, setDockOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const userRef = useRef<User | null>(null);
  const profileRef = useRef<PlayerProfile>(profile);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const calloutLayerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<QuantumSceneController | null>(null);
  const engineRef = useRef<QuantumFleetEngine | null>(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  const syncProfileToCloud = useCallback((nextProfile: PlayerProfile, explicitUser?: User | null) => {
    const activeUser = explicitUser ?? userRef.current;
    if (!activeUser) return;
    void saveCloudProfile(activeUser, nextProfile).catch((err) => {
      console.warn('Cloud profile sync skipped:', err);
    });
  }, []);

  const handleMatchCompleted = useCallback(
    (record: MatchRecord, updatedProfile: PlayerProfile) => {
      const activeUser = userRef.current;
      if (!activeUser) return;
      void saveCloudProfile(activeUser, updatedProfile).catch((err) => {
        console.warn('Post-match cloud save failed:', err);
      });
      void submitLeaderboardScore(activeUser, updatedProfile, record).catch((err) => {
        console.warn('Leaderboard submit skipped:', err);
      });
    },
    []
  );

  if (!engineRef.current) {
    engineRef.current = new QuantumFleetEngine(
      profile,
      settings,
      (updated) => {
        setProfile(updated);
        syncProfileToCloud(updated);
      },
      () => {
        if (engineRef.current) {
          setHud(engineRef.current.getSnapshot());
        }
      },
      handleMatchCompleted
    );
  }

  const [hud, setHud] = useState<HudSnapshot>(() => engineRef.current!.getSnapshot());

  // Firebase Auth listener + automatic non-destructive cloud profile merge
  useEffect(() => {
    const unsub = subscribeAuth((authUser) => {
      setUser(authUser);
      userRef.current = authUser;
      if (!authUser) return;
      void (async () => {
        try {
          const cloudProfile = await loadCloudProfile(authUser.uid);
          if (cloudProfile) {
            const merged = mergeProfiles(profileRef.current, cloudProfile);
            saveProfile(merged);
            setProfile(merged);
            await saveCloudProfile(authUser, merged);
          } else {
            await saveCloudProfile(authUser, profileRef.current);
          }
        } catch (err) {
          console.warn('Initial cloud sync skipped:', err);
        }
      })();
    });
    return () => unsub();
  }, []);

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
    controller.setDockOpen(dockOpen);
    sceneRef.current = controller;

    return () => {
      controller.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneRef.current?.setDockOpen(dockOpen);
  }, [dockOpen]);

  const handleSignIn = useCallback(async () => {
    quantumAudio.unlock();
    quantumAudio.playUiClick();
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      console.warn('Google sign-in failed:', err);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    quantumAudio.playUiClick();
    setAuthBusy(true);
    try {
      await signOutCommander();
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    quantumAudio.unlock();
    setSettings((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const handleToggleAutoEngage = useCallback(() => {
    setSettings((prev) => ({ ...prev, autoEngage: !prev.autoEngage }));
    quantumAudio.playUiClick();
  }, []);

  const handleToggleAutoBuild = useCallback(() => {
    setSettings((prev) => ({ ...prev, autoBuild: !prev.autoBuild }));
    quantumAudio.playUiClick();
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
          if (!profileRef.current.tutorialSeen) {
            engine.startQuickIntro();
          } else {
            engine.openBriefing(selectedMode);
          }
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
        } else if (e.code === 'Escape' && engine.screen === 'playing' && engine.cancelActiveModes()) {
          return;
        } else if (engine.screen === 'playing' || engine.screen === 'paused') {
          engine.togglePause();
        }
        return;
      }

      if (key === 'b' && (engine.screen === 'playing' || engine.screen === 'paused' || activeModal === 'weapons')) {
        e.preventDefault();
        quantumAudio.playUiClick();
        setActiveModal((prev) => (prev === 'weapons' ? null : 'weapons'));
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
        case 'Digit7':
          engine.setOrdnanceMode('vortex');
          break;
        case 'Digit8':
          engine.setOrdnanceMode('ion_lance');
          break;
        case 'KeyQ':
          engine.cycleCameraPreset();
          break;
        case 'KeyV':
          e.preventDefault();
          sceneRef.current?.resetCameraView();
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
        case 'Tab':
          e.preventDefault();
          engine.cycleTimeScale();
          break;
        case 'KeyG':
          e.preventDefault();
          engine.cycleSelectedShipTarget();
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
      syncProfileToCloud(res.profile);
      quantumAudio.playBeaconCollect();
    }
  };

  const handleUpgrade = (key: keyof UpgradeLevels) => {
    quantumAudio.unlock();
    const updated = upgradeStat(profile, key);
    if (updated !== profile) {
      setProfile(updated);
      syncProfileToCloud(updated);
      quantumAudio.playDeploy();
    }
  };

  const handleResetUpgrades = () => {
    quantumAudio.playUiClick();
    const updated = resetUpgrades(profile);
    setProfile(updated);
    syncProfileToCloud(updated);
  };

  const engine = engineRef.current!;

  const handleStartQuickIntro = () => {
    setActiveModal(null);
    setDockOpen(false);
    quantumAudio.unlock();
    engine.startQuickIntro();
  };

  const handleStartTutorial = () => {
    setActiveModal(null);
    setDockOpen(true);
    quantumAudio.unlock();
    engine.startTutorial();
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#040711]">
      <div ref={canvasHostRef} className="fixed inset-0 z-0 h-full w-full" />
      <div ref={calloutLayerRef} className="pointer-events-none fixed inset-0 z-[5] overflow-hidden" />

      {hud.screen === 'title' && (
        <TitleScreen
          profile={profile}
          selectedMode={selectedMode}
          canClaimDaily={canClaimDaily}
          user={user}
          authBusy={authBusy}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onSelectMode={(m) => {
            quantumAudio.unlock();
            quantumAudio.playUiClick();
            setSelectedMode(m);
          }}
          onPlay={() => {
            quantumAudio.unlock();
            engine.openBriefing(selectedMode);
          }}
          onStartQuickIntro={handleStartQuickIntro}
          onStartTutorial={handleStartTutorial}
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
          onOpenWeapons={() => {
            quantumAudio.unlock();
            quantumAudio.playUiClick();
            setActiveModal('weapons');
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
          onResetView={() => sceneRef.current?.resetCameraView()}
          onToggleMute={handleToggleMute}
          onToggleAutoEngage={handleToggleAutoEngage}
          onToggleAutoBuild={handleToggleAutoBuild}
          onOpenWeapons={() => {
            quantumAudio.playUiClick();
            setActiveModal('weapons');
          }}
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
          onRestart={() =>
            hud.tutorial?.active
              ? hud.tutorial.quickIntro
                ? engine.startQuickIntro()
                : engine.startTutorial()
              : engine.startNewMatch(hud.mode, hud.sectorId, hud.skillTier, hud.doctrineId)
          }
          onWeapons={() => setActiveModal('weapons')}
          onStartTutorial={handleStartTutorial}
          onSettings={() => setActiveModal('settings')}
          onMainMenu={() => engine.returnToTitle()}
        />
      )}

      {hud.screen === 'gameover' && !activeModal && (
        <GameOverModal
          hud={hud}
          onNextSector={(nextSectorId: SectorId) => {
            quantumAudio.unlock();
            engine.openBriefing('standard');
            engine.updateBriefingSelection({ sectorId: nextSectorId });
          }}
          onBriefing={() => engine.openBriefing(hud.mode)}
          onPlayAgain={() => engine.startNewMatch(hud.mode, hud.sectorId, hud.skillTier, hud.doctrineId)}
          onUpgrades={() => setActiveModal('upgrades')}
          onLeaderboard={() => setActiveModal('leaderboard')}
          onMainMenu={() => engine.returnToTitle()}
        />
      )}

      {activeModal === 'leaderboard' && (
        <LeaderboardModal
          initialMode={hud.screen === 'gameover' ? hud.mode : selectedMode}
          user={user}
          authBusy={authBusy}
          onSignIn={handleSignIn}
          onClose={() => setActiveModal(null)}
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
      {activeModal === 'howto' && (
        <HowToPlayModal onClose={() => setActiveModal(null)} onStartTutorial={handleStartTutorial} />
      )}
      {activeModal === 'weapons' && <WeaponsCodexModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'settings' && (
        <SettingsModal
          settings={settings}
          profile={profile}
          onUpdate={(next) => setSettings(next)}
          onImportProfile={(imported) => {
            quantumAudio.playBeaconCollect();
            setProfile(imported);
            syncProfileToCloud(imported);
          }}
          onResetProfile={() => {
            quantumAudio.playUiClick();
            const fresh = resetFullProfile();
            setProfile(fresh);
            syncProfileToCloud(fresh);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
