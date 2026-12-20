import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DailyPuzzle } from '../types/game';
import * as dateUtils from '../lib/dateUtils';
import * as puzzleLoader from '../lib/puzzleLoader';
import App from '../App';

const mockDec14Puzzle: DailyPuzzle = {
  puzzleNumber: 348,
  dateKey: '2026-12-14',
  season: 4,
  episode: 9,
  startLineIndex: 5,
  episodeMeta: {
    season: 4,
    episode: 9,
    title: 'The Trial of Leslie Knope',
    director: 'Dean Holland',
    writers: ['Dan Goor', 'Michael Schur'],
    airDate: '2011-12-01',
    imdbRating: 8.4,
    lineCount: 11,
  },
  lines: [
    { lineIndex: 0, speaker: 'Ben Wyatt', text: 'Line zero.', scene: 1 },
    { lineIndex: 1, speaker: 'Ann Perkins', text: 'Line one.', scene: 1 },
    { lineIndex: 2, speaker: 'Chris Traeger', text: 'Line two.', scene: 1 },
    { lineIndex: 3, speaker: 'Leslie Knope', text: 'Line three.', scene: 1 },
    { lineIndex: 4, speaker: 'Ben Wyatt', text: 'You brought a three-ring binder to a city ethics hearing.', scene: 1 },
    {
      lineIndex: 5,
      speaker: 'Leslie Knope',
      text: 'I have prepared a binder for every possible question the committee could ask.',
      scene: 1,
    },
    { lineIndex: 6, speaker: 'Chris Traeger', text: 'Every single tab is color coded.', scene: 1 },
    { lineIndex: 7, speaker: 'Ann Perkins', text: 'That is very on brand.', scene: 1 },
    { lineIndex: 8, speaker: 'Ben Wyatt', text: 'Even the waffle tab?', scene: 1 },
    { lineIndex: 9, speaker: 'Leslie Knope', text: 'Especially the waffle tab!', scene: 1 },
    { lineIndex: 10, speaker: 'Ron Swanson', text: 'Line ten.', scene: 1 },
  ],
};

const mockJan01Puzzle: DailyPuzzle = {
  puzzleNumber: 1,
  dateKey: '2026-01-01',
  season: 2,
  episode: 1,
  startLineIndex: 1,
  episodeMeta: {
    season: 2,
    episode: 1,
    title: 'Pawnee Zoo',
    director: 'Paul Feig',
    writers: ['Norm Hiscock'],
    airDate: '2009-09-17',
    imdbRating: 7.8,
    lineCount: 3,
  },
  lines: [
    { lineIndex: 0, speaker: 'Ann Perkins', text: 'The penguins look so happy.', scene: 1 },
    {
      lineIndex: 1,
      speaker: 'Leslie Knope',
      text: 'Welcome everybody to the first ever Pawnee Zoo penguin wedding!',
      scene: 1,
    },
    { lineIndex: 2, speaker: 'Ben Wyatt', text: 'Best day in Parks Department history.', scene: 1 },
  ],
};

function makeDatedPuzzle(dateKey: string): DailyPuzzle {
  if (dateKey === '2026-01-01') return mockJan01Puzzle;
  const puzzleNumber = dateUtils.getPuzzleNumberForDate(dateKey);
  return {
    ...mockDec14Puzzle,
    dateKey,
    puzzleNumber,
  };
}

