
/* ===== BAGIAN 1: PENGATURAN (boleh kamu ubah) ===== */
const URL_ME = './api/me.php';         // cek siapa yang sedang login (sudah dipakai app.js)
const URL_LOGOUT = './api/logout.php'; // logout; server minta metode POST
const URL_ASET = './api/alat.php';    // daftar aset (sama dengan yang dipakai app.js)
const BUKA_PILIHAN_PERAN_SAAT_MEMUAT = false; // true = pop up pilih peran langsung muncul saat web dibuka
const MAKS_RIWAYAT = 200;              // jumlah catatan riwayat akses yang disimpan
const MAKS_AKTIVITAS = 100;            // jumlah catatan aktivitas yang disimpan

// nama kunci penyimpanan di browser
const KUNCI = {
  sesi: 'pastikan_sesi_demo',
  riwayat: 'pastikan_riwayat_akses',
  aktivitas: 'pastikan_aktivitas',
  laporan: 'pastikan_laporan_v2',
  regulasi: 'pastikan_regulasi',
  barukeluar: 'pastikan_baru_keluar'
};

// kode peran -> nama yang tampil
const NAMA_PERAN = {
  anggota: 'Anggota Keluarga',
  kepala: 'Kepala Keluarga',
  admin: 'Admin (Notaris)'
};

// kode halaman -> judul tab browser
const NAMA_HALAMAN = {
  'beranda': 'Beranda',
  'data-aset': 'Data Aset',
  'riwayat': 'Riwayat Pengelolaan',
  'laporan': 'Laporan',
  'hukum': 'Hukum & Regulasi',
  'pengaturan': 'Pengaturan'
};

// Salinan data aset bila server tidak bisa dihubungi.
// SAMAKAN dengan array "inventaris" di app.js.
const DATA_CADANGAN = [
  { id: 1, nama: 'Sertifikat Tanah', kategori: 'Legal', jumlah: 2, kondisi: 'Baik', lokasi: 'Brankas Utama Notaris' },
  { id: 2, nama: 'Arsip Surat Berharga Keluarga', kategori: 'Dokumen', jumlah: 15, kondisi: 'Baik', lokasi: 'Ruang Arsip Khusus' },
  { id: 3, nama: 'Perhiasan Emas Warisan', kategori: 'Berharga', jumlah: 5, kondisi: 'Perlu Cek', lokasi: 'Kotak Deposit Bank' },
  { id: 4, nama: 'Properti Ruko Komersial', kategori: 'Properti', jumlah: 1, kondisi: 'Baik', lokasi: 'Kantor Pengelola' },
  { id: 5, nama: 'Saham Perusahaan Keluarga', kategori: 'Saham', jumlah: 1000, kondisi: 'Baik', lokasi: 'Portofolio Digital' },
  { id: 6, nama: 'Barang Peninggalan Keluarga', kategori: 'Pusaka', jumlah: 8, kondisi: 'Perlu Cek', lokasi: 'Ruang Khusus Pusaka' }
];

// warna potongan donat
const WARNA_DONUT = ['#f59e0b', '#b45309', '#fcd34d', '#78350f', '#fb923c', '#a8a29e'];

// kategori aset -> ikon (nama ikon ada di index.html)
const IKON_KATEGORI = {
  'Legal': 'i-file', 'Dokumen': 'i-file', 'Berharga': 'i-gem', 'Properti': 'i-home',
  'Saham': 'i-chart', 'Pusaka': 'i-gem',
  'Tanah & Properti': 'i-home', 'Barang Pusaka': 'i-gem', 'Saham & Surat Berharga': 'i-chart'
};


/* ===== BAGIAN 2: ALAT BANTU ===== */
// $ = ambil satu elemen, $$ = ambil semua elemen yang cocok
const $ = (selektor, akar = document) => akar.querySelector(selektor);
const $$ = (selektor, akar = document) => Array.from(akar.querySelectorAll(selektor));

// true jika pengguna meminta gerakan dikurangi (animasi angka & donat dilewati)
const kurangiGerak = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// buat elemen baru; teks dipasang dengan textContent supaya aman dari XSS
function buatEl(tag, kelas = '', teks = '') {
  const el = document.createElement(tag);
  if (kelas) el.className = kelas;
  if (teks !== '') el.textContent = teks;
  return el;
}

// buat ikon SVG yang merujuk ke kumpulan ikon di index.html
function buatIkon(id, kelas = 'ic') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', kelas);
  svg.setAttribute('aria-hidden', 'true');
  const pakai = document.createElementNS(ns, 'use');
  pakai.setAttribute('href', `#${id}`);
  svg.append(pakai);
  return svg;
}

// baca / simpan data di localStorage (aman jika penyimpanan diblokir browser)
function bacaJSON(kunci, cadangan) {
  try {
    const mentah = localStorage.getItem(kunci);
    return mentah ? JSON.parse(mentah) : cadangan;
  } catch (e) {
    return cadangan;
  }
}
function simpanJSON(kunci, nilai) {
  try {
    localStorage.setItem(kunci, JSON.stringify(nilai));
  } catch (e) {
    console.warn('Gagal menyimpan ke browser:', e);
  }
}

