/* ================= 10. DASHBOARD ================= */
HAL.dashboard = () => {
  const r = rentang(), nota = notaRentang(r.a, r.z), lalu = notaRentang(r.pa, r.pz);
  const omzet = jumlah(nota, t => t.total), omzetLalu = jumlah(lalu, t => t.total);
  const hari = selisih(r.a, r.z) + 1;
  // Rentang panjang diringkas per minggu supaya grafik tetap terbaca.
  const langkah = hari > 62 ? 7 : 1, titik = [];
  const perHari = kelompok(nota, t => t.tanggal);
  for (let i = 0; i < hari; i += langkah) {
    const t = plusHari(r.a, i), a = []; for (let j = 0; j < langkah && i + j < hari; j++) a.push(...(perHari.get(plusHari(r.a, i + j)) || []));
    titik.push({ l: tglPendek(t), t: langkah > 1 ? `${tglPendek(t)} – ${tglPendek(plusHari(t, Math.min(langkah, hari - i) - 1))}` : tgl(t), o: jumlah(a, x => x.total), n: a.length });
  }
  const wo = (a, z) => semua('WorkOrder').filter(w => diCabang(w) && w.status !== 'Batal' && lokal(Date.parse(w.dibuat_pada)).slice(0, 10) >= a && lokal(Date.parse(w.dibuat_pada)).slice(0, 10) <= z).length;
  const baru = (a, z, n) => new Set(n.map(t => satu('Pelanggan', t.pelanggan_id)).filter(p => p && p.transaksi_pertama >= a && p.transaksi_pertama <= z).map(p => p.id)).size;
  const [w1, w0, p1, p0, u1, u0] = [wo(r.a, r.z), wo(r.pa, r.pz), baru(r.a, r.z, nota), baru(r.pa, r.pz, lalu), repeat(nota, r.a), repeat(lalu, r.pa)];
  const ket = S.periode === 'bulan' || S.periode === 'lalu' ? 'dari bulan sebelumnya' : 'dari periode sebelumnya';
  const kat = omzetPer(nota, 'kategori'), daftarKat = [...new Set(semua('Layanan').map(l => l.kategori))];
  const donatD = daftarKat.slice(0, 4).map((k, i) => ({ nama: k, v: (kat.find(x => x.nama === k) || { omzet: 0 }).omzet, w: WARNA_G[i] }));
  const sisaK = jumlah(kat.filter(k => !daftarKat.slice(0, 4).includes(k.nama)), k => k.omzet); if (sisaK) donatD.push({ nama: 'Lainnya', v: sisaK, w: WARNA_G[4] });
  const laris = omzetPer(nota, 'nama_layanan'), larisLalu = omzetPer(lalu, 'nama_layanan');
  const baruIni = urut(semua('Transaksi').filter(diCabang), t => t.dibuat_pada, true).slice(0, 5);
  const mode = S.P.grafikDash || 'omzet';
  const kpi = (kelas, ikon, label, nilai, naik, data) => h`<div class="${kelas}"><span class="kotak-ikon">${ik(ikon)}</span><div><p class="redup">${label}</p><p class="nilai">${nilai}</p></div><div>${naik}${data ? grafik(34, gKilat(data), 'margin-top:6px') : ''}</div></div>`;
  const cabangs = semua('Cabang').filter(c => c.aktif && c.nama), totalSemua = jumlah(notaRentang(r.a, r.z, ''), t => t.total);
  const cap = (a, k) => { const n = Math.max(1, Math.ceil(a.length / 12)), o = []; for (let i = 0; i < a.length; i += n) o.push(jumlah(a.slice(i, i + n), x => x[k])); return o; };
  return h`${kepala('Dashboard Penjualan', `${namaPeriode()}, ${(satu('Cabang', S.cabang) || { nama: 'semua cabang' }).nama}`, h`<button class="tbl tbl-kuat" data-aksi="ke" data-ke="kasir">${ik('plus')}Transaksi Baru</button>`)}
  <div class="kpi">
    ${kpi('hitam', 'banknote', 'Omzet', rp(omzet), tren(beda(omzet, omzetLalu), ket), cap(titik, 'o'))}
    ${kpi('', 'car-front', 'Mobil Dikerjakan', ang(w1), tren(beda(w1, w0), ket), cap(titik, 'n'))}
    ${kpi('', 'user-plus', 'Pelanggan Baru', ang(p1), tren(beda(p1, p0), ket))}
    ${kpi('', 'refresh-cw', 'Repeat Order', persen(u1), tren(lalu.length ? u1 - u0 : null, ket, true))}
  </div>
  <div class="kisi-dash">
    <section class="kartu k8">${kepalaKartu('trending-up', 'Ringkasan ' + (mode === 'omzet' ? 'Omzet' : 'Transaksi'), langkah > 1 ? 'Per minggu' : 'Per hari', segmen('modeGrafik', [['omzet', 'Omzet'], ['nota', 'Transaksi']], mode), true)}
      ${omzet || nota.length ? grafik(innerWidth >= 1200 ? 330 : 240, gArea(titik.map(t => ({ l: t.l, t: t.t, v: mode === 'omzet' ? t.o : t.n })), mode === 'omzet' ? (v, s) => s ? rpRingkas(v).replace('Rp', '') : rp(v) : (v, s) => s ? ang(v) : ang(v) + ' transaksi')) : kosong('chart-column', 'Belum ada transaksi', 'Transaksi pada periode ini akan muncul di sini.')}</section>
    <section class="kartu k4">${kepalaKartu('chart-pie', 'Omzet per Kategori', namaPeriode())}${donat(donatD, rpRingkas(omzet), 'Total omzet', rp)}</section>
    <section class="kartu k7">${kepalaKartu('award', 'Layanan Terlaris', '', h`<button class="tbl tbl-teks" data-aksi="ke" data-ke="laporan">Lihat semua ${ik('arrow-right', 'k')}</button>`)}
      ${laris.length ? tabel([['Layanan', x => h`<b class="tebal">${x.nama}</b>`, { utama: 1 }], ['Jumlah', x => h`<span class="angka">${ang(x.jumlah)}</span>`, { kanan: 1 }], ['Omzet', x => h`<span class="angka">${rp(x.omzet)}</span>`, { kanan: 1 }], ['Pertumbuhan', x => { const l = larisLalu.find(y => y.nama === x.nama), b = beda(x.omzet, l ? l.omzet : 0); return b === null ? h`<span class="tetap">Baru</span>` : tren(b, ''); }, { kanan: 1 }]], laris.slice(0, 5)) : kosong('award', 'Belum ada data', 'Pilih periode lain di kanan atas.')}</section>
    <section class="kartu k5">${kepalaKartu('receipt-text', 'Transaksi Terbaru')}
      ${baruIni.length ? h`<div class="daftar">${baruIni.map(barisNota)}</div>` : kosong('receipt-text', 'Belum ada transaksi', 'Buat transaksi pertama dari menu Kasir.')}</section>
    <section class="kartu ${aku('Owner') ? 'k7' : 'k12'}">${kepalaKartu('lightbulb', 'Insight otomatis', 'Dihitung dari data periode ini', '', true)}<div class="tumpuk rapat">${insight(r, nota, lalu, omzet, omzetLalu, laris, u1).map(x => h`<div class="baris" style="align-items:flex-start">${ik(x[0], 'k')}<p class="isi">${x[1]}</p></div>`)}</div></section>
    ${aku('Owner') ? h`<section class="kartu k5">${kepalaKartu('store', 'Omzet per Cabang', namaPeriode())}<div class="tumpuk">${cabangs.map(c => { const v = jumlah(notaRentang(r.a, r.z, c.id), t => t.total), p = totalSemua ? v / totalSemua * 100 : 0; return h`<div class="tumpuk rapat" style="gap:4px"><div class="baris antara"><b class="tebal">${c.nama}</b><span class="angka">${rp(v)}</span></div><div class="batang"><i style="width:${p}%"></i></div><small class="redup">${persen(p)} dari total omzet</small></div>`; })}</div></section>` : ''}
  </div>`;
};
AKSI.modeGrafik = e => { S.P.grafikDash = e.dataset.v; gambar(); };

const barisNota = t => { const p = satu('Pelanggan', t.pelanggan_id) || {}, w = milik('WorkOrder', 'transaksi_id', t.id)[0]; return h`<button class="baris-btn" data-aksi="nota" data-id="${t.id}">${avatar(p.nama)}<span class="isi"><b class="tebal potong" style="display:block">${p.nama || '–'}</b><span class="redup kecil">${(satu('Kendaraan', t.kendaraan_id) || {}).plat}</span></span><span class="kanan"><b class="angka tebal" style="display:block">${rp(t.total)}</b>${lencana(t.status_nota === 'Batal' ? 'Batal' : w && w.status !== 'Diserahkan' ? w.status : t.status_bayar)}</span></button>`; };

/** Kalimat ringkas dari aturan sederhana, semua angkanya bisa ditelusuri ke data. */
function insight(r, nota, lalu, omzet, omzetLalu, laris, ulang) {
  const a = [];
  if (omzetLalu) { const b = beda(omzet, omzetLalu); a.push([b >= 0 ? 'trending-up' : 'trending-down', `Omzet ${b >= 0 ? 'naik' : 'turun'} ${persen(Math.abs(b))} dari periode sebelumnya (${rp(omzetLalu)} menjadi ${rp(omzet)}).`]); }
  if (laris[0]) a.push(['award', `${laris[0].nama} menyumbang ${persen(laris[0].omzet / (omzet || 1) * 100)} omzet dari ${laris[0].jumlah} pengerjaan.`]);
  const sisa = notaSah().filter(t => t.sisa > 0 && diCabang(t)); if (sisa.length) a.push(['wallet', `Ada ${sisa.length} nota belum lunas dengan total sisa ${rp(jumlah(sisa, t => t.sisa))}.`]);
  const habis = semua('Garansi').filter(g => diCabang(g) && statusGaransi(g) === 'Segera Habis').length; if (habis) a.push(['shield-check', `${habis} garansi berakhir dalam 30 hari. Ini waktu yang pas menawarkan perpanjangan.`]);
  const lama = semua('Pelanggan').filter(p => p.segmen === 'Lama Tidak Datang' && (!S.cabang || p.cabang_asal_id === S.cabang)).length; if (lama) a.push(['users', `${lama} pelanggan belum kembali lebih dari ${S.set.segmen_lama_hari} hari.`]);
  if (nota.length > 4) { const h7 = Array(7).fill(0); nota.forEach(t => h7[new Date(t.tanggal + 'T00:00:00Z').getUTCDay()]++); const m = h7.indexOf(Math.max(...h7)); a.push(['calendar-days', `Hari paling ramai: ${['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][m]}, dengan ${h7[m]} transaksi.`]); }
  if (!a.length) a.push(['lightbulb', 'Insight muncul setelah ada transaksi pada periode ini.']);
  return a.slice(0, 5);
}

/* ================= 11. KASIR ================= */
const kasirKosong = () => ({ kendaraan_id: '', q: '', kategori: '', items: {}, diskon: 0, voucher: '', poin: 0, cara: 'lunas', dp: 0, metode: 'Tunai', campur: false, metode2: 'QRIS', jumlah2: 0, catatan: '', target: '', teknisi: [], booking_id: '', cabang: '' });
const K = () => S.P.kasir && S.P.kasir.items ? S.P.kasir : (S.P.kasir = Object.assign(kasirKosong(), simpanan.ambil('kasir:' + S.pengguna.id), S.P.kasir));
const cabangKasir = () => aku('Owner') ? (K().cabang || S.cabang || (semua('Cabang').find(c => c.aktif) || {}).id) : S.pengguna.cabang_id;
const simpanDraf = () => simpanan.taruh('kasir:' + S.pengguna.id, S.P.kasir);

/** Perhitungan yang sama dengan server. Server tetap menghitung ulang dan menolak bila berbeda. */
function hitungKasir() {
  const k = K(), m = satu('Kendaraan', k.kendaraan_id), p = pemilik(m), cab = cabangKasir();
  const item = Object.keys(k.items).map(id => { const l = satu('Layanan', id), hr = m && l ? hargaLayanan(id, m.ukuran, cab) : null; return l && { l: l, qty: k.items[id], harga: hr, jumlah: (hr || 0) * k.items[id] }; }).filter(Boolean);
  const subtotal = jumlah(item, i => i.jumlah), diskon = Math.min(k.diskon, subtotal);
  let dasar = subtotal - diskon, potV = 0, galatV = '';
  if (k.voucher) {
    const v = semua('Voucher').find(x => x.kode === k.voucher), t = hariIni();
    if (!v || !v.aktif) galatV = 'Kode voucher tidak ditemukan.';
    else if (v.mulai && t < v.mulai) galatV = 'Voucher belum berlaku.';
    else if (v.berakhir && t > v.berakhir) galatV = 'Voucher sudah berakhir.';
    else if (v.kuota && v.terpakai >= v.kuota) galatV = 'Kuota voucher habis.';
    else if (v.pelanggan_id && (!p || v.pelanggan_id !== p.id)) galatV = 'Voucher ini untuk pelanggan lain.';
    else if (dasar < v.min_belanja) galatV = `Belanja minimal ${rp(v.min_belanja)}.`;
    else { potV = v.jenis === 'Persen' ? Math.floor(dasar * v.nilai / 100) : v.nilai; if (v.jenis === 'Persen' && v.maks_potongan) potV = Math.min(potV, v.maks_potongan); potV = Math.min(potV, dasar); }
  }
  dasar -= potV;
  const nilai = Number(S.set.nilai_poin) || 0, maksPoin = p && nilai ? Math.min(p.saldo_poin, Math.floor(dasar / nilai)) : 0, poin = Math.min(k.poin, maksPoin);
  const total = dasar - poin * nilai, bayar = k.cara === 'lunas' ? total : k.cara === 'dp' ? Math.min(k.dp, total) : 0;
  const b2 = k.campur ? Math.min(k.jumlah2, bayar) : 0;
  return { m, p, item, subtotal, diskon, potV, galatV, maksPoin, poin, potPoin: poin * nilai, total, bayar, b1: bayar - b2, b2, sisa: total - bayar, cab };
}

