'use strict';
/* ================= 24. TAGIHAN ================= */
const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const namaBulan = p => `${BULAN_PANJANG[Number(p.slice(5, 7)) - 1]} ${p.slice(0, 4)}`;
/** Status dihitung ulang di layar, supaya lewat tengah malam pun langsung benar. */
const statusTagihan = t => t.status === 'Belum Bayar' && t.jatuh_tempo < hariIni() ? 'Terlambat' : t.status;
const bisaBayar = t => ['Belum Bayar', 'Terlambat'].includes(t.status);
const namaP = id => (satu('Pelanggan', id) || { nama: '–' }).nama;
const grupBayar = status => ingat('grup:' + status + S.cabang, () => urut([...kelompok(semua('BayarTagihan').filter(b => b.status === status && diCabang(b)), b => b.grup).values()], g => g[0].diperiksa_pada || g[0].dibuat_pada || '', true));
const isiTagihan = b => (satu('Tagihan', b.tagihan_id) || { nama: '–' }).nama;
const kolomTagihan = [['Jatuh tempo', t => tgl(t.jatuh_tempo)], ['Jumlah', t => h`<span class="angka tebal">${rp(t.jumlah)}${t.potongan ? h`<br><small class="redup">potongan ${rp(t.potongan)}</small>` : ''}</span>`, { kanan: 1 }], ['Status', t => lencana(statusTagihan(t))]];

HAL.tagihan = () => {
  const s = S.P.tagihan = Object.assign({ tab: 'tagihan', q: '', status: 'buka' }, S.P.tagihan), semuaT = semua('Tagihan').filter(t => diCabang(t) && t.status !== 'Batal');
  const buka = semuaT.filter(bisaBayar), telat = buka.filter(t => statusTagihan(t) === 'Terlambat'), tunggu = grupBayar('Menunggu'), lunas = grupBayar('Terverifikasi'), r = rentang();
  const masuk = jumlah(semua('BayarTagihan').filter(b => b.status === 'Terverifikasi' && diCabang(b)).filter(b => { const t = lokal(Date.parse(b.diperiksa_pada || kini())).slice(0, 10); return t >= r.a && t <= r.z; }), b => b.jumlah);
  const kpi = (k, i, l, n, b) => h`<div class="${k}"><span class="kotak-ikon">${ik(i)}</span><div><p class="redup">${l}</p><p class="nilai">${n}</p></div><p class="redup kecil">${b}</p></div>`;
  const cocokT = t => { const p = satu('Pelanggan', t.pelanggan_id) || {}; return cocok(s.q, p.nama, p.no_wa, t.nama, t.kode); };
  const isi = {
    tagihan: () => {
      const d = urut(semuaT.filter(t => cocokT(t) && ({ buka: t.status !== 'Lunas' && t.status !== 'Gratis', telat: statusTagihan(t) === 'Terlambat', lunas: t.status === 'Lunas' || t.status === 'Gratis' }[s.status])), t => t.jatuh_tempo, s.status === 'lunas');
      return h`<input id="cari-tagihan" class="input" type="search" placeholder="Cari nama pelanggan atau tagihan" aria-label="Cari tagihan" value="${s.q}" data-input="cariTagihan"><div class="chip-baris">${[['buka', 'Belum lunas'], ['telat', 'Terlambat'], ['lunas', 'Lunas']].map(x => chip('statusT', x[0], s.status === x[0], x[1]))}</div>
      ${d.length ? terbatas('tagihan' + s.status, d, b => tabel([['Pelanggan', t => h`${avatar(namaP(t.pelanggan_id))}<span><b class="tebal">${namaP(t.pelanggan_id)}</b><br><span class="redup kecil">${t.nama}</span></span>`, { utama: 1 }], ...kolomTagihan], b, 'bukaTagihan')) : kosong('file-text', s.q ? 'Tagihan tidak ditemukan' : 'Tidak ada tagihan di sini', s.q ? 'Coba kata kunci lain.' : 'Terbitkan tagihan untuk paket bulanan atau biaya sekali bayar.')}`;
    },
    cek: () => tunggu.length ? h`<div class="daftar">${tunggu.map(g => h`<button class="baris-btn" data-aksi="periksaBukti" data-id="${g[0].grup}">${avatar(namaP(g[0].pelanggan_id))}<span class="isi"><b class="tebal">${namaP(g[0].pelanggan_id)}</b><br><span class="redup kecil">${g.map(isiTagihan).join(', ')}</span></span><b class="angka">${rp(jumlah(g, b => b.jumlah))}</b>${ik('chevron-right', 'k')}</button>`)}</div>` : kosong('list-checks', 'Tidak ada bukti yang menunggu', 'Bukti transfer dari halaman pelanggan akan muncul di sini.'),
    kwitansi: () => lunas.length ? terbatas('kwitansi', lunas, b => h`<div class="daftar">${b.map(g => h`<button class="baris-btn" data-aksi="kwitansi" data-id="${g[0].grup}">${ik('receipt-text')}<span class="isi"><b class="tebal">${g[0].no_kwitansi || 'Menunggu nomor'}</b><br><span class="redup kecil">${namaP(g[0].pelanggan_id)} · ${g.map(isiTagihan).join(', ')}</span></span><b class="angka">${rp(jumlah(g, x => x.jumlah))}</b></button>`)}</div>`) : kosong('receipt-text', 'Belum ada kwitansi', 'Kwitansi terbit setelah pembayaran diterima.'),
    potongan: () => { const d = semua('PotonganTagihan'); return h`${aku('Owner') ? h`<div><button class="tbl tbl-kuat" data-aksi="formPotongan">${ik('plus')}Potongan Baru</button></div>` : ''}<p class="redup">Potongan dihitung otomatis saat tagihan terbit. Tagihan yang sudah terbit tidak berubah.</p>${d.length ? tabel([['Pelanggan', x => h`<b class="tebal">${namaP(x.pelanggan_id)}</b>`, { utama: 1 }], ['Potongan', x => x.tipe === 'Gratis' ? 'Gratis' : x.tipe === 'Persen' ? x.nilai + '%' : rp(x.nilai)], ['Berlaku', x => ({ Semua: 'Semua tagihan', Bulanan: 'Tagihan bulanan', Sekali: 'Sekali bayar' }[x.berlaku] || x.berlaku) + (x.sampai ? ' s.d. ' + tgl(x.sampai) : '')], ['Alasan', x => x.alasan], ['Status', x => lencana(x.aktif ? 'Aktif' : 'Habis', x.aktif ? 'Aktif' : 'Nonaktif')]], d, aku('Owner') ? 'formPotongan' : '') : kosong('tag', 'Belum ada potongan', aku('Owner') ? 'Beri potongan tetap untuk pelanggan armada atau langganan.' : 'Potongan diatur oleh owner.')}`; }
  };
  return h`${kepala('Tagihan', 'Paket bulanan dan biaya di luar nota kasir.', h`<button class="tbl tbl-kuat" data-aksi="formTagihan">${ik('plus')}Terbitkan Tagihan</button>`)}
  <div class="kpi">${kpi('hitam', 'wallet', 'Belum dibayar', rp(jumlah(buka, t => t.jumlah)), `${ang(buka.length)} tagihan`)}${kpi('', 'triangle-alert', 'Terlambat', rp(jumlah(telat, t => t.jumlah)), `${ang(telat.length)} tagihan`)}${kpi('', 'list-checks', 'Perlu diperiksa', ang(tunggu.length), 'Bukti transfer masuk')}${kpi('', 'banknote', 'Diterima', rp(masuk), namaPeriode() + ', di luar omzet nota')}</div>
  <div class="tumpuk"><div class="chip-baris">${[['tagihan', 'Tagihan'], ['cek', `Perlu diperiksa (${tunggu.length})`], ['kwitansi', 'Kwitansi'], ['potongan', 'Potongan']].map(x => chip('tabT', x[0], s.tab === x[0], x[1]))}</div>${isi[s.tab]()}</div>`;
};
AKSI.tabT = e => { S.P.tagihan.tab = e.dataset.v; gambar(); };
AKSI.statusT = e => { S.P.tagihan.status = e.dataset.v; gambar(); };
INPUT.cariTagihan = tunda(e => { S.P.tagihan.q = e.value; gambar(); });

