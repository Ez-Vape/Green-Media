// --- halaman
const kartu = id => $(id).closest('.card');
const bingkai = document.querySelector('.wrap'), halaman = {};
for (const [id, nama] of [['kasir', 'Kasir'], ['harga', 'Pricelist'], ['atur', 'Pengaturan']]) {
  halaman[id] = document.createElement('section'); halaman[id].id = 'h-' + id; bingkai.appendChild(halaman[id]);
}
halaman.kasir.append(kartu('kat'), kartu('items'), kartu('prev'));
halaman.harga.append(kartu('daftar'));
halaman.atur.append(kartu('shop'), kartu('formHarga'));
halaman.kasir.insertBefore($('date').parentNode, halaman.kasir.firstChild);
const nav = document.createElement('nav');
nav.innerHTML = '<button data-h="kasir">Kasir</button><button data-h="harga">Pricelist</button><button data-h="atur">Pengaturan</button>';
document.body.appendChild(nav);
function buka(h) {
  for (const k in halaman) halaman[k].hidden = k !== h;
  nav.querySelectorAll('button').forEach(b => b.className = b.dataset.h === h ? 'p' : '');
  window.scrollTo?.(0, 0);
}
nav.onclick = e => e.target.dataset.h && buka(e.target.dataset.h);

// --- pilihan bertahap: layanan, ukuran, warna, sisi (mengisi select tersembunyi)
const SISI = { '1 sisi': '', 'Bolak-balik': ' bolak-balik', 'Campur HP + warna': ' bolak-balik campur (HP + warna)' };
const pilih = { layanan: 'Fotocopy', sisi: '1 sisi', ukuran: 'A4', warna: 'Hitam putih', foto: '' };
const step = document.createElement('div');
$('kat').parentNode.insertBefore(step, $('kat'));
for (const e of [$('kat'), $('item').parentNode, document.querySelector('label[for=kat]')]) e.hidden = true;
function gambarPilihan() {
  const cetak = pilih.layanan === 'Fotocopy' || pilih.layanan === 'Print';
  const kat = cetak ? pilih.layanan + SISI[pilih.sisi] : pilih.layanan;
  const nama = data[kat].map(x => x[0]);
  const baris = (judul, key, opsi) => `<p class="j">${judul}</p><div class="pil">${opsi.map(o => `<button data-k="${key}" data-v="${o}" aria-pressed="${pilih[key] === o}">${o}</button>`).join('')}</div>`;
  let html = baris('Layanan', 'layanan', ['Fotocopy', 'Print', 'Pas foto glossy', 'Pas foto HVS', 'Cetak foto', 'Ketik ulang']), item;
  if (cetak) {
    const warna = [...new Set(nama.map(n => n.replace(/ (A4|F4)$/, '')))];
    if (!warna.includes(pilih.warna)) pilih.warna = warna[0];
    html += baris('Ukuran', 'ukuran', ['A4', 'F4']) + baris('Sisi', 'sisi', Object.keys(SISI)) + baris('Warna', 'warna', warna);
    item = nama.indexOf(`${pilih.warna} ${pilih.ukuran}`);
  } else {
    if (!nama.includes(pilih.foto)) pilih.foto = nama[0];
    if (nama.length > 1) html += baris('Ukuran', 'foto', nama);
    item = nama.indexOf(pilih.foto);
  }
  step.innerHTML = html;
  $('kat').value = kat; isiItem(); $('item').value = item; hitung();
}
step.onclick = e => { const { k, v } = e.target.dataset; if (k) { pilih[k] = v; gambarPilihan(); } };

// --- pembulatan lewat tombol
const tb = document.createElement('button'); tb.id = 'bulat';
$('cepat').parentNode.insertBefore(tb, $('bayar').parentNode);
function labelBulat() {
  const d = selisih(total());
  tb.disabled = !d;
  tb.setAttribute('aria-pressed', bulat);
  tb.textContent = !d ? 'Tidak perlu dibulatkan' : bulat ? `Batalkan pembulatan (${tanda(d)})` : `Bulatkan ${tanda(d)} jadi Rp ${rp(total() + d)}`;
}
tb.onclick = () => { setBulat(!bulat); };
$('clr').addEventListener('click', () => setBulat(false));

