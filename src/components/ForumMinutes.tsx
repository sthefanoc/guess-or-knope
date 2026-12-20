import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Gavel,
  NotebookTabs,
} from 'lucide-react';
import type { DailyGameState, DailyPuzzle, TranscriptLine } from '../types/game';
import { formatDisplayDate } from '../lib/dateUtils';
import {
  MAX_ATTEMPTS,
  MAX_EXTRA_LINES,
  canAddNextLine,
  canAddPreviousLine,
  getAnonymizedSpeakerLabel,
  getExtraLinesUsed,
  getFullContextWindow,
  getRevealedLines,
  getTotalLinesRevealed,
  isBonusRoundPending,
  isGameFullyCompleted,
} from '../lib/gameEngine';

interface ForumMinutesProps {
  puzzle: DailyPuzzle;
  gameState: DailyGameState;
  onAddPrevious: () => void;
  onAddNext: () => void;
}

const SPEAKER_BADGE_STYLES = [
  'bg-[#1f4a2c] text-white border-[#1f4a2c]',
  'bg-[#7c2d12] text-white border-[#7c2d12]',
  'bg-[#14532d] text-white border-[#14532d]',
  'bg-[#581c87] text-white border-[#581c87]',
  'bg-[#78350f] text-white border-[#78350f]',
  'bg-[#1e3a8a] text-white border-[#1e3a8a]',
];

function getSpeakerStyle(speaker: string, speakerOrder: string[]): string {
  const idx = speakerOrder.indexOf(speaker);
  const safeIdx = idx >= 0 ? idx : Math.abs(speaker.charCodeAt(0)) % SPEAKER_BADGE_STYLES.length;
  return SPEAKER_BADGE_STYLES[safeIdx % SPEAKER_BADGE_STYLES.length];
}

