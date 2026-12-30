'use strict';
/**
 * MAGIC POS PRO — Frontend statis (GitHub Pages)
 *
 * Cara kerja singkat:
 *  - S.db    : data yang sudah dikonfirmasi server (disimpan juga di sessionStorage, hilang saat tab ditutup).
 *  - S.antre : perubahan yang belum dikonfirmasi. Tampilan = S.db + S.antre.
 *  - Klik simpan langsung tampil, lalu dikirim ke server di belakang layar.
 *    Kalau server menolak, perubahan itu dicabut dan pengguna diberi tahu.
 *  - Semua teks lewat h`` yang otomatis meloloskan karakter HTML (anti XSS).
 *  - Server hanya dihubungi lewat panggil(). Pindah menu tidak pernah menunggu server.
 */

/* ================= 1. ALAT BANTU ================= */
const $ = (s, a) => (a || document).querySelector(s);
const $$ = (s, a) => Array.from((a || document).querySelectorAll(s));
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const keHtml = v => v instanceof Html ? v.s : Array.isArray(v) ? v.map(keHtml).join('') : v === null || v === undefined || v === false || v === true ? '' : esc(v);
/** Template HTML aman: nilai biasa di-escape, hasil h`` lain disisipkan apa adanya. */
const h = (t, ...v) => new Html(t.reduce((a, s, i) => a + s + (i < v.length ? keHtml(v[i]) : ''), ''));
const ik = (n, k) => new Html(`<svg class="ik ${k || ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`);
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
const jumlah = (a, f) => a.reduce((x, y) => x + (f ? f(y) : y), 0);
const kelompok = (a, f) => { const m = new Map(); a.forEach(x => { const k = f(x); (m.get(k) || m.set(k, []).get(k)).push(x); }); return m; };
const urut = (a, f, turun) => a.slice().sort((x, y) => { const p = f(x), q = f(y); return (p < q ? -1 : p > q ? 1 : 0) * (turun ? -1 : 1); });

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const lokal = ms => new Date((ms === undefined ? Date.now() : ms) + 7 * 3600000).toISOString();
const hariIni = () => lokal().slice(0, 10);
const kini = () => new Date().toISOString();
const plusHari = (t, n) => new Date(Date.parse(t + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const plusBulan = (t, n) => { const p = t.split('-').map(Number), d = new Date(Date.UTC(p[0], p[1] + n, 0)); d.setUTCDate(Math.min(p[2], d.getUTCDate())); return d.toISOString().slice(0, 10); };
const selisih = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
const tgl = t => { const p = String(t || '').slice(0, 10).split('-').map(Number); return p[1] ? `${p[2]} ${BULAN[p[1] - 1]} ${p[0]}` : '–'; };
const tglPendek = t => { const p = t.split('-').map(Number); return `${p[2]} ${BULAN[p[1] - 1]}`; };
const namaHari = t => HARI[new Date(t + 'T00:00:00Z').getUTCDay()];
const jam = w => String(w || '').slice(11, 16).replace(':', '.');
const rp = n => 'Rp' + Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const rpRingkas = n => { const a = Math.abs(n), f = (x, s) => 'Rp' + x.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + s; return a >= 1e9 ? f(n / 1e9, ' M') : a >= 1e6 ? f(n / 1e6, ' jt') : a >= 1e3 ? f(n / 1e3, ' rb') : rp(n); };
const ang = n => Math.round(n || 0).toLocaleString('id-ID');
const persen = n => n.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + '%';
const keAngka = s => Number(String(s || '').replace(/\D/g, '')) || 0;
const inisial = n => String(n || '?').split(/\s+/).slice(0, 2).map(x => x.charAt(0)).join('').toUpperCase();
const warnaOrang = n => 'v' + (Array.from(String(n)).reduce((a, c) => a + c.charCodeAt(0), 0) % 4);
const durasi = m => m >= 1440 ? Math.round(m / 1440) + ' hari' : m >= 60 ? (m / 60).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jam' : m + ' menit';
const lamaGaransi = b => !b ? 'Tanpa garansi' : b % 12 ? `Garansi ${b} bulan` : `Garansi ${b / 12} tahun`;
const rapikanPlat = v => { const s = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), m = s.match(/^([A-Z]{1,3})(\d{1,5})([A-Z]{0,4})$/); return m ? [m[1], m[2], m[3]].filter(Boolean).join(' ') : s; };
const rapikanWa = v => { let s = String(v || '').replace(/\D/g, ''); if (s[0] === '0') s = '62' + s.slice(1); else if (s[0] === '8') s = '62' + s; return s.startsWith('620') ? '62' + s.slice(3) : s; };
const tampilWa = v => '0' + String(v || '').replace(/^62/, '').replace(/(\d{3})(\d{4})(\d+)/, '$1-$2-$3');
const cocok = (q, ...t) => { const c = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''); const k = c(q); return !k || t.some(x => c(x).includes(k)); };