HAL.kasir = () => {
  const k = K(), x = hitungKasir(), m = x.m, p = x.p;
  const garansi = m ? milik('Garansi', 'kendaraan_id', m.id).filter(g => ['Aktif', 'Segera Habis'].includes(statusGaransi(g))) : [];
  const kat = [...new Set(semua('Layanan').filter(l => l.aktif).map(l => l.kategori))];
  const daftar = semua('Layanan').filter(l => l.aktif && (!k.kategori || l.kategori === k.kategori));
  const janji = m && !k.booking_id ? milik('Booking', 'kendaraan_id', m.id).find(b => ['Terjadwal', 'Datang'].includes(b.status) && b.waktu_mulai.slice(0, 10) === hariIni() && b.cabang_id === x.cab) : null;
  return h`${kepala('Kasir', 'Pilih mobil dan layanan, lalu simpan transaksi.', aku('Owner') ? h`<label class="baris"><span class="redup kecil">Cabang</span><select class="input" style="width:auto" data-ubah="kasirCabang" aria-label="Cabang transaksi">${pilihan(semua('Cabang').filter(c => c.aktif).map(c => [c.id, c.nama]), x.cab)}</select></label>` : '')}
  <div class="kasir"><div class="tumpuk">
    <div class="baris bungkus"><div class="pencari" style="flex:1 1 220px"><input id="kasir-cari" class="input" autocomplete="off" placeholder="Cari plat, nama, atau nomor WA" aria-label="Cari mobil pelanggan" value="${k.q}" data-input="kasirCari"><div class="saran" id="kasir-saran" hidden></div></div><button class="tbl tbl-kuat" style="flex:1 0 auto" data-aksi="mobilBaru" data-untuk="kasir">${ik('plus')}Mobil Baru</button></div>
    ${m ? h`<div class="kartu lembut baris bungkus" style="gap:14px"><span class="kotak-ikon" style="background:#1B1B1B;color:var(--accent-orange);width:52px;height:52px">${ik('car-front')}</span><div style="flex:1 1 200px" class="tumpuk rapat"><div class="baris bungkus" style="gap:8px">${plat(m.plat)}<b class="tebal">${namaMobil(m)}</b><span class="lencana" style="background:var(--surface)">Ukuran ${m.ukuran}</span></div><p class="redup">Pemilik <b style="color:var(--text)">${p ? p.nama : '–'}</b> · Terakhir datang ${p && p.kunjungan_terakhir ? tgl(p.kunjungan_terakhir) : 'belum pernah'}</p></div><div class="baris bungkus" style="gap:8px">${garansi.length ? h`<button class="lencana l-hijau" style="border:0;min-height:44px" data-aksi="ke" data-ke="garansi" data-q="${m.plat}">${ik('shield-check', 'k')}Garansi Aktif</button>` : ''}${p ? h`<button class="tbl tbl-garis" data-aksi="pelanggan" data-id="${p.id}">Riwayat</button>` : ''}<button class="tbl tbl-garis tbl-ikon" data-aksi="kasirLepas" aria-label="Ganti mobil">${ik('x')}</button></div></div>
      ${janji ? h`<div class="catatan biru">${ik('calendar-days')}<span class="isi">Mobil ini punya booking hari ini pukul ${jam(janji.waktu_mulai)}.</span><button class="tbl tbl-garis" data-aksi="bookingKeKasir" data-id="${janji.id}">Pakai booking</button></div>` : ''}` : h`<div class="kartu lembut">${kosong('car-front', 'Pilih mobil dulu', 'Harga layanan menyesuaikan ukuran mobil. Ketik plat di atas, atau tambahkan mobil baru.')}</div>`}
    <div class="chip-baris">${chip('kasirKategori', '', !k.kategori, 'Semua')}${kat.map(c => chip('kasirKategori', c, k.kategori === c))}</div>
    <div class="layanan-kisi">${daftar.map(l => { const hr = m ? hargaLayanan(l.id, m.ukuran, x.cab) : null, on = !!k.items[l.id]; return h`<button class="layanan" data-aksi="kasirPilih" data-id="${l.id}" aria-pressed="${on ? 'true' : 'false'}"><span class="baris antara"><span class="kecil tebal" style="color:var(--oranye-teks)">${l.kategori}${m ? ' · Ukuran ' + m.ukuran : ''}</span><span class="cek">${ik(on ? 'circle-check' : 'circle')}</span></span><b style="font-size:16px">${l.nama}</b><span class="garis"><span class="redup kecil">${lamaGaransi(l.bulan_garansi)}<br>Estimasi ${durasi(l.estimasi_menit)}</span><b class="angka" style="font-size:16px">${m ? (hr === null ? 'Belum diatur' : rp(hr)) : 'Pilih mobil'}</b></span></button>`; })}</div>
    ${daftar.length ? '' : kosong('sparkles', 'Belum ada layanan', 'Owner bisa menambahkannya di Pengaturan.')}
  </div>
  <aside class="kartu lembut nota-samping" id="ringkasan">
    <div class="baris antara"><h2 class="judul-kartu">Ringkasan Nota</h2><span class="lencana" style="background:var(--surface)">${x.item.length} layanan</span></div>
    ${x.item.length ? h`<div class="garis-atas">${x.item.map(i => h`<div class="nota-baris" style="align-items:center"><div class="isi"><b class="tebal">${i.l.nama}</b><br><span class="redup kecil">${i.harga === null ? 'Harga belum diatur' : rp(i.jumlah)}</span></div><div class="hitung"><button data-aksi="kasirQty" data-id="${i.l.id}" data-v="-1" aria-label="Kurangi ${i.l.nama}">${ik('minus', 'k')}</button><b class="angka" style="min-width:22px;text-align:center">${i.qty}</b><button data-aksi="kasirQty" data-id="${i.l.id}" data-v="1" aria-label="Tambah ${i.l.nama}">${ik('plus', 'k')}</button></div></div>`)}</div>` : h`<p class="redup garis-atas">Belum ada layanan dipilih.</p>`}
    <div class="garis-atas tumpuk rapat">
      <div class="kisi2" style="grid-template-columns:1fr 1fr;gap:8px">${bidang('Diskon (Rp)', h`<input id="k-diskon" inputmode="numeric" data-rp data-input="kasirNilai" data-v="diskon" value="${k.diskon ? ang(k.diskon) : ''}" placeholder="0">`)}${bidang('Kode voucher', h`<input id="k-voucher" autocapitalize="characters" data-input="kasirVoucher" value="${k.voucher}" placeholder="Opsional">`)}</div>
      ${x.galatV && h`<p class="galat">${ik('circle-alert', 'k')}${x.galatV}</p>`}
      ${p && p.saldo_poin > 0 && x.maksPoin > 0 ? saklar('poin', `Pakai ${ang(x.maksPoin)} poin (${rp(x.maksPoin * Number(S.set.nilai_poin))})`, k.poin > 0, 'data-ubah="kasirPoin"') : ''}
      <div class="nota-baris"><span class="redup">Subtotal</span><span class="angka">${rp(x.subtotal)}</span></div>
      ${x.diskon ? h`<div class="nota-baris"><span class="redup">Diskon</span><span class="angka">-${rp(x.diskon)}</span></div>` : ''}${x.potV ? h`<div class="nota-baris"><span class="redup">Voucher</span><span class="angka">-${rp(x.potV)}</span></div>` : ''}${x.poin ? h`<div class="nota-baris"><span class="redup">Poin</span><span class="angka">-${rp(x.potPoin)}</span></div>` : ''}
    </div>
    <div class="nota-baris garis-atas" style="align-items:center"><b>Total</b><span class="total angka" id="k-total">${rp(x.total)}</span></div>
    <div class="tumpuk rapat" style="margin-top:8px">
      <div class="metode">${[['lunas', 'Lunas'], ['dp', 'Bayar DP'], ['nanti', 'Nanti']].map(c => h`<button data-aksi="kasirCara" data-v="${c[0]}" aria-pressed="${k.cara === c[0] ? 'true' : 'false'}">${c[1]}</button>`)}</div>
      ${k.cara === 'dp' ? h`<div class="kartu" style="padding:12px">${bidang('Jumlah DP', h`<input id="k-dp" inputmode="numeric" data-rp data-input="kasirNilai" data-v="dp" value="${k.dp ? ang(k.dp) : ''}" placeholder="0">`)}<div class="nota-baris" style="margin-top:8px"><span class="redup">Sisa</span><b class="angka" style="color:var(--merah-teks)">${rp(x.sisa)}</b></div></div>` : ''}
      ${k.cara !== 'nanti' ? h`<p class="redup kecil tebal" style="margin-top:4px">Metode pembayaran</p><div class="metode">${[['Tunai', 'banknote'], ['Transfer', 'landmark'], ['QRIS', 'qr-code']].map(c => h`<button data-aksi="kasirMetode" data-v="${c[0]}" aria-pressed="${k.metode === c[0] ? 'true' : 'false'}">${ik(c[1], 'k')}${c[0]}</button>`)}</div>
      ${saklar('campur', 'Gabung dua metode', k.campur, 'data-ubah="kasirCampur"')}
      ${k.campur ? h`<div class="kartu tumpuk rapat" style="padding:12px"><div class="kisi2" style="grid-template-columns:1fr 1fr;gap:8px">${bidang('Metode kedua', h`<select data-ubah="kasirMetode2">${pilihan(['Tunai', 'Transfer', 'QRIS', 'Kartu'].filter(m => m !== k.metode).map(m => [m, m]), k.metode2)}</select>`)}${bidang('Jumlah', h`<input id="k-j2" inputmode="numeric" data-rp data-input="kasirNilai" data-v="jumlah2" value="${k.jumlah2 ? ang(k.jumlah2) : ''}" placeholder="0">`)}</div><p class="redup kecil">${k.metode} ${rp(x.b1)} + ${k.metode2} ${rp(x.b2)}</p></div>` : ''}` : ''}
      <details ${k.info || k.catatan || k.teknisi.length || k.target ? new Html('open') : ''}><summary>${ik('clipboard-list')}<b class="isi tebal">Info pengerjaan</b>${ik('chevron-down', 'k')}</summary><div class="tumpuk rapat">
        ${bidang('Kondisi mobil saat datang', h`<textarea id="k-catatan" data-input="kasirTeks" data-v="catatan" placeholder="Contoh: baret halus di pintu kiri">${k.catatan}</textarea>`)}
        ${bidang('Target selesai', h`<input id="k-target" type="datetime-local" data-input="kasirTeks" data-v="target" value="${k.target}">`, 'Kosongkan untuk memakai estimasi layanan')}
        <div class="chip-baris">${teknisiCabang(x.cab).map(t => chip('kasirTeknisi', t.id, k.teknisi.includes(t.id), t.nama))}</div></div></details>
      <button class="tbl tbl-kuning penuh" style="min-height:52px;font-size:16px" data-aksi="kasirSimpan" ${!m || !x.item.length ? new Html('disabled') : ''}>${ik('save')}Simpan Transaksi</button>
    </div>
  </aside></div>`;
};
const teknisiCabang = c => semua('Pengguna').filter(p => p.role === 'Teknisi' && p.aktif && p.cabang_id === c);
const ubahKasir = (o, tanpaGambar) => { Object.assign(K(), o); simpanDraf(); if (!tanpaGambar) gambar(); };
INPUT.kasirCari = e => {
  K().q = e.value; const s = $('#kasir-saran'), q = e.value.trim();
  if (!q) { s.hidden = true; return; }
  const d = cariMobil(q);
  s.hidden = false;
  s.innerHTML = h`${d.map(k => h`<button data-aksi="kasirMobil" data-id="${k.id}">${plat(k.plat)}<span class="isi"><b>${(pemilik(k) || {}).nama}</b><br><span class="redup kecil">${namaMobil(k)}</span></span></button>`)}<button data-aksi="mobilBaru" data-untuk="kasir" data-q="${q}">${ik('plus')}<b>Tambah mobil baru “${q}”</b></button>`;
};
AKSI.kasirMobil = e => ubahKasir({ kendaraan_id: e.dataset.id, q: '', poin: 0, booking_id: '' });
AKSI.kasirLepas = () => ubahKasir({ kendaraan_id: '', booking_id: '', poin: 0 });
AKSI.kasirKategori = e => ubahKasir({ kategori: e.dataset.v });
AKSI.kasirPilih = e => { const i = Object.assign({}, K().items); i[e.dataset.id] ? delete i[e.dataset.id] : i[e.dataset.id] = 1; ubahKasir({ items: i }); };
AKSI.kasirQty = e => { const i = Object.assign({}, K().items), n = (i[e.dataset.id] || 0) + Number(e.dataset.v); n > 0 ? i[e.dataset.id] = Math.min(99, n) : delete i[e.dataset.id]; ubahKasir({ items: i }); };
AKSI.kasirCara = e => ubahKasir({ cara: e.dataset.v });
AKSI.kasirMetode = e => ubahKasir({ metode: e.dataset.v, metode2: K().metode2 === e.dataset.v ? (e.dataset.v === 'QRIS' ? 'Tunai' : 'QRIS') : K().metode2 });
AKSI.kasirTeknisi = e => { const t = K().teknisi, v = e.dataset.v; ubahKasir({ teknisi: t.includes(v) ? t.filter(x => x !== v) : t.concat(v) }); };
INPUT.kasirNilai = e => ubahKasir({ [e.dataset.v]: keAngka(e.value) });
INPUT.kasirVoucher = e => ubahKasir({ voucher: e.value.toUpperCase().replace(/[^A-Z0-9-]/g, '') });
INPUT.kasirTeks = e => ubahKasir({ [e.dataset.v]: e.value }, true);
Object.assign(UBAH, {
  kasirCabang: e => ubahKasir({ cabang: e.value, teknisi: [], booking_id: '' }), kasirPoin: e => ubahKasir({ poin: e.checked ? hitungKasir().maksPoin || 0 : 0 }),
  kasirCampur: e => ubahKasir({ campur: e.checked }), kasirMetode2: e => ubahKasir({ metode2: e.value })
});

