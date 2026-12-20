import fs from 'node:fs';
import path from 'node:path';

/**
 * Builds the Guess or Knope dataset from:
 *   1. A directory of per-episode transcript CSVs (`s{season}e{NN}.csv`, columns `Character,Line`)
 *      — the "Parks and Recreation Scripts" fan-transcription dataset. Two-part episodes
 *      (London, Moving Up, One Last Ride) are stored as a single combined file there.
 *   2. An episode list CSV with credits & air dates
 *      (`season,episode_num_in_season,episode_num_overall,title,directed_by,written_by,original_air_date,...`).
 *   3. An IMDb ratings CSV (`season,episode,title,rating,votes,episode_year`).
 */
const [scriptsDir, episodesCsvPath, ratingsCsvPath] = process.argv.slice(2);
const projectRoot = path.resolve(import.meta.dirname, '..');

if (!scriptsDir || !episodesCsvPath || !ratingsCsvPath) {
  console.error(
    'Usage: node scripts/build-dataset.mjs <scripts-dir> <parks_and_rec_episodes.csv> <parks_and_rec_ep_ratings.csv>',
  );
  process.exit(1);
}

/** RFC 4180-ish CSV parser (quoted fields, escaped quotes, embedded newlines). */
function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  const [header, ...body] = rows;
  return body
    .filter((r) => r.some((cell) => cell.trim().length > 0))
    .map((r) => Object.fromEntries(header.map((h, idx) => [h.trim(), r[idx] ?? ''])));
}