// format tanggal gaya Indonesia
function formatTanggal(iso) {
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}
function formatWaktu(iso) {
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
}

// tunda: fungsi baru jalan setelah tidak ada panggilan baru selama "ms" milidetik
function tunda(fungsi, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fungsi(...args), ms);
  };
}

// angka naik pelan dari nilai sebelumnya ke nilai baru (dilewati jika gerakan dikurangi)
function animasiAngka(el, akhir, sufiks = '') {
  if (!el) return;
  const awal = Number(el.dataset.nilai) || 0;
  if (el.dataset.nilai === String(akhir)) return; // tidak berubah, tidak perlu animasi
  el.dataset.nilai = String(akhir);

  const tulis = nilai => { el.textContent = `${Math.round(nilai).toLocaleString('id-ID')}${sufiks}`; };
  if (kurangiGerak) { tulis(akhir); return; }

  const mulai = performance.now();
  (function langkah(sekarang) {
    const p = Math.min((sekarang - mulai) / 800, 1);
    tulis(awal + (akhir - awal) * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(langkah);
  })(mulai);
}

// kode peran dari server (mis. "admin", "Notaris") -> kode peran kita
function normalisasiPeran(role) {
  const r = String(role || '').trim().toLowerCase();
  if (/admin|notaris/.test(r)) return 'admin';
  if (/kepala/.test(r)) return 'kepala';
  if (/anggota|keluarga|member|user/.test(r)) return 'anggota';
  return r || null;
}
const labelPeran = kode => NAMA_PERAN[kode] || kode;


/* ===== BAGIAN 3: POP UP & TOAST ===== */
// 3a. Pop up pesan: tampilPesan(judul, isi, fungsiSetelahDitutup)
const dialogPesan = $('#dialog-pesan');
let setelahTutup = null;

function tampilPesan(judul, isi, callback = null) {
  $('#pesan-judul').textContent = judul;
  $('#pesan-isi').textContent = isi;
  setelahTutup = callback;
  if (!dialogPesan.open) dialogPesan.showModal();
}
dialogPesan.addEventListener('close', () => {
  const lanjut = setelahTutup;
  setelahTutup = null;
  if (lanjut) lanjut();
});

// 3b. Pop up konfirmasi: konfirmasi(judul, isi, fungsiJikaYa)
const dialogKonfirmasi = $('#dialog-konfirmasi');
let aksiYa = null;

function konfirmasi(judul, isi, jikaYa) {
  $('#konfirmasi-judul').textContent = judul;
  $('#konfirmasi-isi').textContent = isi;
  aksiYa = jikaYa;
  dialogKonfirmasi.showModal();
}
$('#konfirmasi-ya').addEventListener('click', () => {
  const lanjut = aksiYa;
  aksiYa = null;
  dialogKonfirmasi.close();
  if (lanjut) lanjut();
});

// 3c. Semua tombol ber-atribut data-tutup menutup pop up di sekitarnya
$$('[data-tutup]').forEach(tombol => {
  tombol.addEventListener('click', () => tombol.closest('dialog').close());
});

// 3d. Toast: notifikasi kecil yang hilang sendiri. jenis: 'ok' atau 'bad'
const wadahToast = $('#wadah-toast');

function toast(pesan, jenis = 'ok') {
  const t = buatEl('div', `toast ${jenis}`, pesan);
  wadahToast.append(t);
  setTimeout(() => {
    t.classList.add('keluar');
    t.addEventListener('animationend', () => t.remove(), { once: true });
    setTimeout(() => t.remove(), 600); // cadangan jika animasi tidak berjalan
  }, 4200);
}


/* ===== BAGIAN 4: NAVIGASI MENU ===== */
// Menu memakai alamat #beranda, #data-aset, dst. Tombol Back browser ikut bekerja.
const semuaHalaman = $$('.page');
const linkMenu = $$('.sidebar-nav a');

function tampilHalaman(nama) {
  semuaHalaman.forEach(h => { h.hidden = h.id !== `page-${nama}`; }); // tampilkan satu halaman saja

  linkMenu.forEach(a => {                                              // tandai menu yang aktif
    const aktif = a.dataset.page === nama;
    a.classList.toggle('active', aktif);
    if (aktif) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  document.title = `${NAMA_HALAMAN[nama]} | PASTIKAN`;
  window.scrollTo(0, 0);
  window.dispatchEvent(new Event('resize')); // supaya grafik menyesuaikan ukuran
}

window.addEventListener('hashchange', () => {
  const nama = location.hash.slice(1);
  if (NAMA_HALAMAN[nama]) tampilHalaman(nama); // abaikan alamat lain (mis. tautan "lewati ke konten")
});


/* ===== BAGIAN 5: PENCARIAN CEPAT DI TOPBAR ===== */
// Ketikan di topbar disalin ke kolom pencarian Data Aset, lalu kolom itu
// "diketik" otomatis sehingga fungsi pencarian milik app.js yang bekerja.
$('#cari-global').addEventListener('input', e => {
  const kolomAset = $('#input-pencarian');
  kolomAset.value = e.target.value;
  kolomAset.dispatchEvent(new Event('input', { bubbles: true }));
  if (location.hash !== '#data-aset') location.hash = '#data-aset';
});


/* ===== BAGIAN 6: DATA ASET ===== */
// Tombol "+ Tambah Aset" membuka / menutup form pendataan
const tombolTambah = $('#btn-tambah');
const panelTambah = $('#panel-tambah');

tombolTambah.addEventListener('click', () => {
  const buka = panelTambah.hidden;
  panelTambah.hidden = !buka;
  tombolTambah.setAttribute('aria-expanded', String(buka));
  if (buka) $('#nama').focus();
});

// Menandai tombol filter yang sedang dipilih (fungsi filternya tetap milik app.js)
const tombolFilter = $$('[data-filter]');
tombolFilter.forEach(tombol => {
  tombol.addEventListener('click', () => {
    tombolFilter.forEach(t => {
      const aktif = t === tombol;
      t.classList.toggle('active', aktif);
      t.setAttribute('aria-pressed', String(aktif));
    });
  });
});


/* ===== BAGIAN 7: RINGKASAN ASET (Beranda & Data Aset) ===== */
// Data diambil dari server yang sama dengan app.js; jika gagal memakai DATA_CADANGAN.
let dataAset = [];

async function muatDataAset() {
  if (!sesi?.csrf) {
    dataAset = [...DATA_CADANGAN];
    renderRingkasanAset();
    return;
  }

  try {
    const respons = await fetch(URL_ASET);
    const hasil = await respons.json();
    if (respons.ok && hasil.status === 'success' && Array.isArray(hasil.data) && hasil.data.length > 0) {
      dataAset = hasil.data;
    } else {
      dataAset = [...DATA_CADANGAN];
    }
  } catch (e) {
    dataAset = [...DATA_CADANGAN];
  }
  renderRingkasanAset();
}

// Daftar aset berubah (tambah / hapus / filter) -> muat ulang ringkasan setelah 0,8 detik
new MutationObserver(tunda(muatDataAset, 800)).observe($('#daftar-alat'), { childList: true });

function renderRingkasanAset() {
  const total = dataAset.length;
  const baik = dataAset.filter(a => a.kondisi === 'Baik').length;
  const cek = dataAset.filter(a => a.kondisi === 'Perlu Cek').length;
  const unit = dataAset.reduce((jumlah, a) => jumlah + (Number(a.jumlah) || 0), 0);

  animasiAngka($('#stat-jumlah'), total, ' Aset');
  animasiAngka($('#st-total'), total);
  animasiAngka($('#st-baik'), baik);
  animasiAngka($('#st-cek'), cek);
  animasiAngka($('#st-unit'), unit);

  renderDaftarPusaka();
  renderDonut();
}

// label kondisi: Baik = Aktif, Perlu Cek = Dalam Pengawasan
function chipKondisi(kondisi) {
  const kelas = kondisi === 'Baik' ? 'ok' : kondisi === 'Perlu Cek' ? 'warn' : 'bad';
  const label = kondisi === 'Baik' ? 'Aktif' : kondisi === 'Perlu Cek' ? 'Dalam Pengawasan' : kondisi;
  return buatEl('span', `chip-status ${kelas}`, label);
}

// tiga aset teratas di Beranda
function renderDaftarPusaka() {
  const ul = $('#daftar-pusaka');
  ul.replaceChildren();
  if (dataAset.length === 0) {
    ul.append(buatEl('li', 'kosong', 'Belum ada aset.'));
    return;
  }
  dataAset.slice(0, 3).forEach(a => {
    const li = buatEl('li', 'baris-pusaka');
    const ubin = buatEl('span', 'ubin-ikon');
    ubin.append(buatIkon(IKON_KATEGORI[a.kategori] || 'i-box'));
    const teks = buatEl('div', 'teks-pusaka');
    teks.append(buatEl('strong', '', String(a.nama)), buatEl('small', '', String(a.lokasi ?? '-')));
    li.append(ubin, teks, chipKondisi(a.kondisi));
    ul.append(li);
  });
}

// Donat: potongan dihitung dari jumlah aset per kategori
let kunciDonut = '';
let bingkaiDonut = 0;

function gradienDonut(potongan, pecahan) {
  let mulai = 0;
  const bagian = potongan.map(p => {
    const akhir = mulai + p.persen * pecahan;
    const teks = `${p.warna} ${mulai}% ${akhir}%`;
    mulai = akhir;
    return teks;
  });
  bagian.push(`var(--border) ${mulai}% 100%`);
  return `conic-gradient(${bagian.join(', ')})`;
}

function renderDonut() {
  const donut = $('#donut');
  const legenda = $('#donut-legenda');
  const total = dataAset.length;
  $('#donut-total').textContent = total;

  if (total === 0) {
    legenda.replaceChildren();
    donut.style.background = 'var(--border)';
    return;
  }

  const hitung = {};
  dataAset.forEach(a => { hitung[a.kategori] = (hitung[a.kategori] || 0) + 1; });
  const potongan = Object.entries(hitung).map(([nama, jumlah], i) => ({
    nama, persen: (jumlah / total) * 100, warna: WARNA_DONUT[i % WARNA_DONUT.length]
  }));

  const kunci = JSON.stringify(potongan);
  if (kunci === kunciDonut) return; // komposisi sama, tidak digambar ulang
  kunciDonut = kunci;

  legenda.replaceChildren();
  potongan.forEach(p => {
    const li = buatEl('li');
    const titik = buatEl('span', 'swatch');
    titik.style.background = p.warna;
    li.append(titik, `${p.nama} ${p.persen.toFixed(1)}%`);
    legenda.append(li);
  });
  donut.setAttribute('aria-label',
    'Distribusi jenis aset: ' + potongan.map(p => `${p.nama} ${p.persen.toFixed(1)}%`).join(', '));

  cancelAnimationFrame(bingkaiDonut);
  if (kurangiGerak) { donut.style.background = gradienDonut(potongan, 1); return; }

  const mulai = performance.now(); // donat tersapu dari kosong sampai penuh
  (function langkah(sekarang) {
    const p = Math.min((sekarang - mulai) / 900, 1);
    donut.style.background = gradienDonut(potongan, 1 - Math.pow(1 - p, 3));
    if (p < 1) bingkaiDonut = requestAnimationFrame(langkah);
  })(mulai);
}


/* ===== BAGIAN 8: GRAFIK TREN ===== */
// Grafik dibuat oleh app.js. Di sini kita hanya mengambilnya lewat Chart.getChart.
const tombolRentang = $$('[data-rentang]');
let grafikAsli = null;

function ambilGrafik() {
  return (typeof Chart !== 'undefined' && Chart.getChart) ? Chart.getChart('valuasiChart') : null;
}

// Tombol "Dengan Proyeksi" = semua tahun, "Aktual" = 5 tahun pertama (tanpa proyeksi)
tombolRentang.forEach(tombol => {
  tombol.addEventListener('click', () => {
    const grafik = ambilGrafik();
    if (!grafik) return;
    if (!grafikAsli) {
      grafikAsli = { label: [...grafik.data.labels], data: [...grafik.data.datasets[0].data] };
    }
    const jumlah = tombol.dataset.rentang === 'aktual' ? 5 : grafikAsli.label.length;
    grafik.data.labels = grafikAsli.label.slice(0, jumlah);
    grafik.data.datasets[0].data = grafikAsli.data.slice(0, jumlah);
    grafik.update();

    tombolRentang.forEach(t => {
      const aktif = t === tombol;
      t.classList.toggle('active', aktif);
      t.setAttribute('aria-pressed', String(aktif));
    });
  });
});

// Warna teks & garis grafik mengikuti tema terang / gelap
function warnaGrafik() {
  const grafik = ambilGrafik();
  if (!grafik) return;
  try {
    const gaya = getComputedStyle(document.documentElement);
    grafik.options.color = gaya.getPropertyValue('--text-muted').trim();
    grafik.options.borderColor = gaya.getPropertyValue('--border').trim();
    grafik.update();
  } catch (e) {
    console.warn('Warna grafik tidak dapat disesuaikan:', e);
  }
}
new MutationObserver(warnaGrafik).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
window.addEventListener('load', warnaGrafik);


/* ===== BAGIAN 9: PERAN & SESI ===== */
// sesi.peran: 'anggota' | 'kepala' | 'admin' | null (belum login)
// sesi.sumber: 'server' (dari me.php) atau 'demo' (dipilih lewat pop up)
const sesi = { peran: null, sumber: null, siap: false, csrf: '' };
const lencanaPeran = $('.role-badge');
const tombolMasuk = $('#btn-masuk');
const tombolHistoris = $('#btn-historis');
const dialogPeran = $('#dialog-peran');

const adalahAdmin = () => sesi.peran === 'admin';
const adalahKepala = () => sesi.peran === 'kepala';
const namaPeranSaatIni = () => (sesi.peran ? labelPeran(sesi.peran) : 'Belum login');
const teksLencana = () => `Peran: ${namaPeranSaatIni()}`;

// 9a. Tanya server: adakah sesi login sungguhan? (me.php yang sama dengan app.js)
async function ambilPeranServer() {
  try {
    const respons = await fetch(URL_ME);
    if (!respons.ok) return null;
    const hasil = await respons.json();
    if (hasil?.status !== 'success' || !hasil?.data) return null;
    sesi.csrf = String(hasil?.csrf ?? '');
    return normalisasiPeran(hasil?.data?.role);
  } catch (e) {
    return null;
  }
}

// 9b. Perbarui semua tampilan yang bergantung pada peran
function perbaruiTampilanSesi() {
  lencanaPeran.textContent = teksLencana();
  tombolMasuk.hidden = Boolean(sesi.peran);   // tombol Masuk hanya saat belum login
  tombolHistoris.hidden = !adalahAdmin();      // tombol riwayat hanya untuk Admin
  $('#info-peran').textContent = namaPeranSaatIni();
  $('#info-mode').textContent =
    sesi.sumber === 'server' ? 'Sesi server' : sesi.sumber === 'demo' ? 'Demo (tampilan saja)' : '-';

  // Admin tidak membuat laporan: tombol buat laporan diganti penjelasan peran
  $('#cta-laporan').hidden = adalahAdmin();
  $('#info-admin-laporan').hidden = !adalahAdmin();
  if (adalahAdmin()) {
    panelLaporan.hidden = true;
    tombolBuatLaporan.setAttribute('aria-expanded', 'false');
  }

  renderLaporan();   // tombol aksi di tabel bergantung pada peran
  renderRegulasi();  // tombol Hapus regulasi bergantung pada peran
}

// 9c. app.js juga menulis ke teks "Peran: ..." setelah memanggil me.php.
// Pengamat ini memastikan teks yang tampil selalu sesuai peran di atas.
new MutationObserver(() => {
  if (sesi.siap && lencanaPeran.textContent !== teksLencana()) {
    lencanaPeran.textContent = teksLencana();
  }
}).observe(lencanaPeran, { childList: true, characterData: true, subtree: true });

// 9d. Pop up pilihan peran
function bukaPilihanPeran() {
  if (!dialogPeran.open) dialogPeran.showModal();
}
tombolMasuk.addEventListener('click', bukaPilihanPeran);

function masukSebagai(kode) {
  sesi.peran = kode;
  sesi.sumber = 'demo';
  try { sessionStorage.setItem(KUNCI.sesi, kode); } catch (e) { /* diabaikan */ }
  dialogPeran.close();
  perbaruiTampilanSesi();
  catatRiwayat(`Masuk sebagai ${labelPeran(kode)}`);
  toast(`Anda masuk sebagai ${labelPeran(kode)}.`);
}
$$('[data-peran]').forEach(tombol => {
  tombol.addEventListener('click', () => masukSebagai(tombol.dataset.peran));
});


/* ===== BAGIAN 10: RIWAYAT AKSES (khusus Admin Notaris) ===== */
// Ringkas jenis perangkat dari userAgent (hanya nama browser & sistem)
function ringkasPerangkat() {
  const ua = navigator.userAgent;
  const browser =
    /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' :
    /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser lain';
  const sistem =
    /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' :
    /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Mac OS X/.test(ua) ? 'macOS' :
    /Linux/.test(ua) ? 'Linux' : 'Sistem lain';
  return `${browser} / ${sistem}`;
}

// Tambah satu catatan di urutan paling atas
function catatRiwayat(aktivitas) {
  const daftar = bacaJSON(KUNCI.riwayat, []);
  daftar.unshift({
    waktu: new Date().toISOString(),
    peran: namaPeranSaatIni(),
    aktivitas,
    perangkat: ringkasPerangkat()
  });
  simpanJSON(KUNCI.riwayat, daftar.slice(0, MAKS_RIWAYAT));
}

// Buka pop up riwayat; ditolak jika bukan Admin
function bukaRiwayat() {
  if (!adalahAdmin()) {
    toast('Riwayat akses hanya dapat dilihat oleh Admin (Notaris).', 'bad');
    return;
  }
  const badan = $('#tabel-riwayat-akses');
  const daftar = bacaJSON(KUNCI.riwayat, []);
  badan.replaceChildren();

  if (daftar.length === 0) {
    const tr = buatEl('tr');
    const td = buatEl('td', 'kosong', 'Belum ada catatan.');
    td.colSpan = 4;
    tr.append(td);
    badan.append(tr);
  } else {
    daftar.forEach(c => {
      const tr = buatEl('tr');
      tr.append(
        buatEl('td', '', formatWaktu(c.waktu)),
        buatEl('td', '', c.peran),
        buatEl('td', '', c.aktivitas),
        buatEl('td', '', c.perangkat)
      );
      badan.append(tr);
    });
  }
  $('#dialog-riwayat').showModal();
}
tombolHistoris.addEventListener('click', bukaRiwayat);


/* ===== BAGIAN 11: AKTIVITAS (Beranda & Riwayat Pengelolaan) ===== */
// Catatan kegiatan umum (laporan, izin, persetujuan, regulasi). Awalnya kosong.
function catatAktivitas(teks) {
  const daftar = bacaJSON(KUNCI.aktivitas, []);
  daftar.unshift({ waktu: new Date().toISOString(), teks, oleh: namaPeranSaatIni() });
  simpanJSON(KUNCI.aktivitas, daftar.slice(0, MAKS_AKTIVITAS));
  renderAktivitas();
}

function renderAktivitas() {
  const daftar = bacaJSON(KUNCI.aktivitas, []);

  // empat aktivitas terbaru di Beranda
  const ol = $('#aktivitas');
  ol.replaceChildren();
  if (daftar.length === 0) {
    ol.append(buatEl('li', 'kosong', 'Belum ada aktivitas.'));
  } else {
    daftar.slice(0, 4).forEach(a => {
      const li = buatEl('li');
      li.append(buatEl('strong', '', a.teks), buatEl('small', '', `${formatWaktu(a.waktu)} · ${a.oleh}`));
      ol.append(li);
    });
  }

  // tabel lengkap di Riwayat Pengelolaan
  const badan = $('#tabel-aktivitas');
  badan.replaceChildren();
  if (daftar.length === 0) {
    const tr = buatEl('tr');
    const td = buatEl('td', 'kosong', 'Belum ada aktivitas.');
    td.colSpan = 3;
    tr.append(td);
    badan.append(tr);
    return;
  }
  daftar.forEach(a => {
    const tr = buatEl('tr');
    tr.append(buatEl('td', '', formatWaktu(a.waktu)), buatEl('td', '', a.teks), buatEl('td', '', a.oleh));
    badan.append(tr);
  });
}


/* ===== BAGIAN 12: KELUAR ===== */
// Urutan: catat riwayat -> POST ke logout.php -> hapus sesi demo -> muat ulang halaman
// -> pop up "Anda telah keluar" -> setelah ditutup muncul pop up pilihan peran.
// Halaman dimuat ulang supaya semua data (termasuk milik app.js) kembali ke keadaan belum login.
async function keluar() {
  if (sesi.peran) catatRiwayat('Keluar dari portal');

  try {
    const respons = await fetch(URL_LOGOUT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': sesi.csrf
      },
      body: JSON.stringify({ csrf: sesi.csrf })
    });
    if (!respons.ok) console.warn('logout.php membalas status', respons.status);
  } catch (e) {
    console.warn('logout.php tidak dapat dihubungi:', e);
  }

  try {
    sessionStorage.removeItem(KUNCI.sesi);
    sessionStorage.setItem(KUNCI.barukeluar, '1'); // tanda untuk menampilkan pesan perpisahan
  } catch (e) { /* diabaikan */ }

  location.reload();
}
$('#btn-keluar').addEventListener('click', keluar);


/* ===== BAGIAN 13: LAPORAN (diajukan -> izin Kepala -> disetujui Notaris) ===== */
// Satu laporan: { id, tanggal, jenis, uraian, pelapor, izin, keputusan }
//   izin       : 'menunggu' | 'diberi' | 'ditolak'     (oleh Kepala Keluarga)
//   keputusan  : 'menunggu' | 'disetujui' | 'ditolak'  (oleh Admin Notaris)
const tabelLaporan = $('#tabel-laporan');
const panelLaporan = $('#panel-laporan');
const tombolBuatLaporan = $('#btn-buat-laporan');
const formLaporan = $('#form-laporan');

// Baca laporan; isi nilai bawaan agar data lama tetap terbaca
function bacaLaporan() {
  return bacaJSON(KUNCI.laporan, []).map(l => ({ izin: 'menunggu', keputusan: 'menunggu', uraian: '', ...l }));
}

// Ubah status menjadi teks + warna label
function statusLaporan(l) {
  if (l.izin === 'ditolak') return { teks: 'Ditolak Kepala Keluarga', kelas: 'bad' };
  if (l.izin === 'menunggu') return { teks: 'Menunggu Izin Kepala Keluarga', kelas: 'info' };
  if (l.keputusan === 'disetujui') return { teks: 'Disetujui Notaris', kelas: 'ok' };
  if (l.keputusan === 'ditolak') return { teks: 'Ditolak Notaris', kelas: 'bad' };
  return { teks: 'Menunggu Persetujuan Notaris', kelas: 'warn' };
}

function potong(teks, maks) {
  return teks.length > maks ? `${teks.slice(0, maks).trim()}...` : teks;
}

function tombolAksi(label, gaya, saatKlik) {
  const tombol = buatEl('button', `btn-kecil ${gaya}`, label);
  tombol.type = 'button';
  tombol.addEventListener('click', saatKlik);
  return tombol;
}

// Simpan perubahan satu laporan, lalu segarkan tampilan dan catatan
function ubahLaporan(id, perubahan, pesanToast, aktivitas) {
  const data = bacaLaporan().map(l => (l.id === id ? { ...l, ...perubahan } : l));
  simpanJSON(KUNCI.laporan, data);
  renderLaporan();
  toast(pesanToast);
  catatAktivitas(aktivitas);
  catatRiwayat(aktivitas);
}

// Kolom aksi: isinya berbeda tergantung peran
function buatSelAksi(l) {
  const td = buatEl('td');
  const kotak = buatEl('div', 'aksi-sel');

  if (adalahKepala() && l.izin === 'menunggu') {
    // Kepala Keluarga: memberi izin atau menolak
    kotak.append(
      tombolAksi('Beri Izin', 'ya', () => {
        if (!adalahKepala()) return;
        ubahLaporan(l.id, { izin: 'diberi' }, 'Izin diberikan. Laporan diteruskan ke Notaris.', `Memberi izin laporan "${l.jenis}"`);
      }),
      tombolAksi('Tolak', 'tolak', () => {
        if (!adalahKepala()) return;
        ubahLaporan(l.id, { izin: 'ditolak' }, 'Laporan ditolak.', `Menolak izin laporan "${l.jenis}"`);
      })
    );
  } else if (adalahAdmin() && l.izin === 'diberi' && l.keputusan === 'menunggu') {
    // Admin: hanya bisa memutuskan laporan yang sudah berizin
    kotak.append(
      tombolAksi('Setujui', 'ya', () => {
        if (!adalahAdmin()) return;
        ubahLaporan(l.id, { keputusan: 'disetujui' }, 'Laporan disetujui.', `Menyetujui laporan "${l.jenis}"`);
      }),
      tombolAksi('Tolak', 'tolak', () => {
        if (!adalahAdmin()) return;
        ubahLaporan(l.id, { keputusan: 'ditolak' }, 'Laporan ditolak.', `Menolak laporan "${l.jenis}"`);
      })
    );
  } else if (adalahAdmin() && l.izin === 'menunggu') {
    kotak.append(buatEl('small', '', 'Menunggu izin Kepala Keluarga'));
  } else {
    kotak.append(buatEl('small', '', '-'));
  }

  td.append(kotak);
  return td;
}

function renderLaporan() {
  const data = bacaLaporan();
  tabelLaporan.replaceChildren();

  if (data.length === 0) {
    const tr = buatEl('tr');
    const td = buatEl('td', 'kosong', 'Belum ada laporan.');
    td.colSpan = 5;
    tr.append(td);
    tabelLaporan.append(tr);
    return;
  }

  data.forEach(l => {
    const status = statusLaporan(l);
    const tdJenis = buatEl('td');
    tdJenis.append(buatEl('strong', '', l.jenis));
    if (l.uraian) tdJenis.append(buatEl('small', 'blok', potong(l.uraian, 140)));

    const tdStatus = buatEl('td');
    tdStatus.append(buatEl('span', `chip-status ${status.kelas}`, status.teks));

    const tr = buatEl('tr');
    tr.append(buatEl('td', '', formatTanggal(l.tanggal)), tdJenis, buatEl('td', '', l.pelapor), tdStatus, buatSelAksi(l));
    tabelLaporan.append(tr);
  });
}

// Tombol "Buat Laporan +": hanya untuk yang sudah masuk, dan bukan Admin
tombolBuatLaporan.addEventListener('click', () => {
  if (adalahAdmin()) {
    toast('Admin tidak membuat laporan. Anda menyetujui laporan yang sudah berizin.', 'bad');
    return;
  }
  if (!sesi.peran) {
    toast('Silakan masuk terlebih dahulu untuk membuat laporan.', 'bad');
    bukaPilihanPeran();
    return;
  }
  const buka = panelLaporan.hidden;
  panelLaporan.hidden = !buka;
  tombolBuatLaporan.setAttribute('aria-expanded', String(buka));
  if (buka) $('#jenis-laporan').focus();
});

// Kirim laporan: periksa isian -> simpan -> tampil di tabel
formLaporan.addEventListener('submit', event => {
  event.preventDefault();
  if (!sesi.peran || adalahAdmin()) return;

  const jenis = $('#jenis-laporan').value;
  const uraian = $('#isi-laporan').value.trim();

  $('#error-jenis-laporan').textContent = jenis ? '' : 'Jenis laporan wajib dipilih.';
  $('#error-isi-laporan').textContent = uraian.length >= 10 ? '' : 'Uraian minimal 10 karakter.';
  if (!jenis) return $('#jenis-laporan').focus();
  if (uraian.length < 10) return $('#isi-laporan').focus();

  const dariKepala = adalahKepala(); // laporan Kepala Keluarga otomatis berizin
  const data = bacaLaporan();
  data.unshift({
    id: Date.now(),
    tanggal: new Date().toISOString(),
    jenis,
    uraian,
    pelapor: namaPeranSaatIni(),
    izin: dariKepala ? 'diberi' : 'menunggu',
    keputusan: 'menunggu'
  });
  simpanJSON(KUNCI.laporan, data);

  renderLaporan();
  formLaporan.reset();
  panelLaporan.hidden = true;
  tombolBuatLaporan.setAttribute('aria-expanded', 'false');
  toast(dariKepala
    ? 'Laporan dicatat dan otomatis berizin. Menunggu persetujuan Notaris.'
    : 'Laporan dikirim. Menunggu izin Kepala Keluarga.');
  catatAktivitas(`Mengajukan laporan "${jenis}"`);
  catatRiwayat(`Mengajukan laporan "${jenis}"`);
});


/* ===== BAGIAN 14: HUKUM & REGULASI ===== */
// Awalnya kosong: hanya ada kotak "+" di tengah. Admin Notaris bisa menambah regulasi.
const daftarRegulasi = $('#daftar-regulasi');
const panelRegulasi = $('#panel-regulasi');
const formRegulasi = $('#form-regulasi');
const ubinTambah = $('#ubin-tambah');

// Buat satu kartu regulasi
function buatKartuRegulasi(r) {
  const kartu = buatEl('article', 'kartu-regulasi');
  kartu.append(buatEl('span', 'chip-status info', r.jenis), buatEl('h3', '', r.judul));
  if (r.ringkasan) kartu.append(buatEl('p', '', r.ringkasan));
  kartu.append(buatEl('small', '', `Ditambahkan ${formatTanggal(r.ditambahkan)}`));

  if (adalahAdmin()) { // tombol Hapus hanya untuk Admin
    const hapus = buatEl('button', 'btn-hapus', 'Hapus');
    hapus.type = 'button';
    hapus.setAttribute('aria-label', `Hapus regulasi ${r.judul}`);
    hapus.addEventListener('click', () => {
      konfirmasi('Hapus Regulasi', `Yakin ingin menghapus "${r.judul}"?`, () => {
        simpanJSON(KUNCI.regulasi, bacaJSON(KUNCI.regulasi, []).filter(x => x.id !== r.id));
        renderRegulasi();
        toast('Regulasi dihapus.');
        catatAktivitas(`Menghapus regulasi "${r.judul}"`);
      });
    });
    kartu.append(hapus);
  }
  return kartu;
}

function renderRegulasi() {
  daftarRegulasi.replaceChildren(...bacaJSON(KUNCI.regulasi, []).map(buatKartuRegulasi));
}

// Klik "+": hanya Admin yang boleh membuka formulir
ubinTambah.addEventListener('click', () => {
  if (!adalahAdmin()) {
    toast('Hanya Admin (Notaris) yang dapat menambah regulasi. Silakan masuk sebagai Admin.', 'bad');
    return;
  }
  const buka = panelRegulasi.hidden;
  panelRegulasi.hidden = !buka;
  ubinTambah.setAttribute('aria-expanded', String(buka));
  if (buka) $('#reg-jenis').focus();
});

// Simpan regulasi: periksa isian -> simpan -> tampilkan
formRegulasi.addEventListener('submit', event => {
  event.preventDefault();
  if (!adalahAdmin()) return;

  const jenis = $('#reg-jenis').value;
  const judul = $('#reg-judul').value.trim();
  const ringkasan = $('#reg-ringkasan').value.trim();

  $('#error-reg-jenis').textContent = jenis ? '' : 'Jenis regulasi wajib dipilih.';
  $('#error-reg-judul').textContent = judul.length >= 5 ? '' : 'Nama / nomor regulasi minimal 5 karakter.';
  if (!jenis) return $('#reg-jenis').focus();
  if (judul.length < 5) return $('#reg-judul').focus();

  const data = bacaJSON(KUNCI.regulasi, []);
  data.push({ id: Date.now(), jenis, judul, ringkasan, ditambahkan: new Date().toISOString() });
  simpanJSON(KUNCI.regulasi, data);

  renderRegulasi();
  formRegulasi.reset();
  panelRegulasi.hidden = true;
  ubinTambah.setAttribute('aria-expanded', 'false');
  toast('Regulasi ditambahkan.');
  catatAktivitas(`Menambah regulasi "${judul}"`);
});


/* ===== BAGIAN 15: MULAI (dijalankan saat halaman dibuka) ===== */
async function mulai() {
  // halaman awal sesuai alamat (#data-aset dst.), kalau tidak ada = Beranda
  const awal = location.hash.slice(1);
  tampilHalaman(NAMA_HALAMAN[awal] ? awal : 'beranda');

  renderLaporan();
  renderRegulasi();
  renderAktivitas();
  muatDataAset();

  // tentukan peran: sesi server lebih dulu, lalu pilihan demo
  const peranServer = await ambilPeranServer();
  if (peranServer) {
    sesi.peran = peranServer;
    sesi.sumber = 'server';
  } else {
    let demo = null;
    try { demo = sessionStorage.getItem(KUNCI.sesi); } catch (e) { /* diabaikan */ }
    if (demo && NAMA_PERAN[demo]) {
      sesi.peran = demo;
      sesi.sumber = 'demo';
    }
  }
  sesi.siap = true;
  perbaruiTampilanSesi();
  catatRiwayat('Membuka portal');

  // baru saja menekan Keluar? tampilkan pesan perpisahan, lalu pilihan peran
  let baruKeluar = false;
  try {
    baruKeluar = sessionStorage.getItem(KUNCI.barukeluar) === '1';
    sessionStorage.removeItem(KUNCI.barukeluar);
  } catch (e) { /* diabaikan */ }

  if (baruKeluar) {
    tampilPesan(
      'Anda telah keluar',
      'Terima kasih atas dedikasi Anda menjaga transparansi warisan keluarga hari ini. Sampai jumpa.',
      bukaPilihanPeran
    );
  } else if (!sesi.peran && BUKA_PILIHAN_PERAN_SAAT_MEMUAT) {
    bukaPilihanPeran();
  }
}
mulai();