/* Menerbitkan */
let FT = null;
AKSI.formTagihan = e => {
  const awal = hariIni().slice(0, 8) + '01', bln = Array.from({ length: 13 }, (_, i) => plusBulan(awal, i - 1).slice(0, 7));
  const rutin = [...new Set(semua('Tagihan').filter(t => t.jenis === 'Bulanan' && t.status !== 'Batal' && diCabang(t)).map(t => t.pelanggan_id))], akhir = urut(semua('Tagihan').filter(t => t.jenis === 'Bulanan'), t => t.tgl_terbit, true)[0];
  FT = { jenis: 'Bulanan', bulan: new Set([hariIni().slice(0, 7)]), orang: new Set(e.dataset.pelanggan ? [e.dataset.pelanggan] : []), rutin };
  modal({ judul: 'Terbitkan tagihan', form: 'tagihan', lebar: true, isi: h`<div class="tumpuk">${segmen('jenisT', [['Bulanan', 'Bulanan'], ['Sekali', 'Sekali bayar']], 'Bulanan')}
    <div class="kisi2">${bidang('Nama tagihan', inp('nama', akhir ? akhir.nama.replace(/ \S+ \d{4}$/, '') : 'Paket Perawatan', 'required maxlength="80"'))}${bidang('Jumlah per tagihan', inpRp('jumlah', akhir ? akhir.jumlah_asal : '', 'required'))}</div>
    <div id="t-bulanan" class="tumpuk rapat"><b class="kecil">Bulan (satu tagihan per bulan)</b><div class="chip-pilih">${bln.map(b => chip('bulanT', b, FT.bulan.has(b), `${BULAN[b.slice(5) - 1]} ${b.slice(2, 4)}`))}</div><div class="kisi2">${bidang('Jatuh tempo tiap tanggal', inp('hari_tempo', akhir ? Number(akhir.jatuh_tempo.slice(8)) : 10, 'type="number" min="1" max="28"'))}</div></div>
    <div id="t-sekali" class="kisi2" hidden>${bidang('Kode tagihan', inp('kode', '', 'maxlength="30" autocapitalize="characters" placeholder="ACARA-2027"'), 'Satu pelanggan hanya ditagih sekali per kode')}${bidang('Jatuh tempo', h`<input type="date" name="jatuh_tempo" value="${plusHari(hariIni(), 7)}">`)}</div>
    <div class="bidang"><label for="cari-t">Pelanggan</label><div class="pencari"><input id="cari-t" autocomplete="off" placeholder="Ketik nama atau nomor WA" data-input="cariOrangT"><div class="saran" hidden></div></div></div><div id="t-orang"></div>
    ${bidang('Keterangan (opsional)', inp('keterangan', '', 'maxlength="300"'))}${saklar('beri_tahu', 'Beri tahu pelanggan bila pesan otomatis menyala', true)}<div class="galat" data-galat hidden></div></div>`, kaki: h`<span class="isi redup" id="t-ringkas"></span>${kakiForm('Terbitkan')}` });
  orangT();
};
function orangT() {
  const n = FT.orang.size * (FT.jenis === 'Bulanan' ? FT.bulan.size : 1);
  $('#t-orang').innerHTML = h`<div class="chip-pilih">${[...FT.orang].map(id => h`<button type="button" class="chip" data-aksi="buangT" data-id="${id}" aria-label="Hapus ${namaP(id)}">${namaP(id)} ×</button>`)}${FT.rutin.length && FT.rutin.some(id => !FT.orang.has(id)) ? h`<button type="button" class="tbl tbl-garis" data-aksi="rutinT">${ik('users', 'k')}Semua pelanggan rutin (${FT.rutin.length})</button>` : ''}</div>`;
  $('#t-ringkas').textContent = n ? `${n} tagihan akan terbit` : '';
}
AKSI.jenisT = e => { FT.jenis = e.dataset.v; $$('[data-aksi=jenisT]').forEach(b => b.setAttribute('aria-pressed', b === e)); $('#t-bulanan').hidden = FT.jenis !== 'Bulanan'; $('#t-sekali').hidden = FT.jenis === 'Bulanan'; orangT(); };
AKSI.bulanT = e => { const b = e.dataset.v; FT.bulan.has(b) ? FT.bulan.delete(b) : FT.bulan.add(b); e.setAttribute('aria-pressed', FT.bulan.has(b)); orangT(); };
AKSI.rutinT = () => { FT.rutin.forEach(id => FT.orang.add(id)); orangT(); };
AKSI.buangT = e => { FT.orang.delete(e.dataset.id); orangT(); };
INPUT.cariOrangT = e => {
  const s = $('.saran', e.closest('.pencari')), q = e.value.trim();
  if (!q) { s.hidden = true; return; }
  const d = semua('Pelanggan').filter(p => !FT.orang.has(p.id) && cocok(q, p.nama, p.no_wa, tampilWa(p.no_wa))).slice(0, 8);
  s.hidden = false;
  s.innerHTML = d.length ? h`${d.map(p => h`<button type="button" data-aksi="tambahT" data-id="${p.id}"><span class="isi"><b>${p.nama}</b><br><span class="redup kecil">${tampilWa(p.no_wa)}</span></span></button>`)}` : h`<p class="redup" style="padding:12px">Tidak ditemukan.</p>`;
};
AKSI.tambahT = e => { FT.orang.add(e.dataset.id); const c = $('#cari-t'); c.value = ''; $('.saran', c.closest('.pencari')).hidden = true; orangT(); c.focus(); };
function potonganT(id, jenis, asal) {
  const t = hariIni();
  return Math.min(asal, jumlah(semua('PotonganTagihan').filter(p => p.aktif && p.pelanggan_id === id && (!p.mulai || p.mulai <= t) && (!p.sampai || p.sampai >= t) && ['Semua', jenis].includes(p.berlaku)), p => p.tipe === 'Gratis' ? asal : p.tipe === 'Persen' ? Math.floor(asal * p.nilai / 100) : p.nilai));
}
FORM.tagihan = (d, f) => {
  const asal = keAngka(d.jumlah), kode = d.kode.toUpperCase().replace(/[^A-Z0-9-]/g, ''), ids = [...FT.orang], jenis = FT.jenis;
  if (!asal) return galat(f, 'Jumlah tagihan wajib diisi.');
  if (!ids.length) return galat(f, 'Pilih minimal satu pelanggan.');
  if (jenis === 'Bulanan' && !FT.bulan.size) return galat(f, 'Pilih minimal satu bulan.');
  if (jenis === 'Sekali' && (!/[A-Z]/.test(kode) || !d.jatuh_tempo)) return galat(f, 'Kode tagihan harus memuat huruf, dan jatuh tempo wajib diisi.');
  const hari = Math.min(28, Math.max(1, Number(d.hari_tempo) || 10)), bulan = [...FT.bulan].sort();
  const baris = jenis === 'Bulanan' ? bulan.map(b => ({ kode: b, periode: b, nama: `${d.nama.trim()} ${namaBulan(b)}`, jatuh_tempo: `${b}-${String(hari).padStart(2, '0')}` })) : [{ kode, periode: '', nama: d.nama.trim(), jatuh_tempo: d.jatuh_tempo }];
  const sudah = new Set(semua('Tagihan').filter(t => t.status !== 'Batal').map(t => t.pelanggan_id + '|' + t.kode)), lokalT = [];
  ids.forEach(id => baris.forEach(b => { if (sudah.has(id + '|' + b.kode)) return; const pot = potonganT(id, jenis, asal); lokalT.push(Object.assign({ id: 'baru-' + uuid(), pelanggan_id: id, cabang_id: (satu('Pelanggan', id) || {}).cabang_asal_id, jenis, jumlah_asal: asal, potongan: pot, jumlah: asal - pot, status: asal - pot ? 'Belum Bayar' : 'Gratis', tgl_terbit: hariIni() }, b)); }));
  if (!lokalT.length) return galat(f, 'Semua pelanggan ini sudah punya tagihan tersebut.');
  tutupModal();
  kirim('terbitkanTagihan', { jenis, nama: d.nama, jumlah: asal, bulan, hari_tempo: hari, kode, jatuh_tempo: d.jatuh_tempo, pelanggan_ids: ids, keterangan: d.keterangan, beri_tahu: d.beri_tahu }, { Tagihan: lokalT }, { pesan: `${lokalT.length} tagihan diterbitkan`, sukses: x => { if (x.lewat) toast(`${x.lewat} dilewati karena sudah pernah terbit`); } });
};

/* Membayar, mengubah, membatalkan */
AKSI.bukaTagihan = e => {
  const t = satu('Tagihan', e.dataset.id); if (!t) return;
  const b = semua('BayarTagihan').filter(x => x.tagihan_id === t.id);
  if (t.status === 'Lunas') { const l = b.find(x => x.status === 'Terverifikasi'); if (l) return bukaKwitansi(l.grup); }
  if (t.status === 'Menunggu Verifikasi') { const l = b.find(x => x.status === 'Menunggu'); if (l) return AKSI.periksaBukti({ dataset: { id: l.grup } }); }
  bayarTagihanP(t.pelanggan_id, t.id, t.cabang_id);
};
function bayarTagihanP(pid, tid, cabang) {
  const p = satu('Pelanggan', pid) || {}, d = urut(milik('Tagihan', 'pelanggan_id', pid).filter(t => (bisaBayar(t) || t.id === tid) && t.cabang_id === cabang), t => t.jatuh_tempo), antre = d.some(t => t._antre);
  if (!d.length) return;
  modal({ judul: 'Tagihan ' + (p.nama || ''), form: 'bayarTagihan', isi: h`<div class="tumpuk">${antre ? h`<div class="catatan biru">${ik('cloud-upload')}<span>Tagihan sedang dikirim ke server. Buka lagi sebentar untuk menerima pembayaran.</span></div>` : ''}
    <div class="daftar">${d.map(t => h`<div><label class="baris-tagih"><span class="pilih"><input type="checkbox" name="t|${t.id}" value="${t.jumlah}" data-ubah="pilihTagihan" aria-label="${t.nama}" ${t.id === tid || !tid ? new Html('checked') : ''} ${bisaBayar(t) ? '' : new Html('disabled')}></span><span class="isi"><b class="tebal">${t.nama}</b><br><span class="redup kecil">Jatuh tempo ${tgl(t.jatuh_tempo)}${t.alasan_potongan ? ' · ' + t.alasan_potongan : ''}</span></span><span class="kanan"><b class="angka">${rp(t.jumlah)}</b><br>${lencana(statusTagihan(t))}</span></label>${bisaBayar(t) && !t._antre ? h`<button type="button" class="tbl tbl-ikon tbl-garis" data-aksi="ubahTagihan" data-id="${t.id}" aria-label="Ubah ${t.nama}">${ik('pencil', 'k')}</button>` : ''}</div>`)}</div>
    <div class="kartu lembut baris antara"><span>Total dipilih</span><b class="total angka" id="t-total">${rp(jumlah(d.filter(t => bisaBayar(t) && (t.id === tid || !tid)), t => t.jumlah))}</b></div>
    <div class="kisi2">${bidang('Uang diterima', inpRp('jumlah', jumlah(d.filter(t => bisaBayar(t) && (t.id === tid || !tid)), t => t.jumlah), 'required'))}${bidang('Metode', h`<select name="metode">${pilihan(['Transfer', 'Tunai', 'QRIS', 'Kartu'].map(m => [m, m]))}</select>`)}${bidang('Nomor referensi (opsional)', inp('no_referensi', '', 'maxlength="60"'))}</div><div class="galat" data-galat hidden></div></div>`,
    kaki: antre ? h`<button type="button" class="tbl tbl-garis" data-aksi="tutup">Tutup</button>` : h`<button type="button" class="tbl tbl-merah" data-aksi="batalTagihan">Batalkan</button>${p.no_wa ? tombolWa(p, pesan('pesan_tagihan', p, null, { daftar: d.filter(bisaBayar).map(t => `• ${t.nama}: ${rp(t.jumlah)}, jatuh tempo ${tgl(t.jatuh_tempo)}`).join('\n'), jumlah: rp(jumlah(d.filter(bisaBayar), t => t.jumlah)) }), 'Kirim WA', 'tbl-garis') : ''}<button class="tbl tbl-kuning">${ik('wallet')}Terima Pembayaran</button>` });
}
const tercentang = () => $$('#modal input[name^="t|"]:checked').map(c => c.name.slice(2));
UBAH.pilihTagihan = () => { const n = jumlah(tercentang().map(id => satu('Tagihan', id)).filter(Boolean), t => t.jumlah); $('#t-total').textContent = rp(n); $('#modal [name=jumlah]').value = ang(n); };
FORM.bayarTagihan = (d, f) => {
  const t = urut(tercentang().map(id => satu('Tagihan', id)).filter(Boolean), x => x.jatuh_tempo), total = jumlah(t, x => x.jumlah), n = keAngka(d.jumlah), grup = uuid();
  if (!t.length) return galat(f, 'Centang tagihan yang dibayar.');
  if (n < total) return galat(f, `Uang diterima kurang dari ${rp(total)}. Kurangi centangnya bila hanya membayar sebagian.`);
  kirim('bayarTagihan', { id: grup, tagihan_ids: t.map(x => x.id), jumlah: n, metode: d.metode, no_referensi: d.no_referensi }, {
    Tagihan: t.map(x => ({ id: x.id, status: 'Lunas', tgl_lunas: hariIni() })),
    BayarTagihan: t.map((x, i) => ({ id: i ? 'baru-' + uuid() : grup, tagihan_id: x.id, pelanggan_id: x.pelanggan_id, cabang_id: x.cabang_id, grup, jumlah: x.jumlah + (i === t.length - 1 ? n - total : 0), metode: d.metode, status: 'Terverifikasi', tanggal: hariIni(), diperiksa_pada: kini() }))
  }, { pesan: 'Pembayaran diterima' });
  bukaKwitansi(grup);
};
AKSI.ubahTagihan = e => { const t = satu('Tagihan', e.dataset.id); modal({ judul: 'Ubah tagihan', form: 'ubahTagihan', isi: h`<div class="tumpuk"><input type="hidden" name="id" value="${t.id}"><p><b>${namaP(t.pelanggan_id)}</b><br><span class="redup">${t.nama}</span></p><div class="kisi2">${bidang('Jumlah yang ditagih', inpRp('jumlah', t.jumlah, 'required'))}${bidang('Jatuh tempo', h`<input type="date" name="jatuh_tempo" required value="${t.jatuh_tempo}">`)}</div>${bidang('Keterangan', inp('keterangan', t.keterangan, 'maxlength="300"'))}<div class="galat" data-galat hidden></div></div>`, kaki: kakiForm() }); };
FORM.ubahTagihan = (d, f) => { const n = keAngka(d.jumlah), t = satu('Tagihan', d.id); if (!n) return galat(f, 'Jumlah tagihan wajib diisi.'); tutupModal(); kirim('ubahTagihan', Object.assign(d, { jumlah: n }), { Tagihan: [{ id: d.id, jumlah: n, jumlah_asal: n + (t.potongan || 0), jatuh_tempo: d.jatuh_tempo, keterangan: d.keterangan, status: d.jatuh_tempo < hariIni() ? 'Terlambat' : 'Belum Bayar' }] }, { pesan: 'Tagihan diubah' }); };
AKSI.batalTagihan = () => { const ids = tercentang(); if (!ids.length) return toast('Centang tagihan yang dibatalkan.', 'salah'); modal({ judul: `Batalkan ${ids.length} tagihan`, form: 'batalTagihan', isi: h`<div class="tumpuk"><input type="hidden" name="ids" value="${ids.join(',')}"><ul style="margin:0;padding-left:18px">${ids.map(id => h`<li>${(satu('Tagihan', id) || {}).nama}</li>`)}</ul>${bidang('Alasan', h`<textarea name="alasan" required maxlength="300"></textarea>`)}</div>`, kaki: h`<button type="button" class="tbl tbl-garis" data-aksi="tutup">Kembali</button><button class="tbl tbl-merah">Batalkan tagihan</button>` }); };
FORM.batalTagihan = d => { const ids = d.ids.split(','); tutupModal(); kirim('batalkanTagihan', { ids, alasan: d.alasan }, { Tagihan: ids.map(id => ({ id, status: 'Batal' })) }, { pesan: 'Tagihan dibatalkan' }); };

