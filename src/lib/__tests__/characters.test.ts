import { describe, expect, it } from 'vitest';
import {
  ALL_CHARACTERS,
  filterCharacterSuggestions,
  getCharacterSubtitle,
  isCharacterGuessCorrect,
  resolveCharacterName,
} from '../characters';

describe('characters catalog & autocomplete', () => {
  it('loads all series characters sorted by prominence', () => {
    expect(ALL_CHARACTERS.length).toBeGreaterThan(250);
    expect(ALL_CHARACTERS[0]).toBe('Leslie Knope');
    expect(ALL_CHARACTERS.slice(0, 8)).toEqual(
      expect.arrayContaining(['Ron Swanson', 'Tom Haverford', 'Ben Wyatt', 'Ann Perkins']),
    );
    // Non-character script labels are excluded from the catalog
    expect(ALL_CHARACTERS).not.toContain('Extra');
    expect(ALL_CHARACTERS).not.toContain('Unknown');
    expect(ALL_CHARACTERS).not.toContain('Music');
  });

  it('filters suggestions by prefix, substring, and nickname aliases', () => {
    const lesMatches = filterCharacterSuggestions('Lesl');
    expect(lesMatches[0]?.name).toBe('Leslie Knope');
    expect(lesMatches[0]?.subtitle).toBe('Leslie Barbara Knope');

    // Alter egos find their real identity
    expect(filterCharacterSuggestions('Duke Silver')[0]?.name).toBe('Ron Swanson');
    expect(filterCharacterSuggestions('macklin')[0]?.name).toBe('Andy Dwyer');
    expect(filterCharacterSuggestions('snakehole')[0]?.name).toBe('April Ludgate');

    // Last-name search finds the whole family
    const gergichMatches = filterCharacterSuggestions('Gergich').map((m) => m.name);
    expect(gergichMatches[0]).toBe('Jerry Gergich');
    expect(gergichMatches).toContain('Gayle Gergich');

    const sapersteinMatches = filterCharacterSuggestions('saperstein').map((m) => m.name);
    expect(sapersteinMatches).toEqual(
      expect.arrayContaining(['Jean-Ralphio Saperstein', 'Mona-Lisa Saperstein']),
    );
  });

  it('shows informative subtitles only', () => {
    expect(getCharacterSubtitle('Ron Swanson')).toBe('Duke Silver');
    expect(getCharacterSubtitle('Jerry Gergich')).toBe('Garry Gergich');
    expect(getCharacterSubtitle('Donna Meagle')).toBeNull();
  });

  it('resolves canonical names case-insensitively and via nickname aliases', () => {
    expect(resolveCharacterName('leslie knope')).toBe('Leslie Knope');
    expect(resolveCharacterName('Leslie')).toBe('Leslie Knope');
    expect(resolveCharacterName('duke silver')).toBe('Ron Swanson');
    expect(resolveCharacterName('Johnny Karate')).toBe('Andy Dwyer');
    expect(resolveCharacterName('Larry Gergich')).toBe('Jerry Gergich');
    expect(resolveCharacterName('Not A Real Character')).toBeNull();
  });

  it('handles script spelling equivalence groups fairly', () => {
    expect(isCharacterGuessCorrect('Tammy 2', 'Tammy Two')).toBe(true);
    expect(isCharacterGuessCorrect('Tammy One', 'Tammy Two')).toBe(false);
    expect(isCharacterGuessCorrect('Ron Swanson', 'Ben Wyatt')).toBe(false);
  });
});