describe('App full daily flow with bonus round & puzzle archive', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
    vi.spyOn(dateUtils, 'getLocalDateKey').mockReturnValue('2026-12-14');
    vi.spyOn(puzzleLoader, 'fetchDailyPuzzle').mockImplementation(
      async (dateKey: string) => makeDatedPuzzle(dateKey),
    );
  });

  it('keeps speakers masked until bonus round is completed, supports character autocomplete, tracks separate streaks, and shares bonus result', async () => {
    const user = userEvent.setup();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByText(/I have prepared a binder for every possible question the committee could ask/i),
      ).toBeInTheDocument();
    });

    // Real speaker name "Leslie Knope" is masked as "Citizen A" during gameplay
    expect(screen.getByText('Citizen A')).toBeInTheDocument();
    expect(screen.queryByText('Leslie Knope')).not.toBeInTheDocument();

    // Expand 1 previous line & 1 next line -> 3 sentences shown
    await user.click(screen.getByRole('button', { name: /add previous line/i }));
    await user.click(screen.getByRole('button', { name: /add next line/i }));

    expect(
      screen.getByText(/You brought a three-ring binder to a city ethics hearing/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Every single tab is color coded/i)).toBeInTheDocument();
    expect(screen.getByText('Citizen B')).toBeInTheDocument();
    expect(screen.getByText('Citizen C')).toBeInTheDocument();

    // Attempt 1: Season 4 (correct), Episode 1 (I'm Leslie Knope - wrong)
    await user.selectOptions(screen.getByLabelText(/season/i), '4');
    await user.selectOptions(screen.getByLabelText(/^episode$/i), '1');
    await user.click(screen.getByRole('button', { name: /submit guess/i }));

    expect(screen.getByText('3 sentences used')).toBeInTheDocument();
    expect(screen.getByText('Correct Season')).toBeInTheDocument();
    expect(screen.getByText('Wrong Ep.')).toBeInTheDocument();

    // Attempt 2: Season 4 (still selected & confirmed!), Episode 9 (The Trial of Leslie Knope - correct!)
    await user.selectOptions(screen.getByLabelText(/^episode$/i), '9');
    await user.click(screen.getByRole('button', { name: /submit guess/i }));

    // Bonus round now appears BEFORE unmasking speakers!
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /guess who said that line/i }),
      ).toBeInTheDocument();
    });

    // Speaker names in the transcript remain masked during the bonus round so the answer isn't spoiled
    expect(screen.queryByText('Dean Holland')).not.toBeInTheDocument();
    expect(screen.queryByText('Leslie Knope')).not.toBeInTheDocument();

    // Type in character autocomplete textbox and select "Leslie Knope" from suggestions
    const characterInput = screen.getByRole('combobox', { name: /character name/i });
    await user.type(characterInput, 'Lesl');

    const leslieOption = await screen.findByRole('option', {
      name: /Leslie Knope/i,
    });
    await user.click(leslieOption);
    expect(characterInput).toHaveValue('Leslie Knope');

    await user.click(screen.getByRole('button', { name: /submit bonus guess/i }));

    // Complete Episode Info, unmasked character names, dual streaks & share button revealed!
    await waitFor(() => {
      expect(
        screen.getByText(/Season 4, Episode 9: “The Trial of Leslie Knope”/i),
      ).toBeInTheDocument();
    });

    expect(screen.getByText(/Bonus Round Correct!/i)).toBeInTheDocument();
    expect(screen.getByText('Dean Holland')).toBeInTheDocument();
    expect(screen.getByText('Dan Goor, Michael Schur')).toBeInTheDocument();
    // Character names unmasked in transcript
    expect(screen.getByText('Leslie Knope')).toBeInTheDocument();
    expect(screen.getByText('Ben Wyatt')).toBeInTheDocument();
    expect(screen.getByText('Chris Traeger')).toBeInTheDocument();

    // Separate Episode Streak & Character Streak fields displayed
    expect(screen.getByText('Episode Streak')).toBeInTheDocument();
    expect(screen.getByText('Character Streak')).toBeInTheDocument();
    expect(screen.getByTestId('episode-streak-value')).toHaveTextContent('1');
    expect(screen.getByTestId('character-streak-value')).toHaveTextContent('1');

    // Shareable report includes puzzle date, blank-line-wrapped italicized starting line, bonus round outcome, and app link
    await user.click(screen.getByRole('button', { name: /share results/i }));
    expect(writeTextMock).toHaveBeenCalledTimes(1);
    const sharedText = String(writeTextMock.mock.calls[0]?.[0] ?? '');
    expect(sharedText.split('\n')).toEqual([
      "Guess or Knope #348 · Dec 14, 2026 🧇🌳 (2/3 tries)",
      '',
      '“𝘐 𝘩𝘢𝘷𝘦 𝘱𝘳𝘦𝘱𝘢𝘳𝘦𝘥 𝘢 𝘣𝘪𝘯𝘥𝘦𝘳 𝘧𝘰𝘳 𝘦𝘷𝘦𝘳𝘺 𝘱𝘰𝘴𝘴𝘪𝘣𝘭𝘦 𝘲𝘶𝘦𝘴𝘵𝘪𝘰𝘯 𝘵𝘩𝘦 𝘤𝘰𝘮𝘮𝘪𝘵𝘵𝘦𝘦 𝘤𝘰𝘶𝘭𝘥 𝘢𝘴𝘬.”',
      '',
      'Try 1: 📒3/6 🟩🟥',
      'Try 2: 📒3/6 🟩🟩',
      'Bonus (Who said it): 🗣️🟩',
      '',
      'https://guessorknope.com/',
    ]);

    // Header Stats modal also shares the full formatted report with app link
    await user.click(screen.getByRole('button', { name: /^stats$/i }));
    const modalShareButtons = screen.getAllByRole('button', {
      name: /share results|copied report/i,
    });
    await user.click(modalShareButtons[modalShareButtons.length - 1]);
    expect(writeTextMock).toHaveBeenCalledTimes(2);
    const modalSharedText = String(writeTextMock.mock.calls[1]?.[0] ?? '');
    expect(modalSharedText).toBe(sharedText);
  });

  it('opens the native mobile share sheet via navigator.share on mobile devices instead of copying to clipboard', async () => {
    const user = userEvent.setup();
    const originalUserAgent = navigator.userAgent;
    const shareMock = vi.fn().mockResolvedValue(undefined);
    const writeTextMock = vi.fn().mockResolvedValue(undefined);

    Object.defineProperty(navigator, 'userAgent', {
      value:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1',
      configurable: true,
    });
    Object.defineProperty(navigator, 'share', {
      value: shareMock,
      configurable: true,
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    try {
      render(<App />);

      await waitFor(() => {
        expect(
          screen.getByText(
            /I have prepared a binder for every possible question the committee could ask/i,
          ),
        ).toBeInTheDocument();
      });

      await user.selectOptions(screen.getByLabelText(/season/i), '4');
      await user.selectOptions(screen.getByLabelText(/^episode$/i), '9');
      await user.click(screen.getByRole('button', { name: /submit guess/i }));

      const characterInput = await screen.findByRole('combobox', {
        name: /character name/i,
      });
      await user.type(characterInput, 'Lesl');
      await user.click(
        await screen.findByRole('option', { name: /Leslie Knope/i }),
      );
      await user.click(
        screen.getByRole('button', { name: /submit bonus guess/i }),
      );

      const shareButton = await screen.findByRole('button', {
        name: /share results/i,
      });
      await user.click(shareButton);

      expect(shareMock).toHaveBeenCalledTimes(1);
      expect(shareMock).toHaveBeenCalledWith({
        text: [
          "Guess or Knope #348 · Dec 14, 2026 🧇🌳 (1/3 tries)",
          '',
          '“𝘐 𝘩𝘢𝘷𝘦 𝘱𝘳𝘦𝘱𝘢𝘳𝘦𝘥 𝘢 𝘣𝘪𝘯𝘥𝘦𝘳 𝘧𝘰𝘳 𝘦𝘷𝘦𝘳𝘺 𝘱𝘰𝘴𝘴𝘪𝘣𝘭𝘦 𝘲𝘶𝘦𝘴𝘵𝘪𝘰𝘯 𝘵𝘩𝘦 𝘤𝘰𝘮𝘮𝘪𝘵𝘵𝘦𝘦 𝘤𝘰𝘶𝘭𝘥 𝘢𝘴𝘬.”',
          '',
          'Try 1: 📒1/6 🟩🟩',
          'Bonus (Who said it): 🗣️🟩',
          '',
          'https://guessorknope.com/',
        ].join('\n'),
      });
      expect(writeTextMock).not.toHaveBeenCalled();
      expect(
        screen.queryByRole('button', { name: /copied report/i }),
      ).not.toBeInTheDocument();
    } finally {
      Object.defineProperty(navigator, 'userAgent', {
        value: originalUserAgent,
        configurable: true,
      });
      Object.defineProperty(navigator, 'share', {
        value: undefined,
        configurable: true,
      });
    }
  });

  it('triggers bonus round even after failing all 3 episode attempts and tracks character streak independently', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByText(/I have prepared a binder for every possible question the committee could ask/i),
      ).toBeInTheDocument();
    });

    // Fail 3 episode attempts
    await user.selectOptions(screen.getByLabelText(/season/i), '1');
    await user.selectOptions(screen.getByLabelText(/^episode$/i), '1');
    await user.click(screen.getByRole('button', { name: /submit guess/i }));

    await user.selectOptions(screen.getByLabelText(/^episode$/i), '2');
    await user.click(screen.getByRole('button', { name: /submit guess/i }));

    await user.selectOptions(screen.getByLabelText(/^episode$/i), '3');
    await user.click(screen.getByRole('button', { name: /submit guess/i }));

    // Bonus round still triggers!
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /guess who said that line/i }),
      ).toBeInTheDocument();
    });

    const characterInput = screen.getByRole('combobox', { name: /character name/i });
    await user.type(characterInput, 'Ron S');
    await user.click(
      await screen.findByRole('option', { name: /Ron Swanson/i }),
    );
    await user.click(screen.getByRole('button', { name: /submit bonus guess/i }));

    await waitFor(() => {
      expect(screen.getByText(/Bonus Round Missed/i)).toBeInTheDocument();
    });

    expect(screen.getByTestId('episode-streak-value')).toHaveTextContent('0');
    expect(screen.getByTestId('character-streak-value')).toHaveTextContent('0');
  });

  it('lists all prior days back to Jan 01, 2026 in the Archive, allows solving previous puzzles, and preserves each day’s progress', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByText(/I have prepared a binder for every possible question the committee could ask/i),
      ).toBeInTheDocument();
    });

    // Next Binder is disabled on today (Dec 14), Previous Binder is enabled
    expect(screen.getByRole('button', { name: /next binder/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /previous binder/i })).toBeEnabled();

    // Verify How to Play reflects Jan 1, 2026 starting date dynamically
    await user.click(screen.getByRole('button', { name: /how to play/i }));
    expect(screen.getByText('Jan 1, 2026')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /close dialog/i }));

    // Start today's puzzle (add 1 extra line) before switching to the archive
    await user.click(screen.getByRole('button', { name: /add next line/i }));
    expect(screen.getByText(/Every single tab is color coded/i)).toBeInTheDocument();

    // Open Archive modal from Header and verify 348 available binders (#348 Dec 14 down to #001 Jan 1)
    await user.click(screen.getByRole('button', { name: /^archive$/i }));
    const archiveList = screen.getByRole('list', {
      name: /available daily binders/i,
    });
    const archiveItems = Array.from(archiveList.querySelectorAll(':scope > li'));
    expect(archiveItems).toHaveLength(348);
    expect(archiveItems[0]).toHaveTextContent('#348');
    expect(archiveItems[0]).toHaveTextContent('Dec 14, 2026');
    expect(archiveItems[0]).toHaveTextContent('In Progress');
    expect(archiveItems[347]).toHaveTextContent('#001');
    expect(archiveItems[347]).toHaveTextContent('Jan 1, 2026');

    // Pick Jan 1, 2026 (Binder #001)
    await user.click(within(archiveItems[347] as HTMLElement).getByRole('button'));

    await waitFor(() => {
      expect(
        screen.getByText(/Welcome everybody to the first ever Pawnee Zoo penguin wedding!/i),
      ).toBeInTheDocument();
    });

    // On Jan 01 (#001), Previous Binder is disabled and Back to Today is shown
    expect(screen.getByRole('button', { name: /previous binder/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /next binder/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /back to today/i })).toBeInTheDocument();

    // Solve Jan 01 (Season 2, Episode 1: Pawnee Zoo + Leslie Knope)
    await user.selectOptions(screen.getByLabelText(/season/i), '2');
    await user.selectOptions(screen.getByLabelText(/^episode$/i), '1');
    await user.click(screen.getByRole('button', { name: /submit guess/i }));

    const characterInput = await screen.findByRole('combobox', {
      name: /character name/i,
    });
    await user.type(characterInput, 'Lesl');
    await user.click(
      await screen.findByRole('option', { name: /Leslie Knope/i }),
    );
    await user.click(screen.getByRole('button', { name: /submit bonus guess/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Season 2, Episode 1: “Pawnee Zoo”/i),
      ).toBeInTheDocument();
    });

    // Solving Jan 01 alone does not claim an active today streak on Dec 14
    expect(screen.getByTestId('episode-streak-value')).toHaveTextContent('0');

    // Return to Today (Dec 14) and verify in-progress extra line was preserved!
    await user.click(screen.getByRole('button', { name: /back to today/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/I have prepared a binder for every possible question the committee could ask/i),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Every single tab is color coded/i)).toBeInTheDocument();
  });

  it('shows only the subtle footer Ko-fi link during active gameplay and bonus round, reveals the post-game tip card after completion, and keeps all features free', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByText(
          /I have prepared a binder for every possible question the committee could ask/i,
        ),
      ).toBeInTheDocument();
    });

    // No floating third-party Ko-fi script or iframe widgets injected
    expect(
      document.querySelectorAll('script[src*="ko-fi"], iframe[src*="ko-fi"]'),
    ).toHaveLength(0);

    // During active 'playing' phase: ONLY the subtle footer Ko-fi link is rendered
    const footerElement = screen.getByRole('contentinfo');
    const footerTipJar = screen.getByTestId('footer-tip-jar');
    expect(footerElement).toContainElement(footerTipJar);
    expect(footerTipJar).toHaveTextContent(
      "Enjoying the game? Buy me a stack of waffles at JJ's Diner. 🧇",
      { normalizeWhitespace: true },
    );
    expect(footerTipJar.textContent?.match(/🧇/g)).toHaveLength(1);
    expect(footerTipJar.querySelector('svg')).toBeNull();

    const footerLink = screen.getByRole('link', {
      name: "Buy me a stack of waffles at JJ's Diner.",
    });
    expect(footerTipJar).toContainElement(footerLink);
    expect(footerLink).toHaveTextContent(
      /^Buy me a stack of waffles at JJ's Diner\.$/,
    );
    expect(footerLink).toHaveAttribute('href', 'https://ko-fi.com/sthefanoc');
    expect(footerLink).toHaveAttribute('target', '_blank');
    expect(footerLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getAllByRole('link', { name: /ko-?fi|coffee|waffles/i })).toHaveLength(
      1,
    );
    expect(
      screen.queryByText(/JJ's Diner Waffle Fund · Voluntary Tip Jar/i),
    ).not.toBeInTheDocument();

    // Complete episode phase -> enters 'awaiting_bonus'
    await user.selectOptions(screen.getByLabelText(/season/i), '4');
    await user.selectOptions(screen.getByLabelText(/^episode$/i), '9');
    await user.click(screen.getByRole('button', { name: /submit guess/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /guess who said that line/i }),
      ).toBeInTheDocument();
    });

    // During 'awaiting_bonus' phase: post-game tip card is STILL hidden so it never distracts
    expect(screen.getAllByRole('link', { name: /ko-?fi|coffee|waffles/i })).toHaveLength(
      1,
    );
    expect(
      screen.queryByRole('link', {
        name: /buy the developer a coffee on ko-fi/i,
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/JJ's Diner Waffle Fund · Voluntary Tip Jar/i),
    ).not.toBeInTheDocument();

    // Complete bonus round -> isGameFullyCompleted becomes true
    const characterInput = screen.getByRole('combobox', {
      name: /character name/i,
    });
    await user.type(characterInput, 'Lesl');
    await user.click(
      await screen.findByRole('option', { name: /Leslie Knope/i }),
    );
    await user.click(
      screen.getByRole('button', { name: /submit bonus guess/i }),
    );

    // Post-game EpisodeDossier now displays the JJ's Diner Waffle Fund card alongside the footer link
    await waitFor(() => {
      expect(
        screen.getByText(/JJ's Diner Waffle Fund · Voluntary Tip Jar/i),
      ).toBeInTheDocument();
    });

    const cardLink = screen.getByRole('link', {
      name: /buy the developer a coffee on ko-fi/i,
    });
    expect(footerElement).not.toContainElement(cardLink);
    const completedLinks = [
      cardLink,
      screen.getByRole('link', {
        name: "Buy me a stack of waffles at JJ's Diner.",
      }),
    ];
    expect(screen.getAllByRole('link', { name: /ko-?fi|coffee|waffles/i })).toHaveLength(
      2,
    );
    for (const link of completedLinks) {
      expect(link).toHaveAttribute('href', 'https://ko-fi.com/sthefanoc');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }

    expect(
      screen.getByText(
        /Voluntary support helps cover hosting and creator upkeep\. Every daily puzzle, streak tracker, and archived binder stays 100% free\. No Sweetums tax, ever\./i,
      ),
    ).toBeInTheDocument();
    expect(
      document.querySelectorAll('script[src*="ko-fi"], iframe[src*="ko-fi"]'),
    ).toHaveLength(0);

    // Streaks and puzzle archive remain completely ungated
    expect(screen.getByTestId('episode-streak-value')).toHaveTextContent('1');
    expect(screen.getByTestId('character-streak-value')).toHaveTextContent('1');
    await user.click(
      screen.getByRole('button', { name: /open past binders/i }),
    );
    expect(
      screen.getByRole('list', { name: /available daily binders/i }),
    ).toBeInTheDocument();
  });

  it('supports installing the PWA from the Alerts & App dialog and enabling or dismissing 9:00 AM daily reminders after a puzzle', async () => {
    const user = userEvent.setup();
    const promptMock = vi.fn().mockResolvedValue(undefined);
    const showNotificationMock = vi.fn().mockResolvedValue(undefined);
    const originalNotification = globalThis.Notification;
    const originalServiceWorker = navigator.serviceWorker;
    const originalFetch = globalThis.fetch;

    Object.defineProperty(globalThis, 'Notification', {
      value: {
        permission: 'default',
        requestPermission: vi.fn().mockImplementation(async () => {
          (
            globalThis.Notification as unknown as { permission: string }
          ).permission = 'granted';
          return 'granted';
        }),
      },
      configurable: true,
      writable: true,
    });
    Object.defineProperty(navigator, 'serviceWorker', {
      value: {
        register: vi.fn().mockResolvedValue({
          showNotification: showNotificationMock,
        }),
        getRegistration: vi.fn().mockResolvedValue({
          showNotification: showNotificationMock,
        }),
      },
      configurable: true,
    });
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 503 })) as unknown as typeof fetch;

    try {
      render(<App />);

      await waitFor(() => {
        expect(
          screen.getByText(
            /I have prepared a binder for every possible question the committee could ask/i,
          ),
        ).toBeInTheDocument();
      });

      // Post-game Morning Dispatch card is hidden during active gameplay
      expect(
        screen.queryByTestId('post-game-dispatch-card'),
      ).not.toBeInTheDocument();

      // Dispatch browser beforeinstallprompt event
      const installEvent = new Event('beforeinstallprompt', {
        cancelable: true,
      });
      Object.assign(installEvent, {
        prompt: promptMock,
        userChoice: Promise.resolve({
          outcome: 'accepted',
          platform: 'web',
        }),
      });
      act(() => {
        window.dispatchEvent(installEvent);
      });

      // Open Alerts & App modal from Header and trigger Install App
      await user.click(screen.getByRole('button', { name: /alerts & app/i }));
      const installButton = await screen.findByRole('button', {
        name: /^install app$/i,
      });
      await user.click(installButton);
      expect(promptMock).toHaveBeenCalledTimes(1);
      await waitFor(() => {
        expect(
          screen.getByText(/app installation accepted!/i),
        ).toBeInTheDocument();
      });
      await user.click(screen.getByRole('button', { name: /close dialog/i }));

      // Solve today's puzzle + bonus round to reveal post-game Morning Dispatch card
      await user.selectOptions(screen.getByLabelText(/season/i), '4');
      await user.selectOptions(screen.getByLabelText(/^episode$/i), '9');
      await user.click(screen.getByRole('button', { name: /submit guess/i }));

      const characterInput = await screen.findByRole('combobox', {
        name: /character name/i,
      });
      await user.type(characterInput, 'Lesl');
      await user.click(
        await screen.findByRole('option', { name: /Leslie Knope/i }),
      );
      await user.click(
        screen.getByRole('button', { name: /submit bonus guess/i }),
      );

      const dispatchCard = await screen.findByTestId('post-game-dispatch-card');
      expect(dispatchCard).toHaveTextContent(
        /Never Miss Tomorrow’s 9:00 AM Binder/i,
      );

      // Enable 9 AM reminders directly from the post-game card
      await user.click(
        within(dispatchCard).getByRole('button', { name: /notify me at 9 am/i }),
      );

      // Since the app is now BOTH installed and subscribed to 9 AM reminders, the post-game prompt hides automatically
      await waitFor(() => {
        expect(
          screen.queryByTestId('post-game-dispatch-card'),
        ).not.toBeInTheDocument();
      });

      // Open Alerts & App modal to verify active status, send a test notification, and turn off reminders
      await user.click(screen.getByRole('button', { name: /alerts & app/i }));
      expect(screen.getByText('Active')).toBeInTheDocument();

      await user.click(
        screen.getByRole('button', { name: /send test notification/i }),
      );
      expect(showNotificationMock).toHaveBeenCalledTimes(1);

      await user.click(
        screen.getByRole('button', { name: /turn off reminders/i }),
      );
      await waitFor(() => {
        expect(
          screen.getByRole('button', {
            name: /enable 9:00 am daily reminder/i,
          }),
        ).toBeInTheDocument();
      });
    } finally {
      Object.defineProperty(globalThis, 'Notification', {
        value: originalNotification,
        configurable: true,
        writable: true,
      });
      Object.defineProperty(navigator, 'serviceWorker', {
        value: originalServiceWorker,
        configurable: true,
      });
      globalThis.fetch = originalFetch;
    }
  });
});
