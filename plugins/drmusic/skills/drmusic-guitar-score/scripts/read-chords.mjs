#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { KEYS, normalizeKey, resolveGuitarChord, shiftedChartKey } from './guitar-chords.mjs';

const usage = '用法：node scripts/read-chords.mjs [--prepare] 吉他譜.json';
const pitch = key => KEYS.indexOf(normalizeKey(key));

// Only consider unambiguous letter chords in the initial key. A slash bass
// does not establish the tonic. Never invent a key from degree symbols.
function openingHarmony(score) {
  const harmony = [];
  for (const part of score.sections) {
    for (const line of part.lines) {
      for (const {symbol, keyChange} of line.chords) {
        if (keyChange !== undefined) return harmony;
        const match = /^([A-G][#b♯♭]?)(m(?:7|9)?|maj7|M7|add9|7|sus[24]|)(?:\/[A-G][#b♯♭]?)?$/u.exec(symbol.trim());
        if (!match) { harmony.push(null); continue; }
        const [,root,suffix] = match;
        harmony.push({root, pitch:pitch(root), minor:/^m(?!aj)/.test(suffix), suffix});
      }
    }
  }
  return harmony;
}

function estimateChartKey(score, minor) {
  const harmony = openingHarmony(score);
  const candidates = [];
  for (let tonic = 0; tonic < 12; tonic++) {
    const at = (c, interval, isMinor = false) =>
      c?.pitch === (tonic + interval) % 12 && c.minor === isMinor && !c.suffix.startsWith('sus');
    const has = (interval, isMinor) => harmony.some(c => at(c,interval,isMinor));
    const home = c => at(c,0,minor) && c.suffix !== '7';
    const arrivals = harmony.filter(home);
    if (arrivals.length < 3 || !has(7)) continue;
    const resolutions = interval => harmony.filter((c, i) =>
      at(c,interval) && home(harmony[i+1])).length;
    // Require corroborating harmony, not just the first chord or a passing V-I.
    const framed = home(harmony[0]) && home(harmony.at(-1));
    const majorLoop = home(harmony[0]) && harmony.filter((c, i) => home(c) &&
      at(harmony[i+1],7) && at(harmony[i+2],9,true) && at(harmony[i+3],5)).length >= 2;
    const supported = minor
      ? has(5,true) && (has(8) || has(10)) && resolutions(7) >= (framed ? 1 : 2)
      : has(5) && (has(2,true) || has(9,true)) &&
        (resolutions(7) >= 2 || (framed && resolutions(5) >= 2) || majorLoop);
    if (supported) candidates.push(arrivals[0].root + (minor ? 'm' : ''));
  }
  return candidates.length === 1 ? candidates[0] : undefined;
}

function hasSpecialSetup(score) {
  const special = /\b(?:drop\s*[a-g]|open\s*[a-g]|(?:half|whole)[- ]?step down|dadgad)\b|特殊調弦|非標準調[弦音]|[升降]弦|整把降|全弦[升降]|[升降](?:半|一|全)音調弦|局部夾|部分夾|移調夾|變調夾|capo/iu;
  const contains = text => special.test(text);
  return score.annotations?.some(contains) || score.sections.some(part =>
    part.annotations?.some(contains) || part.lines.some(row =>
      (row.type === 'annotation' && contains(row.text)) || row.annotations?.some(note => contains(note.text))));
}

// For a new standard-tuning draft only. Never write back to the input file.
function prepare(score) {
  if (Object.hasOwn(score,'capo')) return score;
  if (hasSpecialSetup(score)) {
    console.error('請先核對原譜調弦或夾位註記，暫不推算 Capo。');
    return score;
  }
  const original = shiftedChartKey(score.originalKey,0);
  if (!original) {
    console.error('缺少可核實的單一原調，未自動填入 Capo。');
    return score;
  }
  const minor = original.endsWith('m');
  const chartKey = score.chartKey ?? estimateChartKey(score,minor);
  const chart = shiftedChartKey(chartKey,0);
  if (!chart || chart.endsWith('m') !== minor) {
    console.error('譜面調不明確或大小調不一致，未自動填入 Capo。');
    return score;
  }
  const capo = (pitch(original) - pitch(chart) + 12) % 12;
  console.error(`依${score.chartKey ? '' : '和弦推定的'}譜面調 ${chartKey} 彈回原調 ${score.originalKey}，${capo ? 'Capo 第 ' + capo + ' 格' : '不夾 Capo'}。`);
  return {...score,chartKey,capo};
}

async function main() {
  const args = process.argv.slice(2);
  const preparing = args[0] === '--prepare';
  if (preparing) args.shift();
  if (args.length !== 1) throw new Error(usage);
  const score = JSON.parse((await readFile(args[0], 'utf8')).replace(/^\uFEFF/, ''));
  if (score.kind !== 'guitar' || !Array.isArray(score.sections)) throw new Error('請提供含 sections 的 DrMusic 吉他譜。');
  if (preparing) {
    const ready = prepare(score);
    console.log(JSON.stringify(ready,null,2));
    return;
  }
  let key = shiftedChartKey(score.chartKey ?? (score.capo ? undefined : score.originalKey), 0);
  const readings = [];
  for (const [section, part] of score.sections.entries()) {
    for (const [line, row] of part.lines.entries()) {
      for (const entry of row.chords) {
        if (entry.keyChange !== undefined) key = shiftedChartKey(entry.keyChange, 0);
        const { chord, degree } = resolveGuitarChord(entry.symbol, key);
        readings.push({ section: section + 1, line: line + 1, at: entry.at,
          symbol: entry.symbol, chartKey: key ?? null, chord, degree });
      }
    }
  }
  console.log(JSON.stringify(readings, null, 2));
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
