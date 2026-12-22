// Fastest phone normalizer: one pass over the input bytes, no strings per line.
// Table: calling code -> (national-length mask << 1) | trunk0 flag.
// Length L is allowed iff mask has bit L. Italy (39) keeps a leading 0.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const two = new Int16Array(100);
const three = new Int16Array(1000);
// code:trunk:lengths  (lengths as digits, e.g. 8910 = 8, 9, 10; 8:10 = 8 and 10)
const spec =
  '20:1:8910 27:1:9 30:0:10 31:1:9 32:1:89 33:1:9 34:0:9 39:0:67891011 ' +
  '40:1:9 41:1:9 44:1:910 45:0:8 46:1:789 47:0:8 48:0:9 49:1:67891011 ' +
  '51:1:89 52:0:10 55:1:1011 56:0:9 60:1:8910 61:1:9 64:1:8910 65:0:8 ' +
  '66:1:89 81:1:910 82:1:8910 84:1:910 86:1:1011 90:1:10 91:1:10 ' +
  '92:1:910 94:1:9 212:1:9 234:1:8:10 254:1:9 351:0:9 353:1:789 ' +
  '380:1:9 420:0:9 852:0:8 886:1:89 966:1:9 971:1:89 972:1:89';
for (const part of spec.split(' ')) {
  const seg = part.split(':');
  const code = +seg[0];
  let mask = 0;
  for (let i = 2; i < seg.length; i++) {
    const s = seg[i];
    // lengths are written concatenated; 10 and 11 are two digits, rest one
    for (let j = 0; j < s.length; j++) {
      if (s[j] === '1' && j + 1 < s.length) { mask |= 1 << +s.slice(j, j + 2); j++; }
      else mask |= 1 << +s[j];
    }
  }
  const v = (mask << 1) | +seg[1];
  if (code < 100) two[code] = v; else three[code] = v;
}

// Character classes: 1-10 digit (value+1), 11 noise, 12 plus, 13 letter/#, 0 bad.
const cls = new Uint8Array(128);
for (let c = 48; c <= 57; c++) cls[c] = c - 47;
for (const c of [32, 9, 45, 46, 47, 40, 41]) cls[c] = 11;
cls[43] = 12;
for (let c = 65; c <= 90; c++) cls[c] = cls[c + 32] = 13;
cls[35] = 13;

const name = readdirSync('/input')[0];
const buf = readFileSync('/input/' + name);
let out = Buffer.allocUnsafe(buf.length * 2 + 1024);
let op = 0;
const digits = new Uint8Array(80);
const INVALID = [73, 78, 86, 65, 76, 73, 68, 10];

function emitInvalid() {
  for (let i = 0; i < 8; i++) out[op++] = INVALID[i];
}

// Validate an extension tail buf[s..e): marker, blanks, 1-6 digits, blanks.
function tailOk(s, e) {
  let i = s;
  const c = buf[i] | 32;
  if (buf[i] === 35) { // '#'
    i++;
  } else if (c === 120) { // x
    i++;
  } else if (c === 101) { // ext / ext. / extension
    if (i + 2 >= e || (buf[i + 1] | 32) !== 120 || (buf[i + 2] | 32) !== 116) return false;
    i += 3;
    if (i < e && buf[i] === 46) i++; // ext.
    else if (i + 6 <= e &&
      (buf[i] | 32) === 101 && (buf[i + 1] | 32) === 110 &&
      (buf[i + 2] | 32) === 115 && (buf[i + 3] | 32) === 105 &&
      (buf[i + 4] | 32) === 111 && (buf[i + 5] | 32) === 110) i += 6; // extension
  } else return false;
  while (i < e && (buf[i] === 32 || buf[i] === 9)) i++;
  let nd = 0;
  while (i < e && buf[i] >= 48 && buf[i] <= 57) { i++; nd++; }
  if (nd < 1 || nd > 6) return false;
  while (i < e && (buf[i] === 32 || buf[i] === 9)) i++;
  return i === e;
}

let start = 0;
for (let li = 0; li <= buf.length; li++) {
  if (li < buf.length && buf[li] !== 10) continue;
  if (li === buf.length && start === buf.length) break;
  let e = li;
  if (e > start && buf[e - 1] === 13) e--; // CR of CRLF
  if (op + 24 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2 + 1024);
    out.copy(bigger, 0, 0, op);
    out = bigger;
  }
  // Scan the number part, collecting digits, until a letter or '#'.
  let n = 0, plus = 0, bad = 0, i = start;
  for (; i < e; i++) {
    const k = cls[buf[i]];
    if (k >= 1 && k <= 10) { if (n < 80) digits[n] = k - 1; n++; }
    else if (k === 11) {}
    else if (k === 12) { if (plus || n) bad = 1; plus = 1; }
    else if (k === 13) break;
    else bad = 1;
  }
  if (i < e && !tailOk(i, e)) bad = 1;
  if (bad || n === 0 || n > 20) { emitInvalid(); start = li + 1; continue; }

  let s = 0; // index of first calling-code digit
  if (!plus) {
    if (digits[0] === 0 && digits[1] === 0) s = 2;
    else if (digits[0] === 0 && digits[1] === 1 && digits[2] === 1) s = 3;
    else if (digits[0] === 0) { emitInvalid(); start = li + 1; continue; }
    else if (n === 10 && digits[0] >= 2) {
      out[op++] = 43; out[op++] = 49;
      for (let k = 0; k < 10; k++) out[op++] = 48 + digits[k];
      out[op++] = 10;
      start = li + 1; continue;
    }
  }
  const m = n - s;
  let codeLen = 0, info = 0, code = 0;
  if (m >= 1 && digits[s] === 1) { codeLen = 1; code = 1; info = (1 << 10) << 1; }
  else if (m >= 2 && two[digits[s] * 10 + digits[s + 1]]) {
    codeLen = 2; code = digits[s] * 10 + digits[s + 1]; info = two[code];
  } else if (m >= 3) {
    code = digits[s] * 100 + digits[s + 1] * 10 + digits[s + 2];
    info = three[code];
    if (info) codeLen = 3;
  }
  if (!codeLen) { emitInvalid(); start = li + 1; continue; }
  let ns = s + codeLen;
  if ((info & 1) && ns < n && digits[ns] === 0) ns++; // drop one trunk 0
  const natLen = n - ns;
  const mask = info >> 1;
  if (natLen < 6 || natLen > 11 || !(mask & (1 << natLen)) ||
      (code !== 39 && digits[ns] === 0) ||
      (code === 1 && digits[ns] < 2)) {
    emitInvalid(); start = li + 1; continue;
  }
  out[op++] = 43; // +
  for (let k = s; k < s + codeLen; k++) out[op++] = 48 + digits[k];
  for (let k = ns; k < n; k++) out[op++] = 48 + digits[k];
  out[op++] = 10;
  start = li + 1;
}

writeFileSync('/output/' + name.slice(0, -2) + 'out', out.subarray(0, op));