/* Memeriksa bukti transfer */
AKSI.periksaBukti = e => {
  const grup = e.dataset.id;
  modal(() => {
    const g = semua('BayarTagihan').filter(b => b.grup === grup), a = g.find(b => b.id === grup) || g[0]; if (!a) return null;
    if (a.status !== 'Menunggu') return { judul: 'Bukti pembayaran', isi: h`<p>Bukti ini sudah ${a.status === 'Ditolak' ? 'ditolak' : 'diterima'}.</p>`, kaki: h`<button type="button" class="tbl tbl-garis" data-aksi="tutup">Tutup</button>` };
    const total = jumlah(g.map(b => satu('Tagihan', b.tagihan_id)).filter(Boolean), t => t.jumlah), dibayar = jumlah(g, b => b.jumlah);
    return { judul: 'Periksa bukti bayar', form: 'verifikasi', isi: h`<div class="tumpuk"><input type="hidden" name="grup" value="${grup}"><div class="baris antara"><b style="font-size:16px">${namaP(a.pelanggan_id)}</b><span class="redup">${tgl(a.tanggal)}</span></div>
      <button type="button" class="foto" style="aspect-ratio:4/3" data-aksi="lihatFoto" data-kunci="tagihan:${a.id}" data-judul="Bukti transfer">${foto('tagihan:' + a.id, 'Bukti transfer')}</button>
      <div class="kartu lembut">${g.map(b => h`<div class="nota-baris"><span>${isiTagihan(b)}</span><span class="angka">${rp((satu('Tagihan', b.tagihan_id) || {}).jumlah)}</span></div>`)}<div class="nota-baris garis-atas"><b>Ditransfer</b><b class="angka">${rp(dibayar)}</b></div>${dibayar > total ? h`<p class="redup kecil">Lebih ${rp(dibayar - total)}, dicatat di tagihan terakhir.</p>` : ''}</div>${a.no_referensi ? h`<p class="redup">Referensi: ${a.no_referensi}</p>` : ''}
      ${bidang('Alasan bila ditolak', inp('catatan', '', 'maxlength="300" placeholder="Contoh: foto buram"'))}<div class="galat" data-galat hidden></div></div>`, kaki: h`<button type="button" class="tbl tbl-merah" data-aksi="tolakBukti">Tolak</button><button class="tbl tbl-kuning">${ik('check')}Terima</button>` };
  });
};
FORM.verifikasi = d => { putusBukti(d.grup, true); bukaKwitansi(d.grup); };
AKSI.tolakBukti = e => { const f = e.closest('form'), c = f.catatan.value.trim(); if (!c) return galat(f, 'Isi alasan penolakan dulu.'); const id = f.grup.value; tutupModal(); putusBukti(id, false, c); };
function putusBukti(grup, terima_, catatan) {
  const g = semua('BayarTagihan').filter(b => b.grup === grup);
  kirim('verifikasiTagihan', { grup, terima: terima_, catatan }, { BayarTagihan: g.map(b => ({ id: b.id, status: terima_ ? 'Terverifikasi' : 'Ditolak', catatan: catatan || '', diperiksa_pada: kini() })), Tagihan: g.map(b => satu('Tagihan', b.tagihan_id)).filter(Boolean).map(t => ({ id: t.id, status: terima_ ? 'Lunas' : t.jatuh_tempo < hariIni() ? 'Terlambat' : 'Belum Bayar' })) }, { pesan: terima_ ? 'Pembayaran diterima' : 'Bukti ditolak' });
}

/* Kwitansi */
AKSI.kwitansi = e => bukaKwitansi(e.dataset.id);
function dataKwitansi(grup) {
  const g = semua('BayarTagihan').filter(b => b.grup === grup); if (!g.length) return null;
  const a = g.find(b => b.no_kwitansi) || g[0], p = satu('Pelanggan', a.pelanggan_id) || {}, c = satu('Cabang', a.cabang_id) || {};
  return { no: a.no_kwitansi, qr: a.no_kwitansi ? (S.url || alamatSini()) + '#k=' + a.no_kwitansi + '.' + a.kode_qr : '', tanggal: lokal(Date.parse(a.diperiksa_pada || kini())).slice(0, 10), metode: a.metode, nama: p.nama, p, jumlah: jumlah(g, b => b.jumlah), daftar: urut(g, b => (satu('Tagihan', b.tagihan_id) || {}).jatuh_tempo).map(b => ({ nama: isiTagihan(b), jumlah: b.jumlah })), studio: S.set.nama_studio, cabang: c.nama, alamat: c.alamat };
}
function bukaKwitansi(grup) {
  modal(() => {
    const d = dataKwitansi(grup); if (!d) return null;
    return { judul: d.no ? 'Kwitansi ' + d.no : 'Pembayaran diterima', isi: h`<div class="tumpuk">${d.no ? '' : h`<div class="catatan biru">${ik('cloud-upload')}<span>Pembayaran sudah dicatat. Nomor kwitansi muncul begitu server menjawab.</span></div>`}<div class="baris antara"><div><b style="font-size:16px">${d.nama}</b><p class="redup">${tgl(d.tanggal)} · ${d.metode}</p></div>${d.qr ? h`<div class="qr">${qrSvg(d.qr)}</div>` : ''}</div><div class="kartu lembut">${d.daftar.map(x => h`<div class="nota-baris"><span>${x.nama}</span><span class="angka">${rp(x.jumlah)}</span></div>`)}<div class="nota-baris garis-atas"><b>Total</b><b class="angka" style="font-size:18px">${rp(d.jumlah)}</b></div></div></div>`,
      kaki: h`<button type="button" class="tbl tbl-garis" data-aksi="tutup">Tutup</button>${d.no ? h`${d.p.no_wa ? tombolWa(d.p, pesan('pesan_tagihan_lunas', d.p, null, { jumlah: rp(d.jumlah), daftar: d.daftar.map(x => x.nama).join(', '), kwitansi: d.no, link: d.qr }), 'Kirim WA', 'tbl-garis') : ''}<button type="button" class="tbl tbl-kuning" data-aksi="pdfKwitansi" data-id="${grup}">${ik('download')}PDF</button>` : ''}` };
  }, true);
}
AKSI.pdfKwitansi = e => pdfKwitansi(dataKwitansi(e.dataset.id));
function pdfKwitansi(d) {
  const p = new Pdf(); let y = 60;
  p.kotak(0, 0, 595, 8, '#FF8D1B').teks(d.studio, 48, y, { u: 20, b: 1 }).teks('KWITANSI', 547, y, { u: 20, b: 1, r: 'kanan' });
  p.teks([d.cabang, d.alamat].filter(Boolean).join(' · '), 48, y += 18, { w: '#6B6B6B', maks: 330 }).teks(d.no, 547, y, { b: 1, r: 'kanan' }); p.teks(tgl(d.tanggal), 547, y += 15, { w: '#6B6B6B', r: 'kanan' });
  p.garis(48, y += 18, 547); p.teks('Sudah terima dari', 48, y += 22, { w: '#6B6B6B' }).teks('Metode', 380, y, { w: '#6B6B6B' }); p.teks(d.nama, 48, y += 16, { u: 13, b: 1, maks: 320 }).teks(d.metode, 380, y, { u: 13, b: 1 });
  p.kotak(48, y += 22, 499, 24, '#F3F3F3'); p.teks('Untuk pembayaran', 58, y + 16, { b: 1 }).teks('Jumlah', 537, y + 16, { b: 1, r: 'kanan' }); y += 24;
  d.daftar.forEach(x => { if (y > 640) { p.baru(); y = 50; } y += 22; p.teks(x.nama, 58, y, { maks: 350 }).teks(rp(x.jumlah), 537, y, { r: 'kanan' }); p.garis(48, y + 8, 547); });
  y += 34; p.teks('Total', 340, y, { u: 14, b: 1 }).teks(rp(d.jumlah), 537, y, { u: 14, b: 1, r: 'kanan' }); p.teks('LUNAS', 340, y + 24, { u: 12, b: 1, w: '#137A4B' });
  if (d.qr) { p.qr(d.qr, 48, y - 10, 84); p.teks('Pindai untuk memeriksa keaslian kwitansi.', 48, y + 90, { u: 9, w: '#6B6B6B' }); }
  p.teks('Terima kasih atas kepercayaan Anda.', 48, 800, { w: '#6B6B6B' });
  unduh(p.blob(), `Kwitansi ${d.no}.pdf`); toast('PDF kwitansi dibuat');
}