AKSI.kasirSimpan = () => {
  const k = K(), x = hitungKasir();
  if (!x.m || !x.item.length) return;
  if (x.galatV) { toast(x.galatV + ' Hapus atau perbaiki kode voucher.', 'salah'); return; }
  const tanpa = x.item.find(i => i.harga === null); if (tanpa) { toast(`Harga ${tanpa.l.nama} untuk ukuran ${x.m.ukuran} belum diatur owner.`, 'salah'); return; }
  if (k.cara === 'dp' && !x.bayar) { toast('Isi jumlah DP dulu.', 'salah'); $('#k-dp').focus(); return; }
  const id = uuid(), woId = uuid(), sekarang = kini(), hari = hariIni();
  const bayar = [{ id: uuid(), metode: k.metode, jumlah: x.b1 }, { id: uuid(), metode: k.metode2, jumlah: x.b2 }].filter(b => b.jumlah > 0);
  const menit = jumlah(x.item, i => i.l.estimasi_menit * i.qty);
  const lokalnya = {
    Transaksi: [{ id, no_nota: 'Menunggu nomor', tanggal: hari, cabang_id: x.cab, pelanggan_id: x.p.id, kendaraan_id: x.m.id, kasir_id: S.pengguna.id, subtotal: x.subtotal, diskon: x.diskon, potongan_voucher: x.potV, poin_dipakai: x.poin, potongan_poin: x.potPoin, total: x.total, terbayar: x.bayar, sisa: x.sisa, status_bayar: x.sisa === 0 ? 'Lunas' : x.bayar ? 'DP' : 'Belum Bayar', status_nota: 'Proses', dibuat_pada: sekarang }],
    TransaksiDetail: x.item.map(i => ({ id: uuid(), transaksi_id: id, cabang_id: x.cab, layanan_id: i.l.id, nama_layanan: i.l.nama, kategori: i.l.kategori, ukuran: x.m.ukuran, harga: i.harga, qty: i.qty, jumlah: i.jumlah, bulan_garansi: i.l.bulan_garansi })),
    Pembayaran: bayar.map(b => Object.assign({ transaksi_id: id, cabang_id: x.cab, tanggal: hari, jenis: x.sisa ? 'DP' : 'Pelunasan', dibuat_pada: sekarang }, b)),
    WorkOrder: [{ id: woId, transaksi_id: id, no_nota: 'Menunggu nomor', cabang_id: x.cab, kendaraan_id: x.m.id, layanan: x.item.map(i => i.l.nama + (i.qty > 1 ? ' ×' + i.qty : '')).join(', '), kategori: x.item[0].l.kategori, teknisi_ids: k.teknisi.join(','), status: 'Antre', catatan_kondisi: k.catatan, target_selesai: k.target || lokal(Date.now() + menit * 60000).slice(0, 16), dibuat_pada: sekarang }],
    Pelanggan: [{ id: x.p.id, saldo_poin: x.p.saldo_poin - x.poin, kunjungan_terakhir: hari }]
  };
  if (k.booking_id) lokalnya.Booking = [{ id: k.booking_id, status: 'Datang' }];
  const draf = Object.assign({}, k);
  S.P.kasir = Object.assign(kasirKosong(), { cabang: k.cabang }); simpanDraf();
  kirim('simpanTransaksi', { id, wo_id: woId, cabang_id: x.cab, kendaraan_id: x.m.id, items: x.item.map(i => ({ layanan_id: i.l.id, qty: i.qty })), diskon: x.diskon, voucher_kode: k.voucher, poin: x.poin, bayar, booking_id: k.booking_id, teknisi_ids: k.teknisi, catatan_kondisi: k.catatan, target_selesai: k.target, total_tampil: x.total }, lokalnya, {
    gagal: e => { if (!K().kendaraan_id) { S.P.kasir = draf; simpanDraf(); } tutupModal(); if (e.kode === 'TOTAL_BEDA') sinkronkan(); toast('Transaksi belum tersimpan: ' + e.message, 'salah', 'Buka kasir', () => navigateTo('kasir')); gambar(); }
  });
  bukaNota(id);
};