const tunda = f => { let t; return e => { clearTimeout(t); t = setTimeout(() => f(e), 120); }; };
/* Penyimpanan browser: di dalam iframe bisa diblokir, jadi selalu ada cadangan di memori. */
const memori = {};
const simpanan = {
  ambil(k, sesi) { try { const v = (sesi ? sessionStorage : localStorage).getItem('mp:' + k); if (v !== null) return JSON.parse(v); } catch (e) { /* diblokir */ } return k in memori ? memori[k] : null; },
  taruh(k, v, sesi) { memori[k] = v; try { (sesi ? sessionStorage : localStorage).setItem('mp:' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  hapus(k) { delete memori[k]; try { localStorage.removeItem('mp:' + k); sessionStorage.removeItem('mp:' + k); } catch (e) { /* diblokir */ } }
};

/* ================= 2. KEADAAN APLIKASI ================= */
const S = {
  token: '', pengguna: null, habis: 0, set: {}, url: '', waAktif: false, versi: '', waktu: '', sejak: '',
  db: {}, v: {}, kol: {}, antre: [], proses: false, luring: false, sinkron: false,
  halaman: '', jejak: [], cabang: '', periode: 'bulan', dari: '', sampai: '', P: {}, foto: new Map()
};
const MASTER = ['Cabang', 'Pengguna', 'Layanan', 'HargaLayanan'];
let memo = new Map();
/** Menyimpan hasil hitungan sampai data berubah, supaya pindah menu tidak menghitung ulang. */
const ingat = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const semua = n => ingat('t:' + n, () => Array.from((S.v[n] || new Map()).values()));
const satu = (n, id) => (id && S.v[n] && S.v[n].get(id)) || null;
const indeks = (n, kolom) => ingat('i:' + n + ':' + kolom, () => kelompok(semua(n), x => x[kolom]));
const milik = (n, kolom, id) => indeks(n, kolom).get(id) || [];
const aku = r => S.pengguna && S.pengguna.role === r;

function urai(p) { return p.r.map(r => { const o = {}; p.k.forEach((k, i) => { o[k] = r[i]; }); return o; }); }

/** Menggabungkan data server ke S.db. penuh=true mengganti seluruh tabel. */
function terima(tabel, penuh) {
  Object.keys(tabel || {}).forEach(n => {
    const p = tabel[n];
    S.kol[n] = p.k;
    const m = penuh || !S.db[n] ? new Map() : S.db[n];
    urai(p).forEach(o => { if (n === 'FotoWorkOrder' && o.dihapus) m.delete(o.id); else m.set(o.id, o); });
    S.db[n] = m;
  });
}

/** Tampilan = data server + perubahan yang masih antre. */
function susun() {
  const v = Object.assign({}, S.db);
  S.antre.forEach(q => Object.keys(q.lokal || {}).forEach(n => {
    if (v[n] === S.db[n]) v[n] = new Map(S.db[n] || []);
    q.lokal[n].forEach(o => {
      if (o._hapus) { v[n].delete(o.id); return; }
      const ada = v[n].get(o.id), kosong = {};
      if (!ada) (S.kol[n] || []).forEach(k => { kosong[k] = ''; });
      v[n].set(o.id, Object.assign(kosong, ada, o, { _antre: true }));
    });
  }));
  S.v = v;
  memo = new Map();
}

let jadwalSimpan = 0;
function simpanLokal() {
  if (!S.pengguna) return;
  clearTimeout(jadwalSimpan);
  jadwalSimpan = setTimeout(() => {
    const tabel = {};
    Object.keys(S.db).forEach(n => { const k = S.kol[n]; tabel[n] = { k: k, r: Array.from(S.db[n].values(), o => k.map(x => o[x])) }; });
    simpanan.taruh('data:' + S.pengguna.id, { versi: S.versi, waktu: S.waktu, sejak: S.sejak, set: S.set, url: S.url, wa: S.waAktif, tabel: tabel }, true);
  }, 800);
  simpanAntre();
}
const simpanAntre = () => simpanan.taruh('antre:' + S.pengguna.id, S.antre.filter(q => q.aksi !== 'unggahFoto'));

/* ================= 3. KOMUNIKASI SERVER ================= */
class GalatServer extends Error { constructor(r) { super(r.pesan); this.kode = r.kode; } }

const GAS_URL = String((window.CONFIG || {}).GAS_URL || '').trim();
const siapPakai = /^https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(GAS_URL) || /^http:\/\/localhost:\d+\//.test(GAS_URL);
/** Alamat halaman ini tanpa hash, dipakai untuk link pelanggan dan QR. */
const alamatSini = () => location.origin + location.pathname.replace(/index\.html$/, '');
/** Aksi baca: aman diulang dan digabung menjadi satu perjalanan. */
const BACA = new Set(['muat', 'foto', 'halamanPelanggan', 'cekGaransi', 'cekKwitansi', 'statusSistem', 'log', 'notifKonfig', 'antrean', 'crmDetail']);
const tidur = ms => new Promise(r => setTimeout(r, ms));

/** Satu perjalanan ke server. text/plain supaya browser tidak mengirim preflight OPTIONS. */
async function kirimHttp(aksi, data) {
  const c = new AbortController(), batas = setTimeout(() => c.abort(), aksi === 'migrasi' ? 360000 : 60000);
  try {
    const r = await fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ aksi: aksi, token: S.token, data: data || {} }), redirect: 'follow', signal: c.signal });
    const t = await r.text();
    try { return JSON.parse(t); } catch (e) { throw new Error('Jawaban server tidak terbaca.'); }
  } catch (e) {
    throw new Error(e.name === 'AbortError' ? 'Server lama menjawab.' : e.name === 'TypeError' ? 'Server belum bisa dihubungi. Periksa internet Anda.' : e.message);
  } finally { clearTimeout(batas); }
}
/** Baca diulang saat jaringan goyah. Tulis hanya diulang bila server menyatakan sibuk (belum ada yang tersimpan). */
async function jalan(aksi, data) {
  const baca = aksi === 'batch' || BACA.has(aksi);
  for (let coba = 0; ; coba++) {
    let r;
    try { r = await kirimHttp(aksi, data); } catch (e) { if (baca && coba < 2 && navigator.onLine !== false) { await tidur(600 * (coba + 1)); continue; } throw e; }
    if (!r.ok && r.kode === 'SIBUK' && coba < 2) { await tidur(700 * (coba + 1)); continue; }
    if (r.nq > 0) kurasNotif();
    return r;
  }
}
let antreBaca = null;
function panggil(aksi, data) {
  const buka = r => { if (r && r.ok) return r; throw new GalatServer(r || { pesan: 'Jawaban server tidak lengkap.' }); };
  if (!BACA.has(aksi)) return jalan(aksi, data).then(buka);
  // Semua bacaan pada saat yang sama digabung, maksimal 10 per perjalanan.
  return new Promise((ya, tidak) => {
    if (!antreBaca) { antreBaca = []; setTimeout(kirimBaca, 0); }
    antreBaca.push({ m: [aksi, data || {}], ya: ya, tidak: tidak });
  }).then(buka);
}
function kirimBaca() {
  const q = antreBaca; antreBaca = null;
  while (q.length) {
    const p = q.splice(0, 10);
    if (p.length === 1) { jalan(p[0].m[0], p[0].m[1]).then(p[0].ya, p[0].tidak); continue; }
    jalan('batch', { minta: p.map(x => x.m) }).then(r => p.forEach((x, n) => x.ya(r.ok ? r.data[n] : r)), e => p.forEach(x => x.tidak(e)));
  }
}
/** Pesan antre dikirim setelah layar selesai diperbarui, tidak pernah ditunggu pengguna. */
let jadwalKuras = 0;
function kurasNotif() {
  clearTimeout(jadwalKuras);
  jadwalKuras = setTimeout(() => { if (S.token) panggil('kurasNotif').then(r => { if (r.patch) { terima(r.patch); susun(); simpanLokal(); segarkan(); } }).catch(() => { /* dilanjutkan pemicu server tiap menit */ }); }, 600);
}

const tungguan = new Map(); // id antrean → {sukses, gagal}

/**
 * Simpan optimistis: "lokal" langsung tampil, permintaan masuk antrean dan dikirim berurutan.
 * ID baris dibuat di browser, jadi kiriman ulang tidak pernah membuat data dobel.
 */
function kirim(aksi, data, lokalnya, opsi) {
  opsi = opsi || {};
  const q = { id: uuid(), aksi: aksi, data: data, lokal: lokalnya || {}, coba: 0 };
  S.antre.push(q);
  if (opsi.sukses || opsi.gagal) tungguan.set(q.id, opsi);
  susun(); simpanAntre(); segarkan();
  jalankanAntre();
  if (opsi.pesan) toast(opsi.pesan);
}

async function jalankanAntre() {
  if (S.proses || !S.antre.length || !S.token) return;
  S.proses = true;
  while (S.antre.length && S.token) {
    const q = S.antre[0];
    try {
      const r = await panggil(q.aksi, q.data);
      S.luring = false;
      S.antre.shift();
      if (r.patch) terima(r.patch, false);
      if (q.aksi === 'simpanPengaturan') S.set = r.data;
      susun(); simpanLokal(); segarkan();
      const t = tungguan.get(q.id); tungguan.delete(q.id);
      if (t && t.sukses) t.sukses(r.data);
    } catch (e) {
      if (e.kode === 'SESI' || e.kode === 'GANTI_SANDI') { S.proses = false; sesiHabis(); return; }
      q.coba++;
      const ulang = !e.kode || e.kode === 'SIBUK' || (e.kode === 'SERVER' && q.coba < 4);
      if (ulang) {
        S.luring = !e.kode; alatAtas();
        await new Promise(r => setTimeout(r, Math.min(30000, 1500 * Math.pow(1.7, q.coba))));
        continue;
      }
      S.antre.shift();
      const t = tungguan.get(q.id); tungguan.delete(q.id);
      susun(); simpanLokal(); segarkan();
      if (t && t.gagal) t.gagal(e); else toast('Tidak tersimpan: ' + e.message, 'salah');
    }
  }
  S.proses = false;
  alatAtas();
}

/** Mengambil perubahan dari kasir atau cabang lain. Ringan bila tidak ada yang berubah. */
async function sinkronkan(paksa, sejak) {
  if (!S.token || S.sinkron || S.antre.length) return;
  S.sinkron = true; if (paksa) alatAtas();
  try {
    const r = await panggil('muat', { versi: sejak ? '' : S.versi, sejak_ubah: sejak ? '' : S.waktu, sejak: sejak || S.sejak });
    S.luring = false;
    if (!r.data.sama && !S.antre.length) { pasangData(r.data); segarkan(); }
    if (paksa) toast(sejak ? 'Riwayat lama sudah dimuat' : 'Data sudah terbaru');
  } catch (e) {
    if (e.kode === 'SESI') { S.sinkron = false; sesiHabis(); return; }
    S.luring = !e.kode;
    if (paksa) toast('Belum bisa memuat: ' + e.message, 'salah');
  }
  S.sinkron = false; alatAtas();
}