/* Potongan tetap (owner) */
AKSI.formPotongan = e => { const x = satu('PotonganTagihan', e.dataset.id) || { tipe: 'Persen', berlaku: 'Semua', aktif: true }; modal({ judul: x.id ? 'Ubah potongan' : 'Potongan baru', form: 'potongan', isi: h`<div class="tumpuk"><input type="hidden" name="id" value="${x.id}">${pencari('pelanggan', 'pelanggan_id', x.pelanggan_id, x.pelanggan_id ? namaP(x.pelanggan_id) : '', 'Pelanggan')}<div class="kisi2">${bidang('Jenis', h`<select name="tipe">${pilihan([['Persen', 'Persen'], ['Nominal', 'Rupiah'], ['Gratis', 'Gratis']], x.tipe)}</select>`)}${bidang('Nilai', inpRp('nilai', x.nilai || ''), 'Angka persen atau rupiah. Kosongkan bila gratis.')}${bidang('Berlaku untuk', h`<select name="berlaku">${pilihan([['Semua', 'Semua tagihan'], ['Bulanan', 'Tagihan bulanan'], ['Sekali', 'Sekali bayar']], x.berlaku)}</select>`)}${bidang('Berlaku sampai', h`<input type="date" name="sampai" value="${x.sampai}">`, 'Kosong berarti seterusnya')}</div>${bidang('Alasan', inp('alasan', x.alasan, 'required maxlength="100" placeholder="Langganan armada"'))}${saklar('aktif', 'Potongan aktif', x.aktif)}<div class="galat" data-galat hidden></div></div>`, kaki: kakiForm() }); };
FORM.potongan = (d, f) => { d.nilai = d.tipe === 'Gratis' ? 0 : keAngka(d.nilai); if (!d.pelanggan_id) return galat(f, 'Pilih pelanggan dari daftar.'); if (d.tipe !== 'Gratis' && !d.nilai) return galat(f, 'Nilai potongan wajib diisi.'); if (d.tipe === 'Persen' && d.nilai > 100) return galat(f, 'Persen maksimal 100.'); d.id = d.id || uuid(); tutupModal(); kirim('simpanPotongan', d, { PotonganTagihan: [d] }, { pesan: 'Potongan disimpan' }); };

/* Tab tagihan di detail pelanggan */
function tagihanPelanggan(p) {
  const d = urut(milik('Tagihan', 'pelanggan_id', p.id).filter(t => t.status !== 'Batal'), t => t.jatuh_tempo, true);
  return h`<div><button class="tbl tbl-garis" data-aksi="formTagihan" data-pelanggan="${p.id}">${ik('plus')}Terbitkan tagihan</button></div>${d.length ? tabel([['Tagihan', t => h`<b class="tebal">${t.nama}</b>`, { utama: 1 }], ...kolomTagihan], d, 'bukaTagihan') : kosong('file-text', 'Belum ada tagihan', 'Tagihan paket bulanan pelanggan ini akan muncul di sini.')}`;
}

/* ================= 25. KONTAK & PESAN (CRM) ================= */
const PK = { pilih: new Set(), cek: null };
const kontakAktif = () => ingat('kontak', () => semua('CRM_Kontak').filter(k => !k.digabung_ke));
const menolak = k => k.opt_out || (k.sumber === 'pelanggan' && !(satu('Pelanggan', k.ref_id) || {}).izin_wa);
const duplikat = () => ingat('duplikat', () => { const h_ = new Set(); [['no_wa'], ['email']].forEach(([f]) => kelompok(kontakAktif().filter(k => k[f]), k => k[f]).forEach(g => { if (g.length > 1) g.forEach(k => h_.add(k.id)); })); return h_; });
const segmenK = k => k.sumber === 'pelanggan' ? (satu('Pelanggan', k.ref_id) || {}).segmen || 'Pelanggan' : k.segmen;
const tagK = k => String(k.tag || '').split(',').map(x => x.trim()).filter(Boolean);
function saringKontak(s) {
  return kontakAktif().filter(k => cocok(s.q, k.nama, k.email, k.no_wa, tampilWa(k.no_wa), k.tag) && (!s.seg || segmenK(k) === s.seg) && (!s.tag || tagK(k).includes(s.tag)) && (!s.st || { belum: k.no_wa && !k.status_wa, ada: k.status_wa === 'Terdaftar', bukan: k.status_wa === 'Tidak Terdaftar', tolak: menolak(k), ganda: duplikat().has(k.id), kosong: !k.no_wa }[s.st]));
}
HAL.crm = () => {
  const s = S.P.crm = Object.assign({ tab: 'kontak', q: '', seg: '', tag: '', st: '' }, S.P.crm), a = kontakAktif();
  if (s.tab === 'antrean') muatAntrean();
  const isi = {
    kontak: () => {
      const d = urut(saringKontak(s), k => k.nama.toLowerCase()), seg = [...kelompok(a, segmenK).entries()], tag = [...new Set(a.flatMap(tagK))].sort(), n = PK.pilih.size, semuaP = d.length && d.every(k => PK.pilih.has(k.id));
      const st = [['', 'Semua status'], ['ada', 'Terdaftar WhatsApp'], ['bukan', 'Bukan WhatsApp'], ['belum', 'Belum dicek'], ['tolak', 'Tidak mau dikirimi pesan'], ['ganda', `Mungkin ganda (${duplikat().size})`], ['kosong', 'Tanpa nomor WA']];
      return h`<div class="kpi">${[['hitam', 'contact-round', 'Kontak', a.length, `${ang(a.filter(k => k.email).length)} punya email`], ['', 'smartphone', 'Terdaftar WA', a.filter(k => k.status_wa === 'Terdaftar').length, `${ang(a.filter(k => k.no_wa && !k.status_wa).length)} belum dicek`], ['', 'send', 'Dihubungi 30 hari', a.filter(k => k.terakhir_dihubungi > new Date(Date.now() - 2592e6).toISOString()).length, 'Pesan otomatis dan catatan'], ['', 'ban', 'Menolak pesan', a.filter(menolak).length, 'Tidak ikut blast']].map(x => h`<div class="${x[0]}"><span class="kotak-ikon">${ik(x[1])}</span><div><p class="redup">${x[2]}</p><p class="nilai">${ang(x[3])}</p></div><p class="redup kecil">${x[4]}</p></div>`)}</div>
      <input id="cari-kontak" class="input" type="search" placeholder="Cari nama, email, nomor, atau tag" aria-label="Cari kontak" value="${s.q}" data-input="cariKontak">
      <div class="chip-baris">${chip('segK', '', !s.seg, `Semua (${ang(a.length)})`)}${seg.map(x => chip('segK', x[0], s.seg === x[0], `${x[0]} (${ang(x[1].length)})`))}</div>
      <div class="kisi2">${bidang('Status WhatsApp', h`<select id="k-st" data-ubah="stK">${pilihan(st, s.st)}</select>`)}${bidang('Tag', h`<select id="k-tag" data-ubah="tagK">${pilihan([['', 'Semua tag']].concat(tag.map(t => [t, t])), s.tag)}</select>`)}</div>
      ${PK.cek ? h`<div class="catatan biru">${ik('loader-circle', 'putar')}<span class="isi">Mengecek nomor WhatsApp ${ang(PK.cek.n)} dari ${ang(PK.cek.total)}</span></div>` : ''}
      ${n ? h`<div class="bilah-massal"><b class="isi">${ang(n)} dipilih</b>${aku('Owner') ? h`<button class="tbl" data-aksi="blastPilih">${ik('megaphone', 'k')}Blast</button>` : ''}<button class="tbl" data-aksi="tagMassal">${ik('tag', 'k')}Tag</button><button class="tbl" data-aksi="cekWa">${ik('smartphone', 'k')}Cek WA</button><button class="tbl" data-aksi="tolakMassal">${ik('ban', 'k')}Jangan dikirimi</button><button class="tbl" data-aksi="lepasPilih">Batal</button></div>` : ''}
      ${d.length ? h`<div class="baris antara bungkus"><button class="tbl tbl-teks" style="padding-left:0" data-aksi="pilihSemua">${semuaP ? 'Lepas semua' : `Pilih semua ${ang(d.length)} kontak`}</button>${!n && a.some(k => k.no_wa && !k.status_wa) && S.waAktif ? h`<button class="tbl tbl-teks" data-aksi="cekWa">${ik('smartphone', 'k')}Cek nomor yang belum dicek</button>` : ''}</div>
      ${terbatas('kontak', d, b => tabel([['Kontak', k => h`<label class="pilih"><input type="checkbox" data-aksi="pilihK" data-id="${k.id}" aria-label="Pilih ${k.nama}" ${PK.pilih.has(k.id) ? new Html('checked') : ''}></label>${avatar(k.nama)}<span><b class="tebal">${k.nama}</b><br><span class="redup kecil">${segmenK(k)}</span></span>`, { utama: 1 }], ['WhatsApp', k => k.no_wa ? h`<span class="angka">${tampilWa(k.no_wa)}${menolak(k) ? h`<br><small style="color:var(--merah-teks)">Menolak pesan</small>` : k.status_wa ? h`<br><small class="redup">${k.status_wa === 'Terdaftar' ? 'Terdaftar' : 'Bukan WhatsApp'}</small>` : ''}</span>` : '–'], ['Email', k => h`<span style="overflow-wrap:anywhere">${k.email || '–'}</span>`], ['Tag', k => tagK(k).length ? h`<span>${tagK(k).slice(0, 3).map(t => h`${lencana(t)} `)}</span>` : '–'], ['Terakhir dihubungi', k => k.terakhir_dihubungi ? tgl(lokal(Date.parse(k.terakhir_dihubungi))) : 'Belum pernah']], b, 'kontak'))}` : kosong('contact-round', 'Kontak tidak ditemukan', s.q || s.seg || s.tag || s.st ? 'Coba saringan lain.' : 'Pelanggan baru otomatis menjadi kontak.')}`;
    },
    blast: () => {
      const d = urut(semua('BlastWA'), b => b.dibuat_pada || '', true);
      return h`${S.waAktif ? '' : h`<div class="catatan">${ik('message-circle')}<span class="isi">Nyalakan WhatsApp dan isi token Fonnte dulu sebelum mengirim blast.</span><button class="tbl tbl-garis" data-aksi="ke" data-ke="pengaturan" data-tab="wa">Atur</button></div>`}
      ${d.length ? h`<div class="tumpuk">${d.slice(0, 50).map(b => { const sls = b.terkirim + b.gagal + b.batal, p = b.total ? sls / b.total * 100 : 0; return h`<article class="kartu tumpuk rapat"><div class="baris antara bungkus"><b style="font-size:16px">${b.judul}</b>${lencana(b.status)}</div><p class="redup kecil potong">${b.pesan}</p><div class="batang" role="progressbar" aria-valuenow="${Math.round(p)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div><p class="redup kecil">${ang(b.terkirim)} terkirim, ${ang(b.gagal)} gagal, ${ang(Math.max(0, b.total - sls))} tersisa dari ${ang(b.total)}. Kelompok ${b.ukuran_batch}, jeda ${b.jeda} detik.</p>${b.status === 'Berjalan' && !b._antre ? h`<div class="baris bungkus" style="gap:8px"><button class="tbl tbl-kuning" data-aksi="lanjutBlast" data-id="${b.id}">${ik('play', 'k')}<span>Kirim kelompok berikutnya</span></button><button class="tbl tbl-merah" data-aksi="hentiBlast" data-id="${b.id}">Hentikan</button></div><p class="redup kecil">Tanpa ditekan pun server mengirim satu kelompok tiap menit, walau halaman ini ditutup.</p>` : ''}</article>`; })}</div>` : kosong('megaphone', 'Belum ada blast', 'Kirim promo atau pengumuman ke banyak kontak sekaligus, sedikit demi sedikit supaya nomor aman.')}`;
    },
    antrean: () => {
      const q = s.antrean; if (!q) return h`<div class="kerangka" style="height:220px"></div>`;
      return h`<div class="kpi">${[['hitam', 'Menunggu', q.ringkas.Antri + q.ringkas.Mengirim], ['', 'Terkirim', q.ringkas.Terkirim], ['', 'Gagal', q.ringkas.Gagal], ['', 'Dibatalkan', q.ringkas.Batal]].map(x => h`<div class="${x[0]}"><p class="redup">${x[1]}</p><p class="nilai">${ang(x[2])}</p></div>`)}</div>
      <div class="baris bungkus" style="gap:8px"><button class="tbl tbl-garis" data-aksi="segarAntrean">${ik('refresh-cw')}Perbarui</button>${aku('Owner') && q.ringkas.Gagal ? h`<button class="tbl tbl-garis" data-aksi="ulangAntrean">${ik('rotate-ccw')}Ulangi yang gagal</button>` : ''}</div>
      ${q.baris.length ? tabel([['Penerima', x => h`<span><b class="tebal">${x.nama || x.tujuan}</b><br><span class="redup kecil">${x.kanal === 'WA' ? tampilWa(x.tujuan) : x.tujuan}</span></span>`, { utama: 1 }], ['Kejadian', x => x.event], ['Waktu', x => h`<span class="angka">${tglPendek(lokal(Date.parse(x.waktu)).slice(0, 10))}, ${jam(lokal(Date.parse(x.waktu)))}</span>`], ['Status', x => h`<span>${lencana(x.status, x.status === 'Antri' ? 'Menunggu' : '')}${x.respon ? h`<br><small class="redup">${x.respon}</small>` : ''}</span>`]], q.baris) : kosong('inbox', 'Belum ada pesan', 'Pesan otomatis yang terkirim akan tercatat di sini.')}`;
    }
  };
  if (!isi[s.tab] || (s.tab === 'blast' && !aku('Owner'))) s.tab = 'kontak';
  const tombol = s.tab === 'blast' ? h`<button class="tbl tbl-kuat" data-aksi="formBlast" ${S.waAktif ? '' : new Html('disabled')}>${ik('megaphone')}Blast Baru</button>` : s.tab === 'kontak' ? h`<div class="baris" style="gap:8px">${aku('Owner') ? h`<button class="tbl tbl-garis" data-aksi="menuKontak" aria-haspopup="true">${ik('upload')}Impor & ekspor</button>` : ''}<button class="tbl tbl-kuat" data-aksi="formKontak">${ik('user-plus')}Kontak Baru</button></div>` : '';
  return h`${kepala('Kontak & Pesan', 'Semua kontak, blast WhatsApp, dan riwayat pengiriman.', tombol)}<div class="tumpuk"><div class="chip-baris">${[['kontak', 'Kontak'], ...(aku('Owner') ? [['blast', 'Blast']] : []), ['antrean', 'Antrean pesan']].map(x => chip('tabK', x[0], s.tab === x[0], x[1]))}</div>${isi[s.tab]()}</div>`;
};
AKSI.tabK = e => { S.P.crm.tab = e.dataset.v; gambar(true); };
AKSI.segK = e => { S.P.crm.seg = e.dataset.v; gambar(); };
UBAH.stK = e => { S.P.crm.st = e.value; gambar(); };
UBAH.tagK = e => { S.P.crm.tag = e.value; gambar(); };
INPUT.cariKontak = tunda(e => { S.P.crm.q = e.value; gambar(); });
AKSI.pilihK = e => { PK.pilih.has(e.dataset.id) ? PK.pilih.delete(e.dataset.id) : PK.pilih.add(e.dataset.id); gambar(); };
AKSI.pilihSemua = () => { const d = saringKontak(S.P.crm), semuaP = d.every(k => PK.pilih.has(k.id)); d.forEach(k => semuaP ? PK.pilih.delete(k.id) : PK.pilih.add(k.id)); gambar(); };
AKSI.lepasPilih = () => { PK.pilih.clear(); gambar(); };
AKSI.menuKontak = e => lepas(e, h`<button class="item" data-aksi="imporKontak">${ik('upload')}Impor dari CSV</button><button class="item" data-aksi="contohKontak">${ik('download')}Unduh contoh CSV</button><button class="item" data-aksi="eksporKontak">${ik('sheet')}Ekspor ke Excel</button>`);

