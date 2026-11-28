/* A small syntax highlighter: one tokenizer per language family, output as
   per-line HTML so tokens never straddle lines (needed for line notes). */
import { esc } from '../core/util.js';

const KW = {
  js: 'const let var function return if else for while do switch case break continue new class extends import export from default async await try catch finally throw typeof instanceof in of null undefined true false this yield',
  cs: 'namespace public private protected internal sealed record class static readonly new return yield get set var string int bool void using if else foreach in true false null this async await',
  sql: 'create table primary key references not null check in bigint uuid smallint text generated always as identity select from where insert update delete into values default',
  css: 'important inherit initial none auto'
};
const sets = Object.fromEntries(Object.entries(KW).map(([k, v]) => [k, new Set(v.split(' '))]));

const RULES = {
  js: /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d[\d_]*(?:\.\d+)?\b)|(\/(?![*/])(?:\\.|\[[^\]\n]*\]|[^/\\\n])+\/[gimsuy]*(?=\s*[;,)\n.]))|([A-Za-z_$][\w$]*)|([{}()[\];,.<>=+\-*/%!&|^~?:@#]+)/g,
  sql: /(--[^\n]*)|('(?:[^'\n])*')|(\b\d+\b)|((?!))|([A-Za-z_][\w]*)|([(),;*=<>.-]+)/g,
  css: /(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(#[0-9a-fA-F]{3,8}\b|-?\b\d+(?:\.\d+)?(?:px|rem|em|ms|s|%|vw|vh|svh|deg|fr)?\b)|((?!))|(--[\w-]+|@?[A-Za-z_-][\w-]*)|([{}()[\];,.:>+~*=!/]+)/g
};

function tokenizeCode(src, lang) {
  const fam = lang === 'jsx' || lang === 'ts' || lang === 'mjs' ? 'js' : lang === 'cs' ? 'cs' : lang;
  const re = RULES[fam === 'cs' ? 'js' : fam] || RULES.js;
  const kw = sets[fam] || sets.js;
  const out = []; let last = 0, m;
  re.lastIndex = 0;
  while ((m = re.exec(src))) {
    if (m.index > last) out.push(['', src.slice(last, m.index)]);
    const [tok, com, str, num, rx, word, punc] = m;
    let cls = '';
    if (com) cls = 't-com';
    else if (str) cls = 't-str';
    else if (num) cls = 't-num';
    else if (rx) cls = 't-str';
    else if (word) {
      const prev = src[m.index - 1], next = src.slice(re.lastIndex).match(/^\s*(.)/)?.[1];
      const lw = fam === 'sql' ? word.toLowerCase() : word;
      if (kw.has(lw)) cls = 't-kw';
      else if (fam === 'css') cls = next === ':' ? 't-prop' : word.startsWith('--') ? 't-prop' : '';
      else if (prev === '<' || (prev === '/' && src[m.index - 2] === '<')) cls = 't-tag';
      else if (next === '(') cls = 't-fn';
      else if (/^[A-Z]/.test(word)) cls = 't-type';
      else if (prev === '.') cls = 't-prop';
      else if (next === ':' && fam !== 'sql') cls = 't-prop';
    } else if (punc) cls = 't-punc';
    out.push([cls, tok]);
    last = re.lastIndex;
    if (!tok.length) re.lastIndex++;
  }
  if (last < src.length) out.push(['', src.slice(last)]);
  return out;
}

function tokenizeLines(src, lang) {
  // line-oriented languages
  const lines = src.split('\n');
  if (lang === 'md') {
    let fence = false;
    return lines.map(l => {
      if (/^```/.test(l)) { fence = !fence; return [['t-com', l]]; }
      if (fence || /^ {4}/.test(l)) return [['t-str', l]];
      if (/^#{1,6}\s/.test(l)) return [['t-h', l]];
      const parts = []; let rest = l;
      const b = rest.match(/^(\s*[-*]\s|\s*\d+\.\s)/); if (b) { parts.push(['t-punc', b[0]]); rest = rest.slice(b[0].length); }
      rest.split(/(`[^`]+`)/).forEach(p => p && parts.push([p.startsWith('`') ? 't-fn' : '', p]));
      return parts;
    });
  }
  if (lang === 'yaml') {
    return lines.map(l => {
      const parts = []; const [code, ...c] = l.split(/(?=\s#)|^(?=#)/);
      const k = code.match(/^(\s*-?\s*)([\w./ ()-]+?)(:)(.*)$/);
      if (k) parts.push(['t-punc', k[1]], ['t-prop', k[2]], ['t-punc', k[3]], ['t-str', k[4]]);
      else { const d = code.match(/^(\s*-\s)(.*)$/); d ? parts.push(['t-punc', d[1]], ['t-str', d[2]]) : parts.push(['', code]); }
      if (c.length) parts.push(['t-com', c.join('')]);
      return parts;
    });
  }
  if (lang === 'json') {
    return lines.map(l => {
      const parts = []; const re = /("(?:\\.|[^"\\])*")(\s*:)?|(-?\b\d+(?:\.\d+)?\b)|(\btrue\b|\bfalse\b|\bnull\b)|([{}[\],:])/g; let last = 0, m;
      while ((m = re.exec(l))) {
        if (m.index > last) parts.push(['', l.slice(last, m.index)]);
        if (m[1]) { parts.push([m[2] ? 't-prop' : 't-str', m[1]]); if (m[2]) parts.push(['t-punc', m[2]]); }
        else if (m[3]) parts.push(['t-num', m[3]]);
        else if (m[4]) parts.push(['t-kw', m[4]]);
        else parts.push(['t-punc', m[5]]);
        last = re.lastIndex;
      }
      if (last < l.length) parts.push(['', l.slice(last)]);
      return parts;
    });
  }
  // code languages: tokenize whole text, then split tokens into lines
  const toks = tokenizeCode(src, lang), out = [[]];
  for (const [cls, text] of toks) {
    const segs = text.split('\n');
    segs.forEach((seg, i) => { if (i > 0) out.push([]); if (seg) out[out.length - 1].push([cls, seg]); });
  }
  return out;
}

export function highlight(src, lang) {
  return tokenizeLines(src.replace(/\n$/, ''), lang).map(parts =>
    parts.map(([c, t]) => (c ? `<span class="${c}">${esc(t)}</span>` : esc(t))).join('')
  );
}
