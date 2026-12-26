const baca = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const tulis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const tglID = d => d.split('-').reverse().join('/');
$('clr').addEventListener('click', () => { $('wa').value = ''; });
// --- WhatsApp
function teksNota() {
  const b = $('bayar').value === '' ? null : num($('bayar').value);
  return [$('shop').value, $('date').value && tglID($('date').value), '',
    ...st.items.filter(x => x.n || num(x.q) * num(x.p)).map(x => `${x.n || '-'}\n${x.q} ${x.u} x ${rp(num(x.p))} = ${rp(num(x.q) * num(x.p))}`),
    '', ...(tagihan() === total() ? [] : [`Subtotal: Rp ${rp(total())}`, `Pembulatan: ${tanda(tagihan() - total())}`]),
    `TOTAL: Rp ${rp(tagihan())}`,
    ...(b === null ? [] : b < tagihan() ? [`DP: Rp ${rp(b)}`, `Sisa: Rp ${rp(tagihan() - b)}`] : [`Bayar: Rp ${rp(b)}`, `Kembali: Rp ${rp(b - tagihan())}`]),
    'Terima kasih'].join('\n');
}
function linkWA() {
  const n = $('wa').value.replace(/\D/g, '').replace(/^0/, '62').replace(/^8/, '628');
  return `https://wa.me/${n}?text=${encodeURIComponent(teksNota())}`;
}
async function kirimNota() {
  if (!(total() > 0)) return say('Nota masih kosong.');
  const pilih = $('fmt').value;
  let file;
  try {
    // SVG tidak bisa ditampilkan WhatsApp, jadi dikirim sebagai PNG
    if (pilih === 'svg') $('fmt').value = 'png';
    const out = await makeFile();
    const tipe = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', pdf: 'application/pdf' }[out.ext];
    file = new File([out.data], `nota-${Date.now()}.${out.ext}`, { type: tipe });
  } catch (e) { return say('Gagal membuat file nota. Coba format JPG.'); }
  finally { $('fmt').value = pilih; }
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; }
    catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  // Perangkat tidak mendukung berbagi file: unduh, lalu lampirkan sendiri di chat
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  const n = linkWA().split('?')[0];
  if (!window.open(n, '_blank')) location.href = n;
  say('File nota diunduh. Lampirkan di chat WhatsApp yang terbuka.');
}
$('kirim').onclick = kirimNota;

// --- ubah harga (salin dulu agar harga yang berbagi tabel tidak ikut berubah)
const semuaHarga = () => Object.entries(data).flatMap(([k, l]) => l.map(x => [k + '|' + x[0], x]));
const ubahan = baca('gm-harga', {});
// harga tersimpan dengan nama lama dipindah ke nama baru
for (const key of Object.keys(ubahan)) ubahan[key.replace('Warna medium', 'Warna sedang').replace('Full warna', 'Warna penuh')] = ubahan[key];
semuaHarga().forEach(([key, x]) => {
  x[2] = JSON.parse(JSON.stringify(x[2]));
  if (ubahan[key]) { x[1] = ubahan[key][0]; x[2] = ubahan[key][1]; }
});
function formHarga() {
  const kotak = (i, j, label, v) => `<label>${label}<input type="number" min="1" data-i="${i}" data-j="${j}" value="${v}"></label>`;
  $('formHarga').innerHTML = semuaHarga().map(([key, x], i) => `<p><b>${key.replace('|', ' ')}</b></p><div class="g2">${kotak(i, '', 'Eceran', x[1])}${Array.isArray(x[2]) ? x[2].map(([m, h], j) => kotak(i, j, m + '+ lbr', h)).join('') : Object.entries(x[2]).map(([m, h]) => kotak(i, m, 'Paket isi ' + m, h)).join('')}</div>`).join('');
}
$('simpanHarga').onclick = () => {
  const input = [...$('formHarga').querySelectorAll('input')];
  if (input.some(e => !(+e.value > 0))) return alert('Semua harga harus diisi angka lebih dari 0.');
  const semua = semuaHarga();
  input.forEach(e => {
    const x = semua[e.dataset.i][1], j = e.dataset.j, v = Math.round(+e.value);
    if (j === '') x[1] = v; else if (Array.isArray(x[2])) x[2][j][1] = v; else x[2][j] = v;
  });
  const ok = tulis('gm-harga', Object.fromEntries(semua.map(([key, x]) => [key, [x[1], x[2]]])));
  gambarDaftar(); hitung(); alert(ok ? 'Harga tersimpan.' : 'Harga gagal disimpan.');
};
$('resetHarga').onclick = () => { if (confirm('Kembalikan semua harga ke awal?')) { localStorage.removeItem('gm-harga'); location.reload(); } };
formHarga(); gambarDaftar(); hitung();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