/* Detail kontak */
AKSI.kontak = e => bukaKontak(e.dataset.id);
const riwayatK = new Map();
function bukaKontak(id) {
  panggil('crmDetail', { id }).then(r => { riwayatK.set(id, r.data); if (modalSegar) modalSegar(); }).catch(x => { if (!riwayatK.has(id)) { riwayatK.set(id, []); toast(x.message, 'salah'); if (modalSegar) modalSegar(); } });
  modal(() => {
    const k = satu('CRM_Kontak', id); if (!k) return null;
    const w = riwayatK.get(id), kembar = kontakAktif().filter(x => x.id !== id && ((k.no_wa && x.no_wa === k.no_wa) || (k.email && x.email === k.email)));
    return { judul: k.nama, isi: h`<div class="tumpuk"><div class="baris">${avatar(k.nama)}<div class="isi"><p>${k.no_wa ? tampilWa(k.no_wa) : 'Tanpa nomor WA'} ${k.status_wa ? lencana(k.status_wa, k.status_wa === 'Terdaftar' ? 'WhatsApp' : 'Bukan WhatsApp') : ''}</p><p class="redup" style="overflow-wrap:anywhere">${k.email || 'Tanpa email'}</p></div></div>
      ${menolak(k) ? h`<div class="catatan merah">${ik('ban')}<span>Kontak ini tidak mau dikirimi pesan dan tidak pernah ikut blast.</span></div>` : ''}
      <p>${lencana(segmenK(k))} ${tagK(k).map(t => h`${lencana(t)} `)}</p>${k.catatan ? h`<p style="white-space:pre-wrap">${k.catatan}</p>` : ''}
      ${kembar.length ? h`<div class="catatan">${ik('triangle-alert')}<div class="isi"><b>Mungkin orang yang sama</b>${kembar.map(x => h`<div class="baris antara"><span>${x.nama} (${segmenK(x)})</span>${aku('Owner') ? h`<button type="button" class="tbl tbl-teks" data-aksi="gabungK" data-id="${x.id}" data-ke="${id}">Gabungkan</button>` : ''}</div>`)}</div></div>` : ''}
      <div><h3 class="judul-kartu">Riwayat</h3>${!w ? h`<div class="kerangka" style="height:90px;margin-top:8px"></div>` : w.length ? h`<div class="daftar">${w.map(x => h`<div><span class="isi"><b class="tebal">${x.kanal}</b> <span class="redup kecil">${tgl(lokal(Date.parse(x.waktu)))}, ${jam(lokal(Date.parse(x.waktu)))}</span><br><span class="kecil" style="overflow-wrap:anywhere">${x.isi}</span></span>${x.status ? lencana(x.status) : ''}</div>`)}</div>` : h`<p class="redup">Belum ada pesan atau catatan.</p>`}</div></div>`,
      kaki: h`<button type="button" class="tbl tbl-garis" data-aksi="formKontak" data-id="${id}">${ik('pencil')}Ubah</button><button type="button" class="tbl tbl-garis" data-aksi="formInteraksi" data-id="${id}">${ik('plus')}Catatan</button>${k.sumber === 'pelanggan' ? h`<button type="button" class="tbl tbl-garis" data-aksi="pelanggan" data-id="${k.ref_id}">Data pelanggan</button>` : ''}${k.no_wa ? tombolWa(k, `Halo ${k.nama}, `, 'Chat WA') : ''}` };
  }, true);
}
AKSI.formKontak = e => { const k = satu('CRM_Kontak', e.dataset.id) || { segmen: 'Calon Pelanggan' }, pl = k.sumber === 'pelanggan'; modal({ judul: k.id ? 'Ubah kontak' : 'Kontak baru', form: 'kontak', isi: h`<div class="tumpuk"><input type="hidden" name="id" value="${k.id}"><div class="kisi2">${bidang('Nama', inp('nama', k.nama, 'required maxlength="100"'))}${bidang('Nomor WhatsApp', inp('no_wa', k.no_wa ? '0' + k.no_wa.replace(/^62/, '') : '', 'inputmode="tel" ' + (pl ? 'required' : '')))}${bidang('Email', inp('email', k.email, 'type="email" maxlength="120"'))}${pl ? '' : bidang('Segmen', inp('segmen', k.segmen, 'maxlength="40"'))}</div>${bidang('Tag', inp('tag', k.tag, 'maxlength="200" placeholder="Pameran 2027, Klub"'), 'Pisahkan dengan koma')}${bidang('Catatan', h`<textarea name="catatan" maxlength="500">${k.catatan}</textarea>`)}${saklar('opt_out', 'Tidak mau dikirimi blast', k.opt_out)}${pl ? h`<p class="redup kecil">Nama, nomor, dan email ikut berubah di data pelanggan.</p>` : ''}<div class="galat" data-galat hidden></div></div>`, kaki: kakiForm() }); };
FORM.kontak = (d, f) => {
  if (d.no_wa) { d.no_wa = periksaWa(d, f); if (!d.no_wa) return; } if (!d.no_wa && !d.email) return galat(f, 'Isi nomor WhatsApp atau email.');
  const lama = satu('CRM_Kontak', d.id), x = d.no_wa && kontakAktif().find(k => k.no_wa === d.no_wa && k.id !== d.id); if (x && !(lama && lama.no_wa === d.no_wa)) return galat(f, `Nomor ini sudah dipakai ${x.nama}.`);
  d.id = d.id || uuid(); d.email = d.email.toLowerCase(); const o = Object.assign({ sumber: lama ? lama.sumber : 'manual', ref_id: lama ? lama.ref_id : d.id }, d), l = { CRM_Kontak: [o] };
  if (lama && lama.sumber === 'pelanggan') l.Pelanggan = [{ id: lama.ref_id, nama: d.nama, no_wa: d.no_wa, email: d.email }];
  tutupModal(); kirim('crmSimpan', d, l, { pesan: 'Kontak disimpan' });
};
AKSI.formInteraksi = e => modal({ judul: 'Tambah catatan', form: 'interaksi', isi: h`<div class="tumpuk"><input type="hidden" name="kontak_id" value="${e.dataset.id}">${bidang('Jenis', h`<select name="kanal">${pilihan(['Telepon', 'WhatsApp', 'Kunjungan', 'Catatan'].map(x => [x, x]))}</select>`)}${bidang('Ringkasan', h`<textarea name="ringkasan" required maxlength="500"></textarea>`)}</div>`, kaki: kakiForm() });
FORM.interaksi = d => { const id = d.kontak_id, w = riwayatK.get(id) || []; d.id = uuid(); riwayatK.set(id, [{ waktu: kini(), kanal: d.kanal, isi: d.ringkasan }].concat(w)); kirim('crmInteraksi', d, { CRM_Kontak: [{ id, terakhir_dihubungi: kini() }] }, { pesan: 'Catatan disimpan' }); tutupModal(); };
AKSI.gabungK = e => { const a = satu('CRM_Kontak', e.dataset.ke), b = satu('CRM_Kontak', e.dataset.id), [utama, lain] = b.sumber === 'pelanggan' ? [b, a] : [a, b]; if (lain.sumber === 'pelanggan') return toast('Keduanya data pelanggan. Rapikan lewat menu Pelanggan & Mobil.', 'salah'); konfirmasi({ judul: 'Gabungkan kontak?', teks: `${lain.nama} digabung ke ${utama.nama}. Tag, catatan, dan jumlah pesannya ikut pindah.`, ya: 'Gabungkan', lanjut: () => kirim('crmGabung', { utama: utama.id, ids: [lain.id] }, { CRM_Kontak: [{ id: lain.id, digabung_ke: utama.id }] }, { pesan: 'Kontak digabung' }) }); };

