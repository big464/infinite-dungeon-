import {HudSnapshot} from '../game/types';

interface GameOverlaysProps {
  hud: HudSnapshot;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
}

export function GameOverlays({
  hud,
  onStart,
  onResume,
  onRestart,
}: GameOverlaysProps) {
  if (hud.gameState === 'PLAYING') {
    return null;
  }

  return (
    <div
      className="absolute inset-0 z-10 flex items-center justify-center bg-[#0B0D11]/78 backdrop-blur-[2px] p-6"
      role="dialog"
      aria-modal="true"
    >
      {hud.gameState === 'TITLE_MENU' && (
        <div className="w-full max-w-md rounded-xl border border-[#2E3440] bg-[#141720] p-7 text-center shadow-2xl">
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[#E6EDF3] text-balance">
            Stone &amp; Blade
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
            Move with <span className="font-mono text-[#E6EDF3]">WASD</span> or{' '}
            <span className="font-mono text-[#E6EDF3]">Arrow Keys</span>. Begin with
            your auto-swinging sword cone, then unlock new attacks by felling dungeon
            bosses.
          </p>

          <div className="mt-5 pt-5 border-t border-[#242936] space-y-2 text-xs text-[#94A3B8] text-left">
            <p>
              <strong className="font-medium text-[#E6EDF3]">1. Clear the chamber:</strong>{' '}
              Defeat all foes to retract the iron door bars.
            </p>
            <p>
              <strong className="font-medium text-[#E6EDF3]">2. Three random upgrades:</strong>{' '}
              Choose 1 of 3 shrines after clearing a room to upgrade your sword and unlocked abilities.
            </p>
            <p>
              <strong className="font-medium text-[#E6EDF3]">3. Boss ability choices:</strong>{' '}
              Every 5th chamber holds an Icosahedron Boss that offers a choice of new abilities.
            </p>
          </div>

          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={onStart}
              className="px-6 py-2.5 min-h-[44px] rounded-lg bg-[#38BDF8] text-[#0B0D11] text-sm font-semibold hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6EDF3]"
            >
              Start Game
            </button>
          </div>

          {hud.bestRoom > 1 && (
            <p className="mt-4 text-xs font-mono tabular-nums text-[#64748B]">
              Best Room Reached: {hud.bestRoom}
            </p>
          )}
        </div>
      )}

      {hud.gameState === 'PAUSED' && (
        <div className="w-full max-w-sm rounded-xl border border-[#2E3440] bg-[#141720] p-7 text-center shadow-2xl">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[#E6EDF3]">
            Paused
          </h2>
          <p className="mt-2 text-sm font-mono tabular-nums text-[#94A3B8]">
            Room {hud.roomNumber} · Defeated {hud.totalDefeated}
          </p>

          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onResume}
              className="px-5 py-2.5 min-h-[42px] rounded-lg bg-[#38BDF8] text-[#0B0D11] text-sm font-semibold hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6EDF3]"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="px-5 py-2.5 min-h-[42px] rounded-lg border border-[#2E3440] bg-[#1B1F28] text-sm font-medium text-[#E6EDF3] hover:border-[#475569] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
            >
              Restart
            </button>
          </div>
        </div>
      )}

      {hud.gameState === 'GAME_OVER' && (
        <div className="w-full max-w-sm rounded-xl border border-[#2E3440] bg-[#141720] p-7 text-center shadow-2xl">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#E6EDF3]">
            Run Ended
          </h2>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            Fallen in chamber {hud.roomNumber}.
          </p>

          <div className="mt-5 py-4 border-y border-[#242936] flex items-center justify-center gap-6 text-sm font-mono tabular-nums">
            <div>
              <div className="text-xs text-[#94A3B8]">Rooms</div>
              <div className="mt-0.5 text-lg font-semibold text-[#E6EDF3]">
                {hud.roomNumber}
              </div>
            </div>
            <div className="h-8 w-px bg-[#242936]" aria-hidden="true" />
            <div>
              <div className="text-xs text-[#94A3B8]">Defeated</div>
              <div className="mt-0.5 text-lg font-semibold text-[#E6EDF3]">
                {hud.totalDefeated}
              </div>
            </div>
            <div className="h-8 w-px bg-[#242936]" aria-hidden="true" />
            <div>
              <div className="text-xs text-[#94A3B8]">Best Room</div>
              <div className="mt-0.5 text-lg font-semibold text-[#F59E0B]">
                {hud.bestRoom}
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center">
            <button
              type="button"
              onClick={onRestart}
              className="px-6 py-2.5 min-h-[44px] rounded-lg bg-[#38BDF8] text-[#0B0D11] text-sm font-semibold hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6EDF3]"
            >
              Play Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
