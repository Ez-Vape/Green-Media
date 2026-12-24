const baca = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const tulis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const aman = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const rekap = () => baca('gm-rekap', []);
const tglID = d => d.split('-').reverse().join('/');
function nomorBaru() {
  const awal = 'GM-' + ($('date').value || hariIni()).slice(2).replace(/-/g, '') + '-';
  const akhir = Math.max(0, ...rekap().filter(t => t.no.startsWith(awal)).map(t => +t.no.slice(awal.length) || 0));
  return awal + String(akhir + 1).padStart(3, '0');
}
// --- draf nota & nomor otomatis
const draf = baca('gm-draf', null);
const lama = draf && rekap().some(t => t.no === draf.no) && draf.date !== hariIni();
if (lama) { st.items = []; }
if (draf && !lama && st.items.length) { $('no').value = draf.no; $('date').value = draf.date; $('bayar').value = draf.bayar; }
else $('no').value = nomorBaru();
const simpanDraf = () => tulis('gm-draf', { no: $('no').value, date: $('date').value, bayar: $('bayar').value });
document.addEventListener('input', simpanDraf);
document.addEventListener('click', simpanDraf);
$('clr').addEventListener('click', () => { $('wa').value = ''; $('no').value = nomorBaru(); refresh(); });
$('date').addEventListener('change', () => {
  if (/^GM-\d{6}-\d+$/.test($('no').value) && !rekap().some(t => t.no === $('no').value)) { $('no').value = nomorBaru(); refresh(); }
});
draw(); simpanDraf();

// --- simpan & rekap
$('simpan').onclick = () => {
  if (!(total() > 0)) return say('Nota masih kosong.');
  const no = $('no').value.trim() || nomorBaru(), semua = rekap(), i = semua.findIndex(t => t.no === no);
  if (i >= 0 && !confirm(`Nota ${no} sudah tersimpan. Timpa dengan isi sekarang?`)) return;
  const bayar = $('bayar').value === '' ? total() : num($('bayar').value);
  const t = { no, date: $('date').value || hariIni(), total: total(), bayar: Math.min(bayar, total()), items: st.items.map(x => ({ ...x })) };
  if (i >= 0) semua[i] = t; else semua.push(t);
  $('no').value = no; refresh();
  say(tulis('gm-rekap', semua) ? `Nota ${no} tersimpan.` : 'Gagal menyimpan: penyimpanan browser penuh atau diblokir.');
  gambarRekap();
};
function gambarRekap() {
  const list = rekap().filter(t => t.date === $('tglRekap').value);
  const omzet = list.reduce((s, t) => s + t.total, 0), masuk = list.reduce((s, t) => s + t.bayar, 0);
  const laku = {};
  list.forEach(t => t.items.forEach(x => {
    const n = (x.n || '-').replace(/ \(\d+ lbr\)$/, '');
    laku[n] = (laku[n] || 0) + num(x.q) * num(x.p);
  }));
  $('ringkas').innerHTML = `<p>${list.length} nota. Omzet <b>Rp ${rp(omzet)}</b>, diterima Rp ${rp(masuk)}, belum dibayar Rp ${rp(omzet - masuk)}.</p>`
    + '<table>' + Object.entries(laku).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, v]) => `<tr><td>${aman(n)}</td><td>Rp ${rp(v)}</td></tr>`).join('') + '</table>'
    + '<table>' + list.map(t => `<tr><td>${aman(t.no)}${t.bayar < t.total ? ' (sisa ' + rp(t.total - t.bayar) + ')' : ''}</td><td>Rp ${rp(t.total)}</td><td><button data-buka="${aman(t.no)}">Buka</button> <button data-hapus="${aman(t.no)}">Hapus</button></td></tr>`).join('') + '</table>';
}
$('ringkas').onclick = e => {
  const { buka, hapus } = e.target.dataset;
  if (hapus && confirm(`Hapus nota ${hapus}?`)) { tulis('gm-rekap', rekap().filter(t => t.no !== hapus)); gambarRekap(); }
  const t = buka && rekap().find(t => t.no === buka);
  if (t) { st.items = t.items.map(x => ({ ...x })); $('no').value = t.no; $('date').value = t.date; $('bayar').value = t.bayar; draw(); say(`Nota ${t.no} dibuka.`); }
};
$('tglRekap').value = hariIni(); $('tglRekap').onchange = gambarRekap; gambarRekap();
function isiCSV() {
  const sel = v => { let s = String(v); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const baris = [['No', 'Tanggal', 'Barang', 'Jumlah', 'Satuan', 'Harga', 'Subtotal', 'Total nota', 'Dibayar', 'Sisa']];
  rekap().forEach(t => t.items.forEach((x, i) => baris.push([t.no, tglID(t.date), x.n, num(x.q), x.u, num(x.p), num(x.q) * num(x.p), ...(i ? ['', '', ''] : [t.total, t.bayar, t.total - t.bayar])])));
  return '\ufeff' + baris.map(b => b.map(sel).join(';')).join('\r\n');
}
$('csv').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([isiCSV()], { type: 'text/csv' }));
  a.download = `rekap-green-media-${hariIni()}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

// --- cetak struk
$('cetak').onclick = () => {
  if (!(total() > 0)) return say('Nota masih kosong.');
  const kertas = +$('lebar').value, isi = kertas === 58 ? 48 : 72;
  $('areaCetak').innerHTML = build();
  $('gayaCetak').textContent = `@page{size:${kertas}mm ${Math.ceil(lastH * isi / W) + 6}mm;margin:0}@media print{#areaCetak svg{width:${isi}mm;height:auto}}`;
  window.print();
};
// --- WhatsApp
function teksNota() {
  const b = $('bayar').value === '' ? null : num($('bayar').value);
  return [$('shop').value, `No. ${$('no').value}`, $('date').value && tglID($('date').value), '',
    ...st.items.filter(x => x.n || num(x.q) * num(x.p)).map(x => `${x.n || '-'}\n${x.q} ${x.u} x ${rp(num(x.p))} = ${rp(num(x.q) * num(x.p))}`),
    '', `TOTAL: Rp ${rp(total())}`,
    ...(b === null ? [] : b < total() ? [`DP: Rp ${rp(b)}`, `Sisa: Rp ${rp(total() - b)}`] : [`Bayar: Rp ${rp(b)}`, `Kembali: Rp ${rp(b - total())}`]),
    'Terima kasih'].join('\n');
}
function linkWA() {
  const n = $('wa').value.replace(/\D/g, '').replace(/^0/, '62').replace(/^8/, '628');
  return `https://wa.me/${n}?text=${encodeURIComponent(teksNota())}`;
}
$('kirim').onclick = () => total() > 0 ? window.open(linkWA(), '_blank') : say('Nota masih kosong.');

// --- ubah harga (salin dulu agar harga yang berbagi tabel tidak ikut berubah)
const semuaHarga = () => Object.entries(data).flatMap(([k, l]) => l.map(x => [k + '|' + x[0], x]));
const ubahan = baca('gm-harga', {});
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