function pasangData(d) {
  terima(d.tabel, d.penuh);
  S.versi = d.versi; S.waktu = d.waktu; S.set = d.pengaturan || {}; S.url = d.url || ''; S.waAktif = !!d.wa_aktif;
  if (d.sejak) S.sejak = d.sejak;
  susun(); simpanLokal();
}

/* ================= 4. SESI ================= */
function mulai() {
  document.documentElement.dataset.theme = simpanan.ambil('tema') || 'light';
  if (!siapPakai) return belumDiatur();
  const m = location.hash.match(/^#(t|g|k)=([\w.-]{8,200})$/);
  if (m) return { t: publikPelanggan, g: publikGaransi, k: publikKwitansi }[m[1]](m[2]);
  const s = simpanan.ambil('sesi', true);
  if (s && s.habis > Date.now()) {
    S.token = s.token; S.pengguna = s.pengguna; S.habis = s.habis;
    bukaDenganCache();
  } else layarMasuk();
}

window.addEventListener('hashchange', () => { if (/^#[tgk]=/.test(location.hash)) location.reload(); });
function belumDiatur() {
  layarPublik(h`<div class="merek">${merek()}</div><section class="kartu">${kosong('settings', 'Konfigurasi belum lengkap', 'Isi GAS_URL di berkas js/config.js dengan URL Aplikasi web yang berakhiran /exec, lalu kirim ulang ke GitHub.')}</section>`);
}

/** Muat ulang halaman: data terakhir tampil seketika, lalu diperbarui di belakang. */
function bukaDenganCache() {
  const c = simpanan.ambil('data:' + S.pengguna.id, true);
  S.antre = simpanan.ambil('antre:' + S.pengguna.id) || [];
  if (c && c.tabel) {
    terima(c.tabel, true);
    S.versi = c.versi; S.waktu = c.waktu; S.sejak = c.sejak; S.set = c.set; S.url = c.url; S.waAktif = c.wa;
    susun(); layarApp(); S.antre.length ? jalankanAntre() : sinkronkan();
  } else {
    layarApp(true);
    panggil('muat', {}).then(r => { pasangData(r.data); layarApp(); jalankanAntre(); })
      .catch(e => { if (e.kode) keluar(true); else $('#app-container').innerHTML = h`<div class="kosong">${ik('cloud-off')}<b>Belum bisa memuat data</b><p>${e.message}</p><button class="tbl tbl-kuat" data-aksi="muatAwal">Coba lagi</button></div>`; });
  }
}

function terimaSesi(d) {
  S.token = d.token; S.pengguna = d.pengguna; S.habis = d.habis;
  simpanan.taruh('sesi', { token: d.token, pengguna: d.pengguna, habis: d.habis }, true);
  if (!d.muat) return layarMasuk('ganti');
  S.db = {}; S.antre = simpanan.ambil('antre:' + S.pengguna.id) || [];
  pasangData(d.muat);
  layarApp();
  jalankanAntre();
}

function sesiHabis() {
  S.token = ''; simpanan.hapus('sesi'); tutupModal();
  layarMasuk('', S.antre.length ? `Sesi berakhir. ${S.antre.length} perubahan aman di perangkat ini dan dikirim setelah Anda masuk lagi.` : 'Sesi berakhir. Silakan masuk lagi.');
}

function keluar(diam) {
  if (S.antre.length && !diam) { toast('Tunggu sampai semua perubahan tersimpan, lalu keluar.', 'salah'); return; }
  const id = S.pengguna && S.pengguna.id;
  simpanan.hapus('sesi');
  if (id && !S.antre.length) { simpanan.hapus('data:' + id); simpanan.hapus('antre:' + id); simpanan.hapus('kasir:' + id); }
  clearTimeout(jadwalSimpan);
  Object.assign(S, { token: '', pengguna: null, db: {}, v: {}, antre: [], halaman: '', jejak: [], P: {}, cabang: '', versi: '', waktu: '', sejak: '' });
  S.foto.clear(); memo = new Map();
  layarMasuk();
}

const LOGO = () => S.set.logo_url && /^https:/.test(S.set.logo_url) ? h`<span class="logo"><img src="${S.set.logo_url}" alt=""></span>` : h`<span class="logo">${ik('sparkles')}</span>`;
const merek = (nama, slogan) => h`${LOGO()}<div><b>${nama || 'Magic POS'}</b><small>${slogan || 'Auto Detailing Studio'}</small></div>`;

function tampilLayar(id) { ['layar-masuk', 'layar-publik', 'layar-app'].forEach(x => { $('#' + x).hidden = x !== id; }); }

function layarMasuk(mode, pesan) {
  tampilLayar('layar-masuk'); bangunkan();
  const ganti = mode === 'ganti';
  $('#layar-masuk').innerHTML = h`<div>
    <div class="merek">${merek(S.set.nama_studio, S.set.slogan)}</div>
    <h1>${ganti ? 'Buat kata sandi baru' : 'Masuk ke Magic POS'}</h1>
    <p class="redup">${ganti ? 'Kata sandi awal hanya untuk sekali pakai. Ganti dengan milik Anda, minimal 8 karakter.' : 'Masukkan username dan kata sandi akun studio Anda.'}</p>
    <form class="tumpuk" style="margin-top:22px" data-form="${ganti ? 'gantiSandi' : 'masuk'}">
      ${pesan && h`<div class="catatan">${ik('circle-alert')}<span>${pesan}</span></div>`}
      ${ganti ? '' : h`<label class="bidang"><span>Username</span><input name="username" autocomplete="username" autocapitalize="none" required></label>`}
      ${bidangSandi(ganti ? 'lama' : 'sandi', ganti ? 'Kata sandi sekarang' : 'Kata sandi', 'current-password')}
      ${ganti && bidangSandi('baru', 'Kata sandi baru', 'new-password')}
      <div class="galat" data-galat hidden></div>
      <button class="tbl tbl-kuat penuh" style="min-height:50px">${ik('log-in')}<span>${ganti ? 'Simpan & masuk' : 'Masuk'}</span></button>
    </form>
    <p class="redup tengah" style="border-top:1px solid var(--border);margin-top:22px;padding-top:18px">Lupa kata sandi? Hubungi <b>owner studio</b></p>
  </div>`;
  const i = $('#layar-masuk input'); if (i && matchMedia('(min-width:768px)').matches) i.focus();
}
/** Server dibangunkan selagi pengguna mengetik kata sandi. */
let bangunTerakhir = 0;
function bangunkan() { if (Date.now() - bangunTerakhir < 240000) return; bangunTerakhir = Date.now(); fetch(GAS_URL + '?w=1', { mode: 'no-cors' }).catch(() => { /* tidak apa-apa */ }); }
const bidangSandi = (n, l, ac) => h`<div class="bidang"><label for="f-${n}">${l}</label><div class="sandi"><input id="f-${n}" name="${n}" type="password" autocomplete="${ac}" required ${ac === 'new-password' ? new Html('minlength="8"') : ''}><button type="button" data-aksi="lihatSandi" aria-label="Tampilkan kata sandi">${ik('eye')}</button></div></div>`;

/* ================= 5. KERANGKA & NAVIGASI ================= */
const MENU = [
  ['dashboard', 'Dashboard', 'layout-dashboard', 'OA'], ['kasir', 'Kasir', 'calculator', 'OA'], ['booking', 'Booking', 'calendar-days', 'OA'],
  ['wo', 'Work Order', 'wrench', 'OAT'], ['pelanggan', 'Pelanggan & Mobil', 'car-front', 'OA'], ['garansi', 'Garansi', 'shield-check', 'OA'], ['tagihan', 'Tagihan', 'file-text', 'OA'],
  ['loyalty', 'Loyalty', 'gift', 'OA'], ['reminder', 'Reminder', 'bell-ring', 'OA'], ['crm', 'Kontak & Pesan', 'contact-round', 'OA'], ['laporan', 'Laporan', 'chart-column', 'OA'], ['pengaturan', 'Pengaturan', 'settings', 'O']
];
const menuKu = () => MENU.filter(m => m[3].includes(S.pengguna.role[0]));
const HAL = {}, AKSI = {}, FORM = {}, INPUT = {}, UBAH = {};

function layarApp(memuat) {
  tampilLayar('layar-app'); $('#layar-masuk').innerHTML = '';
  $('#merek').innerHTML = $('#merek-kecil').innerHTML = merek(S.set.nama_studio, S.set.slogan);
  $('#wadah-cari').style.visibility = aku('Teknisi') ? 'hidden' : '';
  $('#wadah-cari').style.display = aku('Teknisi') && innerWidth < 768 ? 'none' : '';
  const boleh = menuKu();
  if (!boleh.some(m => m[0] === S.halaman)) S.halaman = boleh[0][0];
  if (memuat) { menu(); alatAtas(); $('#app-container').innerHTML = h`<div class="tumpuk"><div class="kerangka" style="height:44px;width:50%"></div><div class="kpi">${[1, 2, 3, 4].map(() => h`<div class="kerangka" style="height:150px"></div>`)}</div><div class="kerangka" style="height:300px"></div></div>`; return; }
  if (!S.cabang && !aku('Owner')) S.cabang = S.pengguna.cabang_id;
  gambar(true);
}

function menu() {
  const m = menuKu();
  const tombol = x => h`<button data-aksi="ke" data-ke="${x[0]}" title="${x[1]}" aria-label="${x[1]}" ${S.halaman === x[0] ? new Html('aria-current="page"') : ''}>${ik(x[2])}<span>${x[1]}</span></button>`;
  $('#menu-samping').innerHTML = h`${m.map(tombol)}`;
  const utama = m.length > 5 ? ['dashboard', 'kasir', 'wo', 'pelanggan'].map(k => MENU.find(x => x[0] === k)) : m;
  const pendek = { pelanggan: 'Pelanggan', wo: 'Work Order' };
  $('#menu-bawah').innerHTML = h`${utama.map(x => h`<button data-aksi="ke" data-ke="${x[0]}" ${S.halaman === x[0] ? new Html('aria-current="page"') : ''}>${ik(x[2])}<span>${pendek[x[0]] || x[1]}</span></button>`)}${m.length > 5 ? h`<button data-aksi="menuLain" ${utama.some(x => x[0] === S.halaman) ? '' : new Html('aria-current="page"')}>${ik('menu')}<span>Lainnya</span></button>` : h`<button data-aksi="akun">${ik('user')}<span>Akun</span></button>`}`;
}

function alatAtas() {
  if (!S.pengguna || $('#layar-app').hidden) return;
  const n = S.antre.length, c = satu('Cabang', S.cabang);
  const notif = aku('Teknisi') ? [] : notifikasi();
  $('#alat-atas').innerHTML = h`
    ${n || S.luring || S.sinkron ? h`<button class="alat" data-aksi="sinkron" aria-label="Status penyimpanan">${ik(S.luring ? 'cloud-off' : n ? 'cloud-upload' : 'refresh-cw', !S.luring && !n ? 'putar' : '')}<span class="teks">${S.luring ? (n ? n + ' menunggu internet' : 'Tidak ada internet') : n ? 'Menyimpan ' + n : 'Memuat'}</span></button>` : ''}
    ${aku('Teknisi') ? '' : h`<button class="alat" data-aksi="saring" aria-haspopup="true" aria-label="Pilih cabang dan tanggal">${ik('store')}<span class="teks potong" style="max-width:220px">${c ? c.nama : 'Semua cabang'} · ${namaPeriode()}</span></button>
    <button class="alat" data-aksi="lonceng" aria-label="Pemberitahuan, ${notif.length} hal">${ik('bell')}${notif.length ? h`<span class="titik">${Math.min(99, notif.length)}</span>` : ''}</button>`}
    <button class="alat" data-aksi="akun" aria-haspopup="true" aria-label="Akun ${S.pengguna.nama}" style="background:none;padding:0 4px"><span class="avatar">${inisial(S.pengguna.nama)}</span><span class="teks" style="text-align:left;line-height:1.3">${S.pengguna.nama}<br><small style="color:var(--atas-redup);font-weight:400">${S.pengguna.role}</small></span></button>`;
}

function kartuSamping() {
  if (aku('Teknisi')) { $('#kartu-samping').innerHTML = ''; return; }
  const n = reminderTindak().length;
  $('#kartu-samping').innerHTML = h`<div class="kartu-ingat"><div class="baris" style="color:var(--accent-yellow);font-weight:600">${ik('megaphone')}Reminder hari ini</div><p>${n ? `${n} pelanggan perlu di-follow-up.` : 'Semua pelanggan sudah ditindaklanjuti.'}</p><button class="tbl tbl-kuning penuh" data-aksi="ke" data-ke="reminder">Follow-up ${ik('arrow-right')}</button></div>`;
}

/** Satu-satunya cara berpindah halaman: tanpa permintaan server, tanpa mengubah URL. */
function navigateTo(nama, param, tanpaJejak) {
  if (!HAL[nama] || !menuKu().some(m => m[0] === nama)) return;
  if (!tanpaJejak && S.halaman) {
    S.jejak.push([S.halaman, S.P[S.halaman] && Object.assign({}, S.P[S.halaman])]);
    if (S.jejak.length > 30) S.jejak.shift();
    try { history.pushState({ mp: 1 }, ''); } catch (e) { /* iframe tertentu */ }
  }
  S.halaman = nama;
  if (param) S.P[nama] = Object.assign({}, S.P[nama], param);
  tutupLepas(); tutupModal();
  gambar(true);
}
function goBack() {
  const j = S.jejak.pop();
  if (!j) return;
  if (j[1]) S.P[j[0]] = j[1];
  navigateTo(j[0], null, true);
}
window.addEventListener('popstate', () => {
  if ($('#modal').open) { tutupModal(); try { history.pushState({ mp: 1 }, ''); } catch (e) { /* abaikan */ } return; }
  if (S.pengguna) goBack();
});

/** Menggambar halaman aktif. Fokus dan posisi gulir dijaga supaya sinkron latar tidak mengganggu. */
function gambar(baru) {
  const wadah = $('#app-container'), panel = $('#panel');
  const f = document.activeElement, id = f && wadah.contains(f) && f.id, sel = id && f.selectionStart;
  const y = baru ? 0 : panel.scrollTop, x = $$('.chip-baris', wadah).map(e => e.scrollLeft);
  menu(); alatAtas(); kartuSamping();
  GRAFIK.length = 0;
  wadah.innerHTML = HAL[S.halaman]();
  panel.scrollTop = y;
  if (!baru) $$('.chip-baris', wadah).forEach((e, i) => { e.scrollLeft = x[i] || 0; });
  if (id) { const g = document.getElementById(id); if (g) { g.focus({ preventScroll: true }); const c = g.dataset.rp !== undefined ? g.value.length : sel; try { g.setSelectionRange(c, c); } catch (e) { /* bukan teks */ } } }
  pasangGrafik(); muatFoto();
}
/** Dipanggil saat data berubah. */
function segarkan() {
  if ($('#layar-app').hidden) return;
  gambar(false);
  if ($('#modal').open && modalSegar && !$('#modal').contains(document.activeElement && document.activeElement.closest('input,textarea,select'))) modalSegar();
}

/* ================= 6. MODAL, POPOVER, TOAST ================= */
let modalSegar = null;
/** buat() mengembalikan {judul, isi, kaki, lebar}. Bila hidup=true, modal ikut diperbarui saat data berubah. */
function modal(buat, hidup) {
  const d = $('#modal');
  const isi = () => {
    const m = typeof buat === 'function' ? buat() : buat;
    if (!m) { tutupModal(); return; }
    const g = $('.m-isi', d), y = g ? g.scrollTop : 0;
    d.className = m.lebar ? 'lebar' : '';
    d.innerHTML = h`${m.form ? new Html(`<form data-form="${m.form}" style="display:contents">`) : ''}<div class="m-kepala"><h2 id="modal-judul">${m.judul}</h2><button type="button" class="tbl tbl-ikon" data-aksi="tutup" aria-label="Tutup">${ik('x')}</button></div><div class="m-isi">${m.isi}</div>${m.kaki ? h`<div class="m-kaki">${m.kaki}</div>` : ''}${m.form ? new Html('</form>') : ''}`;
    $('.m-isi', d).scrollTop = y;
    if (d.open) d.appendChild(AKAR_TOAST);
    muatFoto();
  };
  tutupLepas();
  isi(); $('.m-isi', d).scrollTop = 0;
  modalSegar = hidup ? isi : null;
  if (!d.open) { d.showModal(); d.appendChild(AKAR_TOAST); }
}
function tutupModal() { const d = $('#modal'); modalSegar = null; if (d.open) d.close(); document.body.appendChild(AKAR_TOAST); d.innerHTML = ''; }

function lepas(tombol, isi) {
  const lama = $('#lepas-akar .lepas');
  tutupLepas();
  if (lama && lama.dataset.untuk === tombol.dataset.aksi) return;
  const r = tombol.getBoundingClientRect();
  $('#lepas-akar').innerHTML = h`<div class="lepas" data-untuk="${tombol.dataset.aksi}">${isi}</div>`;
  const e = $('#lepas-akar .lepas');
  const bawah = r.top > innerHeight / 2;
  e.style.right = Math.max(12, innerWidth - r.right) + 'px';
  if (bawah) e.style.bottom = innerHeight - r.top + 8 + 'px'; else e.style.top = r.bottom + 8 + 'px';
}
function tutupLepas() { $('#lepas-akar').innerHTML = ''; $('#hasil-cari').hidden = true; }

let aksiToast = null;
const AKAR_TOAST = document.getElementById('toast-akar'); // disimpan karena bisa berpindah ke dalam modal
function toast(pesan, jenis, tombol, fn) {
  const e = document.createElement('div');
  e.className = 'toast ' + (jenis || '');
  e.innerHTML = h`${ik(jenis === 'salah' ? 'circle-alert' : 'circle-check')}<span>${pesan}</span>${tombol ? h`<button data-aksi="toastAksi">${tombol}</button>` : ''}`;
  if (fn) aksiToast = fn;
  const akar = AKAR_TOAST;
  while (akar.children.length > 1) akar.firstChild.remove();
  // Modal bawaan browser menutupi elemen lain, jadi toast ikut pindah ke dalamnya.
  const d = $('#modal'); (d.open ? d : document.body).appendChild(akar);
  akar.appendChild(e);
  setTimeout(() => e.remove(), jenis === 'salah' ? 7000 : 3200);
}

function konfirmasi(o) {
  modal({ judul: o.judul, isi: h`<p>${o.teks}</p>`, kaki: h`<button type="button" class="tbl tbl-garis" data-aksi="tutup">Kembali</button><button type="button" class="tbl ${o.kelas || 'tbl-kuat'}" data-aksi="yakin">${o.ya}</button>` });
  AKSI.yakin = () => { tutupModal(); o.lanjut(); };
}

/* ================= 7. KOMPONEN BERSAMA ================= */
const WARNA_STATUS = { 'Lunas': 'hijau', 'Siap Diambil': 'hijau', 'Aktif': 'hijau', 'Selesai': 'hijau', 'Diserahkan': 'hijau', 'Final': 'hijau', 'Terkirim': 'hijau', 'Loyal': 'oranye', 'Dikerjakan': 'biru', 'Terjadwal': 'biru', 'Datang': 'biru', 'Proses': 'biru', 'Baru': 'biru', 'Mengirim': 'biru', 'Antre': 'kuning', 'DP': 'kuning', 'Segera Habis': 'kuning', 'Belum Bayar': 'kuning', 'Manual': 'kuning', 'Follow-up': 'kuning', 'Batal': 'merah', 'Habis': 'merah', 'Dibatalkan': 'merah', 'Terlambat': 'merah', 'Gagal': 'merah', 'Tidak Datang': 'merah', 'Lama Tidak Datang': 'merah', 'Menunggu Verifikasi': 'biru', 'Menunggu': 'biru', 'Terverifikasi': 'hijau', 'Gratis': 'hijau', 'Ditolak': 'merah', 'Terdaftar': 'hijau', 'Tidak Terdaftar': 'merah', 'Berjalan': 'biru', 'Antri': 'kuning', 'Dihentikan': '' };
const lencana = (s, teks) => h`<span class="lencana l-${WARNA_STATUS[s] || ''}">${teks || s}</span>`;
const plat = p => h`<span class="plat">${p || '–'}</span>`;
const avatar = n => h`<span class="avatar ${warnaOrang(n)}" aria-hidden="true">${inisial(n)}</span>`;
const kosong = (ikon, judul, teks, tombol) => h`<div class="kosong">${ik(ikon)}<b>${judul}</b><p>${teks}</p>${tombol}</div>`;
const kepala = (judul, teks, kanan) => h`<div class="kepala"><div><h1>${judul}</h1>${teks && h`<p>${teks}</p>`}</div>${kanan}</div>`;
const kepalaKartu = (ikon, judul, teks, kanan, oranye) => h`<div class="kepala-kartu"><span class="kotak-ikon ${oranye && 'oranye'}">${ik(ikon)}</span><div class="isi"><h2 class="judul-kartu">${judul}</h2>${teks && h`<p class="redup kecil">${teks}</p>`}</div>${kanan}</div>`;
const chip = (aksi, nilai, aktif, teks) => h`<button type="button" class="chip" data-aksi="${aksi}" data-v="${nilai}" aria-pressed="${aktif ? 'true' : 'false'}">${teks || nilai}</button>`;
const segmen = (aksi, daftar, aktif) => h`<div class="segmen">${daftar.map(d => h`<button type="button" data-aksi="${aksi}" data-v="${d[0]}" aria-pressed="${d[0] === aktif ? 'true' : 'false'}">${d[1]}</button>`)}</div>`;
const pilihan = (daftar, aktif) => daftar.map(d => h`<option value="${d[0]}" ${String(d[0]) === String(aktif) ? new Html('selected') : ''}>${d[1]}</option>`);
const bidang = (label, isi, bantu) => h`<label class="bidang"><span>${label}</span>${isi}${bantu && h`<small>${bantu}</small>`}</label>`;
const inp = (nama, nilai, atr) => h`<input name="${nama}" value="${nilai === undefined || nilai === null ? '' : nilai}" ${new Html(atr || '')}>`;
const inpRp = (nama, nilai, atr) => inp(nama, nilai === '' || nilai === undefined ? '' : ang(nilai), 'inputmode="numeric" data-rp ' + (atr || ''));
const saklar = (nama, label, nyala, atr) => h`<label class="saklar"><span>${label}</span><input type="checkbox" name="${nama}" ${nyala ? new Html('checked') : ''} ${new Html(atr || '')}></label>`;
const kakiForm = (teks, kiri) => h`${kiri}<button type="button" class="tbl tbl-garis" data-aksi="tutup">Batal</button><button class="tbl tbl-kuning">${ik('save')}${teks || 'Simpan'}</button>`;
/** Tabel yang berubah menjadi kartu di HP. kolom: [judul, isi(b), {kanan, utama}] */
function tabel(kolom, baris, aksi) {
  return h`<table class="tabel"><thead><tr>${kolom.map(k => h`<th class="${(k[2] || {}).kanan ? 'kanan' : ''}" scope="col">${k[0]}</th>`)}</tr></thead><tbody>${baris.map(b => h`<tr ${aksi ? h`data-aksi="${aksi}" data-id="${b.id}" tabindex="0"` : ''}>${kolom.map(k => { const o = k[2] || {}; return h`<td class="${o.kanan ? 'kanan ' : ''}${o.utama ? 'utama' : ''}" ${o.utama || !k[0] ? '' : h`data-l="${k[0]}"`}>${o.utama ? h`<div>${k[1](b)}</div>` : k[1](b)}</td>`; })}</tr>`)}</tbody></table>`;
}
/** Daftar panjang digambar per 40 baris supaya tetap ringan. */
function terbatas(kunci, daftar, buat) {
  const n = S.P['n:' + kunci] || 40;
  return h`${buat(daftar.slice(0, n))}${daftar.length > n ? h`<div class="tengah" style="margin-top:14px"><button class="tbl tbl-garis" data-aksi="tambahBaris" data-v="${kunci}">Tampilkan ${Math.min(40, daftar.length - n)} lagi dari ${ang(daftar.length - n)}</button></div>` : ''}`;
}
AKSI.tambahBaris = e => { const k = 'n:' + e.dataset.v; S.P[k] = (S.P[k] || 40) + 40; gambar(); };

/* Pencari mobil / pelanggan untuk formulir */
const pencari = (jenis, nama, id, teks, label) => h`<div class="bidang"><label for="cari-${nama}">${label}</label><div class="pencari"><input id="cari-${nama}" autocomplete="off" value="${teks || ''}" placeholder="${jenis === 'mobil' ? 'Ketik plat atau nama pemilik' : 'Ketik nama atau nomor WA'}" data-input="pencari" data-jenis="${jenis}"><input type="hidden" name="${nama}" value="${id || ''}"><div class="saran" hidden></div></div></div>`;
const namaMobil = k => k ? `${k.merek} ${k.tipe}`.trim() : '';
const pemilik = k => k ? satu('Pelanggan', k.pelanggan_id) : null;
function cariMobil(q, n) {
  return urut(semua('Kendaraan').filter(k => { const p = pemilik(k) || {}; return cocok(q, k.plat, p.nama, p.no_wa, rapikanWa(q).length > 5 && String(p.no_wa).includes(rapikanWa(q)) ? q : '', namaMobil(k)); }), k => k.plat).slice(0, n || 8);
}
INPUT.pencari = e => {
  const w = e.closest('.pencari'), s = $('.saran', w);
  $('input[type=hidden]', w).value = '';
  const q = e.value.trim();
  if (!q) { s.hidden = true; return; }
  const d = e.dataset.jenis === 'mobil' ? cariMobil(q).map(k => [k.id, `${k.plat} · ${(pemilik(k) || {}).nama || ''}`, namaMobil(k)]) : semua('Pelanggan').filter(p => cocok(q, p.nama, p.no_wa)).slice(0, 8).map(p => [p.id, p.nama, tampilWa(p.no_wa)]);
  s.hidden = false;
  s.innerHTML = d.length ? h`${d.map(x => h`<button type="button" data-aksi="pilihSaran" data-id="${x[0]}" data-teks="${x[1]}"><span class="isi"><b>${x[1]}</b><br><span class="redup kecil">${x[2]}</span></span></button>`)}` : h`<p class="redup" style="padding:12px">Tidak ditemukan. Tambahkan dulu di menu Pelanggan & Mobil.</p>`;
};
AKSI.pilihSaran = e => { const w = e.closest('.pencari'); $('input[type=hidden]', w).value = e.dataset.id; $('input:not([type=hidden])', w).value = e.dataset.teks; $('.saran', w).hidden = true; };

/* Pesan WhatsApp manual: membuka aplikasi WA dengan pesan siap kirim */
const linkPelanggan = p => (S.url || alamatSini()) + '#t=' + p.token_akses;
const linkGaransi = g => (S.url || alamatSini()) + '#g=' + g.token_verifikasi;
function pesan(kunci, p, k, x) {
  const n = Object.assign({ nama: p.nama, plat: k ? k.plat : '', studio: S.set.nama_studio, link: linkPelanggan(p) }, x);
  return String(S.set[kunci] || '').replace(/\{(\w+)\}/g, (m, a) => n[a] === undefined ? m : n[a]);
}
const tombolWa = (p, teks, label, kelas, atr) => h`<a class="tbl ${kelas || 'tbl-kuning'}" href="https://wa.me/${p.no_wa}?text=${encodeURIComponent(teks)}" target="_blank" rel="noopener" ${atr}>${ik('send')}${label || 'Kirim WA'}</a>`;

/* Foto: folder Drive privat, jadi gambar diminta lewat server lalu diingat di memori */
const foto = (kunci, alt) => S.foto.has(kunci) ? h`<img src="${S.foto.get(kunci)}" alt="${alt}">` : h`<img data-foto="${kunci}" alt="${alt}" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" class="kerangka">`;
const mintaFoto = new Set();
async function muatFoto() {
  const perlu = [...new Set($$('img[data-foto]').map(e => e.dataset.foto))].filter(k => !mintaFoto.has(k) && !S.foto.has(k)).slice(0, 12);
  if (!perlu.length || !S.token) return;
  perlu.forEach(k => mintaFoto.add(k));
  try {
    const r = await panggil('foto', { minta: perlu.map(k => { const b = k.split(':'); return { t: b[0], id: b[1], kecil: b[2] === 'k' }; }) });
    perlu.forEach(k => { if (r.data[k]) S.foto.set(k, r.data[k]); });
    if (S.foto.size > 200) [...S.foto.keys()].slice(0, 60).forEach(k => S.foto.delete(k));
    $$('img[data-foto]').forEach(e => { const d = S.foto.get(e.dataset.foto); if (d) { e.src = d; e.classList.remove('kerangka'); e.removeAttribute('data-foto'); } });
    if (perlu.some(k => r.data[k])) muatFoto();
  } catch (e) { setTimeout(() => perlu.forEach(k => mintaFoto.delete(k)), 5000); }
}

/** Mengecilkan foto di HP sebelum diunggah: sisi terpanjang 1600px, maksimal ±500 KB. */
async function kecilkan(berkas, sisi, maks) {
  const url = URL.createObjectURL(berkas);
  try {
    const g = await new Promise((y, t) => { const i = new Image(); i.onload = () => y(i); i.onerror = () => t(new Error('Foto tidak bisa dibaca. Pakai JPG, PNG, atau WebP.')); i.src = url; });
    const s = Math.min(1, sisi / Math.max(g.naturalWidth, g.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(g.naturalWidth * s)); c.height = Math.max(1, Math.round(g.naturalHeight * s));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(g, 0, 0, c.width, c.height);
    let k = 0.82, d = c.toDataURL('image/jpeg', k);
    while (d.length * 0.75 > maks && k > 0.35) { k -= 0.12; d = c.toDataURL('image/jpeg', k); }
    return d;
  } finally { URL.revokeObjectURL(url); }
}
let tujuanFoto = null;
function pilihFoto(fn) { tujuanFoto = fn; const i = $('#ambil-foto'); i.value = ''; i.click(); }

/* ================= 8. PERIODE & HITUNGAN ================= */
const PERIODE = [['hari', 'Hari ini'], ['7', '7 hari terakhir'], ['bulan', 'Bulan ini'], ['lalu', 'Bulan lalu'], ['90', '90 hari terakhir'], ['kustom', 'Pilih tanggal']];
const namaPeriode = () => S.periode === 'kustom' ? `${tglPendek(S.dari)} – ${tglPendek(S.sampai)}` : PERIODE.find(p => p[0] === S.periode)[1];
function rentang() {
  const k = hariIni(), b = k.slice(0, 8) + '01';
  let a, z = k, pa, pz;
  if (S.periode === 'hari') a = k;
  else if (S.periode === '7') a = plusHari(k, -6);
  else if (S.periode === '90') a = plusHari(k, -89);
  else if (S.periode === 'bulan') { a = b; pa = plusBulan(b, -1); pz = plusBulan(k, -1); }
  else if (S.periode === 'lalu') { a = plusBulan(b, -1); z = plusHari(b, -1); pa = plusBulan(b, -2); pz = plusHari(a, -1); }
  else { a = S.dari; z = S.sampai; }
  if (!pa) { pz = plusHari(a, -1); pa = plusHari(pz, -selisih(a, z)); }
  return { a: a, z: z, pa: pa, pz: pz };
}
const diCabang = x => !S.cabang || x.cabang_id === S.cabang;
const notaSah = () => ingat('sah', () => semua('Transaksi').filter(t => t.status_nota !== 'Batal'));
const notaRentang = (a, z, cab) => notaSah().filter(t => t.tanggal >= a && t.tanggal <= z && (cab === undefined ? diCabang(t) : !cab || t.cabang_id === cab));
/** Repeat order: pelanggan pada periode ini yang pernah bertransaksi sebelumnya ÷ semua pelanggan periode ini. */
function repeat(nota, a) {
  const g = kelompok(nota, t => t.pelanggan_id);
  let u = 0; g.forEach((t, id) => { const p = satu('Pelanggan', id); if (t.length > 1 || (p && p.transaksi_pertama && p.transaksi_pertama < a)) u++; });
  return g.size ? u / g.size * 100 : 0;
}
/** Omzet per layanan/kategori: potongan nota dibagi rata sesuai porsi, sehingga jumlahnya sama dengan omzet. */
function omzetPer(nota, kunci) {
  const m = new Map();
  nota.forEach(t => milik('TransaksiDetail', 'transaksi_id', t.id).forEach(d => {
    const k = d[kunci], o = m.get(k) || { nama: k, jumlah: 0, omzet: 0 };
    o.jumlah += d.qty; o.omzet += t.subtotal ? t.total * d.jumlah / t.subtotal : 0; m.set(k, o);
  }));
  return urut([...m.values()], x => x.omzet, true);
}
const beda = (k, l) => l ? (k - l) / l * 100 : null;
const tren = (v, ket, poin) => v === null ? h`<span class="tetap">Belum ada pembanding</span>` : h`<span class="${v > 0.05 ? 'naik' : v < -0.05 ? 'turun' : 'tetap'}">${v > 0.05 ? ik('trending-up', 'k') : v < -0.05 ? ik('trending-down', 'k') : ''}${v > 0 ? '+' : ''}${poin ? v.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' poin' : persen(v)} ${ket}</span>`;
const statusGaransi = g => { if (g.status === 'Dibatalkan') return 'Dibatalkan'; const s = selisih(hariIni(), g.tgl_berakhir); return s < 0 ? 'Habis' : s <= 30 ? 'Segera Habis' : 'Aktif'; };
const telatRawat = g => g.maintenance_berikutnya && g.maintenance_berikutnya < hariIni() && ['Aktif', 'Segera Habis'].includes(statusGaransi(g)) ? selisih(g.maintenance_berikutnya, hariIni()) : 0;
const telatWo = w => ['Antre', 'Dikerjakan'].includes(w.status) && w.target_selesai && w.target_selesai < lokal().slice(0, 16);
function hargaLayanan(l, ukuran, cabang) {
  const c = milik('HargaLayanan', 'layanan_id', l).filter(x => x.aktif && x.ukuran === ukuran);
  const x = c.find(y => y.cabang_id === cabang) || c.find(y => !y.cabang_id);
  return x ? x.harga : null;
}
const reminderTindak = () => ingat('tindak:' + S.cabang, () => semua('Reminder').filter(r => diCabang(r) && ((r.jenis === 'Follow-up' && r.status === 'Terjadwal' && r.tgl_kirim <= hariIni()) || r.status === 'Manual' || r.status === 'Gagal')));
function notifikasi() {
  return ingat('notif:' + S.cabang, () => {
    const a = [];
    if (aku('Owner')) semua('Transaksi').filter(t => t.pengajuan_batal && t.status_nota !== 'Batal' && diCabang(t)).forEach(t => a.push(['ban', `Pengajuan batal ${t.no_nota}`, t.pengajuan_batal, 'nota', t.id]));
    semua('WorkOrder').filter(w => diCabang(w) && telatWo(w)).forEach(w => a.push(['clock', `${(satu('Kendaraan', w.kendaraan_id) || {}).plat} lewat target`, `${w.layanan} · ${w.status}`, 'bukaWo', w.id]));
    const v = new Set(semua('BayarTagihan').filter(b => b.status === 'Menunggu' && diCabang(b)).map(b => b.grup)).size; if (v) a.push(['receipt-text', `${v} bukti bayar menunggu diperiksa`, 'Buka tagihan', 'ke', 'tagihan']);
    const n = reminderTindak().length; if (n) a.push(['megaphone', `${n} pelanggan perlu follow-up`, 'Buka daftar reminder', 'ke', 'reminder']);
    return a;
  });
}

/* ================= 9. GRAFIK (SVG, tanpa pustaka luar) ================= */
const GRAFIK = [];
const grafik = (tinggi, fn, gaya) => { GRAFIK.push(fn); return h`<div class="grafik" data-g="${GRAFIK.length - 1}" style="min-height:${tinggi}px;${gaya || ''}"></div>`; };
function pasangGrafik() { $$('#app-container .grafik').forEach(e => { const f = GRAFIK[e.dataset.g]; if (f) f(e, e.clientWidth); }); }
let ukurLama = 0;
window.addEventListener('resize', () => { if (innerWidth !== ukurLama) { ukurLama = innerWidth; requestAnimationFrame(pasangGrafik); } });

/** Lengkung monoton: tidak pernah melampaui nilai data. */
function lengkung(p) {
  if (p.length < 3) return 'M' + p.map(x => x.join(',')).join('L');
  const n = p.length, m = [], d = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
  let s = 'M' + p[0].join(',');
  for (let i = 0; i < n - 1; i++) { const x = (p[i + 1][0] - p[i][0]) / 3; s += `C${p[i][0] + x},${p[i][1] + m[i] * x} ${p[i + 1][0] - x},${p[i + 1][1] - m[i + 1] * x} ${p[i + 1].join(',')}`; }
  return s;
}
function skala(maks) { if (maks <= 0) return [1, 1]; const p = Math.pow(10, Math.floor(Math.log10(maks / 3))); const l = [1, 2, 2.5, 5, 10].map(x => x * p).find(x => maks / x <= 4) || p * 10; return [Math.max(l, maks < 4 ? 1 : 0), Math.ceil(maks / l) * l]; }

/** Grafik area satu seri dengan garis bidik dan tooltip. d: [{l, v}] */
const gArea = (d, fmt, tinggi) => (e, w) => {
  const H = tinggi || 240, kiri = 54, bw = 26, [l, atas] = skala(Math.max(...d.map(x => x.v), 0)), W = w - kiri - 8;
  const x = i => kiri + (d.length === 1 ? W / 2 : W * i / (d.length - 1)), y = v => 10 + (H - bw - 10) * (1 - v / atas);
  const t = []; for (let v = 0; v <= atas + l / 2; v += l) t.push(v);
  const p = d.map((o, i) => [+x(i).toFixed(1), +y(o.v).toFixed(1)]), g = lengkung(p), langkah = Math.ceil(d.length / Math.max(2, Math.floor(W / 70)));
  e.innerHTML = h`<svg height="${H}" viewBox="0 0 ${w} ${H}" role="img" aria-label="Grafik area, total ${fmt(jumlah(d, o => o.v))}"><defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF8D1B" stop-opacity=".34"/><stop offset="1" stop-color="#FF8D1B" stop-opacity="0"/></linearGradient></defs>
    ${t.map(v => h`<line x1="${kiri}" x2="${w - 8}" y1="${y(v)}" y2="${y(v)}" stroke="var(--border)" ${v ? new Html('stroke-dasharray="4 4"') : ''}/><text x="${kiri - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(v, true)}</text>`)}
    ${d.map((o, i) => i % langkah === 0 ? h`<text x="${x(i)}" y="${H - 4}" text-anchor="${i ? 'middle' : 'start'}">${o.l}</text>` : '')}
    ${d.length > 1 ? h`<path d="${g}L${x(d.length - 1)},${y(0)}L${x(0)},${y(0)}Z" fill="url(#gr)"/><path d="${g}" fill="none" stroke="var(--g1)" stroke-width="2.5"/>` : ''}
    <line class="bidik" y1="10" y2="${H - bw}" stroke="var(--border-kuat)" visibility="hidden"/><circle class="bulat" r="5" fill="var(--g1)" stroke="var(--surface)" stroke-width="2" ${d.length > 1 ? new Html('visibility="hidden"') : h`cx="${p[0][0]}" cy="${p[0][1]}"`}/></svg><div class="tip" hidden></div>`;
  const tip = $('.tip', e), b = $('.bidik', e), c = $('.bulat', e);
  e.onpointermove = e.onpointerdown = ev => {
    const r = e.getBoundingClientRect(), i = Math.max(0, Math.min(d.length - 1, Math.round((ev.clientX - r.left - kiri) / W * (d.length - 1) || 0)));
    b.setAttribute('x1', p[i][0]); b.setAttribute('x2', p[i][0]); c.setAttribute('cx', p[i][0]); c.setAttribute('cy', p[i][1]);
    b.setAttribute('visibility', 'visible'); c.setAttribute('visibility', 'visible');
    tip.hidden = false; tip.textContent = `${d[i].t || d[i].l}: ${fmt(d[i].v)}`; tip.style.left = Math.max(70, Math.min(w - 70, p[i][0])) + 'px'; tip.style.top = Math.max(26, p[i][1] - 12) + 'px';
  };
  e.onpointerleave = () => { tip.hidden = true; b.setAttribute('visibility', 'hidden'); if (d.length > 1) c.setAttribute('visibility', 'hidden'); };
};
const gKilat = d => (e, w) => { const H = 34, m = Math.max(...d, 1), n = Math.min(...d, 0); const p = d.map((v, i) => [2 + (w - 4) * i / Math.max(1, d.length - 1), 3 + (H - 6) * (1 - (v - n) / (m - n || 1))]); e.innerHTML = h`<svg height="${H}" viewBox="0 0 ${w} ${H}" aria-hidden="true"><path d="${lengkung(p)}" fill="none" stroke="var(--g1)" stroke-width="2" stroke-linecap="round"/></svg>`; };

const WARNA_G = ['var(--g1)', 'var(--g2)', 'var(--g3)', 'var(--g4)', 'var(--g5)'];
/** Donat dengan legenda berlabel persen. d: [{nama, v, w}] */
function donat(d, tengah, ket, fmt) {
  const total = jumlah(d, x => x.v);
  if (!total) return kosong('chart-pie', 'Belum ada data', 'Belum ada transaksi pada periode ini.');
  return h`<div class="donat">${grafik(180, (e, w) => {
    const R = w / 2, r = R * 0.62, celah = d.filter(x => x.v).length > 1 ? 0.025 : 0; let s = -Math.PI / 2;
    e.innerHTML = h`<svg height="${w}" viewBox="0 0 ${w} ${w}" role="img" aria-label="${d.map(x => `${x.nama} ${persen(x.v / total * 100)}`).join(', ')}">${d.map(x => {
      const a = x.v / total * Math.PI * 2; if (!a) return ''; const p = s + celah / 2, q = Math.max(p + 0.005, s + a - celah / 2) - (celah ? 0 : 0.0001); s += a;
      const t = (g, j) => `${(R + Math.cos(g) * j).toFixed(2)},${(R + Math.sin(g) * j).toFixed(2)}`, b = q - p > Math.PI ? 1 : 0;
      return h`<path d="M${t(p, R)}A${R},${R} 0 ${b} 1 ${t(q, R)}L${t(q, r)}A${r},${r} 0 ${b} 0 ${t(p, r)}Z" fill="${x.w}" data-t="${x.nama}: ${fmt(x.v)}"/>`;
    })}<text x="${R}" y="${R + 1}" text-anchor="middle" style="font-size:18px;font-weight:700;fill:var(--text)">${tengah}</text><text x="${R}" y="${R + 19}" text-anchor="middle">${ket}</text></svg><div class="tip" hidden></div>`;
    tipData(e);
  }, 'margin:auto')}<div class="legenda">${d.map(x => h`<div><i style="background:${x.w}"></i><span class="isi potong">${x.nama}</span><b class="angka">${persen(x.v / total * 100)}</b></div>`)}</div></div>`;
}
function tipData(e) {
  const tip = $('.tip', e);
  e.onpointermove = e.onpointerdown = ev => { const t = ev.target.closest('[data-t]'); tip.hidden = !t; if (!t) return; const r = e.getBoundingClientRect(); tip.textContent = t.dataset.t; tip.style.left = Math.max(60, Math.min(r.width - 60, ev.clientX - r.left)) + 'px'; tip.style.top = ev.clientY - r.top - 12 + 'px'; };
  e.onpointerleave = () => { tip.hidden = true; };
}
/** Batang berkelompok. label: [..], seri: [{nama, v:[..], w}] */
const gBatang = (label, seri, fmt) => (e, w) => {
  const H = 250, kiri = 54, [l, atas] = skala(Math.max(...seri.flatMap(s => s.v), 0)), W = w - kiri - 4, g = W / label.length, b = Math.min(22, (g * 0.66 - 2 * (seri.length - 1)) / seri.length), y = v => 10 + (H - 36) * (1 - v / atas);
  const t = []; for (let v = 0; v <= atas + l / 2; v += l) t.push(v);
  e.innerHTML = h`<svg height="${H}" viewBox="0 0 ${w} ${H}" role="img" aria-label="Omzet bulanan per cabang">${t.map(v => h`<line x1="${kiri}" x2="${w - 4}" y1="${y(v)}" y2="${y(v)}" stroke="var(--border)" ${v ? new Html('stroke-dasharray="4 4"') : ''}/><text x="${kiri - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(v, true)}</text>`)}
    ${label.map((x, i) => h`<text x="${kiri + g * (i + .5)}" y="${H - 6}" text-anchor="middle">${x}</text>${seri.map((s, j) => { const X = kiri + g * (i + .5) - (b * seri.length + 2 * (seri.length - 1)) / 2 + j * (b + 2), Y = y(s.v[i]), t0 = y(0), r = Math.min(4, b / 2, Math.max(0, t0 - Y)); return h`<path d="M${X},${t0}V${Y + r}Q${X},${Y} ${X + r},${Y}H${X + b - r}Q${X + b},${Y} ${X + b},${Y + r}V${t0}Z" fill="${s.w}"/><rect x="${X - 1}" y="10" width="${b + 2}" height="${t0 - 10}" fill="transparent" data-t="${s.nama}, ${x}: ${fmt(s.v[i])}"/>`; })}`)}</svg><div class="tip" hidden></div>`;
  tipData(e);
};
