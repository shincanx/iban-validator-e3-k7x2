// Bulk IBAN checksum validator: one pass over the input bytes.
// A single 256-entry table maps each byte to its value: digits 0-9,
// letters (either case) 10-35, space 36, newline 37, anything else 38.
// The first four characters (country + check digits) are accumulated as
// `head`; the rest as `body`. Moving the head to the end expands it to
// six decimal digits, so the rearranged number mod 97 is
// (body * 10^6 + head) mod 97, and 10^6 mod 97 = 27.
const { readFileSync, readdirSync, writeFileSync } = process.getBuiltinModule('node:fs');
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir).find((f) => f.endsWith('.in'));
const buf = readFileSync(inDir + '/' + name);
const tab = new Uint8Array(256).fill(38);
tab[10] = 37;
tab[32] = 36;
for (let i = 0; i < 10; i++) tab[48 + i] = i;
for (let i = 0; i < 26; i++) { tab[65 + i] = 10 + i; tab[97 + i] = 10 + i; }
let out = Buffer.allocUnsafe(Math.max(4096, buf.length >> 1));
let o = 0;
let len = 0, bad = 0, f0 = 0, f1 = 0, head = 0, body = 0;
const n = buf.length;
for (let i = 0; i < n; i++) {
  const c = tab[buf[i]];
  if (c <= 9) {
    if (len >= 4) body = (body * 10 + c) % 97;
    else if (len >= 2) head = head * 10 + c;
    else bad = 1;
    len++;
  } else if (c <= 35) {
    if (len >= 4) body = (body * 100 + c) % 97;
    else if (len === 0) { f0 = c + 55; head = c; }
    else if (len === 1) { f1 = c + 55; head = head * 100 + c; }
    else bad = 1;
    len++;
  } else if (c === 36) {
    continue;
  } else if (c === 37) {
    if (o + 11 > out.length) { const big = Buffer.allocUnsafe(out.length * 2); out.copy(big); out = big; }
    const ok = !bad && len >= 15 && len <= 34 && (body * 27 + head) % 97 === 1;
    if (f0 && f1) { out[o] = f0; out[o + 1] = f1; } else { out[o] = 88; out[o + 1] = 88; }
    out[o + 2] = 32;
    if (ok) {
      out[o + 3] = 86; out[o + 4] = 65; out[o + 5] = 76; out[o + 6] = 73; out[o + 7] = 68; out[o + 8] = 10;
      o += 9;
    } else {
      out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65; out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10;
      o += 11;
    }
    len = 0; bad = 0; f0 = 0; f1 = 0; head = 0; body = 0;
  } else {
    bad = 1;
    len++;
  }
}
if (n > 0 && buf[n - 1] !== 10) {
  if (o + 11 > out.length) { const big = Buffer.allocUnsafe(out.length * 2 + 16); out.copy(big); out = big; }
  const ok = !bad && len >= 15 && len <= 34 && (body * 27 + head) % 97 === 1;
  if (f0 && f1) { out[o] = f0; out[o + 1] = f1; } else { out[o] = 88; out[o + 1] = 88; }
  out[o + 2] = 32;
  if (ok) {
    out[o + 3] = 86; out[o + 4] = 65; out[o + 5] = 76; out[o + 6] = 73; out[o + 7] = 68; out[o + 8] = 10;
    o += 9;
  } else {
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65; out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
  }
}
writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out.subarray(0, o));