// --- pratinjau disembunyikan
const lihat = document.createElement('button');
$('prev').parentNode.insertBefore(lihat, $('prev'));
const tampil = v => { $('prev').hidden = !v; lihat.textContent = v ? 'Tutup pratinjau' : 'Lihat pratinjau nota'; };
lihat.onclick = () => tampil($('prev').hidden); tampil(false);
kartu('prev').querySelector('h2').textContent = 'Nota';

// --- pricelist: cari dan bagikan gambar
const cari = document.createElement('input'); cari.id = 'cari'; cari.placeholder = 'Cari, misalnya: print F4';
const bagi = document.createElement('button'); bagi.id = 'bagi'; bagi.textContent = 'Bagikan daftar harga (gambar)';
$('daftar').before(cari, bagi);
cari.oninput = () => {
  const kata = cari.value.toLowerCase().split(/\s+/).filter(Boolean);
  $('daftar').querySelectorAll('h3').forEach(h => {
    let ada = false;
    h.nextElementSibling.querySelectorAll('tr').forEach((tr, i) => {
      if (!i) return;
      const teks = (h.textContent + ' ' + tr.cells[0].textContent).toLowerCase();
      tr.hidden = !kata.every(k => teks.includes(k)); ada = ada || !tr.hidden;
    });
    h.hidden = h.nextElementSibling.hidden = !ada;
  });
};
const barisHarga = () => Object.entries(data).flatMap(([k, l]) => [[k, ''], ...l.map(x => ['   ' + x[0], 'Rp ' + rp(x[1])])]);
bagi.onclick = async () => {
  const b = barisHarga(), c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = 720; c.height = 140 + b.length * 30;
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#111';
  g.font = 'bold 32px sans-serif'; g.fillText($('shop').value, 30, 50);
  g.font = '18px sans-serif'; g.fillText('Daftar harga eceran per lembar. Tersedia harga grosir.', 30, 85);
  b.forEach(([n, h], i) => {
    g.font = (h ? '' : 'bold ') + '20px sans-serif';
    g.textAlign = 'left'; g.fillText(n, 30, 125 + i * 30);
    g.textAlign = 'right'; g.fillText(h, 690, 125 + i * 30);
  });
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
  const file = new File([blob], 'daftar-harga.jpg', { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  unduh(file);
};
function unduh(file) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// --- pengaturan: harga per kategori, cadangkan, pulihkan
const kf = document.createElement('select'); kf.id = 'katHarga';
kf.innerHTML = Object.keys(data).map(k => `<option>${k}</option>`).join('');
$('formHarga').before(kf);
function saring() {
  const s = semuaHarga();
  $('formHarga').querySelectorAll('p').forEach((p, i) => p.hidden = p.nextElementSibling.hidden = s[i][0].split('|')[0] !== kf.value);
}
kf.onchange = saring; saring();
const box = document.createElement('div');
box.innerHTML = '<div class="acts"><button id="cadang">Cadangkan harga</button></div><label for="pulih">Pulihkan dari file cadangan</label><input type="file" id="pulih" accept=".json">';
$('formHarga').parentNode.appendChild(box);
const isiCadangan = () => JSON.stringify(Object.fromEntries(semuaHarga().map(([k, x]) => [k, [x[1], x[2]]])));
$('cadang').onclick = () => unduh(new File([isiCadangan()], 'harga-green-media.json', { type: 'application/json' }));
function pulihkan(teks) {
  try {
    const d = JSON.parse(teks), sah = v => typeof v === 'number' && v > 0;
    const hasil = {};
    for (const [key, x] of semuaHarga()) {
      if (!d[key]) continue;
      const [ecer, t] = d[key];
      const cocok = Array.isArray(x[2])
        ? Array.isArray(t) && t.length === x[2].length && t.every((r, i) => r[0] === x[2][i][0] && sah(r[1]))
        : t && Object.keys(t).join() === Object.keys(x[2]).join() && Object.values(t).every(sah);
      if (!sah(ecer) || !cocok) throw 0;
      hasil[key] = [ecer, t];
    }
    if (!Object.keys(hasil).length) throw 0;
    return tulis('gm-harga', hasil);
  } catch { return false; }
}
$('pulih').onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  if (pulihkan(await f.text())) location.reload(); else alert('File cadangan tidak valid.');
  e.target.value = '';
};

document.querySelectorAll('details.card').forEach(d => d.open = true);
document.querySelector('h1').textContent = 'Green Media';
gambarPilihan(); refresh(); buka('kasir');