/* Tindakan massal */
AKSI.tagMassal = () => modal({ judul: `Tag untuk ${PK.pilih.size} kontak`, form: 'tagMassal', isi: h`<div class="tumpuk">${bidang('Tindakan', h`<select name="aksi">${pilihan([['tag', 'Tambah tag'], ['lepas_tag', 'Lepas tag']])}</select>`)}${bidang('Tag', h`<input name="nilai" required maxlength="100" list="daftar-tag"><datalist id="daftar-tag">${[...new Set(kontakAktif().flatMap(tagK))].map(t => h`<option value="${t}">`)}</datalist>`)}</div>`, kaki: kakiForm() });
FORM.tagMassal = d => { const ids = [...PK.pilih], t = d.nilai.split(',').map(x => x.trim()).filter(Boolean); tutupModal(); PK.pilih.clear(); kirim('crmMassal', { aksi: d.aksi, nilai: d.nilai, ids }, { CRM_Kontak: ids.map(id => { const l = tagK(satu('CRM_Kontak', id) || {}); return { id, tag: (d.aksi === 'tag' ? [...new Set(l.concat(t))] : l.filter(x => !t.includes(x))).join(', ') }; }) }, { pesan: 'Tag diperbarui' }); };
AKSI.tolakMassal = () => { const ids = [...PK.pilih], semuaT = ids.every(id => (satu('CRM_Kontak', id) || {}).opt_out); konfirmasi({ judul: semuaT ? 'Izinkan pesan lagi?' : 'Jangan kirimi pesan?', teks: semuaT ? `${ids.length} kontak bisa ikut blast lagi.` : `${ids.length} kontak tidak akan ikut blast. Pesan nota dan perawatan tetap mengikuti izin di data pelanggan.`, ya: semuaT ? 'Izinkan' : 'Jangan kirimi', lanjut: () => { PK.pilih.clear(); kirim('crmMassal', { aksi: semuaT ? 'izinkan' : 'tolak', ids }, { CRM_Kontak: ids.map(id => ({ id, opt_out: !semuaT })) }, { pesan: 'Pilihan kontak disimpan' }); } }); };
AKSI.cekWa = async () => {
  if (PK.cek) return;
  if (!S.waAktif) return toast('Nyalakan WhatsApp dan isi token Fonnte dulu.', 'salah');
  const ids = (PK.pilih.size ? [...PK.pilih] : kontakAktif().filter(k => !k.status_wa).map(k => k.id)).filter(id => (satu('CRM_Kontak', id) || {}).no_wa);
  PK.pilih.clear(); PK.cek = { n: 0, total: ids.length }; gambar();
  try {
    for (let i = 0; i < ids.length; i += 50) { const r = await panggil('crmCekWa', { ids: ids.slice(i, i + 50) }); if (r.patch) terima(r.patch); PK.cek.n = Math.min(ids.length, i + 50); susun(); segarkan(); }
    toast(`${ids.length} nomor selesai dicek`);
  } catch (e) { toast(e.message, 'salah'); }
  PK.cek = null; simpanLokal(); segarkan();
};

/* Impor dan ekspor */
AKSI.contohKontak = () => unduh(new Blob(['\ufeffnama,email,wa,segmen,tag\nBudi Contoh,budi@contoh.id,628000000001,Calon Pelanggan,Pameran 2027\n'], { type: 'text/csv' }), 'Contoh kontak.csv');
function bacaCsv(t) {
  t = t.replace(/^\ufeff/, ''); const p = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ',', o = []; let r = [''], k = false;
  for (let i = 0; i < t.length; i++) { const c = t[i]; if (k) { if (c === '"') { if (t[i + 1] === '"') { r[r.length - 1] += '"'; i++; } else k = false; } else r[r.length - 1] += c; } else if (c === '"') k = true; else if (c === p) r.push(''); else if (c === '\n') { o.push(r); r = ['']; } else if (c !== '\r') r[r.length - 1] += c; }
  o.push(r); return o.filter(x => x.join('').trim());
}
AKSI.imporKontak = () => {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.csv,text/csv'; i.id = 'ambil-csv'; i.hidden = true; document.body.appendChild(i);
  i.onchange = async () => {
    const f = i.files[0]; i.remove(); if (!f) return;
    const b = bacaCsv(await f.text()), kep = (b[0] || []).map(x => x.toLowerCase().replace(/[^a-z]/g, '')), cari = (...n) => kep.findIndex(x => n.includes(x));
    const kol = { nama: cari('nama', 'name'), email: cari('email'), wa: cari('wa', 'nowa', 'whatsapp', 'nohp', 'hp', 'telepon', 'phone'), segmen: cari('segmen', 'segment'), tag: cari('tag', 'tags') };
    if (kol.nama < 0 || (kol.wa < 0 && kol.email < 0)) return toast('Baris pertama harus berisi judul kolom: nama, email, wa, segmen, tag.', 'salah');
    const baris = b.slice(1).map(r => { const o = {}; Object.keys(kol).forEach(k => { o[k] = kol[k] < 0 ? '' : (r[kol[k]] || '').trim(); }); return o; });
    if (baris.length > 2000) return toast('Maksimal 2.000 baris per berkas.', 'salah');
    konfirmasi({ judul: 'Impor kontak?', teks: `${ang(baris.length)} baris ditemukan. Nomor yang sudah ada dilewati.`, ya: 'Impor', kelas: 'tbl-kuning', lanjut: () => kirim('crmImpor', { baris }, {}, { pesan: 'Mengimpor kontak', sukses: r => r.masalah.length ? modal({ judul: `${ang(r.baru)} kontak masuk, ${ang(r.lewat)} dilewati`, isi: h`<div class="catatan">${ik('triangle-alert')}<div>${r.masalah.map(x => h`${x}<br>`)}</div></div>` }) : toast(`${ang(r.baru)} kontak masuk, ${ang(r.lewat)} dilewati`) }) });
  };
  i.click();
};
AKSI.eksporKontak = () => { const d = PK.pilih.size ? [...PK.pilih].map(id => satu('CRM_Kontak', id)).filter(Boolean) : saringKontak(S.P.crm); kirim('crmEkspor', { jumlah: d.length }); unduh(xlsx([{ nama: 'Kontak', kepala: ['Nama', 'Email', 'WhatsApp', 'Segmen', 'Tag', 'Status WA', 'Menolak pesan', 'Jumlah pesan', 'Terakhir dihubungi', 'Catatan'], baris: d.map(k => [k.nama, k.email, k.no_wa, segmenK(k), k.tag, k.status_wa, menolak(k) ? 'Ya' : 'Tidak', k.jumlah_pesan || 0, k.terakhir_dihubungi ? lokal(Date.parse(k.terakhir_dihubungi)).slice(0, 10) : '', k.catatan]) }]), `Kontak ${hariIni()}.xlsx`); toast(`${ang(d.length)} kontak diekspor`); };

