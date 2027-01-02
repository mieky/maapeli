import { useMemo, useState } from 'react';
import { modes, type Mode } from '../data/modes';
import { loadAll, record, saveProgress, statusOf } from '../engine/progress';
import { award, brutalOpen, finishRound, loadEarned, loadStats, raised, saveTrophies, type Earned, type Everything, type Stats } from '../engine/trophies';
import { streak, target, type Outcome, type Round, type Settings } from '../engine/round';
import { loadSeen, nowSeen, saveSeen } from '../engine/seen';
import { loadSettings, saveSettings } from '../engine/settings';
import { isOpen, loadSpecials, openCount, openedWith, specials, withOpened, type SpecialId } from '../engine/specials';
import type { Unfinished } from '../engine/unfinished';
import { bringIn, countRight, gamesIn, loadShown, saveShown, type Part, type Shown } from '../engine/welcome';

/** What can open during a round. */
export type Opened = 'brutal' | SpecialId;

/**
 * The one playing: what they have chosen, know and have won. Everything is saved as it changes, so that
 * nothing is lost wherever the game is left. Knows nothing of pages or sounds.
 */
export function usePlayer(left: Unfinished | null) {
  const [settings, setSettings] = useState(loadSettings);
  const [progress, setProgress] = useState(loadAll);
  const [special, setSpecial] = useState(loadSpecials);
  const everything = useMemo((): Everything => ({ ...progress, ...special }), [progress, special]);
  const [stats, setStats] = useState(loadStats);
  // Knowledge from before trophies existed counts too
  const [earned, setEarned] = useState(() => award(loadEarned(), everything, stats));
  const [seen, setSeen] = useState(() => loadSeen(progress.landmarks));
  // The home page grows as the player gets going
  const [shown, setShown] = useState(() => loadShown(progress, earned, settings));
  // During this round: medals raised, and what opened
  const [won, setWon] = useState<string[]>(left?.won ?? []);
  const [opened, setOpened] = useState((left?.opened ?? []) as Opened[]);

  // A special game opened by a code or a medal brings the trophies too
  const parts: Part[] = !shown.parts.includes('trophies') && openCount(earned) > 0 ? [...shown.parts, 'trophies'] : shown.parts;
  const change = (s: Settings) => { setSettings(s); saveSettings(s); };
  const keepShown = (x: Shown) => { setShown(x); saveShown(x); };
  const keepEarned = (s: Stats, e: Earned) => { setStats(s); setEarned(e); saveTrophies(s, e); };

  /** Saves the new numbers and returns everything won during this round so far. */
  const updateTrophies = (p: Everything, s: Stats): { won: string[]; now: Earned } => {
    const now = award(earned, p, s);
    const all = [...new Set([...won, ...raised(earned, now)])];
    const fresh: Opened[] = [...(!brutalOpen(earned) && brutalOpen(now) ? ['brutal' as const] : []), ...specials.filter((x) => !isOpen(x, earned) && isOpen(x, now))];
    if (fresh.length > 0) setOpened((o) => [...o, ...fresh]);
    setWon(all);
    keepEarned(s, now);
    return { won: all, now };
  };

  return {
    settings, change, progress, special, everything, stats, earned, seen, shown, keepShown, parts, won, opened,
    openGames: gamesIn(shown),

    /** A new round begins: nothing won on it yet. */
    begin: () => { setWon([]); setOpened([]); saveShown(shown); },

    /** Saves an answer. Returns the round with what it told about the question, and whether the country was just learned. */
    learn: (r: Round): { round: Round; mastered: boolean } => {
      const id = target(r);
      const outcome = r.outcomes[r.index] as Outcome;
      const game = r.special ?? r.mode;
      const old = everything[game] ?? {};
      let round: Round = { ...r, fresh: r.landmark ? !seen.includes(r.landmark) : !old[id]?.streak };
      if (r.landmark) { const now = nowSeen(seen, r.landmark); setSeen(now); saveSeen(now); round = { ...round, seen: now }; }
      const p = record(old, id, outcome, Date.now(), r.level);
      const mastered = statusOf(old, id) === 'learning' && statusOf(p, id) === 'known';
      saveProgress(game, p);
      if (r.special) setSpecial({ ...special, [game]: p });
      else setProgress({ ...progress, [game]: p });
      // Special games have trophies of their own, and do not count towards those for playing
      updateTrophies({ ...everything, [game]: p }, r.special ? stats : { ...stats, bestStreak: Math.max(stats.bestStreak, streak(r)), comebacks: stats.comebacks + (mastered ? 1 : 0), brutal: stats.brutal + (r.level === 'brutal' && outcome === 'first' ? 1 : 0) });
      if (!r.special && outcome !== 'missed') keepShown(countRight(shown, r.mode));
      return { round, mastered };
    },

    /** Counts a finished round. Returns what it brought: the medals of the whole round, and a game that opened. */
    finish: (r: Round): { won: { id: string; tier: Earned[string] }[]; game: Mode | undefined } => {
      // Special games do not count as rounds played
      const { won: all, now } = r.special ? { won, now: earned } : updateTrophies(everything, finishRound(stats, r));
      const more = bringIn({ ...shown, parts }, now);
      keepShown(more);
      const game = modes.find((m) => more.parts.includes(m) && !parts.includes(m));
      // Ready to be tried right away
      if (game) change({ ...settings, mode: game, mixed: false });
      return { won: all.map((id) => ({ id, tier: now[id] ?? 0 })), game };
    },

    /** Returns what a code opened that was not open yet; null when it is no code. */
    openWith: (code: string): SpecialId[] | null => {
      const fresh = openedWith(code)?.filter((x) => !isOpen(x, earned)) ?? null;
      if (fresh && fresh.length > 0) keepEarned(stats, withOpened(earned, fresh));
      return fresh;
    },
  };
}
