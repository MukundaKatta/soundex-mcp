import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { soundex, metaphone } from '../src/server.js';

// Knuth TAOCP soundex test vectors:
//   "Robert" / "Rupert" -> R163
//   "Rubin" -> R150
//   "Ashcraft" -> A261  (or A226 by some variants)
//   "Tymczak" -> T522

test('soundex canonical vectors', () => {
  assert.equal(soundex('Robert'), 'R163');
  assert.equal(soundex('Rupert'), 'R163');
  assert.equal(soundex('Rubin'), 'R150');
  assert.equal(soundex('Tymczak'), 'T522');
});

test('soundex collapses same-coded consonants split by H/W', () => {
  // American Soundex: letters with the same code separated by H or W are
  // coded once. "Ashcraft" -> A261 (S and C both code to 2, split by H).
  assert.equal(soundex('Ashcraft'), 'A261');
  // Adjacent same-coded letters still collapse normally (P and F both -> 1).
  assert.equal(soundex('Pfister'), 'P236');
});

test('soundex pads to 4 chars', () => {
  assert.equal(soundex('Lee'), 'L000');
});

test('soundex handles empty / non-alpha', () => {
  assert.equal(soundex(''), '');
  assert.equal(soundex('123'), '');
});

test('metaphone basic samples', () => {
  // Original Metaphone encodes "th" as "0". "Thompson" → "0mpsn".
  const t = metaphone('Thompson');
  assert.match(t, /^0m.*sn$/);
});

test('metaphone reduces silent prefixes', () => {
  // "Knight" starts with silent K.
  const m = metaphone('Knight');
  assert.equal(m.startsWith('k'), false);
  assert.match(m, /^n/);
});

test('metaphone handles empty', () => {
  assert.equal(metaphone(''), '');
});

test('similar names share metaphone prefix', () => {
  // Approximate: smith and smyth differ in spelling but sound the same.
  const a = metaphone('Smith');
  const b = metaphone('Smyth');
  // First three chars should match.
  assert.equal(a.slice(0, 3), b.slice(0, 3));
});

test('metaphone handles SCH and SC clusters', () => {
  // "SCH" is a hard "SK"; "SC" before a front vowel drops the silent C.
  assert.equal(metaphone('School'), 'skl');
  assert.equal(metaphone('Science'), 'sns');
});

test('metaphone treats initial WH as W', () => {
  // The H in an initial "WH" is silent: "Wheel" -> "wl".
  assert.equal(metaphone('Wheel'), 'wl');
});
