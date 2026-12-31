// Mengunci / membuka isi kejutan (foto + surat) dengan PIN.
//   node kunci.mjs kunci <PIN>   folder isi/  ->  isi.js
//   node kunci.mjs buka  <PIN>   isi.js       ->  folder isi/
// Folder isi/ berisi foto asli dan TIDAK boleh ikut diunggah (sudah ada di .gitignore).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { webcrypto as c } from 'node:crypto';

const [, , mode, pin] = process.argv;
if (!['kunci', 'buka'].includes(mode) || !/^\d{6}$/.test(pin || '')) {
  console.error('pakai: node kunci.mjs kunci|buka <PIN 6 angka>');
  process.exit(1);
}
const di = p => new URL(p, import.meta.url);
const kunci = async (salt, n) => c.subtle.deriveKey(
  { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: n },
  await c.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']),
  { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
const no = i => String(i + 1).padStart(2, '0');

if (mode === 'kunci') {
  const j = JSON.parse(readFileSync(di('isi/isi.json'), 'utf8'));
  const bagian = [];
  const foto = j.foto.map((teks, i) => {
    const b = readFileSync(di(`isi/${no(i)}.jpg`)), t = readFileSync(di(`isi/t${no(i)}.jpg`));
    bagian.push(b, t);
    return { teks, b: b.length, t: t.length };
  });
  // susunan: 4 byte panjang kepala, kepala JSON, lalu semua foto berurutan
  const kepala = Buffer.from(JSON.stringify({ ...j, foto }));
  const pjg = Buffer.alloc(4); pjg.writeUInt32LE(kepala.length);
  const polos = Buffer.concat([pjg, kepala, ...bagian]);
  const s = c.getRandomValues(new Uint8Array(16)), v = c.getRandomValues(new Uint8Array(12)), n = 600000;
  const d = await c.subtle.encrypt({ name: 'AES-GCM', iv: v }, await kunci(s, n), polos);
  const b64 = x => Buffer.from(x).toString('base64');
  writeFileSync(di('isi.js'), `window.ISI=${JSON.stringify({ n, s: b64(s), v: b64(v), d: b64(d) })};\n`);
  console.log('isi.js', Math.round(d.byteLength / 1024), 'KB,', foto.length, 'foto');
} else {
  const I = JSON.parse(readFileSync(di('isi.js'), 'utf8').replace(/^window\.ISI=/, '').replace(/;\s*$/, ''));
  const a = x => Buffer.from(x, 'base64');
  const p = Buffer.from(await c.subtle.decrypt({ name: 'AES-GCM', iv: a(I.v) }, await kunci(a(I.s), I.n), a(I.d)));
  let o = 4 + p.readUInt32LE(0);
  const j = JSON.parse(p.subarray(4, o));
  mkdirSync(di('isi/'), { recursive: true });
  j.foto = j.foto.map((f, i) => {
    writeFileSync(di(`isi/${no(i)}.jpg`), p.subarray(o, o += f.b));
    writeFileSync(di(`isi/t${no(i)}.jpg`), p.subarray(o, o += f.t));
    return f.teks;
  });
  writeFileSync(di('isi/isi.json'), JSON.stringify(j, null, 2) + '\n');
  console.log('isi/ sudah dibuka');
}
