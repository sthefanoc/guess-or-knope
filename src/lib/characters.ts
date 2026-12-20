import charactersData from '../data/characters.json';

export const ALL_CHARACTERS: string[] = charactersData as string[];

/**
 * Nicknames, alter egos and short forms for Pawnee's finest. Canonical transcript
 * labels use full names, so the first alias doubles as the autocomplete subtitle.
 */
export const CHARACTER_ALIASES: Record<string, string[]> = {
  'Leslie Knope': ['Leslie', 'Knope', 'Leslie Barbara Knope', 'Leslie Knope-Wyatt'],
  'Ron Swanson': ['Duke Silver', 'Ron', 'Ronald Ulysses Swanson', 'Swanson'],
  'Andy Dwyer': ['Burt Macklin, FBI', 'Johnny Karate', 'Andy', 'Andrew Maxwell Dwyer'],
  'April Ludgate': ['Janet Snakehole', 'April', 'April Ludgate-Dwyer'],
  'Tom Haverford': ['Tom', 'Darwish Saber Haverford', 'DJ Roomba'],
  'Ben Wyatt': ['Benjamin Wyatt', 'Ice Town', 'Cones of Dunshire creator'],
  'Ann Perkins': ['Ann', 'Ann Meredith Perkins'],
  'Chris Traeger': ['Christopher Traeger', 'Literally the city manager'],
  'Jerry Gergich': ['Garry Gergich', 'Larry Gergich', 'Terry Gergich', 'Jerry', 'Mayor Gergich'],
  'Donna Meagle': ['Donna'],
  'Mark Brendanawicz': ['Mark', 'Brendanawicz'],
  'Jean-Ralphio Saperstein': ['Jean-Ralphio', 'The Worst'],
  'Mona-Lisa Saperstein': ['Mona-Lisa'],
  'Tammy Two': ['Tammy Swanson (Ron’s second ex-wife)', 'Tammy 2'],
  'Tammy One': ['Tammy Swanson (Ron’s first ex-wife)', 'Tammy 1'],
  'Jeremy Jamm': ['Jamm', 'Councilman Jamm'],
  'Perd Hapley': ['Perd'],
  'Joan Callamezzo': ['Joan', 'Pawnee Today host'],
  'Shauna Malwae-Tweep': ['Shauna'],
  'Bobby Newport': ['Sweetums heir'],
  'Jennifer Barkley': ['Jennifer'],
  'Dave Sanderson': ['Officer Dave'],
  'Marlene Griggs-Knope': ['Marlene', 'Leslie’s mom'],
  'Diane Lewis': ['Diane'],
  'Lucy': ['Lucy Santo Domingo'],
  'The Douche': ['Howard Tuttleman', 'Crazy Ira & The Douche'],
  'Crazy Ira': ['Ira'],
  'Dennis Feinstein': ['Dennis'],
  'Ethel Beavers': ['Ethel'],
  'Ken Hotate': ['Ken', 'Wamapoke Tribe Chief'],
  'Joe From Sewage': ['Joe (Sewage Department)'],
  'Greg Pikitis': ['Pikitis'],
};

/**
 * Equivalence groups for minor spelling variations across different episodes' scripts.
 */
const EQUIVALENT_CHARACTER_GROUPS: string[][] = [['Tammy Two', 'Tammy 2'], ['Tammy One', 'Tammy 1']];

function normalizeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toLowerCase();
}

export interface CharacterSuggestion {
  name: string;
  subtitle: string | null;
}

export function getCharacterSubtitle(name: string): string | null {
  const lowerName = name.toLowerCase();
  // Prefer the first alias that adds information (skip bare first/last names).
  const informative = (CHARACTER_ALIASES[name] ?? []).find(
    (alias) => !lowerName.includes(alias.toLowerCase()),
  );
  return informative ?? null;
}

export function filterCharacterSuggestions(
  query: string,
  limit: number = 80,
): CharacterSuggestion[] {
  const normalizedQuery = normalizeText(query);

  if (!normalizedQuery) {
    return ALL_CHARACTERS.slice(0, limit).map((name) => ({
      name,
      subtitle: getCharacterSubtitle(name),
    }));
  }

  const scored: Array<{ name: string; score: number; index: number }> = [];

  ALL_CHARACTERS.forEach((name, index) => {
    const lowerName = name.toLowerCase();
    const aliases = CHARACTER_ALIASES[name] ?? [];
    const lowerAliases = aliases.map((a) => a.toLowerCase());

    let score = -1;

    if (lowerName === normalizedQuery) {
      score = 0;
    } else if (lowerAliases.some((a) => a === normalizedQuery)) {
      score = 1;
    } else if (lowerName.startsWith(normalizedQuery)) {
      score = 2;
    } else if (lowerAliases.some((a) => a.startsWith(normalizedQuery))) {
      score = 3;
    } else if (
      lowerName.split(/[\s&-]+/).some((part) => part.startsWith(normalizedQuery))
    ) {
      score = 4;
    } else if (
      lowerAliases.some((a) =>
        a.split(/[\s&-]+/).some((part) => part.startsWith(normalizedQuery)),
      )
    ) {
      score = 5;
    } else if (lowerName.includes(normalizedQuery)) {
      score = 6;
    } else if (lowerAliases.some((a) => a.includes(normalizedQuery))) {
      score = 7;
    }

    if (score >= 0) {
      scored.push({ name, score, index });
    }
  });

  scored.sort((a, b) => a.score - b.score || a.index - b.index);

  return scored.slice(0, limit).map(({ name }) => ({
    name,
    subtitle: getCharacterSubtitle(name),
  }));
}

/**
 * Resolves user text input to a canonical series character name if it matches
 * a character name or known full-name alias (case-insensitively).
 */
export function resolveCharacterName(rawInput: string): string | null {
  const normalized = normalizeText(rawInput);
  if (!normalized) return null;

  const directMatch = ALL_CHARACTERS.find(
    (name) => normalizeText(name) === normalized,
  );
  if (directMatch) return directMatch;

  for (const [canonical, aliases] of Object.entries(CHARACTER_ALIASES)) {
    if (aliases.some((alias) => normalizeText(alias) === normalized)) {
      return canonical;
    }
  }

  return null;
}

export function isCharacterGuessCorrect(
  guessedCharacter: string,
  actualSpeaker: string,
): boolean {
  const normGuess = normalizeText(guessedCharacter);
  const normActual = normalizeText(actualSpeaker);

  if (!normGuess || !normActual) return false;
  if (normGuess === normActual) return true;

  return EQUIVALENT_CHARACTER_GROUPS.some((group) => {
    const normalizedGroup = group.map(normalizeText);
    return (
      normalizedGroup.includes(normGuess) && normalizedGroup.includes(normActual)
    );
  });
}
