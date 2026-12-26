// Hitung harga print dari file PDF/gambar. File hanya dibaca di perangkat ini.
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
const LEVEL = ['Hitam putih', 'Warna ringan', 'Warna sedang', 'Warna penuh'];
// batas luas berwarna: <0,5% HP, sampai 20% ringan, sampai 50% sedang, di atasnya penuh
const level = f => f < 0.005 ? 0 : f <= 0.2 ? 1 : f <= 0.5 ? 2 : 3;
function porsiWarna(px) {
  let n = 0;
  for (let i = 0; i < px.length; i += 4)
    if (Math.max(px[i], px[i+1], px[i+2]) - Math.min(px[i], px[i+1], px[i+2]) > 40) n++;
  return n / (px.length / 4);
}
function kanvas(w, h) {
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  return [c, g];
}
const nilai = (c, g) => level(porsiWarna(g.getImageData(0, 0, c.width, c.height).data));
let bacaFile = async (f, kabar) => {
  if (f.type.startsWith('image/')) {
    const img = await createImageBitmap(f), [c, g] = kanvas(240, 240 * img.height / img.width);
    g.drawImage(img, 0, 0, c.width, c.height);
    return [nilai(c, g)];
  }
  const lib = await import(PDFJS + 'pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
  const pdf = await lib.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false }).promise;
  if (pdf.numPages > 500) throw new Error('lebih dari 500 halaman');
  const hasil = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    kabar(`${f.name}: halaman ${i} dari ${pdf.numPages}`);
    const hal = await pdf.getPage(i), v = hal.getViewport({ scale: 240 / hal.getViewport({ scale: 1 }).width });
    const [c, g] = kanvas(v.width, v.height);
    await hal.render({ canvasContext: g, viewport: v }).promise;
    hasil.push(nilai(c, g));
  }
  await pdf.destroy();
  return hasil;
};
const opsi = { uk: 'A4', mode: 'Warna otomatis', sisi: '1 sisi' };
let berkas = [], giliran = 0;
const kartuFile = document.createElement('div'); kartuFile.className = 'card';
kartuFile.innerHTML = '<h2>Hitung dari file</h2><input type="file" id="file" multiple accept=".pdf,image/*"><div id="opsiFile"></div><label for="rangkap">Jumlah rangkap</label><input id="rangkap" type="number" min="1" value="1"><p id="statusFile"></p><div id="halFile" style="max-height:220px;overflow:auto"></div><div id="rinciFile"></div><button class="p" id="tambahFile" disabled>Tambah ke nota</button>';
halaman.kasir.insertBefore(kartuFile, $('kat').closest('.card'));

// Kelompokkan lembar menurut jenisnya; harga grosir dihitung dari jumlah per jenis
function rincian() {
  const rangkap = Math.min(1000, Math.max(1, Math.floor(num($('rangkap').value)) || 1)), grup = {};
  const tambah = (kat, lv) => { const k = `${kat}|${LEVEL[lv]} ${opsi.uk}`; grup[k] = (grup[k] || 0) + rangkap; };
  for (const b of berkas) {
    const h = b.hal.map(l => opsi.mode === 'Hitam putih' ? 0 : l);
    for (let i = 0; i < h.length; i += opsi.sisi === '1 sisi' ? 1 : 2) {
      const a = h[i], z = h[i+1];
      if (opsi.sisi === '1 sisi' || z === undefined) tambah('Print', a);
      else tambah(!a !== !z ? 'Print bolak-balik campur (HP + warna)' : 'Print bolak-balik', Math.max(a, z));
    }
  }
  return Object.entries(grup).map(([k, q]) => {
    const [kat, nama] = k.split('|'), p = satuan(data[kat].find(x => x[0] === nama), q);
    return { n: `${kat.replace(' (HP + warna)', '')} ${nama}`, q, u: 'lbr', p };
  });
}
function gambarFile() {
  $('opsiFile').innerHTML = [['Kertas', 'uk', ['A4', 'F4']], ['Cetak', 'mode', ['Warna otomatis', 'Hitam putih']], ['Sisi', 'sisi', ['1 sisi', 'Bolak-balik']]]
    .map(([j, k, o]) => `<p class="j">${j}</p><div class="pil">${o.map(v => `<button data-o="${k}" data-n="${v}" aria-pressed="${opsi[k] === v}">${v}</button>`).join('')}</div>`).join('');
  $('halFile').innerHTML = opsi.mode === 'Hitam putih' ? '' : berkas.map((b, i) => b.hal.map((l, j) =>
    `<label>${aman(b.nama)} hal. ${j+1}<select data-b="${i}" data-j="${j}">${LEVEL.map((t, v) => `<option value="${v}"${v === l ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`).join('')).join('');
  hitungFile();
}
const aman = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
function hitungFile() {
  const r = rincian(), jml = berkas.reduce((s, b) => s + b.hal.length, 0);
  $('rinciFile').innerHTML = !r.length ? '' : `<p>${jml} halaman</p><table>${r.map(x => `<tr><td>${x.n}: ${x.q} x ${rp(x.p)}</td><td>${rp(x.q * x.p)}</td></tr>`).join('')}</table><p><b>Total file: Rp ${rp(r.reduce((s, x) => s + x.q * x.p, 0))}</b></p>`;
  $('tambahFile').disabled = !r.length;
}
function kosongkan() { giliran++; berkas = []; $('file').value = ''; $('rangkap').value = 1; $('statusFile').textContent = ''; gambarFile(); }
async function muat(daftar) {
  const ke = ++giliran, baru = [], gagal = [];
  berkas = []; gambarFile();
  for (const f of daftar) {
    try { baru.push({ nama: f.name, hal: await bacaFile(f, t => { if (ke === giliran) $('statusFile').textContent = 'Membaca ' + t; }) }); }
    catch (e) { gagal.push(f.name); }
    if (ke !== giliran) return;
  }
  berkas = baru;
  $('statusFile').textContent = gagal.length ? `Gagal dibaca: ${gagal.join(', ')}. Pastikan PDF tidak berpassword dan internet aktif.` : 'Selesai. Periksa warna tiap halaman sebelum dimasukkan ke nota.';
  gambarFile();
}
$('file').onchange = e => muat([...e.target.files]);
$('rangkap').oninput = hitungFile;
$('opsiFile').onclick = e => { const { o, n } = e.target.dataset; if (o) { opsi[o] = n; gambarFile(); } };
$('halFile').onchange = e => { const { b, j } = e.target.dataset; berkas[b].hal[j] = +e.target.value; hitungFile(); };
$('tambahFile').onclick = () => { st.items.push(...rincian()); kosongkan(); draw(); $('statusFile').textContent = 'Sudah masuk ke nota.'; };
$('clr').addEventListener('click', kosongkan);
gambarFile();
