#!/usr/bin/env node
/**
 * soundex MCP server. Two tools: `soundex`, `metaphone`.
 *
 * Phonetic encoding algorithms. Soundex (Russell, 1918) produces a 4-char
 * code; Metaphone is a more modern, variable-length encoding. Both are
 * used for "sounds like" matching of English names. No deps.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

const VERSION = '0.1.0';

const SOUNDEX_MAP: Record<string, string> = {
  b: '1', f: '1', p: '1', v: '1',
  c: '2', g: '2', j: '2', k: '2', q: '2', s: '2', x: '2', z: '2',
  d: '3', t: '3',
  l: '4',
  m: '5', n: '5',
  r: '6',
};

/** Russell Soundex. Returns a 4-char code, padded with zeros. */
export function soundex(input: string): string {
  if (!input) return '';
  const word = input.toLowerCase().replace(/[^a-z]/g, '');
  if (!word) return '';
  let code = word[0].toUpperCase();
  let prev = SOUNDEX_MAP[word[0]] ?? '';
  for (let i = 1; i < word.length && code.length < 4; i++) {
    const ch = word[i];
    const c = SOUNDEX_MAP[ch];
    if (c) {
      if (c !== prev) code += c;
      prev = c;
    } else if (ch !== 'h' && ch !== 'w') {
      // Vowels (and Y) reset the previous code so a repeated digit after a
      // vowel is coded twice. H and W are transparent separators: they do
      // NOT reset, so two same-coded consonants split by H/W collapse to one
      // (e.g. Ashcraft -> A261, not A226).
      prev = '';
    }
  }
  return (code + '000').slice(0, 4);
}

/**
 * Implementation of "Metaphone" (Lawrence Philips, 1990). Rules adapted from
 * the canonical pseudocode. Returns lowercase code.
 */
export function metaphone(input: string): string {
  const w = input.toUpperCase().replace(/[^A-Z]/g, '');
  if (!w) return '';
  // Skip silent initial letters.
  let i = 0;
  if (w.length >= 2) {
    const head = w.slice(0, 2);
    if (['AE', 'GN', 'KN', 'PN', 'WR'].includes(head)) i = 1;
    // Initial "WH" behaves like "W": the H is silent (e.g. "Wheel" -> "wl").
    else if (head === 'WH') return metaphoneInner('W' + w.slice(2));
  }
  if (w[0] === 'X') {
    return 's' + metaphoneInner(w.slice(1));
  }
  return metaphoneInner(w.slice(i));
}

function isVowel(c: string): boolean { return 'AEIOU'.includes(c); }

function metaphoneInner(w: string): string {
  let out = '';
  const n = w.length;
  let i = 0;
  while (i < n) {
    const c = w[i];
    const next = i + 1 < n ? w[i + 1] : '';
    const prev = i > 0 ? w[i - 1] : '';
    // Skip duplicates (except C).
    if (c !== 'C' && c === w[i - 1]) {
      i++;
      continue;
    }
    switch (c) {
      case 'A': case 'E': case 'I': case 'O': case 'U':
        if (i === 0) out += c.toLowerCase();
        i++;
        break;
      case 'B':
        if (i === n - 1 && prev === 'M') {} else out += 'b';
        i++;
        break;
      case 'C':
        if (prev === 'S' && 'IEY'.includes(next)) {
          // "SCI/SCE/SCY": the C is silent, the preceding S already encodes it.
          i++;
        } else if (next === 'H') {
          // "SCH" is a hard "SK"; otherwise "CH" -> "X".
          out += prev === 'S' ? 'k' : 'x';
          i += 2;
        } else if (next === 'I' && w[i + 2] === 'A') {
          out += 'x';
          i += 3;
        } else if ('IEY'.includes(next)) {
          out += 's';
          i++;
        } else {
          out += 'k';
          i++;
        }
        break;
      case 'D':
        if (next === 'G' && 'IEY'.includes(w[i + 2] ?? '')) {
          out += 'j';
          i += 3;
        } else {
          out += 't';
          i++;
        }
        break;
      case 'F': out += 'f'; i++; break;
      case 'G':
        if (next === 'H') {
          if (i + 2 < n && !isVowel(w[i + 2])) {
            i += 2;
          } else {
            out += 'f';
            i += 2;
          }
        } else if (next === 'N') {
          // silent g in -GN-
          i++;
        } else if ('IEY'.includes(next)) {
          out += 'j';
          i++;
        } else {
          out += 'k';
          i++;
        }
        break;
      case 'H':
        if (isVowel(next) && !isVowel(prev)) out += 'h';
        i++;
        break;
      case 'J': out += 'j'; i++; break;
      case 'K':
        if (prev !== 'C') out += 'k';
        i++;
        break;
      case 'L': out += 'l'; i++; break;
      case 'M': out += 'm'; i++; break;
      case 'N': out += 'n'; i++; break;
      case 'P':
        if (next === 'H') {
          out += 'f';
          i += 2;
        } else {
          out += 'p';
          i++;
        }
        break;
      case 'Q': out += 'k'; i++; break;
      case 'R': out += 'r'; i++; break;
      case 'S':
        if (next === 'H') {
          out += 'x';
          i += 2;
        } else if (next === 'I' && 'OA'.includes(w[i + 2] ?? '')) {
          out += 'x';
          i++;
        } else {
          out += 's';
          i++;
        }
        break;
      case 'T':
        if (next === 'H') {
          out += '0';
          i += 2;
        } else if (next === 'I' && 'OA'.includes(w[i + 2] ?? '')) {
          out += 'x';
          i++;
        } else {
          out += 't';
          i++;
        }
        break;
      case 'V': out += 'f'; i++; break;
      case 'W': case 'Y':
        if (isVowel(next)) out += c.toLowerCase();
        i++;
        break;
      case 'X':
        out += 'ks';
        i++;
        break;
      case 'Z': out += 's'; i++; break;
      default: i++;
    }
  }
  return out;
}

const server = new Server({ name: 'soundex', version: VERSION }, { capabilities: { tools: {} } });

const TOOLS = [
  {
    name: 'soundex',
    description: 'Russell Soundex phonetic code (4 chars, padded).',
    inputSchema: {
      type: 'object',
      properties: { input: { type: 'string' } },
      required: ['input'],
    },
  },
  {
    name: 'metaphone',
    description: 'Original Metaphone (Lawrence Philips, 1990).',
    inputSchema: {
      type: 'object',
      properties: { input: { type: 'string' } },
      required: ['input'],
    },
  },
] as const;

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;
  try {
    const a = args as unknown as { input: string };
    if (name === 'soundex') return jsonResult({ code: soundex(a.input) });
    if (name === 'metaphone') return jsonResult({ code: metaphone(a.input) });
    return errorResult('unknown tool: ' + name);
  } catch (err) {
    return errorResult('soundex failed: ' + (err as Error).message);
  }
});

function jsonResult(value: unknown) {
  return { content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] };
}
function errorResult(message: string) {
  return { isError: true, content: [{ type: 'text', text: message }] };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write(`soundex MCP server v${VERSION} ready on stdio\n`);
}