/* ----- Nota ----- */
AKSI.nota = e => bukaNota(e.dataset.id);
function bukaNota(id) {
  modal(() => {
    const t = satu('Transaksi', id); if (!t) return null;
    const p = satu('Pelanggan', t.pelanggan_id) || {}, k = satu('Kendaraan', t.kendaraan_id), d = milik('TransaksiDetail', 'transaksi_id', id), b = urut(milik('Pembayaran', 'transaksi_id', id), x => x.dibuat_pada), w = milik('WorkOrder', 'transaksi_id', id)[0], batal = t.status_nota === 'Batal';
    return {
      judul: h`Nota ${t.no_nota}`, lebar: false,
      isi: h`<div class="tumpuk">
        ${t._antre ? h`<div class="catatan biru">${ik('cloud-upload')}<span>Nota sudah tercatat di perangkat ini dan sedang dikirim ke server. Anda bisa lanjut bekerja.</span></div>` : ''}
        ${batal ? h`<div class="catatan merah">${ik('ban')}<span>Nota dibatalkan. Alasan: ${t.alasan_batal}</span></div>` : t.pengajuan_batal ? h`<div class="catatan">${ik('triangle-alert')}<span class="isi">Diajukan batal: ${t.pengajuan_batal}</span>${aku('Owner') ? h`<button type="button" class="tbl tbl-garis" data-aksi="tolakBatal" data-id="${id}">Tolak</button>` : ''}</div>` : ''}
        <div class="baris antara bungkus"><div><b style="font-size:16px">${p.nama}</b><p class="redup">${k ? k.plat + ' · ' + namaMobil(k) : ''}</p></div><div class="baris" style="gap:6px">${lencana(batal ? 'Batal' : t.status_bayar)}${w && !batal ? lencana(w.status) : ''}</div></div>
        <p class="redup">${tgl(t.tanggal)} · ${(satu('Cabang', t.cabang_id) || {}).nama} · Kasir ${(satu('Pengguna', t.kasir_id) || { nama: '–' }).nama}</p>
        <div class="kartu lembut">${d.map(x => h`<div class="nota-baris"><span>${x.nama_layanan}${x.qty > 1 ? ' ×' + x.qty : ''}<br><small class="redup">Ukuran ${x.ukuran} · ${lamaGaransi(x.bulan_garansi)}</small></span><span class="angka">${rp(x.jumlah)}</span></div>`)}
          <div class="garis-atas">${[['Subtotal', t.subtotal], ['Diskon', -t.diskon], ['Voucher', -t.potongan_voucher], [`Poin (${ang(t.poin_dipakai)})`, -t.potongan_poin]].filter((x, i) => !i || x[1]).map(x => h`<div class="nota-baris"><span class="redup">${x[0]}</span><span class="angka">${x[1] < 0 ? '-' : ''}${rp(Math.abs(x[1]))}</span></div>`)}
          <div class="nota-baris"><b>Total</b><b class="angka" style="font-size:18px">${rp(t.total)}</b></div>${t.sisa && !batal ? h`<div class="nota-baris"><b>Sisa</b><b class="angka" style="color:var(--merah-teks)">${rp(t.sisa)}</b></div>` : ''}</div></div>
        ${b.length ? h`<div><h3 class="judul-kartu">Pembayaran</h3><div class="daftar">${b.map(x => h`<div><span class="isi">${x.jenis} · ${x.metode}<br><small class="redup">${tgl(x.tanggal)}</small></span>${x.bukti_file_id ? h`<button type="button" class="tbl tbl-garis" data-aksi="lihatFoto" data-kunci="bukti:${x.id}" data-judul="Bukti ${x.metode}">Bukti</button>` : x.jenis !== 'Refund' && !x._antre && x.metode !== 'Tunai' ? h`<button type="button" class="tbl tbl-garis" data-aksi="unggahBukti" data-id="${x.id}">${ik('camera', 'k')}Bukti</button>` : ''}<b class="angka">${x.jenis === 'Refund' ? '-' : ''}${rp(x.jumlah)}</b></div>`)}</div></div>` : ''}
        ${t.poin_didapat && !batal ? h`<p class="redup">Pelanggan mendapat ${ang(t.poin_didapat)} poin dari nota ini.</p>` : ''}
      </div>`,
      kaki: h`${batal ? '' : h`<button type="button" class="tbl tbl-merah" data-aksi="batalNota" data-id="${id}" ${t._antre ? new Html('disabled') : ''}>${aku('Owner') ? 'Batalkan' : 'Ajukan batal'}</button>`}<button type="button" class="tbl tbl-garis" data-aksi="pdfNota" data-id="${id}" ${t._antre ? new Html('disabled') : ''}>${ik('download')}PDF</button>${p.no_wa && !batal ? tombolWa(p, pesan('pesan_nota', p, k), 'Kirim WA', 'tbl-garis') : ''}${t.sisa && !batal ? h`<button type="button" class="tbl tbl-kuning" data-aksi="bayarNota" data-id="${id}">${ik('wallet')}Terima Pembayaran</button>` : ''}`
    };
  }, true);
}
AKSI.bayarNota = e => {
  const t = satu('Transaksi', e.dataset.id);
  modal({ judul: 'Terima pembayaran', form: 'bayar', isi: h`<div class="tumpuk"><input type="hidden" name="id" value="${t.id}"><div class="kartu lembut baris antara"><span>Sisa tagihan ${t.no_nota}</span><b class="total angka">${rp(t.sisa)}</b></div><div class="kisi2">${bidang('Jumlah', inpRp('jumlah', t.sisa, 'required'))}${bidang('Metode', h`<select name="metode">${pilihan(['Tunai', 'Transfer', 'QRIS', 'Kartu'].map(m => [m, m]))}</select>`)}</div><p class="redup kecil">Untuk gabungan metode, simpan pembayaran pertama lalu ulangi untuk sisanya.</p><div class="galat" data-galat hidden></div></div>`, kaki: kakiForm('Simpan pembayaran') });
};
FORM.bayar = (d, f) => {
  const t = satu('Transaksi', d.id), n = keAngka(d.jumlah);
  if (!n || n > t.sisa) return galat(f, n ? 'Jumlah melebihi sisa tagihan.' : 'Isi jumlah pembayaran.');
  const b = { id: uuid(), metode: d.metode, jumlah: n }, sisa = t.sisa - n;
  tutupModal();
  kirim('bayar', { transaksi_id: t.id, bayar: [b] }, { Transaksi: [{ id: t.id, terbayar: t.terbayar + n, sisa, status_bayar: sisa ? 'DP' : 'Lunas' }], Pembayaran: [Object.assign({ transaksi_id: t.id, cabang_id: t.cabang_id, tanggal: hariIni(), jenis: sisa ? 'DP' : 'Pelunasan', dibuat_pada: kini() }, b)] }, { pesan: sisa ? 'Pembayaran dicatat' : 'Nota lunas' });
  bukaNota(t.id);
};
AKSI.batalNota = e => {
  const t = satu('Transaksi', e.dataset.id), o = aku('Owner');
  modal({ judul: (o ? 'Batalkan ' : 'Ajukan batal ') + t.no_nota, form: o ? 'batalNota' : 'ajukanBatal', isi: h`<div class="tumpuk"><input type="hidden" name="id" value="${t.id}"><div class="catatan">${ik('triangle-alert')}<span>${o ? 'Poin dan voucher dikembalikan, garansi dan reminder nota ini dibatalkan. Nota tetap tersimpan dengan tanda batal dan tidak bisa diaktifkan lagi.' : 'Pengajuan dikirim ke owner. Nota tetap berlaku sampai owner membatalkannya.'}</span></div>${bidang('Alasan', h`<textarea name="alasan" required maxlength="300">${t.pengajuan_batal}</textarea>`)}${o && t.terbayar ? h`<div class="kisi2">${bidang('Uang dikembalikan', inpRp('refund', t.terbayar), 'Isi 0 bila tidak ada refund')}${bidang('Metode refund', h`<select name="metode">${pilihan(['Tunai', 'Transfer', 'QRIS', 'Kartu'].map(m => [m, m]))}</select>`)}</div>` : ''}<div class="galat" data-galat hidden></div></div>`, kaki: h`<button type="button" class="tbl tbl-garis" data-aksi="nota" data-id="${t.id}">Kembali</button><button class="tbl tbl-merah">${o ? 'Batalkan nota' : 'Kirim pengajuan'}</button>` });
};
FORM.batalNota = (d, f) => {
  const t = satu('Transaksi', d.id), refund = keAngka(d.refund);
  if (refund > t.terbayar) return galat(f, 'Refund melebihi uang yang diterima.');
  tutupModal();
  kirim('batalkanNota', { id: t.id, alasan: d.alasan, refund, metode: d.metode }, { Transaksi: [{ id: t.id, status_nota: 'Batal', alasan_batal: d.alasan, sisa: 0 }], WorkOrder: milik('WorkOrder', 'transaksi_id', t.id).filter(w => w.status !== 'Diserahkan').map(w => ({ id: w.id, status: 'Batal' })) }, { pesan: 'Nota dibatalkan' });
};
FORM.ajukanBatal = d => { tutupModal(); kirim('ajukanBatal', { id: d.id, alasan: d.alasan }, { Transaksi: [{ id: d.id, pengajuan_batal: d.alasan }] }, { pesan: 'Pengajuan dikirim ke owner' }); };
AKSI.tolakBatal = e => kirim('tolakBatal', { id: e.dataset.id }, { Transaksi: [{ id: e.dataset.id, pengajuan_batal: '' }] }, { pesan: 'Pengajuan ditolak' });
AKSI.unggahBukti = e => { const id = e.dataset.id; pilihFoto(async f => { const d = await kecilkan(f, 1400, 400000); S.foto.set('bukti:' + id, d); kirim('unggahFoto', { tujuan: 'bukti', id: uuid(), ref_id: id, data: d }, { Pembayaran: [{ id, bukti_file_id: 'antre' }] }, { pesan: 'Bukti pembayaran disimpan' }); }); };
AKSI.lihatFoto = e => { const k = e.dataset.kunci; modal(() => ({ judul: e.dataset.judul || 'Foto', lebar: true, isi: h`<div style="display:grid;place-items:center;min-height:240px"><div style="width:100%">${S.foto.has(k) ? h`<img src="${S.foto.get(k)}" alt="${e.dataset.judul}" style="width:100%;border-radius:12px;display:block">` : h`<img data-foto="${k}" alt="${e.dataset.judul}" class="kerangka" style="width:100%;min-height:240px;border-radius:12px;display:block" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">`}</div></div>`, kaki: h`${e.dataset.hapus ? h`<button type="button" class="tbl tbl-merah" data-aksi="hapusFoto" data-id="${e.dataset.hapus}">${ik('trash-2')}Hapus</button>` : ''}<button type="button" class="tbl tbl-garis" data-aksi="unduhFoto" data-kunci="${k}">${ik('download')}Unduh</button><button type="button" class="tbl tbl-kuat" data-aksi="tutup">Tutup</button>` })); };
AKSI.unduhFoto = e => { const d = S.foto.get(e.dataset.kunci); if (!d) return toast('Foto masih dimuat.', 'salah'); const b = atob(d.split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); unduh(new Blob([u], { type: d.slice(5, d.indexOf(';')) }), 'foto-magic-pos.jpg'); };

/* ================= 12. BOOKING ================= */
HAL.booking = () => {
  const s = S.P.booking = Object.assign({ hari: hariIni(), mode: 'minggu' }, S.P.booking), cab = S.cabang || (semua('Cabang').find(c => c.aktif) || {}).id, c = satu('Cabang', cab) || {};
  const awal = s.mode === 'hari' ? s.hari : plusHari(s.hari, -((new Date(s.hari + 'T00:00:00Z').getUTCDay() + 6) % 7)), n = s.mode === 'hari' ? 1 : 7;
  const per = kelompok(semua('Booking').filter(b => b.cabang_id === cab), b => b.waktu_mulai.slice(0, 10));
  const hari = Array.from({ length: n }, (_, i) => plusHari(awal, i));
  return h`${kepala('Booking', `Cabang ${c.nama || ''}, kapasitas ${c.kapasitas_harian || 'tidak dibatasi'}${c.kapasitas_harian ? ' mobil per hari' : ''}`, h`<button class="tbl tbl-kuat" data-aksi="formBooking">${ik('plus')}Booking Baru</button>`)}
  <div class="baris bungkus antara" style="margin-bottom:16px"><div class="baris" style="gap:8px"><button class="tbl tbl-garis tbl-ikon" data-aksi="geserHari" data-v="${-n}" aria-label="Sebelumnya">${ik('chevron-left')}</button><button class="tbl tbl-garis" data-aksi="geserHari" data-v="0">Hari ini</button><button class="tbl tbl-garis tbl-ikon" data-aksi="geserHari" data-v="${n}" aria-label="Berikutnya">${ik('chevron-right')}</button></div><b style="font-size:16px">${n === 1 ? `${namaHari(awal)}, ${tgl(awal)}` : `${tglPendek(awal)} – ${tgl(hari[6])}`}</b>${segmen('modeBooking', [['hari', 'Harian'], ['minggu', 'Mingguan']], s.mode)}</div>
  <div class="minggu ${n === 1 ? 'satu' : ''}">${hari.map(t => {
    const d = urut(per.get(t) || [], b => b.waktu_mulai), isi = d.filter(b => !['Batal', 'Tidak Datang'].includes(b.status)).length, penuh = c.kapasitas_harian && isi >= c.kapasitas_harian;
    return h`<section class="hari ${t === hariIni() ? 'kini' : ''}"><header class="baris antara" style="gap:6px"><b>${namaHari(t)} <span class="angka">${tglPendek(t)}</span></b><span class="kecil ${penuh ? '' : 'redup'}" ${penuh ? new Html('style="color:var(--merah-teks);font-weight:600"') : ''}>${penuh ? 'Penuh' : c.kapasitas_harian ? `${isi}/${c.kapasitas_harian}` : isi}</span></header>${c.kapasitas_harian ? h`<div class="batang" style="height:6px"><i style="width:${Math.min(100, isi / c.kapasitas_harian * 100)}%"></i></div>` : ''}
    ${d.map(b => h`<button class="janji ${['Selesai', 'Batal', 'Tidak Datang'].includes(b.status) ? 'selesai' : ''}" data-aksi="bukaBooking" data-id="${b.id}"><span class="baris antara" style="gap:4px"><b>${jam(b.waktu_mulai)}</b>${b.status === 'Terjadwal' ? '' : lencana(b.status)}</span><b>${(satu('Kendaraan', b.kendaraan_id) || {}).plat}</b><span class="kecil">${(satu('Pelanggan', b.pelanggan_id) || {}).nama}</span><span class="redup kecil">${(satu('Layanan', b.layanan_id) || {}).nama}</span></button>`)}
    ${d.length ? '' : h`<p class="redup kecil">Belum ada booking</p>`}${t >= hariIni() && !penuh ? h`<button class="tbl tbl-teks" style="justify-content:flex-start" data-aksi="formBooking" data-tgl="${t}">${ik('plus', 'k')}Tambah</button>` : ''}</section>`; })}</div>`;
};
AKSI.modeBooking = e => { S.P.booking.mode = e.dataset.v; gambar(); };
AKSI.geserHari = e => { const v = Number(e.dataset.v); S.P.booking.hari = v ? plusHari(S.P.booking.hari, v) : hariIni(); gambar(); };
AKSI.formBooking = e => {
  const b = satu('Booking', e.dataset.id), k = satu('Kendaraan', b ? b.kendaraan_id : e.dataset.mobil), cab = b ? b.cabang_id : S.cabang || (semua('Cabang').find(c => c.aktif) || {}).id;
  modal({ judul: b ? 'Ubah booking' : 'Booking baru', form: 'booking', isi: h`<div class="tumpuk"><input type="hidden" name="id" value="${b ? b.id : ''}">${pencari('mobil', 'kendaraan_id', k && k.id, k ? `${k.plat} · ${(pemilik(k) || {}).nama}` : '', 'Mobil')}<button type="button" class="tbl tbl-teks" style="justify-self:start" data-aksi="mobilBaru" data-untuk="booking">${ik('plus', 'k')}Mobil atau pelanggan baru</button>${bidang('Layanan', h`<select name="layanan_id" required>${pilihan(semua('Layanan').filter(l => l.aktif).map(l => [l.id, `${l.nama} (${durasi(l.estimasi_menit)})`]), b && b.layanan_id)}</select>`)}<div class="kisi2">${bidang('Tanggal dan jam', h`<input type="datetime-local" name="waktu_mulai" required min="${hariIni()}T00:00" value="${b ? b.waktu_mulai : (e.dataset.tgl || plusHari(hariIni(), 1)) + 'T09:00'}">`)}${aku('Owner') && !b ? bidang('Cabang', h`<select name="cabang_id">${pilihan(semua('Cabang').filter(c => c.aktif).map(c => [c.id, c.nama]), cab)}</select>`) : h`<input type="hidden" name="cabang_id" value="${cab}">`}</div>${bidang('Catatan', h`<textarea name="catatan" maxlength="500">${b ? b.catatan : ''}</textarea>`)}<div class="galat" data-galat hidden></div></div>`, kaki: kakiForm('Simpan booking') });
};
FORM.booking = (d, f) => {
  if (!d.kendaraan_id) return galat(f, 'Pilih mobil dari daftar.');
  const lama = satu('Booking', d.id), hr = d.waktu_mulai.slice(0, 10), c = satu('Cabang', d.cabang_id) || {}, id = d.id || uuid();
  if (hr < hariIni()) return galat(f, 'Tanggal booking sudah lewat.');
  const isi = semua('Booking').filter(b => b.id !== id && b.cabang_id === d.cabang_id && b.waktu_mulai.slice(0, 10) === hr && !['Batal', 'Tidak Datang'].includes(b.status)).length;
  if (c.kapasitas_harian && isi >= c.kapasitas_harian) return galat(f, `Kapasitas ${tgl(hr)} sudah penuh.`);
  const k = satu('Kendaraan', d.kendaraan_id), l = satu('Layanan', d.layanan_id);
  const o = Object.assign({}, d, { id });
  tutupModal();
  S.P.booking = Object.assign({ mode: 'minggu' }, S.P.booking, { hari: hr });
  kirim('simpanBooking', o, { Booking: [{ id, cabang_id: d.cabang_id, pelanggan_id: k.pelanggan_id, kendaraan_id: k.id, layanan_id: l.id, waktu_mulai: d.waktu_mulai, estimasi_selesai: new Date(Date.parse(d.waktu_mulai + ':00Z') + l.estimasi_menit * 60000).toISOString().slice(0, 16), status: lama ? lama.status : 'Terjadwal', catatan: d.catatan }], Reminder: milik('Reminder', 'kendaraan_id', k.id).filter(r => ['Terjadwal', 'Manual', 'Gagal'].includes(r.status) && /^(Maint|Follow)/.test(r.jenis)).map(r => ({ id: r.id, status: 'Dihentikan' })) }, { pesan: 'Booking disimpan, reminder mobil ini berhenti' });
};
AKSI.bukaBooking = e => { const id = e.dataset.id; modal(() => {
  const b = satu('Booking', id); if (!b) return null;
  const k = satu('Kendaraan', b.kendaraan_id), p = satu('Pelanggan', b.pelanggan_id) || {}, l = satu('Layanan', b.layanan_id) || {};
  const tb = (s, t, c) => h`<button type="button" class="tbl ${c || 'tbl-garis'}" data-aksi="statusBooking" data-id="${id}" data-v="${s}">${t}</button>`;
  return { judul: 'Detail booking', isi: h`<div class="tumpuk"><div class="baris bungkus">${plat(k && k.plat)}<b class="isi">${namaMobil(k)}</b>${lencana(b.status)}</div><div class="kartu lembut tumpuk rapat">${[['Pelanggan', p.nama], ['Layanan', l.nama], ['Waktu', `${tgl(b.waktu_mulai)}, ${jam(b.waktu_mulai)}`], ['Perkiraan selesai', `${tgl(b.estimasi_selesai)}, ${jam(b.estimasi_selesai)}`], ['Cabang', (satu('Cabang', b.cabang_id) || {}).nama], ['Catatan', b.catatan || '–']].map(x => h`<div class="nota-baris"><span class="redup">${x[0]}</span><span class="kanan">${x[1]}</span></div>`)}</div></div>`,
    kaki: h`${p.no_wa ? tombolWa(p, `Halo ${p.nama}, booking ${l.nama} untuk mobil ${k ? k.plat : ''} kami tunggu pada ${tgl(b.waktu_mulai)} pukul ${jam(b.waktu_mulai)} di ${S.set.nama_studio}.`, 'Kirim WA', 'tbl-garis') : ''}${b.status === 'Terjadwal' ? h`<button type="button" class="tbl tbl-garis" data-aksi="formBooking" data-id="${id}">${ik('pencil')}Ubah</button>${tb('Tidak Datang', 'Tidak datang')}${tb('Batal', 'Batalkan', 'tbl-merah')}${tb('Datang', 'Tandai datang')}` : ''}${b.status === 'Tidak Datang' ? tb('Terjadwal', 'Jadwalkan lagi') : ''}${['Terjadwal', 'Datang'].includes(b.status) && !semua('Transaksi').some(t => t.booking_id === id) ? h`<button type="button" class="tbl tbl-kuning" data-aksi="bookingKeKasir" data-id="${id}">${ik('calculator')}Buat transaksi</button>` : ''}` };
}, true); };
AKSI.statusBooking = e => { const s = e.dataset.v; kirim('ubahStatusBooking', { id: e.dataset.id, status: s }, { Booking: [{ id: e.dataset.id, status: s }] }, { pesan: 'Status booking: ' + s }); if (s === 'Batal') tutupModal(); };
AKSI.bookingKeKasir = e => { const b = satu('Booking', e.dataset.id); S.P.kasir = Object.assign(kasirKosong(), { kendaraan_id: b.kendaraan_id, items: satu('Layanan', b.layanan_id) ? { [b.layanan_id]: 1 } : {}, booking_id: b.id, cabang: b.cabang_id, catatan: b.catatan }); simpanDraf(); navigateTo('kasir'); toast('Booking dimasukkan ke kasir'); };

/* ================= 13. WORK ORDER ================= */
const LAJUR = [['Antre', 'var(--g4)'], ['Dikerjakan', 'var(--g1)'], ['Siap Diambil', 'var(--hijau-teks)']];
HAL.wo = () => {
  const s = S.P.wo = Object.assign({ tab: 'Antre', kategori: '' }, S.P.wo), t = aku('Teknisi');
  const buka = semua('WorkOrder').filter(w => (t || diCabang(w)) && LAJUR.some(l => l[0] === w.status) && (!s.saya || w.teknisi_ids.includes(S.pengguna.id)));
  const kat = [...new Set(buka.map(w => w.kategori))].filter(Boolean), d = buka.filter(w => !s.kategori || w.kategori === s.kategori);
  const hp = innerWidth < 768;
  return h`${kepala('Work Order', t ? 'Unggah foto, lalu ubah status pekerjaan.' : 'Progres pengerjaan semua mobil yang belum diserahkan.', t ? '' : h`<button class="tbl tbl-kuat" data-aksi="ke" data-ke="kasir">${ik('plus')}Work Order Baru</button>`)}
  <div class="chip-baris" style="margin-bottom:14px">${t ? chip('woSaya', '1', s.saya, 'Tugas saya') : ''}${chip('woKategori', '', !s.kategori, `Semua (${buka.length})`)}${kat.map(k => chip('woKategori', k, s.kategori === k))}</div>
  <div class="metode hanya-hp" style="${hp ? 'display:grid;margin-bottom:14px' : ''}">${LAJUR.map(l => h`<button data-aksi="woTab" data-v="${l[0]}" aria-pressed="${s.tab === l[0] ? 'true' : 'false'}" style="font-size:13px">${l[0]} (${d.filter(w => w.status === l[0]).length})</button>`)}</div>
  <div class="papan">${LAJUR.map(l => { const x = urut(d.filter(w => w.status === l[0]), w => w.target_selesai); return h`<section class="lajur" ${hp && s.tab !== l[0] ? new Html('hidden') : ''}><header><i style="background:${l[1]}"></i><span class="isi">${l[0]}</span><span class="lencana" style="background:var(--surface)">${x.length}</span></header>${x.length ? x.map(kartuWo) : kosong('wrench', 'Kosong', { Antre: 'Mobil dari kasir muncul di sini.', Dikerjakan: 'Belum ada mobil yang dikerjakan.', 'Siap Diambil': 'Belum ada mobil yang siap diambil.' }[l[0]])}</section>`; })}</div>`;
};
const fotoWo = (w, j) => milik('FotoWorkOrder', 'work_order_id', w.id).filter(f => f.jenis === j && !f.dihapus);
const namaTeknisi = w => w.teknisi_ids ? w.teknisi_ids.split(',').map(i => (satu('Pengguna', i) || {}).nama).filter(Boolean).join(', ') : '';
function petakFoto(w, j) {
  const f = fotoWo(w, j), x = f[f.length - 1];
  return x ? h`<button class="foto" data-aksi="lihatFoto" data-kunci="wo:${x.id}" data-judul="${j} · ${(satu('Kendaraan', w.kendaraan_id) || {}).plat}" ${w.status !== 'Diserahkan' && !x._antre ? h`data-hapus="${x.id}"` : ''}>${foto(`wo:${x.id}:k`, `Foto ${j.toLowerCase()} pengerjaan`)}<span class="label ${j === 'Sesudah' ? 'sesudah' : ''}">${j}${f.length > 1 ? ' +' + (f.length - 1) : ''}</span></button>` : h`<button class="foto tambah" data-aksi="tambahFoto" data-id="${w.id}" data-v="${j}">${ik('camera')}Foto ${j.toLowerCase()}</button>`;
}
/** Tombol utama selalu menunjukkan langkah berikutnya, termasuk foto yang masih kurang. */
function langkahWo(w) {
  const t = aku('Teknisi'), tb = (s, teks, ikon) => h`<button type="button" class="tbl tbl-kuning penuh" data-aksi="statusWo" data-id="${w.id}" data-v="${s}">${ik(ikon)}${teks}</button>`;
  const f = j => h`<button type="button" class="tbl tbl-kuning penuh" data-aksi="tambahFoto" data-id="${w.id}" data-v="${j}">${ik('camera')}Ambil foto ${j.toLowerCase()}</button>`;
  if (w.status === 'Antre') return fotoWo(w, 'Sebelum').length ? tb('Dikerjakan', 'Mulai Kerjakan', 'wrench') : f('Sebelum');
  if (w.status === 'Dikerjakan') return fotoWo(w, 'Sesudah').length ? tb('Siap Diambil', 'Tandai Siap Diambil', 'circle-check') : f('Sesudah');
  if (w.status === 'Siap Diambil') return t ? h`<p class="redup kecil tengah">Menunggu admin menyerahkan mobil</p>` : tb('Diserahkan', 'Serahkan Mobil', 'circle-check');
  return '';
}
function kartuWo(w) {
  const k = satu('Kendaraan', w.kendaraan_id) || {}, telat = telatWo(w), nt = namaTeknisi(w), tr = satu('Transaksi', w.transaksi_id);
  const t = w.target_selesai, kapan = t.slice(0, 10) === hariIni() ? jam(t) : `${tglPendek(t.slice(0, 10))} ${jam(t)}`;
  return h`<article class="wo"><div class="baris antara"><span class="no-plat">${k.plat}</span>${telat ? lencana('Terlambat') : tr && tr.sisa > 0 && w.status === 'Siap Diambil' ? lencana('DP', 'Belum lunas') : ''}</div><div><b class="tebal">${namaMobil(k)}</b><p class="redup">${w.layanan}</p></div><div class="foto-kisi">${petakFoto(w, 'Sebelum')}${petakFoto(w, 'Sesudah')}</div><div class="baris antara garis-atas" style="margin:0"><span class="baris isi" style="gap:8px">${nt ? avatar(nt) : ''}<span class="potong ${nt ? '' : 'redup'}">${nt || 'Belum ada teknisi'}</span></span><span class="baris kecil tebal" style="gap:4px;white-space:nowrap;${telat ? 'color:var(--merah-teks)' : ''}">${ik('clock', 'k')}${kapan}</span></div>${langkahWo(w)}<button class="tbl tbl-teks" data-aksi="bukaWo" data-id="${w.id}">Lihat detail</button></article>`;
}
AKSI.woTab = e => { S.P.wo.tab = e.dataset.v; gambar(); };
AKSI.woKategori = e => { S.P.wo.kategori = e.dataset.v; gambar(); };
AKSI.woSaya = () => { S.P.wo.saya = !S.P.wo.saya; gambar(); };
AKSI.tambahFoto = e => { const id = e.dataset.id, j = e.dataset.v; pilihFoto(async f => {
  const [besar, kecil] = await Promise.all([kecilkan(f, 1600, 500000), kecilkan(f, 360, 40000)]), i = uuid(), w = satu('WorkOrder', id);
  S.foto.set('wo:' + i, besar); S.foto.set(`wo:${i}:k`, kecil);
  kirim('unggahFoto', { tujuan: 'wo', id: i, ref_id: id, jenis: j, data: besar, kecil }, { FotoWorkOrder: [{ id: i, work_order_id: id, cabang_id: w.cabang_id, jenis: j, diunggah_oleh: S.pengguna.id, dibuat_pada: kini() }] }, { pesan: `Foto ${j.toLowerCase()} ditambahkan` });
}); };
AKSI.hapusFoto = e => { const id = e.dataset.id; konfirmasi({ judul: 'Hapus foto?', teks: 'Foto ini tidak lagi tampil di work order.', ya: 'Hapus foto', kelas: 'tbl-merah', lanjut: () => kirim('hapusFoto', { id }, { FotoWorkOrder: [{ id, dihapus: true }] }, { pesan: 'Foto dihapus' }) }); };
AKSI.statusWo = e => {
  const w = satu('WorkOrder', e.dataset.id), ke = e.dataset.v, t = satu('Transaksi', w.transaksi_id);
  const jalan = () => {
    const isi = { id: w.id, status: ke }; if (ke === 'Siap Diambil') isi.waktu_siap = kini(); if (ke === 'Diserahkan') isi.waktu_serah = kini();
    if (S.P.wo) S.P.wo.tab = LAJUR.some(l => l[0] === ke) ? ke : S.P.wo.tab;
    const final = ke === 'Diserahkan' && t && t.status_bayar === 'Lunas';
    kirim('ubahStatusWO', { id: w.id, status: ke }, { WorkOrder: [isi] }, { pesan: final ? 'Mobil diserahkan. Garansi dan reminder diterbitkan otomatis.' : 'Status: ' + ke, sukses: r => { if (ke === 'Siap Diambil' && !aku('Teknisi') && r && r.reminder_id) { const x = satu('Reminder', r.reminder_id); if (x && x.status === 'Terkirim') toast('Pelanggan sudah diberi tahu lewat WhatsApp'); else if (x && x.status !== 'Dihentikan') toast('Beri tahu pelanggan mobilnya siap', '', 'Buka detail', () => AKSI.bukaWo({ dataset: { id: w.id } })); } } });
  };
  if (ke === 'Diserahkan' && t && t.sisa > 0) {
    modal({ judul: 'Nota belum lunas', isi: h`<p>Masih ada sisa <b>${rp(t.sisa)}</b> di nota ${t.no_nota}. Garansi baru terbit setelah lunas.</p>`, kaki: h`<button type="button" class="tbl tbl-garis" data-aksi="yakin">Serahkan saja</button><button type="button" class="tbl tbl-kuning" data-aksi="bayarNota" data-id="${t.id}">${ik('wallet')}Terima pembayaran</button>` });
    AKSI.yakin = () => { tutupModal(); jalan(); };
  } else jalan();
};
AKSI.bukaWo = e => { const id = e.dataset.id; modal(() => {
  const w = satu('WorkOrder', id); if (!w) return null;
  const k = satu('Kendaraan', w.kendaraan_id) || {}, t = aku('Teknisi'), p = pemilik(k), f = milik('FotoWorkOrder', 'work_order_id', id).filter(x => !x.dihapus);
  return { judul: h`${k.plat} · ${w.no_nota}`, isi: h`<div class="tumpuk"><div class="baris bungkus"><b class="isi">${namaMobil(k)}</b>${lencana(w.status)}</div>
    <div class="kartu lembut tumpuk rapat">${[['Paket', w.layanan], ['Warna dan tahun', [k.warna, k.tahun].filter(Boolean).join(', ') || '–'], ['Teknisi', namaTeknisi(w) || 'Belum ditentukan'], ['Target selesai', `${tgl(w.target_selesai)}, ${jam(w.target_selesai)}`], ['Kondisi saat datang', w.catatan_kondisi || '–']].map(x => h`<div class="nota-baris"><span class="redup">${x[0]}</span><span class="kanan">${x[1]}</span></div>`)}</div>
    ${['Sebelum', 'Sesudah'].map(j => h`<div class="tumpuk rapat"><b>Foto ${j.toLowerCase()}</b><div class="foto-kisi">${f.filter(x => x.jenis === j).map(x => h`<button type="button" class="foto" data-aksi="lihatFoto" data-kunci="wo:${x.id}" data-judul="${j} · ${k.plat}" ${w.status !== 'Diserahkan' && !x._antre ? h`data-hapus="${x.id}"` : ''}>${foto(`wo:${x.id}:k`, 'Foto ' + j.toLowerCase())}</button>`)}${w.status === 'Diserahkan' ? '' : h`<button type="button" class="foto tambah" data-aksi="tambahFoto" data-id="${id}" data-v="${j}">${ik('camera')}Tambah foto</button>`}</div></div>`)}
    ${langkahWo(w)}</div>`,
    kaki: t ? '' : h`${w.status === 'Dikerjakan' || w.status === 'Siap Diambil' ? h`<button type="button" class="tbl tbl-garis" data-aksi="statusWo" data-id="${id}" data-v="${w.status === 'Dikerjakan' ? 'Antre' : 'Dikerjakan'}">${ik('undo-2')}Kembalikan status</button>` : ''}<button type="button" class="tbl tbl-garis" data-aksi="aturWo" data-id="${id}">${ik('pencil')}Atur</button>${w.transaksi_id ? h`<button type="button" class="tbl tbl-garis" data-aksi="nota" data-id="${w.transaksi_id}">${ik('receipt-text')}Nota</button>` : ''}${p && w.status === 'Siap Diambil' ? tombolWa(p, pesan('pesan_siap', p, k), 'Kabari pelanggan', 'tbl-garis') : ''}` };
}, true); };
AKSI.aturWo = e => { const w = satu('WorkOrder', e.dataset.id); modal({ judul: 'Atur work order', form: 'aturWo', isi: h`<div class="tumpuk"><input type="hidden" name="id" value="${w.id}"><fieldset style="border:0;padding:0;margin:0"><legend class="tebal" style="padding:0">Teknisi</legend>${teknisiCabang(w.cabang_id).map(t => h`<label class="saklar"><span>${t.nama}</span><input type="checkbox" name="tek" value="${t.id}" ${w.teknisi_ids.includes(t.id) ? new Html('checked') : ''}></label>`)}${teknisiCabang(w.cabang_id).length ? '' : h`<p class="redup">Belum ada akun teknisi di cabang ini.</p>`}</fieldset>${bidang('Target selesai', h`<input type="datetime-local" name="target" value="${w.target_selesai}">`)}${bidang('Kondisi saat datang', h`<textarea name="catatan" maxlength="1000">${w.catatan_kondisi}</textarea>`)}</div>`, kaki: kakiForm() }); };
FORM.aturWo = (d, f) => { const ids = $$('input[name=tek]:checked', f).map(x => x.value); tutupModal(); kirim('aturWO', { id: d.id, teknisi_ids: ids, target_selesai: d.target, catatan_kondisi: d.catatan }, { WorkOrder: [{ id: d.id, teknisi_ids: ids.join(','), target_selesai: d.target || satu('WorkOrder', d.id).target_selesai, catatan_kondisi: d.catatan }] }, { pesan: 'Work order diperbarui' }); };

/* ================= 14. PELANGGAN & MOBIL ================= */
HAL.pelanggan = () => S.P.pelanggan && S.P.pelanggan.id && satu('Pelanggan', S.P.pelanggan.id) ? detailPelanggan(satu('Pelanggan', S.P.pelanggan.id)) : daftarPelanggan();
function daftarPelanggan() {
  const s = S.P.pelanggan = Object.assign({ q: '', segmen: '' }, S.P.pelanggan);
  const d = urut(semua('Pelanggan').filter(p => (!S.cabang || !aku('Owner') || p.cabang_asal_id === S.cabang) && (!s.segmen || p.segmen === s.segmen) && (cocok(s.q, p.nama, p.no_wa, tampilWa(p.no_wa)) || milik('Kendaraan', 'pelanggan_id', p.id).some(k => cocok(s.q, k.plat, namaMobil(k))))), p => p.kunjungan_terakhir || p.dibuat_pada.slice(0, 10), true);
  return h`${kepala('Pelanggan & Mobil', `${ang(semua('Pelanggan').length)} pelanggan, ${ang(semua('Kendaraan').length)} mobil`, h`<button class="tbl tbl-kuat" data-aksi="mobilBaru" data-untuk="pelanggan">${ik('user-plus')}Pelanggan Baru</button>`)}
  <div class="tumpuk"><input id="cari-pelanggan" class="input" type="search" placeholder="Cari nama, plat, atau nomor WA" aria-label="Cari pelanggan" value="${s.q}" data-input="cariPelanggan"><div class="chip-baris">${chip('segmenP', '', !s.segmen, 'Semua')}${['Loyal', 'Reguler', 'Baru', 'Lama Tidak Datang'].map(x => chip('segmenP', x, s.segmen === x))}</div>
  ${d.length ? terbatas('pelanggan', d, b => tabel([['Pelanggan', p => h`${avatar(p.nama)}<span><b class="tebal">${p.nama}</b><br><span class="redup kecil">${tampilWa(p.no_wa)}</span></span>`, { utama: 1 }], ['Mobil', p => h`<span>${milik('Kendaraan', 'pelanggan_id', p.id).map(k => k.plat).join(', ') || '–'}</span>`], ['Segmen', p => lencana(p.segmen)], ['Terakhir datang', p => p.kunjungan_terakhir ? tgl(p.kunjungan_terakhir) : 'Belum pernah'], ['Poin', p => h`<span class="angka">${ang(p.saldo_poin)}</span>`, { kanan: 1 }]], b, 'pelanggan')) : kosong('users', 'Pelanggan tidak ditemukan', s.q || s.segmen ? 'Coba kata kunci atau segmen lain.' : 'Tambahkan pelanggan pertama Anda.')}</div>`;
}
INPUT.cariPelanggan = tunda(e => { S.P.pelanggan.q = e.value; gambar(); });
AKSI.segmenP = e => { S.P.pelanggan.segmen = e.dataset.v; gambar(); };
AKSI.pelanggan = e => navigateTo('pelanggan', { id: e.dataset.id, tab: 'riwayat' });
AKSI.semuaPelanggan = () => { S.P.pelanggan.id = ''; gambar(true); };
AKSI.tabP = e => { S.P.pelanggan.tab = e.dataset.v; gambar(); };
function detailPelanggan(p) {
  const tab = S.P.pelanggan.tab || 'riwayat', mobil = milik('Kendaraan', 'pelanggan_id', p.id), idm = new Set(mobil.map(k => k.id));
  const nota = urut(semua('Transaksi').filter(t => t.pelanggan_id === p.id || idm.has(t.kendaraan_id)), t => t.dibuat_pada, true), g = semua('Garansi').filter(x => x.pelanggan_id === p.id);
  const belanja = jumlah(nota.filter(t => t.pelanggan_id === p.id && t.status_nota !== 'Batal'), t => t.total);
  const isi = {
    riwayat: () => nota.length ? h`<div class="garis-waktu">${nota.slice(0, S.P['n:rp'] || 40).map(t => { const w = milik('WorkOrder', 'transaksi_id', t.id)[0]; return h`<article class="kartu tumpuk rapat"><div class="baris antara bungkus"><b style="font-size:16px">${milik('TransaksiDetail', 'transaksi_id', t.id).map(d => d.nama_layanan).join(', ')}</b><b class="angka" style="font-size:16px">${rp(t.total)}</b></div><p class="redup kecil">${tgl(t.tanggal)} · ${t.no_nota} · ${(satu('Kendaraan', t.kendaraan_id) || {}).plat} ${lencana(t.status_nota === 'Batal' ? 'Batal' : w ? w.status : t.status_bayar)}</p>${w && (fotoWo(w, 'Sebelum').length || fotoWo(w, 'Sesudah').length) ? h`<div class="foto-kisi">${['Sebelum', 'Sesudah'].map(j => fotoWo(w, j).length ? petakFoto(w, j) : h`<span></span>`)}</div>` : ''}<div class="baris antara garis-atas"><span class="redup">Teknisi: <b style="color:var(--text)">${w && namaTeknisi(w) || '–'}</b></span><button class="tbl tbl-teks" data-aksi="nota" data-id="${t.id}">Lihat Nota ${ik('chevron-right', 'k')}</button></div></article>`; })}</div>` : kosong('history', 'Belum ada riwayat', 'Pengerjaan mobil pelanggan ini akan muncul di sini.'),
    garansi: () => g.length ? h`<div class="daftar">${urut(g, x => x.tgl_berakhir, true).map(x => h`<button class="baris-btn" data-aksi="ke" data-ke="garansi" data-garansi="${x.id}"><span class="isi"><b class="tebal">${x.nama_layanan}</b><br><span class="redup kecil">${x.no_garansi} · ${(satu('Kendaraan', x.kendaraan_id) || {}).plat} · sampai ${tgl(x.tgl_berakhir)}</span></span>${lencana(statusGaransi(x))}</button>`)}</div>` : kosong('shield-check', 'Belum ada garansi', 'Garansi terbit setelah nota lunas dan mobil diserahkan.'),
    tagihan: () => tagihanPelanggan(p),
    poin: () => { const m = urut(milik('PoinMutasi', 'pelanggan_id', p.id), x => x.dibuat_pada, true); return h`${aku('Owner') ? h`<button class="tbl tbl-garis" data-aksi="koreksiPoin" data-id="${p.id}">${ik('pencil')}Koreksi poin</button>` : h`<p class="redup kecil">Mutasi dari cabang lain tidak ditampilkan. Saldo sudah termasuk semuanya.</p>`}${m.length ? h`<div class="daftar">${m.map(x => h`<div><span class="isi"><b class="tebal">${x.keterangan || x.jenis}</b><br><span class="redup kecil">${tgl(x.tanggal)}${x.jenis === 'Masuk' ? `, berlaku sampai ${tgl(x.tgl_hangus)}` : ''}</span></span><b class="angka" style="color:var(--${x.jumlah > 0 ? 'hijau' : 'merah'}-teks)">${x.jumlah > 0 ? '+' : ''}${ang(x.jumlah)}</b></div>`)}</div>` : kosong('gift', 'Belum ada mutasi poin', 'Poin masuk setelah nota lunas.')}`; },
    reminder: () => { const r = urut(milik('Reminder', 'pelanggan_id', p.id), x => x.tgl_kirim, true); return r.length ? h`<div class="daftar">${r.slice(0, 40).map(x => h`<div><span class="isi"><b class="tebal">${x.jenis}</b><br><span class="redup kecil">${x.layanan} · ${(satu('Kendaraan', x.kendaraan_id) || {}).plat} · kirim ${tgl(x.tgl_kirim)}${x.hasil_followup ? ' · ' + x.hasil_followup : ''}</span></span>${lencana(x.status)}</div>`)}</div>` : kosong('bell-ring', 'Belum ada reminder', 'Reminder dijadwalkan otomatis setelah mobil diserahkan.'); }
  };
  return h`<div class="kepala"><div><button class="tbl tbl-teks" style="padding-left:0;color:var(--text-muted)" data-aksi="semuaPelanggan">${ik('arrow-left', 'k')}Pelanggan & Mobil</button><h1>Detail Pelanggan</h1></div><button class="tbl tbl-garis" data-aksi="editPelanggan" data-id="${p.id}">${ik('pencil')}Edit Profil</button></div>
  <div class="dua-kolom pelanggan-kisi"><div class="tumpuk"><section class="profil"><div class="baris"><span class="kotak-ikon" style="width:60px;height:60px;background:var(--accent-orange);color:#1B1B1B;font-weight:700;font-size:20px">${inisial(p.nama)}</span><div class="isi"><b style="font-size:19px;line-height:1.3;display:block">${p.nama}</b><span class="redup">${tampilWa(p.no_wa)}${p.email ? h`<br>${p.email}` : ''}</span></div>${lencana(p.segmen)}</div>
    <div class="kisi2" style="grid-template-columns:1fr 1fr;gap:10px"><div class="kotak"><span class="redup kecil">Saldo poin</span><br><b class="angka">${ang(p.saldo_poin)} poin</b></div><div class="kotak"><span class="redup kecil">${aku('Owner') ? 'Total belanja' : 'Belanja di sini'}</span><br><b class="angka">${rp(aku('Owner') ? p.total_belanja : belanja)}</b></div></div>
    <p class="redup kecil">${p.izin_wa ? 'Mengizinkan pesan WhatsApp' : 'Tidak mengizinkan pesan WhatsApp otomatis'}${p.catatan ? ' · ' + p.catatan : ''}</p>
    <div class="kisi2" style="grid-template-columns:1fr 1fr;gap:10px">${tombolWa(p, pesan('pesan_nota', p, mobil[0]), 'Kirim WA')}<button class="tbl" style="background:#3A3A3A;color:#fff" data-aksi="kasirUntuk" data-id="${mobil[0] ? mobil[0].id : ''}">${ik('plus')}Transaksi</button></div></section>
    <div class="baris antara"><b style="font-size:16px">Kendaraan (${mobil.length})</b><button class="tbl tbl-teks" data-aksi="formMobil" data-pelanggan="${p.id}">${ik('plus', 'k')}Tambah Mobil</button></div>
    ${mobil.map(k => { const ga = milik('Garansi', 'kendaraan_id', k.id).filter(x => ['Aktif', 'Segera Habis'].includes(statusGaransi(x))); return h`<article class="kartu tumpuk rapat"><div class="baris bungkus" style="gap:8px">${plat(k.plat)}${ga.length ? lencana('Aktif', 'Garansi Aktif') : ''}</div><b class="tebal">${namaMobil(k)}</b><p class="redup kecil">${[k.warna, k.tahun, 'Ukuran ' + k.ukuran].filter(Boolean).join(' · ')}</p><div class="baris" style="gap:0 12px;flex-wrap:wrap"><button class="tbl tbl-teks" style="padding-left:0" data-aksi="kasirUntuk" data-id="${k.id}">Transaksi</button><button class="tbl tbl-teks" data-aksi="formMobil" data-id="${k.id}">Ubah</button><button class="tbl tbl-teks" data-aksi="alihkan" data-id="${k.id}">Alihkan pemilik</button></div></article>`; })}
    <section class="kartu tumpuk rapat"><b>Link pribadi pelanggan</b><p class="redup kecil">Berisi nota, garansi, poin, dan jadwal perawatan. Bisa dibuka tanpa login.</p><div class="baris bungkus" style="gap:8px"><button class="tbl tbl-garis" data-aksi="salin" data-v="${linkPelanggan(p)}">${ik('copy')}Salin link</button><button class="tbl tbl-garis" data-aksi="gantiLink" data-id="${p.id}">${ik('refresh-cw')}Ganti link</button></div></section></div>
  <div class="tumpuk"><div class="chip-baris">${[['riwayat', 'Riwayat'], ['garansi', 'Garansi'], ['tagihan', 'Tagihan'], ['poin', 'Poin'], ['reminder', 'Reminder']].map(x => chip('tabP', x[0], tab === x[0], x[1]))}</div>${isi[tab]()}${tab === 'riwayat' && S.sejak > '2001' ? h`<div class="tengah"><button class="tbl tbl-garis" data-aksi="riwayatLama">${ik('history')}Muat riwayat sebelum ${tgl(S.sejak)}</button></div>` : ''}</div></div>`;
}
AKSI.riwayatLama = () => { S.versi = ''; toast('Memuat riwayat lama'); sinkronkan(true, '2000-01-01'); };
AKSI.kasirUntuk = e => { S.P.kasir = Object.assign(kasirKosong(), { kendaraan_id: e.dataset.id }); simpanDraf(); navigateTo('kasir'); };
AKSI.gantiLink = e => { const id = e.dataset.id; konfirmasi({ judul: 'Ganti link pelanggan?', teks: 'Link lama langsung tidak bisa dibuka. Kirim link baru ke pelanggan setelah ini.', ya: 'Ganti link', lanjut: () => kirim('gantiTokenPelanggan', { id }, {}, { sukses: () => toast('Link baru siap disalin') }) }); };
const bidangMobil = k => h`<div class="kisi2">${bidang('Plat nomor', inp('plat', k.plat, 'required autocapitalize="characters" placeholder="BK 1234 AB" maxlength="15"'))}${bidang('Ukuran mobil', h`<select name="ukuran">${pilihan([['S', 'S (city car)'], ['M', 'M (sedan, hatchback)'], ['L', 'L (SUV, MPV)'], ['XL', 'XL (premium, van)']], k.ukuran || 'M')}</select>`)}${bidang('Merek', inp('merek', k.merek, 'required maxlength="50" placeholder="Toyota"'))}${bidang('Tipe', inp('tipe', k.tipe, 'maxlength="60" placeholder="Fortuner"'))}${bidang('Warna', inp('warna', k.warna, 'maxlength="40"'))}${bidang('Tahun', inp('tahun', k.tahun, 'inputmode="numeric" maxlength="4" pattern="[0-9]{4}"'))}</div>`;
const bidangOrang = p => h`<div class="kisi2">${bidang('Nama pelanggan', inp('nama', p.nama, 'required maxlength="100" autocomplete="off"'))}${bidang('Nomor WhatsApp', inp('no_wa', p.no_wa ? '0' + p.no_wa.replace(/^62/, '') : '', 'required inputmode="tel" autocomplete="off" placeholder="0812 3456 7890"'))}${bidang('Email (opsional)', inp('email', p.email, 'type="email" maxlength="120" autocomplete="off"'))}</div>${saklar('izin_wa', 'Pelanggan setuju menerima pengingat lewat WhatsApp', p.izin_wa)}<p class="redup kecil">${S.set.info_privasi}</p>`;
AKSI.mobilBaru = e => {
  const q = e.dataset.q || '', plt = /\d/.test(q) && !/^[0+]?\d{6,}$/.test(q.replace(/\s/g, ''));
  modal({ judul: 'Pelanggan dan mobil baru', form: 'mobilBaru', isi: h`<div class="tumpuk"><input type="hidden" name="untuk" value="${e.dataset.untuk || ''}">${bidangOrang({ nama: q && !plt && !/\d/.test(q) ? q : '' })}${bidangMobil({ plat: plt ? rapikanPlat(q) : '' })}<p class="redup kecil">Nomor WA yang sudah terdaftar otomatis memakai data pelanggan lama.</p><div class="galat" data-galat hidden></div></div>`, kaki: kakiForm('Simpan') });
};
function periksaMobil(d, f, id) { const p = rapikanPlat(d.plat); if (p.length < 3) { galat(f, 'Plat nomor tidak valid.'); return ''; } if (semua('Kendaraan').some(k => k.plat === p && k.id !== id)) { galat(f, `Plat ${p} sudah terdaftar.`); return ''; } return p; }
function periksaWa(d, f) { const w = rapikanWa(d.no_wa); if (w.length < 10 || w.length > 15) { galat(f, 'Nomor WhatsApp harus 10–15 digit.'); return ''; } return w; }
FORM.mobilBaru = (d, f) => {
  const wa = periksaWa(d, f), pl = wa && periksaMobil(d, f); if (!pl) return;
  let p = semua('Pelanggan').find(x => x.no_wa === wa); const kid = uuid(), cab = aku('Owner') ? (S.halaman === 'kasir' ? cabangKasir() : S.cabang || (semua('Cabang').find(c => c.aktif) || {}).id) : S.pengguna.cabang_id;
  tutupModal();
  if (!p) { p = { id: uuid(), nama: d.nama.trim(), no_wa: wa, email: d.email.trim().toLowerCase(), izin_wa: d.izin_wa, cabang_id: cab }; kirim('simpanPelanggan', p, { Pelanggan: [Object.assign({ cabang_asal_id: cab, saldo_poin: 0, total_belanja: 0, segmen: 'Baru', dibuat_pada: kini() }, p)] }); }
  const k = { id: kid, pelanggan_id: p.id, plat: pl, merek: d.merek.trim(), tipe: d.tipe.trim(), ukuran: d.ukuran, warna: d.warna, tahun: d.tahun, catatan: '' };
  kirim('simpanKendaraan', k, { Kendaraan: [k] }, { pesan: pl + ' ditambahkan' });
  if (d.untuk === 'kasir') ubahKasir({ kendaraan_id: kid, q: '', booking_id: '' }); else if (d.untuk === 'booking') AKSI.formBooking({ dataset: { mobil: kid } }); else navigateTo('pelanggan', { id: p.id, tab: 'riwayat' });
};
AKSI.editPelanggan = e => { const p = satu('Pelanggan', e.dataset.id); modal({ judul: 'Edit profil', form: 'pelanggan', isi: h`<div class="tumpuk"><input type="hidden" name="id" value="${p.id}">${bidangOrang(p)}${bidang('Catatan', h`<textarea name="catatan" maxlength="500">${p.catatan}</textarea>`)}<div class="galat" data-galat hidden></div></div>`, kaki: kakiForm() }); };
FORM.pelanggan = (d, f) => { const wa = periksaWa(d, f); if (!wa) return; const x = semua('Pelanggan').find(p => p.no_wa === wa && p.id !== d.id); if (x) return galat(f, `Nomor ini sudah dipakai ${x.nama}.`); const o = { id: d.id, nama: d.nama.trim(), no_wa: wa, email: d.email.trim().toLowerCase(), izin_wa: d.izin_wa, catatan: d.catatan }; tutupModal(); kirim('simpanPelanggan', o, { Pelanggan: [o] }, { pesan: 'Profil diperbarui' }); };
AKSI.formMobil = e => { const k = satu('Kendaraan', e.dataset.id) || { pelanggan_id: e.dataset.pelanggan }; modal({ judul: k.id ? 'Ubah mobil' : 'Tambah mobil', form: 'mobil', isi: h`<div class="tumpuk"><input type="hidden" name="id" value="${k.id}"><input type="hidden" name="pelanggan_id" value="${k.pelanggan_id}">${bidangMobil(k)}${bidang('Catatan', h`<textarea name="catatan" maxlength="500">${k.catatan}</textarea>`)}<div class="galat" data-galat hidden></div></div>`, kaki: kakiForm() }); };
FORM.mobil = (d, f) => { const pl = periksaMobil(d, f, d.id); if (!pl) return; const o = Object.assign({}, d, { id: d.id || uuid(), plat: pl }); tutupModal(); kirim('simpanKendaraan', o, { Kendaraan: [o] }, { pesan: 'Data mobil disimpan' }); };
AKSI.alihkan = e => { const k = satu('Kendaraan', e.dataset.id); modal({ judul: 'Alihkan pemilik ' + k.plat, form: 'alihkan', isi: h`<div class="tumpuk"><input type="hidden" name="kendaraan_id" value="${k.id}"><p>Riwayat mobil tetap ada. Garansi dan reminder yang masih berjalan ikut pemilik baru.</p>${pencari('pelanggan', 'pelanggan_id', '', '', 'Pemilik baru')}<div class="galat" data-galat hidden></div></div>`, kaki: kakiForm('Alihkan') }); };
FORM.alihkan = (d, f) => { if (!d.pelanggan_id) return galat(f, 'Pilih pelanggan dari daftar.'); tutupModal(); kirim('alihkanKendaraan', d, { Kendaraan: [{ id: d.kendaraan_id, pelanggan_id: d.pelanggan_id }] }, { pesan: 'Mobil dialihkan' }); };
AKSI.salin = e => { const t = e.dataset.v; if (!t) return toast('Alamat aplikasi belum tersedia. Owner bisa mengisinya di Pengaturan > Studio.', 'salah'); const ok = () => toast('Link disalin'), manual = () => modal({ judul: 'Salin link', isi: h`<input class="input" readonly value="${t}" data-pilih>` }); navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t).then(ok, manual) : manual(); };

/* ================= 15. GARANSI ================= */
HAL.garansi = () => {
  const s = S.P.garansi = Object.assign({ q: '', status: '' }, S.P.garansi), dasar = semua('Garansi').filter(g => !aku('Owner') || diCabang(g));
  const n = k => dasar.filter(g => statusGaransi(g) === k).length;
  const d = urut(dasar.filter(g => { const k = satu('Kendaraan', g.kendaraan_id) || {}; return (!s.status || statusGaransi(g) === s.status) && cocok(s.q, g.no_garansi, k.plat, (satu('Pelanggan', g.pelanggan_id) || {}).nama); }), g => g.dibuat_pada, true);
  const pilih = satu('Garansi', s.id) || d[0], lebar = innerWidth >= 1200;
  const kotak = (k, w, t, i) => h`<button class="kartu baris antara" style="background:var(--${w}-latar);border-color:transparent;text-align:left" data-aksi="saringG" data-v="${k}"><span><b style="color:var(--${w}-teks)">${k}</b><br><span class="nilai" style="font-size:26px;font-weight:700">${ang(n(k))}</span><br><span class="kecil redup">${t}</span></span><span class="kotak-ikon" style="background:var(--surface);color:var(--${w}-teks)">${ik(i)}</span></button>`;
  return h`${kepala('Garansi & Kartu Digital', 'Cek status, jadwal perawatan, dan riwayat klaim lintas cabang.', h`<button class="tbl tbl-garis" data-aksi="garansiLama">${ik('plus')}Garansi Kartu Lama</button>`)}
  <div class="tumpuk"><div class="kartu lembut tumpuk rapat"><input id="cari-garansi" class="input" type="search" placeholder="Cari nomor garansi, plat, atau nama" aria-label="Cari garansi" value="${s.q}" data-input="cariGaransi"><div class="chip-baris">${chip('saringG', '', !s.status, 'Semua')}${['Aktif', 'Segera Habis', 'Habis', 'Dibatalkan'].map(x => chip('saringG', x, s.status === x))}</div></div>
  <div class="papan trio">${kotak('Aktif', 'hijau', 'Masih berlaku', 'shield-check')}${kotak('Segera Habis', 'kuning', 'Berakhir dalam 30 hari', 'clock')}${kotak('Habis', 'merah', 'Tawarkan perpanjangan', 'circle-alert')}</div>
  <div class="${lebar ? 'dua-kolom' : ''}"><div class="kartu" style="padding:${lebar ? '8px' : '0;border:0'}">${d.length ? terbatas('garansi', d, b => tabel([['Nomor', g => h`<b class="tebal angka">${g.no_garansi}</b>`, { utama: 1 }], ["Plat", g => h`<span class="angka">${(satu("Kendaraan", g.kendaraan_id) || {}).plat}</span>`], ['Layanan', g => g.nama_layanan], ['Berakhir', g => h`<span class="angka">${tgl(g.tgl_berakhir)}</span>`], ['Status', g => h`<span>${lencana(statusGaransi(g))}${telatRawat(g) ? h` ${lencana('Antre', 'Telat rawat')}` : ''}</span>`]], b, 'pilihG')) : kosong('shield-check', 'Garansi tidak ditemukan', 'Garansi terbit otomatis setelah nota lunas dan mobil diserahkan.')}</div>
  ${lebar && pilih ? h`<aside class="kartu lembut tumpuk">${detailGaransi(pilih)}</aside>` : ''}</div></div>`;
};
INPUT.cariGaransi = tunda(e => { S.P.garansi.q = e.value; S.P.garansi.id = ''; gambar(); });
AKSI.saringG = e => { S.P.garansi.status = S.P.garansi.status === e.dataset.v ? '' : e.dataset.v; S.P.garansi.id = ''; gambar(); };
AKSI.pilihG = e => { S.P.garansi.id = e.dataset.id; gambar(); if (innerWidth < 1200) bukaGaransi(e.dataset.id); };
const bukaGaransi = id => modal(() => { const g = satu('Garansi', id); return g && { judul: g.no_garansi, isi: h`<div class="tumpuk">${detailGaransi(g)}</div>` }; }, true);
const kartuGaransi = (g, k, url) => h`<div class="kartu-garansi"><div class="baris antara" style="align-items:flex-start"><div><span class="merk">Kartu garansi digital</span><br><span class="no-plat">${k.plat}</span><small>${k.nama}</small></div>${url ? h`<span class="qr" role="img" aria-label="QR verifikasi garansi">${qrSvg(url)}</span>` : ''}</div><div class="kisi2" style="grid-template-columns:1fr 1fr;border-top:1px solid #333;padding-top:12px"><div><small>Layanan</small><b>${g.nama_layanan}</b></div><div><small>Berlaku hingga</small><b style="color:var(--accent-orange)">${tgl(g.tgl_berakhir)}</b></div></div><small>${g.no_garansi} · mulai ${tgl(g.tgl_mulai)}</small></div>`;
function detailGaransi(g) {
  const k = satu('Kendaraan', g.kendaraan_id) || {}, p = satu('Pelanggan', g.pelanggan_id) || {}, st = statusGaransi(g), tot = Math.max(1, selisih(g.tgl_mulai, g.tgl_berakhir)), sisa = Math.max(0, selisih(hariIni(), g.tgl_berakhir)), telat = telatRawat(g);
  const r = urut(milik('RiwayatGaransi', 'garansi_id', g.id), x => x.tanggal, true), url = linkGaransi(g), aktif = st === 'Aktif' || st === 'Segera Habis';
  return h`<div class="baris antara"><b style="font-size:16px">${p.nama}</b>${lencana(st)}</div>${kartuGaransi(g, { plat: k.plat, nama: [namaMobil(k), k.warna].filter(Boolean).join(' · ') }, url)}
  <div class="kartu tumpuk rapat"><div class="baris antara"><b class="tebal">Sisa masa berlaku</b><b style="color:var(--oranye-teks)">${sisa >= 60 ? Math.floor(sisa / 30.4) + ' bulan' : sisa + ' hari'}</b></div><div class="batang"><i style="width:${Math.min(100, sisa / tot * 100)}%"></i></div>${g.maintenance_berikutnya ? h`<p class="redup kecil">Perawatan berikutnya ${tgl(g.maintenance_berikutnya)}</p>` : ''}</div>
  ${telat ? h`<div class="catatan">${ik('triangle-alert')}<span><b>Terlambat perawatan ${telat} hari.</b> Garansi tidak otomatis hangus. Keputusan ada di admin atau owner.</span></div>` : ''}
  <div class="kartu"><div class="baris antara"><b>Riwayat klaim & perawatan</b><span class="redup kecil">${r.length} catatan</span></div>${r.length ? h`<div class="daftar">${r.map(x => h`<div><span class="isi"><b class="tebal">${x.jenis}</b> <span class="redup kecil">${tgl(x.tanggal)}</span><br><span class="redup">${[x.keluhan, x.hasil].filter(Boolean).join(' → ')}</span></span>${x.foto_file_id ? h`<button type="button" class="tbl tbl-garis" data-aksi="lihatFoto" data-kunci="klaim:${x.id}" data-judul="Foto klaim ${g.no_garansi}">Foto</button>` : ''}</div>`)}</div>` : h`<p class="redup" style="margin-top:8px">Belum ada klaim atau perawatan.</p>`}</div>
  <div class="baris bungkus" style="gap:8px">${aktif ? h`<button type="button" class="tbl tbl-kuning" style="flex:1 0 auto" data-aksi="catatG" data-id="${g.id}" data-v="Klaim">${ik('clipboard-list')}Catat Klaim</button><button type="button" class="tbl tbl-garis" style="flex:1 0 auto" data-aksi="catatG" data-id="${g.id}" data-v="Maintenance">${ik('wrench')}Catat Perawatan</button>` : ''}<button type="button" class="tbl tbl-garis" style="flex:1 0 auto" data-aksi="pdfGaransi" data-id="${g.id}">${ik('download')}PDF</button>${p.no_wa ? tombolWa(p, `Halo ${p.nama}, ini kartu garansi digital ${g.nama_layanan} untuk mobil ${k.plat}, berlaku sampai ${tgl(g.tgl_berakhir)}: ${url}`, 'Kirim WA', 'tbl-garis') : ''}${aku('Owner') && st !== 'Dibatalkan' ? h`<button type="button" class="tbl tbl-merah" data-aksi="batalG" data-id="${g.id}">Batalkan</button>` : ''}</div>`;
}
AKSI.catatG = e => { const g = satu('Garansi', e.dataset.id), kl = e.dataset.v === 'Klaim'; modal({ judul: kl ? 'Catat klaim garansi' : 'Catat perawatan', form: 'catatG', isi: h`<div class="tumpuk"><input type="hidden" name="garansi_id" value="${g.id}"><input type="hidden" name="jenis" value="${e.dataset.v}"><p class="redup">${g.no_garansi} · ${g.nama_layanan}</p>${bidang('Tanggal', h`<input type="date" name="tanggal" required value="${hariIni()}" max="${hariIni()}">`)}${kl ? bidang('Keluhan', h`<textarea name="keluhan" required maxlength="500"></textarea>`) : ''}${bidang(kl ? 'Hasil pemeriksaan' : 'Hasil perawatan', h`<textarea name="hasil" maxlength="500" ${kl ? '' : new Html('required')}></textarea>`)}${kl ? h`${bidang('Foto (opsional)', h`<input type="file" name="foto" accept="image/jpeg,image/png,image/webp">`)}${saklar('buat_wo', 'Buat work order tanpa biaya', true)}` : g.interval_bulan ? h`<p class="redup kecil">Jadwal berikutnya dihitung otomatis, ${g.interval_bulan} bulan dari tanggal ini.</p>` : ''}</div>`, kaki: kakiForm() }); };
FORM.catatG = async (d, f) => {
  const g = satu('Garansi', d.garansi_id), id = uuid(), wo = uuid(), berkas = f.foto && f.foto.files[0], data = berkas ? await kecilkan(berkas, 1600, 500000).catch(x => toast(x.message, 'salah')) : null, cab = aku('Owner') ? g.cabang_id : S.pengguna.cabang_id, k = satu('Kendaraan', g.kendaraan_id);
  const l = { RiwayatGaransi: [{ id, garansi_id: g.id, jenis: d.jenis, tanggal: d.tanggal, keluhan: d.keluhan, hasil: d.hasil, dibuat_pada: kini() }] };
  if (d.jenis === 'Klaim' && d.buat_wo) l.WorkOrder = [{ id: wo, garansi_id: g.id, no_nota: g.no_garansi, cabang_id: cab, kendaraan_id: k.id, layanan: 'Klaim garansi: ' + g.nama_layanan, kategori: 'Klaim', status: 'Antre', catatan_kondisi: d.keluhan, target_selesai: lokal(Date.now() + 86400000).slice(0, 16), dibuat_pada: kini() }];
  if (d.jenis === 'Maintenance' && g.interval_bulan) l.Garansi = [{ id: g.id, maintenance_berikutnya: plusBulan(d.tanggal, g.interval_bulan) }];
  tutupModal();
  kirim('catatRiwayatGaransi', { id, garansi_id: g.id, jenis: d.jenis, tanggal: d.tanggal, keluhan: d.keluhan, hasil: d.hasil, buat_wo: d.buat_wo, wo_id: wo, cabang_id: cab }, l, { pesan: d.jenis + ' dicatat' });
  if (data) { S.foto.set('klaim:' + id, data); kirim('unggahFoto', { tujuan: 'klaim', id: uuid(), ref_id: id, data }, { RiwayatGaransi: [{ id, foto_file_id: 'antre' }] }); }
};
AKSI.garansiLama = () => modal({ judul: 'Masukkan garansi dari kartu lama', form: 'garansiLama', isi: h`<div class="tumpuk"><p class="redup">Untuk pengerjaan sebelum Magic POS dipakai. Transaksi baru menerbitkan garansi sendiri.</p>${pencari('mobil', 'kendaraan_id', '', '', 'Mobil')}${bidang('Layanan', h`<select name="layanan_id">${pilihan(semua('Layanan').filter(l => l.bulan_garansi).map(l => [l.id, l.nama]))}</select>`)}<div class="kisi2">${bidang('Tanggal mulai', h`<input type="date" name="tgl_mulai" required max="${hariIni()}">`)}${bidang('Masa garansi (bulan)', inp('bulan', 12, 'type="number" min="1" max="240" required'))}</div>${bidang('Catatan', h`<input name="catatan" maxlength="300" placeholder="Nomor kartu lama">`)}<div class="galat" data-galat hidden></div></div>`, kaki: kakiForm('Terbitkan') });
FORM.garansiLama = (d, f) => { if (!d.kendaraan_id) return galat(f, 'Pilih mobil dari daftar.'); const id = uuid(), l = satu('Layanan', d.layanan_id), k = satu('Kendaraan', d.kendaraan_id), cab = S.cabang || (semua('Cabang').find(c => c.aktif) || {}).id; if (d.tgl_mulai > hariIni()) return galat(f, 'Tanggal mulai tidak boleh di masa depan.'); tutupModal(); S.P.garansi = Object.assign({}, S.P.garansi, { id }); kirim('terbitkanGaransi', Object.assign({}, d, { id, bulan: Number(d.bulan), cabang_id: cab }), { Garansi: [{ id, no_garansi: 'Menunggu nomor', kendaraan_id: k.id, pelanggan_id: k.pelanggan_id, cabang_id: cab, nama_layanan: l.nama, tgl_mulai: d.tgl_mulai, tgl_berakhir: plusBulan(d.tgl_mulai, Number(d.bulan)), status: 'Aktif', dibuat_pada: kini() }] }, { pesan: 'Garansi lama dimasukkan' }); };
AKSI.batalG = e => modal({ judul: 'Batalkan garansi', form: 'batalG', isi: h`<div class="tumpuk"><input type="hidden" name="id" value="${e.dataset.id}"><p>Garansi yang dibatalkan tidak bisa diaktifkan lagi.</p>${bidang('Alasan', h`<textarea name="alasan" required maxlength="300"></textarea>`)}</div>`, kaki: h`<button type="button" class="tbl tbl-garis" data-aksi="tutup">Kembali</button><button class="tbl tbl-merah">Batalkan garansi</button>` });
FORM.batalG = d => { tutupModal(); kirim('batalkanGaransi', d, { Garansi: [{ id: d.id, status: 'Dibatalkan' }] }, { pesan: 'Garansi dibatalkan' }); };
