import {
  Archive,
  BarChart3,
  Bell,
  BellRing,
  Flame,
  HelpCircle,
  TreePine,
  UserCheck,
} from 'lucide-react';

interface HeaderProps {
  puzzleNumber: number | null;
  activeEpisodeStreak: number;
  activeCharacterStreak: number;
  remindersEnabled?: boolean;
  onOpenArchive: () => void;
  onOpenAlerts?: () => void;
  onOpenHelp: () => void;
  onOpenStats: () => void;
}

export function Header({
  puzzleNumber,
  activeEpisodeStreak,
  activeCharacterStreak,
  remindersEnabled = false,
  onOpenArchive,
  onOpenAlerts,
  onOpenHelp,
  onOpenStats,
}: HeaderProps) {
  return (
    <header className="bg-[#1f4a2c] text-white shadow-md">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div
            className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-full border-2 border-[#f6d365] bg-[#143320] text-[#f6d365] shadow-inner"
            aria-hidden="true"
          >
            <TreePine className="h-5 w-5" aria-hidden="true" />
            <span className="text-[7px] leading-none font-extrabold tracking-widest">
              PAWNEE
            </span>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold tracking-[0.2em] text-[#f6d365] uppercase">
                City of Pawnee · Parks &amp; Recreation
              </span>
              {puzzleNumber !== null && (
                <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white/90">
                  BINDER #{String(puzzleNumber).padStart(3, '0')}
                </span>
              )}
            </div>
            <h1 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
              Guess or Knope
            </h1>
          </div>
        </div>

        <nav aria-label="Game controls" className="flex flex-wrap items-center gap-2">
          {activeEpisodeStreak > 0 && (
            <div className="inline-flex items-center gap-1 rounded-full border border-[#f6d365]/40 bg-[#f6d365]/15 px-2.5 py-1 text-xs font-bold text-[#f6d365]">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                <span className="visually-hidden">Current episode streak: </span>
                Ep {activeEpisodeStreak}
              </span>
            </div>
          )}

          {activeCharacterStreak > 0 && (
            <div className="inline-flex items-center gap-1 rounded-full border border-white/30 bg-white/15 px-2.5 py-1 text-xs font-bold text-white">
              <UserCheck className="h-3.5 w-3.5 text-[#f6d365]" aria-hidden="true" />
              <span>
                <span className="visually-hidden">Current character streak: </span>
                Char {activeCharacterStreak}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenArchive}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            <Archive className="h-4 w-4 text-[#f6d365]" aria-hidden="true" />
            <span>Archive</span>
          </button>

          {onOpenAlerts && (
            <button
              type="button"
              onClick={onOpenAlerts}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              {remindersEnabled ? (
                <BellRing className="h-4 w-4 text-[#f6d365]" aria-hidden="true" />
              ) : (
                <Bell className="h-4 w-4 text-[#f6d365]" aria-hidden="true" />
              )}
              <span>Alerts &amp; App</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenHelp}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            <span>How to Play</span>
          </button>

          <button
            type="button"
            onClick={onOpenStats}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md border border-[#f6d365]/50 bg-[#f6d365] px-3 py-1.5 text-xs font-bold text-[#1f4a2c] transition hover:bg-[#f9e08f]"
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            <span>Stats</span>
          </button>
        </nav>
      </div>
      <div className="park-sign-stripe h-1.5" aria-hidden="true" />
    </header>
  );
}
