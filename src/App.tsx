import {useCallback, useEffect, useRef, useState} from 'react';
import {GameHud} from './components/GameHud';
import {GameOverlays} from './components/GameOverlays';
import {gameAudio} from './game/audio';
import {ARENA_HEIGHT, ARENA_WIDTH, GameEngine} from './game/engine';
import {HudSnapshot} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  gameState: 'TITLE_MENU',
  hp: 5,
  maxHp: 5,
  roomNumber: 1,
  enemiesRemaining: 4,
  totalEnemiesInRoom: 4,
  totalDefeated: 0,
  doorState: 'LOCKED',
  unlockedAttacks: ['sword'],
  activeBoosts: [],
  bestRoom: 1,
  bossHp: null,
  bossMaxHp: null,
};

const MOVEMENT_CODES = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const pointerOriginRef = useRef<{id: number; x: number; y: number} | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [isMuted, setIsMuted] = useState<boolean>(() => gameAudio.isMuted());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.startLoop();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (MOVEMENT_CODES.has(e.code)) {
        e.preventDefault();
        engine.setKeyState(e.code, true);
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        if (engine.getState() === 'PLAYING' || engine.getState() === 'PAUSED') {
          e.preventDefault();
          engine.togglePause();
        }
      } else if (e.code === 'Enter' || e.code === 'Space') {
        const state = engine.getState();
        if (state === 'TITLE_MENU' || state === 'GAME_OVER') {
          e.preventDefault();
          engine.startNewRun();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (MOVEMENT_CODES.has(e.code)) {
        engine.setKeyState(e.code, false);
      }
    };

    const handleBlur = () => {
      engine.clearInputs();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => {
    engineRef.current?.startNewRun();
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = gameAudio.toggleMute();
    setIsMuted(next);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse') return;
    if (engineRef.current?.getState() !== 'PLAYING') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerOriginRef.current = {id: e.pointerId, x: e.clientX, y: e.clientY};
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const origin = pointerOriginRef.current;
    if (!origin || origin.id !== e.pointerId) return;
    const dx = e.clientX - origin.x;
    const dy = e.clientY - origin.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 10) {
      engineRef.current?.setTouchVector(0, 0);
      return;
    }
    engineRef.current?.setTouchVector(dx / dist, dy / dist);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const origin = pointerOriginRef.current;
    if (!origin || origin.id !== e.pointerId) return;
    pointerOriginRef.current = null;
    engineRef.current?.setTouchVector(0, 0);
  };

  const attackLabels: Record<string, string> = {
    sword: 'Sword',
    fireball: 'Fireball',
    scythe: 'Scythe',
    lightning: 'Lightning',
    shield: 'Shield',
    slow_aura: 'Slow Aura',
    poison_aura: 'Poison Aura',
  };

  const arsenalSummary =
    hud.unlockedAttacks.length > 0
      ? hud.unlockedAttacks.map((id) => attackLabels[id] ?? id).join(' · ')
      : 'Sword';

  const boostSummary =
    hud.activeBoosts.length > 0
      ? hud.activeBoosts.slice(-4).join(' · ')
      : 'None yet';

  return (
    <div className="min-h-screen w-full bg-[#0B0D11] text-[#E6EDF3] flex flex-col items-center justify-center px-4 py-3 sm:px-6">
      <div className="w-full max-w-[1000px] flex flex-col gap-3">
        <GameHud
          hud={hud}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
        />

        <main className="relative w-full aspect-[16/10] max-h-[calc(100vh-140px)] rounded-xl border border-[#242936] bg-[#111318] overflow-hidden shadow-2xl">
          <canvas
            ref={canvasRef}
            width={ARENA_WIDTH}
            height={ARENA_HEIGHT}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className="w-full h-full block touch-none select-none"
          />

          <GameOverlays
            hud={hud}
            onStart={handleStart}
            onResume={handleTogglePause}
            onRestart={handleStart}
          />
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-3 px-2 text-xs text-[#94A3B8]">
          <div className="flex flex-wrap items-center gap-2">
            <span>Move: WASD or Arrow Keys</span>
            <span aria-hidden="true" className="text-[#475569]">
              ·
            </span>
            <span>
              Arsenal: <span className="text-[#CBD5E1]">{arsenalSummary}</span>
            </span>
            <span aria-hidden="true" className="text-[#475569]">
              ·
            </span>
            <span>Esc to pause</span>
          </div>

          <div className="font-mono tabular-nums text-[#94A3B8]">
            Upgrades: <span className="text-[#CBD5E1]">{boostSummary}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