/* Blast */
AKSI.blastPilih = () => AKSI.formBlast({ dataset: { pilih: 1 } });
AKSI.formBlast = e => {
  if (!S.waAktif) return toast('Nyalakan WhatsApp dan isi token Fonnte dulu di Pengaturan.', 'salah');
  const dipilih = e.dataset.pilih ? [...PK.pilih] : null, seg = [...new Set(kontakAktif().map(segmenK))], tag = [...new Set(kontakAktif().flatMap(tagK))];
  FT = { blast: dipilih };
  modal({ judul: 'Blast WhatsApp', form: 'blast', lebar: true, isi: h`<div class="tumpuk">${bidang('Judul (hanya untuk catatan Anda)', inp('judul', '', 'required maxlength="80" placeholder="Promo akhir tahun"'))}
    ${dipilih ? h`<p><b>${ang(dipilih.length)} kontak</b> dari pilihan Anda.</p>` : h`<div class="kisi2">${bidang('Segmen', h`<select name="seg" data-ubah="hitungBlast">${pilihan([['', 'Semua segmen']].concat(seg.map(x => [x, x])))}</select>`)}${bidang('Tag', h`<select name="tag" data-ubah="hitungBlast">${pilihan([['', 'Semua tag']].concat(tag.map(x => [x, x])))}</select>`)}</div>`}
    ${saklar('ada', 'Hanya nomor yang terdeteksi WhatsApp', false, 'data-ubah="hitungBlast"')}
    <details><summary><b class="isi">Tambah nomor lain</b>${ik('chevron-down', 'k')}</summary>${bidang('Satu nomor per baris', h`<textarea name="manual" data-input="hitungBlast" placeholder="08123456789|Budi"></textarea>`)}</details>
    ${bidang('Isi pesan', h`<textarea name="pesan" required maxlength="1500" rows="6" data-input="hitungBlast">Halo {nama}, \n\n{studio}</textarea>`, 'Pakai {nama}, {studio}, dan {link}. Beri tahu cara berhenti menerima pesan.')}
    <div><b class="kecil">Pratinjau</b><div class="gelembung" id="b-lihat"></div></div>
    <div class="kisi2">${bidang('Kirim per kelompok', h`<select name="ukuran" data-ubah="hitungBlast">${pilihan([['10', '10 nomor per menit (paling aman)'], ['20', '20 nomor per menit'], ['50', '50 nomor per menit']], S.set.wa_batch || '20')}</select>`)}${bidang('Jeda antarpesan (detik)', inp('jeda', S.set.wa_jeda || '5-10', 'required pattern="\\d{1,3}(-\\d{1,3})?"'), 'Boleh acak, contoh 5-10')}</div><div class="galat" data-galat hidden></div></div>`, kaki: h`<span class="isi redup" id="b-ringkas"></span><button type="button" class="tbl tbl-garis" data-aksi="tutup">Batal</button><button class="tbl tbl-kuning">${ik('send')}Mulai blast</button>` });
  hitungBlast();
};
function sasaranBlast() {
  const f = $('#modal form'), v = n => f[n] ? f[n].value : '', a = FT.blast ? FT.blast.map(id => satu('CRM_Kontak', id)).filter(Boolean) : kontakAktif().filter(k => (!v('seg') || segmenK(k) === v('seg')) && (!v('tag') || tagK(k).includes(v('tag'))));
  const manual = v('manual').split('\n').map(x => x.trim()).filter(Boolean).map(x => { const p = x.split('|'); return { wa: rapikanWa(p[0]), nama: (p[1] || '').trim() }; }).filter(x => x.wa.length >= 10 && x.wa.length <= 15);
  const pakai = new Set(), k = a.filter(x => x.no_wa && !menolak(x) && (!f.ada.checked || x.status_wa === 'Terdaftar') && !pakai.has(x.no_wa) && pakai.add(x.no_wa));
  return { kontak: k, manual: manual.filter(x => !pakai.has(x.wa) && pakai.add(x.wa)), semua: a.length };
}
function hitungBlast() {
  const f = $('#modal form'), s = sasaranBlast(), n = s.kontak.length + s.manual.length, x = s.kontak[0] || s.manual[0] || { nama: 'Budi' };
  $('#b-lihat').textContent = f.pesan.value.replace(/\{(\w+)\}/g, (m, k) => ({ nama: x.nama || 'Bapak/Ibu', studio: S.set.nama_studio, link: S.url || alamatSini() }[k] || m));
  $('#b-ringkas').textContent = n ? `${ang(n)} penerima, sekitar ${ang(Math.ceil(n / Number(f.ukuran.value)))} menit${s.semua > s.kontak.length ? `. ${ang(s.semua - s.kontak.length)} dilewati` : ''}` : 'Belum ada penerima';
}
UBAH.hitungBlast = hitungBlast; INPUT.hitungBlast = tunda(hitungBlast);
FORM.blast = (d, f) => {
  const s = sasaranBlast(), n = s.kontak.length + s.manual.length, id = uuid();
  if (!n) return galat(f, 'Belum ada penerima yang bisa dikirimi.');
  if (n > 2000) return galat(f, 'Maksimal 2.000 penerima per blast.');
  const kirimSekarang = () => { PK.pilih.clear(); S.P.crm.tab = 'blast'; kirim('buatBlast', { id, judul: d.judul, pesan: d.pesan, ukuran: Number(d.ukuran), jeda: d.jeda, kontak_ids: s.kontak.map(k => k.id), manual: s.manual }, { BlastWA: [{ id, judul: d.judul, pesan: d.pesan, total: n, terkirim: 0, gagal: 0, batal: 0, ukuran_batch: Number(d.ukuran), jeda: d.jeda, status: 'Berjalan', dibuat_pada: kini() }] }, { pesan: 'Blast disiapkan', sukses: () => AKSI.lanjutBlast({ dataset: { id } }) }); };
  konfirmasi({ judul: `Kirim ke ${ang(n)} nomor?`, teks: 'Pesan mulai dikirim setelah ini. Yang sudah terkirim tidak bisa ditarik, tetapi sisanya bisa dihentikan kapan saja.', ya: 'Kirim', kelas: 'tbl-kuning', lanjut: kirimSekarang });
};
AKSI.lanjutBlast = async e => { if (e.disabled !== undefined) e.disabled = true; try { const r = await panggil('prosesBlast', { id: e.dataset.id }); if (r.patch) terima(r.patch); susun(); simpanLokal(); segarkan(); toast(`${ang(r.data.terkirim)} pesan terkirim${r.data.gagal ? `, ${ang(r.data.gagal)} gagal` : ''}`); } catch (x) { toast(x.message, 'salah'); segarkan(); } };
AKSI.hentiBlast = e => { const b = satu('BlastWA', e.dataset.id); konfirmasi({ judul: 'Hentikan blast?', teks: 'Pesan yang belum terkirim dibatalkan dan tidak bisa dilanjutkan.', ya: 'Hentikan', kelas: 'tbl-merah', lanjut: () => kirim('hentikanBlast', { id: b.id }, { BlastWA: [{ id: b.id, status: 'Dihentikan' }] }, { pesan: 'Blast dihentikan' }) }); };

/* Antrean pesan */
let antreanPada = 0;
function muatAntrean(paksa) {
  if (!paksa && Date.now() - antreanPada < 20000) return;
  antreanPada = Date.now();
  panggil('antrean').then(r => { S.P.crm.antrean = r.data; if (S.halaman === 'crm' && S.P.crm.tab === 'antrean') segarkan(); if (paksa === true) toast('Antrean diperbarui'); }).catch(e => { if (!S.P.crm.antrean) S.P.crm.antrean = { ringkas: { Antri: 0, Mengirim: 0, Terkirim: 0, Gagal: 0, Batal: 0 }, baris: [] }; toast(e.message, 'salah'); segarkan(); });
}
AKSI.segarAntrean = () => muatAntrean(true);
AKSI.ulangAntrean = async e => { e.disabled = true; try { const r = await panggil('ulangiAntrean', {}); toast(`${ang(r.data.jumlah)} pesan dikirim ulang`); setTimeout(() => muatAntrean(1), 3000); } catch (x) { toast(x.message, 'salah'); } };

/* ================= 26. PENGATURAN WHATSAPP & EMAIL (owner) ================= */
function terapkanKonfig(d) { S.P.pengaturan.konfig = d; }
function setelanNotif(s, formSet) {
  if (!s.konfig && !s.mintaK) { s.mintaK = true; panggil('notifKonfig').then(r => { terapkanKonfig(r.data); if (S.halaman === 'pengaturan') segarkan(); }).catch(e => { s.mintaK = false; toast(e.message, 'salah'); }); }
  const k = s.konfig, v = x => S.set[x];
  if (!k) return h`${[180, 160, 300].map(t => h`<div class="kerangka" style="height:${t}px;max-width:760px"></div>`)}`;
  return h`<section class="kartu tumpuk" style="max-width:760px"><div class="baris antara"><h2 class="judul-kartu">WhatsApp (Fonnte)</h2>${lencana(k.wa && k.ada_token ? 'Aktif' : 'Habis', k.wa && k.ada_token ? 'Menyala' : 'Mati')}</div>
      <p class="redup">Token disimpan di Script Properties dan tidak pernah dikirim ke browser. Pakai nomor khusus, karena gateway tidak resmi berisiko diblokir WhatsApp.</p>
      <form class="tumpuk rapat" data-form="tokenWa">${bidang(k.ada_token ? 'Ganti token' : 'Token Fonnte', h`<input name="nilai" type="password" autocomplete="off" maxlength="200" required placeholder="${k.ada_token ? k.token : 'Tempel token dari fonnte.com'}">`)}<div class="baris bungkus" style="gap:8px"><button class="tbl tbl-kuning">${ik('save')}Simpan token</button>${k.ada_token ? h`<button type="button" class="tbl tbl-garis" data-aksi="cekPerangkat">${ik('smartphone')}Cek perangkat</button><button type="button" class="tbl tbl-garis" data-aksi="tesKirim" data-v="wa">${ik('send')}Pesan tes</button><button type="button" class="tbl tbl-merah" data-aksi="hapusToken">Hapus</button>` : ''}</div></form>
      ${k.pemicu ? '' : h`<div class="catatan">${ik('triangle-alert')}<span>Pemicu tiap menit belum terpasang. Jalankan fungsi setup sekali lagi di editor Apps Script.</span></div>`}</section>
    <form class="kartu tumpuk" style="max-width:760px" data-form="notif"><h2 class="judul-kartu">Pesan otomatis</h2><div class="catatan">${ik('lightbulb')}<span>Nyalakan setelah aplikasi lama berhenti mengirim reminder, supaya pelanggan tidak menerima pesan dua kali.</span></div>
      ${saklar('wa', 'Kirim lewat WhatsApp', k.wa, k.ada_token ? '' : 'disabled')}${saklar('email', `Kirim lewat email${k.kuota_email === null ? '' : ` (sisa kuota hari ini ${ang(k.kuota_email)})`}`, k.email)}${saklar('deteksi', 'Cek otomatis apakah nomor baru terdaftar di WhatsApp', k.deteksi)}
      <div class="kisi2">${bidang('Ukuran kelompok blast', h`<select name="batch">${pilihan([['10', '10'], ['20', '20'], ['50', '50']], k.batch)}</select>`)}${bidang('Jeda antarpesan (detik)', inp('jeda', k.jeda, 'required pattern="\\d{1,3}(-\\d{1,3})?"'))}</div>
      <div class="matriks"><div class="redup kecil"><b>Kejadian</b><b>WA</b><b>Email</b></div>${k.matriks.map(m => h`<div><span>${m.label}</span>${['wa', 'email'].map(c => h`<label class="saklar"><input type="checkbox" name="m|${m.kode}|${c}" aria-label="${m.label} lewat ${c === 'wa' ? 'WhatsApp' : 'email'}" ${m[c] ? new Html('checked') : ''}></label>`)}</div>`)}</div>
      <p class="redup kecil">Hanya pelanggan yang memberi izin yang menerima pesan. Email dikirim bila alamatnya terisi.</p><div class="galat" data-galat hidden></div><div class="baris bungkus" style="gap:8px"><button class="tbl tbl-kuning">${ik('save')}Simpan pesan otomatis</button><button type="button" class="tbl tbl-garis" data-aksi="tesKirim" data-v="email">${ik('mail')}Email tes</button></div></form>
    ${formSet(h`<h2 class="judul-kartu">Jam kirim dan isi pesan</h2><div class="kisi2">${bidang('Mulai jam', inp('reminder_jam_mulai', v('reminder_jam_mulai'), 'type="number" min="0" max="23" required'))}${bidang('Sampai jam', inp('reminder_jam_selesai', v('reminder_jam_selesai'), 'type="number" min="1" max="24" required'))}${bidang('Nama pengirim email', inp('email_pengirim', v('email_pengirim'), 'maxlength="60"'), 'Kosong berarti nama studio')}</div><p class="redup kecil">Kata dalam kurung kurawal diganti otomatis, contoh {nama}, {plat}, {tanggal}, {jumlah}, {daftar}, {studio}. Biarkan {link} supaya pelanggan bisa berhenti berlangganan.</p>${[['pesan_h7', '7 hari sebelum perawatan'], ['pesan_h0', 'Hari perawatan'], ['pesan_garansi', '30 hari sebelum garansi habis'], ['pesan_siap', 'Mobil siap diambil'], ['pesan_nota', 'Nota dan link pelanggan'], ['pesan_booking', 'Booking dicatat'], ['pesan_tagihan', 'Tagihan terbit'], ['pesan_tagihan_h3', '3 hari sebelum jatuh tempo'], ['pesan_tagihan_h0', 'Hari jatuh tempo'], ['pesan_tagihan_lunas', 'Pembayaran tagihan diterima'], ['pesan_tagihan_tolak', 'Bukti bayar ditolak']].map(x => bidang(x[1], h`<textarea name="${x[0]}" maxlength="1500" rows="4">${v(x[0])}</textarea>`))}`, 'Simpan isi pesan')}`;
}
FORM.tokenWa = async (d, f) => { sibuk(f, true); try { terapkanKonfig((await panggil('simpanRahasia', { kunci: 'FONNTE_TOKEN', nilai: d.nilai })).data); toast('Token disimpan. Kirim pesan tes, lalu nyalakan pesan otomatis.'); gambar(); } catch (e) { toast(e.message, 'salah'); sibuk(f, false); } };
AKSI.hapusToken = () => konfirmasi({ judul: 'Hapus token?', teks: 'Pesan WhatsApp otomatis berhenti sampai token baru diisi.', ya: 'Hapus', kelas: 'tbl-merah', lanjut: async () => { try { terapkanKonfig((await panggil('simpanRahasia', { kunci: 'FONNTE_TOKEN', nilai: '__HAPUS__' })).data); S.waAktif = false; toast('Token dihapus'); gambar(); } catch (e) { toast(e.message, 'salah'); } } });
AKSI.cekPerangkat = async e => { e.disabled = true; try { const d = (await panggil('cekPerangkat')).data; modal({ judul: 'Perangkat WhatsApp', isi: h`<div class="daftar">${[['Status', d.status === 'connect' ? 'Terhubung' : 'Belum terhubung, pindai QR di fonnte.com'], ['Nomor', d.nomor], ['Paket', d.paket], ['Sisa kuota', d.kuota]].map(x => h`<div><span class="isi redup">${x[0]}</span><b>${x[1] || '–'}</b></div>`)}</div>` }); } catch (x) { toast(x.message, 'salah'); } e.disabled = false; };
AKSI.tesKirim = e => { const wa = e.dataset.v === 'wa'; modal({ judul: wa ? 'Kirim pesan tes' : 'Kirim email tes', form: 'tesKirim', isi: h`<input type="hidden" name="aksi" value="${wa ? 'tesWa' : 'tesEmail'}">${wa ? bidang('Nomor WhatsApp tujuan', inp('no_wa', '', 'required inputmode="tel" placeholder="0812 3456 7890"')) : bidang('Alamat email tujuan', inp('email', '', 'required type="email"'))}<div class="galat" data-galat hidden style="margin-top:10px"></div>`, kaki: kakiForm('Kirim tes') }); };
FORM.tesKirim = async (d, f) => { sibuk(f, true); try { await panggil(d.aksi, d); tutupModal(); toast('Pesan tes terkirim'); } catch (e) { sibuk(f, false); galat(f, e.message); } };
FORM.notif = async (d, f) => {
  const m = {}; Object.keys(d).filter(k => k.startsWith('m|')).forEach(k => { const [, a, c] = k.split('|'); (m[a] = m[a] || {})[c] = d[k]; });
  sibuk(f, true);
  try { const r = await panggil('simpanNotif', { wa: d.wa, email: d.email, deteksi: d.deteksi, batch: d.batch, jeda: d.jeda, matriks: m }); S.set = r.data.pengaturan; S.waAktif = r.data.wa_aktif; terapkanKonfig(r.data.konfig); simpanLokal(); toast('Pesan otomatis disimpan'); gambar(); } catch (e) { sibuk(f, false); galat(f, e.message); }
};