function cleanSpoken(line) {
  return String(line || '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Labels that are not a real, guessable character. */
const NON_CHARACTER_LABELS = new Set([
  '',
  'all',
  'background',
  'choir',
  'commercial',
  'crowd',
  'everyone',
  'extra',
  'extras',
  'kids',
  'music',
  'phone',
  'tv',
  'unknown',
]);

const SPEAKER_FIXES = {
  'Tammy 1': 'Tammy One',
  'Tammy 2': 'Tammy Two',
  'Run Dunn': 'Ron Dunn',
  'Councilman Houser': 'Councilman Howser',
};

function normalizeSpeaker(raw) {
  const cleaned = String(raw || '')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
  if (NON_CHARACTER_LABELS.has(cleaned.toLowerCase())) return 'Unknown';
  return SPEAKER_FIXES[cleaned] || cleaned;
}

function splitPeople(value) {
  return String(value || '')
    .split(/\s*(?:&|,|\band\b)\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function uniq(values) {
  return [...new Set(values)];
}

// ---------------------------------------------------------------------------
// Episode metadata (canonical 125-episode numbering)
// ---------------------------------------------------------------------------
const episodeRows = parseCSV(fs.readFileSync(episodesCsvPath, 'utf8')).map((row) => ({
  season: Number(row.season),
  episode: Number(row.episode_num_in_season),
  title: row.title.trim(),
  directors: splitPeople(row.directed_by),
  writers: splitPeople(row.written_by),
  airDate: (row.original_air_date || '').trim(),
}));

const ratingRows = parseCSV(fs.readFileSync(ratingsCsvPath, 'utf8')).map((row) => ({
  season: Number(row.season),
  title: row.title.trim(),
  rating: row.rating && row.rating !== 'NA' ? Number(row.rating) : null,
}));

function normalizeTitle(title) {
  return title
    .toLowerCase()
    .replace(/:\s*part\s*\d+$/i, '')
    .replace(/[^a-z0-9]+/g, '');
}

function findRating(season, title) {
  const key = normalizeTitle(title);
  const matches = ratingRows.filter(
    (r) => r.season === season && normalizeTitle(r.title) === key && r.rating !== null,
  );
  if (matches.length === 0) return null;
  const avg = matches.reduce((sum, r) => sum + r.rating, 0) / matches.length;
  return Math.round(avg * 10) / 10;
}

// Group the canonical episodes into "playable" episodes: two-part episodes that the
// transcript dataset combines into one file become a single playable entry keyed by
// the first part's episode number (e.g. S6E1 "London (Parts 1 & 2)").
const playableBySeason = new Map();
for (const row of episodeRows) {
  if (!playableBySeason.has(row.season)) playableBySeason.set(row.season, []);
  const list = playableBySeason.get(row.season);
  const baseTitle = row.title.replace(/:\s*Part\s*\d+$/i, '').trim();
  const prev = list[list.length - 1];
  if (prev && prev.baseTitle === baseTitle) {
    prev.parts.push(row);
  } else {
    list.push({ baseTitle, parts: [row] });
  }
}

// ---------------------------------------------------------------------------
// Transcripts
// ---------------------------------------------------------------------------
const transcriptFiles = fs
  .readdirSync(scriptsDir)
  .map((name) => {
    const match = name.match(/^s(\d+)e(\d+)\.csv$/i);
    return match ? { name, season: Number(match[1]), fileEpisode: Number(match[2]) } : null;
  })
  .filter(Boolean)
  .sort((a, b) => a.season - b.season || a.fileEpisode - b.fileEpisode);

const genericFiller =
  /^(yeah|yes|no|nope|okay|ok|oh|uh|um|what|who|why|hey|hi|hello|bye|thank you|thanks|sure|right|well|hmm|huh|really|good|great|nice|wait|stop|go|come on)[.!?,;\s]*$/i;

const episodesMeta = [];
const seasonFiles = new Map();
const characterCounts = new Map();
const rawCandidates = [];
const episodeLines = [];

for (const file of transcriptFiles) {
  const playableList = playableBySeason.get(file.season) ?? [];
  const playable = playableList[file.fileEpisode - 1];
  if (!playable) {
    throw new Error(`No episode metadata for ${file.name}`);
  }
  const first = playable.parts[0];
  const season = file.season;
  const episode = first.episode;
  const episodeEnd = playable.parts[playable.parts.length - 1].episode;
  const title =
    playable.parts.length > 1
      ? `${playable.baseTitle} (Parts 1 & 2)`
      : first.title;

  // Merge consecutive sentences from the same speaker into a single dialogue turn.
  const rows = parseCSV(fs.readFileSync(path.join(scriptsDir, file.name), 'utf8'));
  const lines = [];
  for (const row of rows) {
    const text = cleanSpoken(row.Line);
    if (!text) continue;
    const speaker = normalizeSpeaker(row.Character);
    const last = lines[lines.length - 1];
    if (last && last[0] === speaker && speaker !== 'Unknown') {
      last[1] = `${last[1]} ${text}`;
    } else {
      lines.push([speaker, text, 0]);
    }
  }

  for (const [speaker] of lines) {
    if (speaker !== 'Unknown') {
      characterCounts.set(speaker, (characterCounts.get(speaker) || 0) + 1);
    }
  }

  if (!seasonFiles.has(season)) seasonFiles.set(season, {});
  seasonFiles.get(season)[String(episode)] = lines;

  episodesMeta.push({
    season,
    episode,
    ...(episodeEnd !== episode ? { episodeEnd } : {}),
    title,
    director: uniq(playable.parts.flatMap((p) => p.directors)).join(', '),
    writers: uniq(playable.parts.flatMap((p) => p.writers)),
    airDate: first.airDate,
    imdbRating: findRating(season, first.title),
    lineCount: lines.length,
  });

  episodeLines.push({ season, episode, lines });
}

// Only recurring characters can speak the daily starting line, so the bonus round
// ("Guess who said that line") never hinges on a one-scene extra.
const MIN_TURNS_FOR_STARTING_SPEAKER = 40;

for (const { season, episode, lines } of episodeLines) {
  // Candidate starting lines: always >= 5 lines of context on both sides so the
  // player can freely reveal up to 5 previous / next lines in any combination.
  for (let i = 5; i < lines.length - 5; i++) {
    const [speaker, text] = lines[i];
    const words = text.split(/\s+/);
    if (
      speaker !== 'Unknown' &&
      (characterCounts.get(speaker) ?? 0) >= MIN_TURNS_FOR_STARTING_SPEAKER &&
      text.length >= 35 &&
      text.length <= 220 &&
      words.length >= 7 &&
      !genericFiller.test(text)
    ) {
      if (i >= 10000) {
        throw new Error(`Line index ${i} exceeds 9999 packing limit`);
      }
      rawCandidates.push({
        season,
        episode,
        lineIndex: i,
        // Pack (season, episode, lineIndex): season*1_000_000 + episode*10_000 + lineIndex
        packed: season * 1_000_000 + episode * 10_000 + i,
      });
    }
  }
}

// Deterministic mulberry32 PRNG for a reproducible daily schedule across builds
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(20090409); // Parks and Recreation premiere date: 2009-04-09!
const shuffled = [...rawCandidates];
for (let i = shuffled.length - 1; i > 0; i--) {
  const j = Math.floor(rng() * (i + 1));
  [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
}

// Spread out consecutive days so the same episode doesn't repeat in a 10-day window
// and the same season doesn't appear 3 days in a row.
for (let i = 1; i < shuffled.length; i++) {
  const recentEpisodes = new Set();
  for (let back = Math.max(0, i - 10); back < i; back++) {
    recentEpisodes.add(`${shuffled[back].season}-${shuffled[back].episode}`);
  }
  const prevTwoSameSeason =
    i >= 2 && shuffled[i - 1].season === shuffled[i - 2].season
      ? shuffled[i - 1].season
      : null;

  const conflict = (item) =>
    recentEpisodes.has(`${item.season}-${item.episode}`) ||
    (prevTwoSameSeason !== null && item.season === prevTwoSameSeason);

  if (conflict(shuffled[i])) {
    for (let swapIdx = i + 1; swapIdx < Math.min(shuffled.length, i + 60); swapIdx++) {
      if (!conflict(shuffled[swapIdx])) {
        [shuffled[i], shuffled[swapIdx]] = [shuffled[swapIdx], shuffled[i]];
        break;
      }
    }
  }
}

const srcDataDir = path.join(projectRoot, 'src', 'data');
const publicDataDir = path.join(projectRoot, 'public', 'data');
fs.mkdirSync(srcDataDir, { recursive: true });
fs.mkdirSync(publicDataDir, { recursive: true });

const characters = [...characterCounts.entries()]
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .map(([name]) => name);

fs.writeFileSync(
  path.join(srcDataDir, 'episodes.json'),
  JSON.stringify(episodesMeta, null, 2) + '\n',
);

fs.writeFileSync(
  path.join(srcDataDir, 'characters.json'),
  JSON.stringify(characters, null, 2) + '\n',
);

for (const existing of fs.readdirSync(publicDataDir)) {
  if (/^season-\d+\.json$/.test(existing)) fs.rmSync(path.join(publicDataDir, existing));
}
for (const [season, epMap] of seasonFiles.entries()) {
  fs.writeFileSync(
    path.join(publicDataDir, `season-${season}.json`),
    JSON.stringify(epMap),
  );
}

fs.writeFileSync(
  path.join(publicDataDir, 'puzzles.json'),
  JSON.stringify(shuffled.map((c) => c.packed)),
);

console.log(
  `Built ${episodesMeta.length} episodes across ${seasonFiles.size} seasons with ${characters.length} characters and ${shuffled.length} daily puzzle candidates.`,
);
