import {DoorClosed, DoorOpen, Heart, Pause, Play, Volume2, VolumeX} from 'lucide-react';
import {HudSnapshot} from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  isMuted: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
}

export function GameHud({
  hud,
  isMuted,
  onToggleMute,
  onTogglePause,
}: GameHudProps) {
  const canPause = hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED';

  return (
    <header className="w-full flex flex-wrap items-center justify-between gap-4 px-2 py-2.5 border-b border-[#242936]">
      <div className="flex items-center gap-6 min-w-0">
        <span className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight text-[#E6EDF3] whitespace-nowrap shrink-0">
          Stone &amp; Blade
        </span>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#94A3B8]">
          <span className="inline-flex items-center gap-1.5 text-[#E6EDF3] font-mono tabular-nums whitespace-nowrap">
            <Heart
              className="w-4 h-4 text-[#EF4444] shrink-0"
              fill={hud.hp > 0 ? '#EF4444' : 'none'}
              aria-hidden="true"
            />
            <span>
              HP {hud.hp}/{hud.maxHp}
            </span>
          </span>

          <span aria-hidden="true" className="text-[#475569]">
            ·
          </span>

          <span className="font-mono tabular-nums whitespace-nowrap">
            Room <strong className="font-semibold text-[#E6EDF3]">{hud.roomNumber}</strong>
          </span>

          <span aria-hidden="true" className="text-[#475569]">
            ·
          </span>

          <span className="font-mono tabular-nums whitespace-nowrap">
            Enemies{' '}
            <strong className="font-semibold text-[#E6EDF3]">
              {hud.enemiesRemaining}/{hud.totalEnemiesInRoom}
            </strong>
          </span>

          <span aria-hidden="true" className="text-[#475569]">
            ·
          </span>

          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            {hud.doorState === 'OPEN' ? (
              <>
                <DoorOpen className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
                <span className="text-[#F59E0B] font-medium">Door Open</span>
              </>
            ) : (
              <>
                <DoorClosed className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
                <span>Door Locked</span>
              </>
            )}
          </span>

          <span aria-hidden="true" className="hidden sm:inline text-[#475569]">
            ·
          </span>

          <span className="hidden sm:inline font-mono tabular-nums whitespace-nowrap">
            Defeated <strong className="font-semibold text-[#E6EDF3]">{hud.totalDefeated}</strong>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {hud.bossHp !== null && hud.bossMaxHp !== null && (
          <div className="hidden md:flex items-center gap-2.5 mr-2">
            <span className="text-xs font-medium text-[#818CF8] whitespace-nowrap">
              Icosahedron
            </span>
            <div className="w-28 h-2 rounded-full bg-[#1B1F28] border border-[#2E3440] overflow-hidden">
              <div
                className="h-full bg-[#818CF8] transition-all duration-150"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100))}%`,
                }}
              />
            </div>
            <span className="text-xs font-mono tabular-nums text-[#E6EDF3] whitespace-nowrap">
              {hud.bossHp}/{hud.bossMaxHp}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
          className="inline-flex items-center gap-2 px-3 py-2 min-h-[40px] rounded-lg border border-[#2E3440] bg-[#161922] text-xs font-medium text-[#CBD5E1] hover:text-[#E6EDF3] hover:border-[#475569] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4 text-[#94A3B8]" aria-hidden="true" />
          ) : (
            <Volume2 className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
          )}
          <span>{isMuted ? 'Muted' : 'Sound'}</span>
        </button>

        {canPause && (
          <button
            type="button"
            onClick={onTogglePause}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg border border-[#2E3440] bg-[#161922] text-xs font-medium text-[#E6EDF3] hover:border-[#475569] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
          >
            {hud.gameState === 'PAUSED' ? (
              <>
                <Play className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 text-[#CBD5E1]" aria-hidden="true" />
                <span>Pause</span>
              </>
            )}
          </button>
        )}
      </div>
    </header>
  );
}