/* ================= 27. HALAMAN PUBLIK: TAGIHAN & KWITANSI ================= */
function tagihanPublik(d, t) {
  const a = d.tagihan || []; if (!a.length) return '';
  const buka = a.filter(x => bisaBayar(x)).reverse(), lain = a.filter(x => !bisaBayar(x));
  FORM.buktiPublik = async (x, f) => {
    const ids = $$('input[name^="t|"]:checked', f).map(c => c.name.slice(2)), n = keAngka(x.jumlah), total = jumlah(buka.filter(b => ids.includes(b.id)), b => b.jumlah);
    if (!ids.length) return galat(f, 'Centang tagihan yang dibayar.');
    if (n < total) return galat(f, `Jumlah transfer kurang dari ${rp(total)}.`);
    if (!f._foto) return galat(f, 'Lampirkan foto bukti transfer.');
    f._id = f._id || uuid(); sibuk(f, true);
    try { await panggil('kirimBukti', { t, id: f._id, tagihan_ids: ids, jumlah: n, no_referensi: x.no_referensi, data: f._foto }); toast('Bukti terkirim. Studio akan memeriksanya.'); publikPelanggan(t); } catch (e) { sibuk(f, false); galat(f, e.message); }
  };
  AKSI.fotoBukti = e => { const f = e.closest('form'); pilihFoto(async b => { f._foto = await kecilkan(b, 1600, 700000); e.innerHTML = h`<img src="${f._foto}" alt="Bukti transfer">`; }); };
  UBAH.pilihPublik = e => { const f = e.closest('form'); f.jumlah.value = ang(jumlah(buka.filter(b => f['t|' + b.id].checked), b => b.jumlah)); };
  return h`<section class="kartu tumpuk"><h2>Tagihan</h2>${buka.length ? h`<form class="tumpuk" data-form="buktiPublik"><div class="daftar">${buka.map(x => h`<label class="baris-tagih"><span class="pilih"><input type="checkbox" name="t|${x.id}" checked data-ubah="pilihPublik" aria-label="${x.nama}"></span><span class="isi"><b class="tebal">${x.nama}</b><br><span class="redup kecil">Jatuh tempo ${tgl(x.jatuh_tempo)}</span>${x.catatan ? h`<br><span class="kecil" style="color:var(--merah-teks)">Bukti ditolak: ${x.catatan}</span>` : ''}</span><span class="kanan"><b class="angka">${rp(x.jumlah)}</b><br>${lencana(x.status)}</span></label>`)}</div>
    ${d.info_bayar ? h`<div class="catatan biru">${ik('wallet')}<span style="white-space:pre-wrap">${d.info_bayar}</span></div>` : ''}
    <details><summary><b class="isi">Kirim bukti transfer</b>${ik('chevron-down', 'k')}</summary><div class="tumpuk" style="padding-top:8px">${bidang('Jumlah transfer', inpRp('jumlah', jumlah(buka, x => x.jumlah), 'required'))}${bidang('Nomor referensi (opsional)', inp('no_referensi', '', 'maxlength="60"'))}<button type="button" class="foto tambah" style="aspect-ratio:16/9" data-aksi="fotoBukti">${ik('camera')}Lampirkan foto bukti</button><div class="galat" data-galat hidden></div><button class="tbl tbl-kuning penuh">${ik('send')}<span>Kirim bukti</span></button></div></details></form>` : h`<p class="redup">Tidak ada tagihan yang perlu dibayar.</p>`}
    ${lain.length ? h`<details ${lain.some(x => x.status === 'Menunggu Verifikasi') ? new Html('open') : ''}><summary><b class="isi">Riwayat tagihan</b>${ik('chevron-down', 'k')}</summary><div class="daftar">${lain.map(x => h`<div><span class="isi"><b class="tebal">${x.nama}</b><br>${lencana(x.status)}</span><span class="kanan"><b class="angka">${rp(x.jumlah)}</b>${x.kwitansi ? h`<br><button type="button" class="tbl tbl-teks" data-aksi="bukaKw" data-v="${x.kwitansi}">Kwitansi</button>` : ''}</span></div>`)}</div></details>` : ''}</section>`;
}
AKSI.bukaKw = e => { location.hash = '#k=' + e.dataset.v; };
function publikKwitansi(k) {
  publikMuat(); AKSI.cobaPublik = () => publikKwitansi(k);
  panggil('cekKwitansi', { k }).then(r => {
    const d = r.data;
    layarPublik(h`${kepalaPublik(d.studio)}<section class="kartu tumpuk"><div class="baris antara"><h1 style="font-size:20px">Kwitansi</h1>${lencana('Lunas')}</div><div class="catatan hijau">${ik('shield-check')}<span>Kwitansi ini asli dan tercatat di ${d.studio.nama}.</span></div><div class="baris antara"><div><b>${d.no_kwitansi}</b><p class="redup">${d.nama} · ${tgl(d.tanggal)} · ${d.metode}</p></div><div class="qr">${qrSvg(alamatSini() + '#k=' + k)}</div></div><div class="kartu lembut">${d.daftar.map(x => h`<div class="nota-baris"><span>${x.nama}</span><span class="angka">${rp(x.jumlah)}</span></div>`)}<div class="nota-baris garis-atas"><b>Total</b><b class="angka" style="font-size:18px">${rp(d.jumlah)}</b></div></div><button class="tbl tbl-garis penuh" data-aksi="pdfKw">${ik('download')}Unduh PDF</button></section>`);
    AKSI.pdfKw = () => pdfKwitansi({ no: d.no_kwitansi, qr: alamatSini() + '#k=' + k, tanggal: d.tanggal, metode: d.metode, nama: d.nama, jumlah: d.jumlah, daftar: d.daftar, studio: d.studio.nama, cabang: d.studio.cabang, alamat: d.studio.alamat });
  }).catch(publikGagal);
}

/* ================= 28. PWA ================= */
let pasangPwa = null;
const berdiri = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iosBelumPasang = () => /iphone|ipad/i.test(navigator.userAgent) && !berdiri();
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pasangPwa = e; });
window.addEventListener('appinstalled', () => { pasangPwa = null; toast('Magic POS terpasang'); });
AKSI.pasangApp = async () => { if (pasangPwa) { const p = pasangPwa; pasangPwa = null; p.prompt(); } else modal({ judul: 'Pasang di iPhone', isi: h`<ol style="padding-left:20px;margin:0;display:grid;gap:8px"><li>Buka halaman ini di Safari.</li><li>Ketuk tombol Bagikan.</li><li>Pilih Tambahkan ke Layar Utama.</li></ol>` }); };
if ('serviceWorker' in navigator && siapPakai) {
  const pernah = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (pernah) toast('Versi baru siap. Muat ulang halaman untuk memakainya.'); });
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { /* aplikasi tetap jalan tanpa mode pasang */ }));
}

mulai();