export function ForumMinutes({
  puzzle,
  gameState,
  onAddPrevious,
  onAddNext,
}: ForumMinutesProps) {
  const [showFullSceneAfterEnd, setShowFullSceneAfterEnd] = useState(false);

  const isEpisodeOver = gameState.status !== 'playing';
  const isBonusPending = isBonusRoundPending(gameState);
  const isFullyCompleted = isGameFullyCompleted(gameState);
  const extraUsed = getExtraLinesUsed(gameState);
  const extraRemaining = MAX_EXTRA_LINES - extraUsed;
  const totalRevealed = getTotalLinesRevealed(gameState);
  const attemptsLeft = MAX_ATTEMPTS - gameState.attempts.length;

  const allowPrev = canAddPreviousLine(gameState, puzzle);
  const allowNext = canAddNextLine(gameState, puzzle);

  const displayedLines: TranscriptLine[] =
    isFullyCompleted && showFullSceneAfterEnd
      ? getFullContextWindow(puzzle)
      : getRevealedLines(gameState, puzzle);

  return (
    <section className="paper-sheet relative rounded-lg border border-[#c8bfaa] p-5 sm:p-7">
      {/* Decorative binder ring */}
      <div
        className="pointer-events-none absolute -top-3 right-6 flex h-8 w-8 items-center justify-center rounded-full border border-[#c8bfaa] bg-[#fcfbf7] text-[#1f4a2c] shadow-sm"
        aria-hidden="true"
      >
        <NotebookTabs className="h-4 w-4" aria-hidden="true" />
      </div>

      {/* Public Forum Minutes Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-dashed border-[#c8bfaa] pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#5c584f] uppercase">
            <Gavel className="h-3.5 w-3.5 text-[#1f4a2c]" aria-hidden="true" />
            <span>
              Public Forum Minutes · {formatDisplayDate(puzzle.dateKey)}
            </span>
          </div>
          <h2
            id="forum-minutes-heading"
            className="font-display mt-1 text-lg font-bold text-[#1f4a2c] sm:text-xl"
          >
            Which Episode of Pawnee History Is This?
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-md border border-[#c8bfaa] bg-[#f4efe3] px-2.5 py-1.5 text-xs font-semibold text-[#1e1d1a]">
            <span>Sentences shown: </span>
            <strong className="font-bold text-[#1f4a2c]">
              {totalRevealed} / {1 + MAX_EXTRA_LINES}
            </strong>
          </div>
          {!isEpisodeOver && (
            <div className="rounded-md border border-[#1f4a2c]/20 bg-[#1f4a2c]/8 px-2.5 py-1.5 text-xs font-semibold text-[#1f4a2c]">
              <span>Attempts left: </span>
              <strong className="font-bold">
                {attemptsLeft} / {MAX_ATTEMPTS}
              </strong>
            </div>
          )}
        </div>
      </div>

      {/* Extra Lines Budget Bar */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5c584f]">
        <span>
          {isFullyCompleted
            ? 'Citizen names unredacted! Review the minutes below:'
            : isBonusPending
              ? 'Bonus Round active! Guess who said the first line displayed to unredact the citizen names.'
              : `Citizen names are redacted until you finish. Extra lines remaining: ${extraRemaining} of ${MAX_EXTRA_LINES}.`}
        </span>
        <div
          className="flex items-center gap-1.5"
          aria-label={`${extraUsed} of ${MAX_EXTRA_LINES} extra lines added`}
        >
          {Array.from({ length: MAX_EXTRA_LINES }).map((_, idx) => (
            <span
              key={idx}
              className={`h-2.5 w-2.5 rounded-full border ${
                idx < extraUsed
                  ? 'border-[#1f4a2c] bg-[#1f4a2c]'
                  : 'border-[#b7ad96] bg-transparent'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Add Previous Line Control */}
      {!isEpisodeOver && (
        <div className="mt-4">
          <button
            type="button"
            onClick={onAddPrevious}
            disabled={!allowPrev}
            className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-[#1f4a2c]/45 bg-[#f5f0e4] px-4 py-2 text-xs font-bold tracking-wide text-[#1f4a2c] uppercase transition hover:border-[#1f4a2c] hover:bg-[#ebe3d0] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
            <span>
              {extraRemaining > 0
                ? `Add Previous Line (${extraRemaining} extra left)`
                : 'Maximum 5 Extra Lines Reached'}
            </span>
          </button>
        </div>
      )}

      {/* Dialogue Lines */}
      <ol
        role="list"
        aria-label="Episode dialogue lines"
        className="mt-4 space-y-3"
      >
        {displayedLines.map((line, idx) => {
          const prevLine = idx > 0 ? displayedLines[idx - 1] : null;
          const crossedScene = prevLine !== null && prevLine.scene !== line.scene;
          const isStart = line.lineIndex === puzzle.startLineIndex;
          const speakerLabel = isFullyCompleted
            ? line.speaker
            : getAnonymizedSpeakerLabel(line.speaker, gameState.speakerOrder);
          const badgeStyle = getSpeakerStyle(line.speaker, gameState.speakerOrder);

          return (
            <li key={line.lineIndex} className="animate-line-reveal">
              {crossedScene && (
                <div
                  className="my-2.5 flex items-center gap-3 text-[11px] font-bold tracking-[0.18em] text-[#7a7365] uppercase"
                  aria-label="Scene break"
                >
                  <span className="h-px flex-1 bg-[#d6cebc]" />
                  <span>Scene Cut</span>
                  <span className="h-px flex-1 bg-[#d6cebc]" />
                </div>
              )}

              <div
                className={`rounded-md border p-3.5 transition ${
                  isStart
                    ? 'border-[#d4b23c] bg-[#f6d365]/35 shadow-xs'
                    : 'border-[#dfd8c8] bg-white/80'
                }`}
              >
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-bold tracking-wider uppercase ${badgeStyle}`}
                  >
                    {speakerLabel}
                  </span>
                  {isStart && (
                    <span className="rounded bg-[#f6d365] px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-[#4a3900] uppercase">
                      Daily Starting Line
                    </span>
                  )}
                </div>
                <p className="font-script text-[15px] leading-relaxed text-[#1e1d1a] sm:text-base">
                  &ldquo;{line.text}&rdquo;
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      {/* Add Next Line Control (while playing) OR Full Scene Toggle (when fully completed) */}
      {!isEpisodeOver ? (
        <div className="mt-4">
          <button
            type="button"
            onClick={onAddNext}
            disabled={!allowNext}
            className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-[#1f4a2c]/45 bg-[#f5f0e4] px-4 py-2 text-xs font-bold tracking-wide text-[#1f4a2c] uppercase transition hover:border-[#1f4a2c] hover:bg-[#ebe3d0] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
            <span>
              {extraRemaining > 0
                ? `Add Next Line (${extraRemaining} extra left)`
                : 'Maximum 5 Extra Lines Reached'}
            </span>
          </button>
        </div>
      ) : isFullyCompleted ? (
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => setShowFullSceneAfterEnd((prev) => !prev)}
            aria-pressed={showFullSceneAfterEnd}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md border border-[#1f4a2c]/30 bg-[#f4efe3] px-3 py-1.5 text-xs font-bold text-[#1f4a2c] transition hover:bg-[#e7dfd0]"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {showFullSceneAfterEnd
                ? `Show Only My ${totalRevealed} Used Sentence${totalRevealed === 1 ? '' : 's'}`
                : 'Reveal All 11 Surrounding Scene Lines'}
            </span>
          </button>
        </div>
      ) : null}
    </section>
  );
}
