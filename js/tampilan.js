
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
  'ringkasan-beranda': 'Ringkasan Beranda',
  'data-aset': 'Data Aset',
  'riwayat': 'Riwayat Pengelolaan',
  'pembagian-warisan': 'Pembagian Warisan',
  'pengajuan-pencairan': 'Pengajuan Pencairan',
  'dokumen-resmi': 'Dokumen Resmi',
  'hukum': 'Hukum & Regulasi',
  'laporan': 'Kotak Sanggahan',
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
  if (nama === 'dokumen-resmi' && typeof renderDashboardDokumen === 'function') renderDashboardDokumen();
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

document.querySelectorAll('.orbital-node').forEach(node => {
  node.addEventListener('click', (e) => {
    const targetPage = node.dataset.page;
    if (!targetPage || targetPage === 'beranda') return;
    e.preventDefault();
    node.classList.add('orbit-entering');
    setTimeout(() => {
      node.classList.remove('orbit-entering');
      location.hash = `#${targetPage}`;
    }, 300);
  });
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

renderDaftarPusaka();
  renderDonut();
  renderDistribusiWarisDinamis();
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
  if (tombolTambah) tombolTambah.hidden = !adalahAdmin();
  if (!adalahAdmin() && panelTambah) panelTambah.hidden = true;
  if ($('#info-peran')) $('#info-peran').textContent = namaPeranSaatIni();
  if ($('#info-mode')) {
    $('#info-mode').textContent =
      sesi.sumber === 'server' ? 'Sesi server' : sesi.sumber === 'demo' ? 'Demo (tampilan saja)' : '-';
  const ctrlAdmin = document.getElementById('admin-waris-controls');
  const thAksi = document.getElementById('th-aksi-waris');
  const panelPersetujuan = document.getElementById('panel-persetujuan-waris');
  if (ctrlAdmin) ctrlAdmin.hidden = !adalahAdmin();
  if (thAksi) thAksi.hidden = !adalahAdmin();
  if (panelPersetujuan) panelPersetujuan.hidden = !(adalahAdmin() || adalahKepala());
    }
  // Admin tidak membuat laporan: tombol buat laporan diganti penjelasan peran
  $('#cta-laporan').hidden = adalahAdmin();
  $('#info-admin-laporan').hidden = !adalahAdmin();
  if (adalahAdmin()) {
    panelLaporan.hidden = true;
    tombolBuatLaporan.setAttribute('aria-expanded', 'false');
  }
  const bolehLihatAktivitas = adalahAdmin() || adalahKepala();
  const cardAktivitas = document.querySelector('#h-tabel-aktivitas')?.closest('.card');
  const filterAktivitas = document.querySelector('[aria-label="Filter periode aktivitas"]');
  if (cardAktivitas) cardAktivitas.hidden = !bolehLihatAktivitas;
  if (filterAktivitas) filterAktivitas.hidden = !bolehLihatAktivitas;

  renderLaporan();   // tombol aksi di tabel bergantung pada peran
  muatPendaftaranAnggota();
  renderRegulasi();  // tombol Hapus regulasi bergantung pada peran
  if (typeof renderAntreanPencairan === 'function') renderAntreanPencairan();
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
  const auth = document.querySelector('#auth-screen');
  const gate = document.querySelector('#role-gate');
  if (auth) auth.hidden = true;
  if (gate) gate.hidden = false;
}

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

function awalMingguSenin(tglStr) {
  const d = new Date(tglStr);
  if (Number.isNaN(d.getTime())) return null;
  const hari = (d.getDay() + 6) % 7; // Senin = 0
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - hari);
}

function labelMinggu(senin) {
  const mingguAkhir = new Date(senin.getFullYear(), senin.getMonth(), senin.getDate() + 6);
  const seninIni = awalMingguSenin(new Date().toISOString());
  const selisihMinggu = Math.round((seninIni - senin) / (7 * 86400000));
  const fmt = d => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  const rentang = `${fmt(senin)} – ${fmt(mingguAkhir)}`;
  if (selisihMinggu === 0) return `Minggu Ini (${rentang})`;
  if (selisihMinggu === 1) return `Minggu Lalu (${rentang})`;
  return `Minggu ${rentang}`;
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
    const grup = new Map();
    daftar.forEach(c => {
      const senin = awalMingguSenin(c.waktu) || new Date(0);
      const kunci = senin.toISOString().slice(0, 10);
      if (!grup.has(kunci)) grup.set(kunci, { senin, items: [] });
      grup.get(kunci).items.push(c);
    });

    [...grup.values()].forEach((g, idx) => {
      const terbukaAwal = idx === 0;
      const trHeader = buatEl('tr', 'riwayat-minggu-row');
      const tdHeader = buatEl('td');
      tdHeader.colSpan = 4;
      const btnToggle = buatEl(
        'button',
        'riwayat-minggu-btn',
        `${terbukaAwal ? '▾' : '▸'} ${labelMinggu(g.senin)} · ${g.items.length} catatan`
      );
      btnToggle.type = 'button';
      tdHeader.append(btnToggle);
      trHeader.append(tdHeader);
      badan.append(trHeader);

      const barisGrup = g.items.map(c => {
        const tr = buatEl('tr');
        tr.hidden = !terbukaAwal;
        tr.append(
          buatEl('td', '', formatWaktu(c.waktu)),
          buatEl('td', '', c.peran),
          buatEl('td', '', c.aktivitas),
          buatEl('td', '', c.perangkat)
        );
        badan.append(tr);
        return tr;
      });

      btnToggle.addEventListener('click', () => {
        const buka = barisGrup[0]?.hidden;
        barisGrup.forEach(r => { r.hidden = !buka; });
        btnToggle.textContent = `${buka ? '▾' : '▸'} ${labelMinggu(g.senin)} · ${g.items.length} catatan`;
      });
    });
  }
  $('#dialog-riwayat').showModal();
}
tombolHistoris.addEventListener('click', bukaRiwayat);
/* ===== BAGIAN 11: AKTIVITAS (Beranda & Riwayat Pengelolaan) ===== */
// Catatan kegiatan umum (laporan, izin, persetujuan, regulasi). Awalnya kosong.
let filterMingguAktif = 'semua';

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

  // tabel lengkap di Riwayat Pengelolaan (disaring per minggu)
  const sekarang = Date.now();
  const daftarTampil = daftar.filter(a => {
    if (filterMingguAktif === 'semua') return true;
    const selisihHari = (sekarang - new Date(a.waktu).getTime()) / 86400000;
    if (filterMingguAktif === 'minggu-ini') return selisihHari <= 7;
    if (filterMingguAktif === 'minggu-lalu') return selisihHari > 7 && selisihHari <= 14;
    return true;
  });

  const badan = $('#tabel-aktivitas');
  badan.replaceChildren();
  if (daftarTampil.length === 0) {
    const tr = buatEl('tr');
    const td = buatEl('td', 'kosong', 'Belum ada aktivitas pada periode ini.');
    td.colSpan = 3;
    tr.append(td);
    badan.append(tr);
    return;
  }
  daftarTampil.forEach(a => {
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
  const cardLaporan = tabelLaporan.closest('.card');
  const theadRow = tabelLaporan.closest('table')?.querySelector('thead tr');
  if (cardLaporan) cardLaporan.hidden = !sesi.peran;
  if (!sesi.peran) return;

  const adalahAnggota = sesi.peran === 'anggota';
  const semua = bacaLaporan();
  const data = adalahAnggota
    ? semua.filter(l => l.jenis !== 'Pendaftaran Akun Anggota Baru' && /anggota/i.test(l.pelapor || ''))
    : semua;

  if (theadRow) {
    theadRow.replaceChildren(
      buatEl('th', '', 'Tanggal'),
      buatEl('th', '', adalahAnggota ? 'Laporan Anda' : 'Jenis Laporan'),
      ...(adalahAnggota
        ? [buatEl('th', '', 'Penanganan'), buatEl('th', '', 'Keputusan Akhir')]
        : [buatEl('th', '', 'Pelapor'), buatEl('th', '', 'Status'), buatEl('th', '', 'Aksi')])
    );
    theadRow.querySelectorAll('th').forEach(th => { th.scope = 'col'; });
  }

  tabelLaporan.replaceChildren();

  if (data.length === 0) {
    const tr = buatEl('tr');
    const td = buatEl('td', 'kosong', adalahAnggota ? 'Anda belum mengajukan laporan.' : 'Belum ada laporan.');
    td.colSpan = adalahAnggota ? 4 : 5;
    tr.append(td);
    tabelLaporan.append(tr);
    return;
  }

  data.forEach(l => {
    const status = statusLaporan(l);
    const tdJenis = buatEl('td');
    tdJenis.append(buatEl('strong', '', l.jenis));
    if (l.uraian) tdJenis.append(buatEl('small', 'blok', potong(l.uraian, 140)));

    const tr = buatEl('tr');

    if (adalahAnggota) {
      const sudahSelesai = l.izin === 'ditolak' || l.keputusan !== 'menunggu';
      const teksPenanganan = l.izin === 'menunggu'
        ? 'Belum Ditangani'
        : sudahSelesai
          ? 'Sudah Ditangani'
          : 'Sedang Ditangani (Diperiksa Notaris)';
      const kelasPenanganan = l.izin === 'menunggu' ? 'info' : sudahSelesai ? 'ok' : 'warn';

      const teksAkhir = l.izin === 'ditolak'
        ? 'Ditolak Kepala Keluarga'
        : l.keputusan === 'disetujui'
          ? 'Disetujui Notaris'
          : l.keputusan === 'ditolak'
            ? 'Ditolak Notaris'
            : 'Menunggu Keputusan Akhir';
      const kelasAkhir = status.kelas;

      const tdPenanganan = buatEl('td');
      tdPenanganan.append(buatEl('span', `chip-status ${kelasPenanganan}`, teksPenanganan));

      const tdAkhir = buatEl('td');
      tdAkhir.append(buatEl('span', `chip-status ${kelasAkhir}`, teksAkhir));

      tr.append(buatEl('td', '', formatTanggal(l.tanggal)), tdJenis, tdPenanganan, tdAkhir);
    } else {
      const tdStatus = buatEl('td');
      tdStatus.append(buatEl('span', `chip-status ${status.kelas}`, status.teks));
      tr.append(buatEl('td', '', formatTanggal(l.tanggal)), tdJenis, buatEl('td', '', l.pelapor), tdStatus, buatSelAksi(l));
    }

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


/* ===== BAGIAN 14: HUKUM & REGULASI (2 KATEGORI + MENU TITIK TIGA) ===== */
const daftarRegulasi = $('#daftar-regulasi');
const panelRegulasi = $('#panel-regulasi');
const formRegulasi = $('#form-regulasi');
const ubinTambah = $('#ubin-tambah');
const hukumKategoriGrid = $('#hukum-kategori-grid');
const hukumMateriPanel = $('#hukum-materi-panel');

let kategoriHukumAktif = null; // null = tampilan 2 kotak utama, 'negara' | 'islam' = panel materi

const REGULASI_BAKU = [
  {
    id: 1001,
    kategori: 'negara',
    jenis: 'Kitab Undang-Undang',
    judul: 'KUHPerdata (Burgerlijk Wetboek)',
    nomorTahun: 'Staatsblad 1847 No. 23',
    pasal: 'Buku II Pasal 830–1130 (Pasal 832, 852, 852a, 913)',
    ringkasan: 'Mengatur pewarisan karena kematian, penggolongan ahli waris (Golongan I–IV), serta perlindungan bagian mutlak (legitieme portie).',
    sumber: 'Kitab Undang-Undang Hukum Perdata (Staatsblad 1847 No. 23), Buku II Bab XII–XVIII Pasal 830–1130.',
    detail: 'Pasal 832 menetapkan keluarga sedarah yang sah dan pasangan hidup terlama sebagai ahli waris. Golongan I memperoleh bagian sama rata per kepala (Pasal 852 & 852a). Pasal 838 mengatur alasan ketidakpatutan mewaris, sedangkan Pasal 913 menjaga bagian mutlak ahli waris garis lurus.',
    kaitan: 'Menjadi dasar perhitungan tab Hukum Perdata Indonesia pada menu Pembagian Warisan dan acuan Notaris dalam membuat Akta Keterangan Hak Waris.',
    ditambahkan: '2026-11-18T00:00:00.000Z'
  },
  {
    id: 1002,
    kategori: 'negara',
    jenis: 'Undang-Undang',
    judul: 'UU Perkawinan (Harta Bersama)',
    nomorTahun: 'UU No. 1 Tahun 1974 jo. UU No. 16 Tahun 2019',
    pasal: 'Pasal 35–37',
    ringkasan: 'Memisahkan harta bawaan dan harta bersama (gono-gini) sebelum harta warisan dibagikan kepada ahli waris.',
    sumber: 'Undang-Undang No. 1 Tahun 1974 tentang Perkawinan (LN 1974 No. 1), Pasal 35, 36, dan 37.',
    detail: 'Harta yang diperoleh selama perkawinan menjadi harta bersama, sehingga 50% merupakan hak pasangan yang masih hidup dan bukan objek warisan. Hanya 50% sisanya ditambah harta bawaan pewaris yang menjadi boedel waris.',
    kaitan: 'Menjelaskan pemisahan nilai harta bersama sebelum pembagian warisan resmi di Notaris.',
    ditambahkan: '2026-11-18T00:00:00.000Z'
  },
  {
    id: 1003,
    kategori: 'negara',
    jenis: 'Undang-Undang',
    judul: 'UU Jabatan Notaris',
    nomorTahun: 'UU No. 2 Tahun 2014 (perubahan UU No. 30/2004)',
    pasal: 'Pasal 15 & Pasal 16',
    ringkasan: 'Mengatur kewenangan resmi Notaris dalam membuat akta autentik, menyimpan wasiat, dan menerbitkan Akta Keterangan Hak Waris.',
    sumber: 'Undang-Undang No. 2 Tahun 2014 tentang Jabatan Notaris, Pasal 15 & Pasal 16.',
    detail: 'Notaris berwenang membuat akta autentik, melegalisasi surat pernyataan ahli waris, menyimpan daftar wasiat, dan menerbitkan Akta Keterangan Hak Waris sebagai bukti sah peralihan hak.',
    kaitan: 'Landasan kewenangan Admin (Notaris) di PORTAL PASTIKAN dalam memverifikasi ahli waris, cross-check pencairan, dan menerbitkan Surat Pengantar.',
    ditambahkan: '2026-11-18T00:00:00.000Z'
  },
  {
    id: 1004,
    kategori: 'negara',
    jenis: 'Undang-Undang',
    judul: 'UU Pokok Agraria (UUPA)',
    nomorTahun: 'UU No. 5 Tahun 1960',
    pasal: 'Pasal 20–26',
    ringkasan: 'Mengatur dasar kepemilikan hak atas tanah di Indonesia serta ketentuan peralihan hak milik tanah kepada ahli waris.',
    sumber: 'Undang-Undang No. 5 Tahun 1960 tentang Peraturan Dasar Pokok-Pokok Agraria (LN 1960 No. 104), Pasal 20–26.',
    detail: 'Hak milik atas tanah dapat beralih karena pewarisan dan wajib didaftarkan oleh ahli waris yang memenuhi syarat agar memiliki kekuatan hukum.',
    kaitan: 'Berlaku pada sertifikat tanah dan properti keluarga yang tercatat di Data Aset.',
    ditambahkan: '2026-11-18T00:00:00.000Z'
  },
  {
    id: 1005,
    kategori: 'negara',
    jenis: 'Peraturan Pemerintah',
    judul: 'PP Pendaftaran Tanah',
    nomorTahun: 'PP No. 24 Tahun 1997',
    pasal: 'Pasal 42 ayat (1)–(5)',
    ringkasan: 'Mengatur syarat pendaftaran peralihan hak atas tanah karena pewarisan, termasuk akta kematian dan bukti ahli waris.',
    sumber: 'Peraturan Pemerintah No. 24 Tahun 1997 tentang Pendaftaran Tanah, Pasal 42.',
    detail: 'Permohonan balik nama tanah warisan wajib melampirkan sertifikat tanah, surat kematian pewaris, dan surat tanda bukti sebagai ahli waris.',
    kaitan: 'Menjadi syarat kelengkapan dokumen ahli waris sebelum pengurusan balik nama atau penjualan aset warisan.',
    ditambahkan: '2026-11-18T00:00:00.000Z'
  },
  {
    id: 1006,
    kategori: 'negara',
    jenis: 'Peraturan Menteri',
    judul: 'Permen ATR/BPN tentang SKW',
    nomorTahun: 'Permen ATR/BPN No. 16 Tahun 2021',
    pasal: 'Ketentuan Tanda Bukti Ahli Waris',
    ringkasan: 'Mengatur rincian teknis pembuatan Surat Keterangan Waris (SKW) dan prosedur balik nama sertifikat warisan di BPN.',
    sumber: 'Peraturan Menteri ATR/Kepala BPN No. 16 Tahun 2021 tentang Perubahan Ketiga atas Permen Agraria/Kepala BPN No. 3 Tahun 1997.',
    detail: 'Menyeragamkan bentuk tanda bukti ahli waris (Surat Pernyataan Ahli Waris, Akta Hak Waris Notaris, atau Penetapan Pengadilan) untuk layanan pertanahan.',
    kaitan: 'Acuan administratif saat pencairan/penjualan properti warisan di Dokumen Resmi.',
    ditambahkan: '2026-11-18T00:00:00.000Z'
  },
  {
    id: 2001,
    kategori: 'islam',
    jenis: 'Kompilasi Hukum Islam',
    judul: 'Kompilasi Hukum Islam (KHI Buku II)',
    nomorTahun: 'Inpres No. 1 Tahun 1991',
    pasal: 'Pasal 171–214 (khususnya Pasal 176, 180, 183)',
    ringkasan: 'Pedoman resmi hukum waris Islam (Faraid) mengenai bagian pasti, rasio anak 2:1, dan opsi perdamaian keluarga (Shulhu).',
    sumber: 'Instruksi Presiden RI No. 1 Tahun 1991 tentang Kompilasi Hukum Islam, Buku II Hukum Kewarisan (Pasal 171–214).',
    detail: 'Mengatur pengelompokan ahli waris, porsi pasti (Ashabul Furud) dan sisa (Asabah), rasio anak laki-laki 2:1 anak perempuan (Pasal 176), serta kebolehan pembagian damai setelah hak masing-masing diketahui (Pasal 183).',
    kaitan: 'Menjadi dasar utama simulasi tab Hukum Waris Islam (KHI/Faraid) di menu Pembagian Warisan.',
    ditambahkan: '2026-11-18T00:00:00.000Z'
  },
  {
    id: 2002,
    kategori: 'islam',
    jenis: 'Sumber Syariah (Al-Qur’an)',
    judul: 'Dalil Faraid Surah An-Nisa',
    nomorTahun: 'Al-Qur’an Surah An-Nisa',
    pasal: 'Ayat 11, 12, dan 176',
    ringkasan: 'Dasar syariat Islam mengenai bagian ahli waris anak, orang tua, suami/istri, dan saudara beserta kewajiban melunasi utang & wasiat.',
    sumber: 'Al-Qur’an Surah An-Nisa ayat 11, 12, dan 176 jo. Pasal 175 & 195 KHI.',
    detail: 'Menetapkan bahwa pembagian waris dilaksanakan setelah biaya pengurusan jenazah, pelunasan utang pewaris, dan wasiat (maksimal 1/3 harta bersih) diselesaikan terlebih dahulu.',
    kaitan: 'Menjadi pengingat pada ringkasan aset bahwa nilai aset kotor harus dikurangi kewajiban pewaris sebelum dibagi.',
    ditambahkan: '2026-11-18T00:00:00.000Z'
  },
  {
    id: 2003,
    kategori: 'islam',
    jenis: 'Undang-Undang',
    judul: 'UU Peradilan Agama',
    nomorTahun: 'UU No. 3 Tahun 2006 jo. UU No. 50 Tahun 2009',
    pasal: 'Pasal 49 huruf b',
    ringkasan: 'Menetapkan kewenangan absolut Pengadilan Agama dalam memeriksa, memutus, dan menerbitkan Penetapan Ahli Waris bagi warga Muslim.',
    sumber: 'UU No. 3 Tahun 2006 jo. UU No. 50 Tahun 2009 tentang Perubahan atas UU No. 7 Tahun 1989 tentang Peradilan Agama, Pasal 49 huruf b.',
    detail: 'Pengadilan Agama berwenang menyelesaikan sengketa dan permohonan penetapan ahli waris, wasiat, dan hibah bagi pemeluk agama Islam di Indonesia.',
    kaitan: 'Menjadi dasar catatan hukum bahwa simulasi di PASTIKAN bersifat informatif dan tidak menggantikan Penetapan Pengadilan Agama.',
    ditambahkan: '2026-11-18T00:00:00.000Z'
  }
];

function muatDaftarRegulasi() {
  const tersimpan = bacaJSON(KUNCI.regulasi, []);
  if (!Array.isArray(tersimpan) || tersimpan.length === 0 || !tersimpan[0]?.kategori) {
    simpanJSON(KUNCI.regulasi, REGULASI_BAKU);
    return REGULASI_BAKU;
  }
  return tersimpan;
}

function bukaDetailRegulasi(r) {
  const dlg = document.getElementById('dialog-hukum');
  if (!dlg) return;
  document.getElementById('hukum-badge').textContent = `${r.kategori === 'islam' ? 'Hukum Agama Islam' : 'Hukum Negara'} • ${r.jenis}`;
  document.getElementById('hukum-judul').textContent = `${r.judul}${r.nomorTahun ? ` (${r.nomorTahun})` : ''}`;
  document.getElementById('hukum-sumber').textContent = r.sumber || `${r.nomorTahun || r.jenis}${r.pasal ? ` — ${r.pasal}` : ''}`;
  document.getElementById('hukum-isi').textContent = r.detail || r.ringkasan || 'Belum ada rincian tambahan.';
  document.getElementById('hukum-kaitan').textContent = r.kaitan || 'Digunakan sebagai acuan hukum pengelolaan aset dan pembagian waris keluarga di PORTAL PASTIKAN.';
  if (!dlg.open) dlg.showModal();
}

function tutupSemuaMenuTitikTiga() {
  document.querySelectorAll('.menu-titik-dropdown').forEach(m => { m.hidden = true; });
}

function bukaFormEditRegulasi(r) {
  if (!adalahAdmin()) return;
  panelRegulasi.hidden = false;
  ubinTambah.setAttribute('aria-expanded', 'true');
  $('#h-form-reg').textContent = 'Edit Regulasi';
  $('#btn-simpan-regulasi').textContent = 'Simpan Perubahan';
  $('#reg-edit-id').value = String(r.id);
  $('#reg-kategori').value = r.kategori || 'negara';
  $('#reg-jenis').value = r.jenis || '';
  $('#reg-judul').value = r.nomorTahun ? `${r.judul} (${r.nomorTahun})` : r.judul;
  $('#reg-pasal').value = r.pasal || '';
  $('#reg-ringkasan').value = r.ringkasan || '';
  panelRegulasi.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  $('#reg-judul').focus();
}

function buatKartuRegulasi(r) {
  const kartu = buatEl('article', 'kartu-regulasi');

  // Header kartu: badge + judul di kiri, tombol titik tiga (⋮) sejajar di pojok kanan atas
  const head = buatEl('div', 'kartu-regulasi-head');
  const titleWrap = buatEl('div', 'kartu-regulasi-title-wrap');
  titleWrap.append(buatEl('span', 'chip-status info', r.jenis || 'Regulasi'));
  titleWrap.append(buatEl('h3', '', r.judul));

  const meta = buatEl('div', 'regulasi-meta');
  if (r.nomorTahun) meta.append(buatEl('span', 'regulasi-meta-tag', r.nomorTahun));
  if (r.pasal) meta.append(buatEl('span', 'regulasi-meta-tag', r.pasal));
  if (meta.children.length) titleWrap.append(meta);

  head.append(titleWrap);

  if (adalahAdmin()) {
    const menuWrap = buatEl('div', 'menu-titik-wrap');
    const btnTitik = buatEl('button', 'btn-titik-tiga', '⋮');
    btnTitik.type = 'button';
    btnTitik.setAttribute('aria-label', `Menu aksi untuk ${r.judul}`);

    const dropdown = buatEl('div', 'menu-titik-dropdown');
    dropdown.hidden = true;

    const itemEdit = buatEl('button', 'menu-titik-item', 'Edit');
    itemEdit.type = 'button';
    itemEdit.addEventListener('click', (e) => {
      e.stopPropagation();
      tutupSemuaMenuTitikTiga();
      bukaFormEditRegulasi(r);
    });

    const itemHapus = buatEl('button', 'menu-titik-item bahaya', 'Hapus');
    itemHapus.type = 'button';
    itemHapus.addEventListener('click', (e) => {
      e.stopPropagation();
      tutupSemuaMenuTitikTiga();
      konfirmasi('Hapus Regulasi', `Yakin ingin menghapus "${r.judul}"?`, () => {
        simpanJSON(KUNCI.regulasi, muatDaftarRegulasi().filter(x => x.id !== r.id));
        renderRegulasi();
        toast('Regulasi dihapus.');
        catatAktivitas(`Menghapus regulasi "${r.judul}"`);
      });
    });

    dropdown.append(itemEdit, itemHapus);

    btnTitik.addEventListener('click', (e) => {
      e.stopPropagation();
      const sedangBuka = !dropdown.hidden;
      tutupSemuaMenuTitikTiga();
      dropdown.hidden = sedangBuka;
    });

    menuWrap.append(btnTitik, dropdown);
    head.append(menuWrap);
  }

  kartu.append(head);

  if (r.ringkasan) kartu.append(buatEl('p', '', r.ringkasan));

  const btnLengkap = buatEl('button', 'law-card-hint', 'Lihat Penjelasan Lengkap →');
  btnLengkap.type = 'button';
  btnLengkap.addEventListener('click', () => bukaDetailRegulasi(r));
  kartu.append(btnLengkap);

  return kartu;
}

function renderRegulasi() {
  const semua = muatDaftarRegulasi();
  const jmlNegara = semua.filter(x => (x.kategori || 'negara') === 'negara').length;
  const jmlIslam = semua.filter(x => x.kategori === 'islam').length;
  if ($('#jumlah-hukum-negara')) $('#jumlah-hukum-negara').textContent = `${jmlNegara} Regulasi`;
  if ($('#jumlah-hukum-islam')) $('#jumlah-hukum-islam').textContent = `${jmlIslam} Regulasi`;

  if (!kategoriHukumAktif) {
    if (hukumKategoriGrid) hukumKategoriGrid.hidden = false;
    if (hukumMateriPanel) hukumMateriPanel.hidden = true;
    return;
  }

  if (hukumKategoriGrid) hukumKategoriGrid.hidden = true;
  if (hukumMateriPanel) hukumMateriPanel.hidden = false;

  if ($('#judul-kategori-hukum')) {
    $('#judul-kategori-hukum').textContent = kategoriHukumAktif === 'islam' ? 'Hukum Agama Islam (KHI / Faraid)' : 'Hukum Negara Indonesia';
  }
  if ($('#subjudul-kategori-hukum')) {
    $('#subjudul-kategori-hukum').textContent = kategoriHukumAktif === 'islam'
      ? 'Kumpulan dasar hukum waris Islam, Al-Qur’an, Kompilasi Hukum Islam, dan kewenangan Peradilan Agama.'
      : 'Kumpulan peraturan perundang-undangan nasional terkait waris, perkawinan, pertanahan, dan kenotariatan.';
  }

  const terfilter = semua.filter(x => (x.kategori || 'negara') === kategoriHukumAktif);
  daftarRegulasi.replaceChildren(...terfilter.map(buatKartuRegulasi));
  if (ubinTambah) ubinTambah.hidden = !adalahAdmin();
}

document.addEventListener('click', (e) => {
  const katCard = e.target.closest('[data-buka-kategori]');
  if (katCard) {
    kategoriHukumAktif = katCard.dataset.bukaKategori;
    if (panelRegulasi) panelRegulasi.hidden = true;
    renderRegulasi();
    return;
  }
  if (e.target.closest('#btn-kembali-kategori-hukum')) {
    kategoriHukumAktif = null;
    if (panelRegulasi) panelRegulasi.hidden = true;
    renderRegulasi();
    return;
  }
  if (!e.target.closest('.menu-titik-wrap')) {
    tutupSemuaMenuTitikTiga();
  }
});

ubinTambah?.addEventListener('click', () => {
  if (!adalahAdmin()) {
    toast('Hanya Admin (Notaris) yang dapat menambah regulasi.', 'bad');
    return;
  }
  const buka = panelRegulasi.hidden;
  panelRegulasi.hidden = !buka;
  ubinTambah.setAttribute('aria-expanded', String(buka));
  if (buka) {
    $('#h-form-reg').textContent = 'Tambah Regulasi';
    $('#btn-simpan-regulasi').textContent = 'Simpan Regulasi';
    $('#reg-edit-id').value = '';
    formRegulasi.reset();
    if ($('#reg-kategori')) $('#reg-kategori').value = kategoriHukumAktif || 'negara';
    $('#reg-jenis').focus();
  }
});

$('#btn-batal-regulasi')?.addEventListener('click', () => {
  panelRegulasi.hidden = true;
  ubinTambah.setAttribute('aria-expanded', 'false');
  formRegulasi.reset();
  $('#reg-edit-id').value = '';
});

formRegulasi?.addEventListener('submit', event => {
  event.preventDefault();
  if (!adalahAdmin()) return;

  const editId = Number($('#reg-edit-id')?.value || 0);
  const kategori = $('#reg-kategori')?.value || 'negara';
  const jenis = $('#reg-jenis').value;
  const judul = $('#reg-judul').value.trim();
  const pasal = $('#reg-pasal')?.value.trim() || '';
  const ringkasan = $('#reg-ringkasan').value.trim();

  $('#error-reg-jenis').textContent = jenis ? '' : 'Jenis regulasi wajib dipilih.';
  $('#error-reg-judul').textContent = judul.length >= 5 ? '' : 'Nama / nomor regulasi minimal 5 karakter.';
  if (!jenis) return $('#reg-jenis').focus();
  if (judul.length < 5) return $('#reg-judul').focus();

  const data = muatDaftarRegulasi();
  if (editId) {
    const idx = data.findIndex(x => x.id === editId);
    if (idx !== -1) {
      data[idx] = {
        ...data[idx],
        kategori,
        jenis,
        judul,
        pasal,
        ringkasan,
        sumber: `${jenis} — ${judul}${pasal ? ` (${pasal})` : ''}`,
        detail: ringkasan || data[idx].detail
      };
    }
    toast('Perubahan regulasi disimpan.');
    catatAktivitas(`Mengedit regulasi "${judul}"`);
  } else {
    data.push({
      id: Date.now(),
      kategori,
      jenis,
      judul,
      nomorTahun: '',
      pasal,
      ringkasan,
      sumber: `${jenis} — ${judul}${pasal ? ` (${pasal})` : ''}`,
      detail: ringkasan || 'Regulasi ditambahkan oleh Admin (Notaris).',
      kaitan: 'Menjadi referensi tambahan pengelolaan aset & pembagian waris di PORTAL PASTIKAN.',
      ditambahkan: new Date().toISOString()
    });
    toast('Regulasi ditambahkan.');
    catatAktivitas(`Menambah regulasi "${judul}"`);
  }

  simpanJSON(KUNCI.regulasi, data);
  kategoriHukumAktif = kategori;
  renderRegulasi();
  formRegulasi.reset();
  $('#reg-edit-id').value = '';
  panelRegulasi.hidden = true;
  ubinTambah.setAttribute('aria-expanded', 'false');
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
  muatDataWarisan();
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

/* ===== INTERAKSI TAHAP 2: NAVBAR, ORBITAL, CIRCULAR REVEAL, ABOUT, & AUTH GEMBOK ===== */
const navToggle = document.querySelector('#btn-nav-toggle');
const navMenu = document.querySelector('#nav-menu-utama');
if (navToggle && navMenu) {
  navToggle.addEventListener('click', () => {
    const buka = navMenu.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(buka));
  });
  navMenu.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      navMenu.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

//sisi Orbital + Circular Reveal Tran
const circularReveal = document.querySelector('#circular-reveal');

// Panel About Informatif
const dialogAbout = document.querySelector('#dialog-about');
document.querySelector('#btn-about')?.addEventListener('click', () => {
  dialogAbout?.showModal();
});
dialogAbout?.querySelectorAll('[data-tutup]').forEach(btn => {
  btn.addEventListener('click', () => dialogAbout.close());
});

// Auth Screen Terpisah + Animasi Gembok & Kunci
const authScreen = document.querySelector('#auth-screen');
const lockStage = document.querySelector('#lock-stage');
const keyTeeth = document.querySelector('#key-teeth');
const keyTag = document.querySelector('#key-tag');
const loginEmail = document.querySelector('#login-email');
const loginPass = document.querySelector('#login-password');
const formLoginReal = document.querySelector('#form-login-real');
const formRegReal = document.querySelector('#form-register-real');

document.querySelector('#btn-masuk')?.addEventListener('click', () => {
  if (authScreen) authScreen.hidden = false;
});
document.querySelector('#auth-close-btn')?.addEventListener('click', () => {
  if (authScreen) authScreen.hidden = true;
});

function switchAuthTab(mode) {
  const isReg = mode === 'register';
  if (formLoginReal) formLoginReal.hidden = isReg;
  if (formRegReal) formRegReal.hidden = !isReg;
  document.querySelector('#tab-login')?.classList.toggle('active', !isReg);
  document.querySelector('#tab-register')?.classList.toggle('active', isReg);
  if (lockStage) lockStage.dataset.state = isReg ? 'unlocked' : 'locked';
}
document.querySelector('#tab-login')?.addEventListener('click', () => switchAuthTab('login'));
document.querySelector('#tab-register')?.addEventListener('click', () => switchAuthTab('register'));
document.querySelector('#link-to-register')?.addEventListener('click', () => switchAuthTab('register'));
document.querySelector('#link-to-login')?.addEventListener('click', () => switchAuthTab('login'));

loginEmail?.addEventListener('input', () => {
  if (keyTag) keyTag.textContent = loginEmail.value.trim() || 'email@keluarga.id';
});
loginPass?.addEventListener('input', () => {
  if (!keyTeeth) return;
  const count = Math.min(loginPass.value.length, 10);
  keyTeeth.replaceChildren();
  for (let i = 0; i < count; i++) {
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', String(75 + i * 10));
    rect.setAttribute('y', '39');
    rect.setAttribute('width', '5');
    rect.setAttribute('height', String(7 + (i % 3) * 4));
    rect.setAttribute('rx', '1.5');
    rect.setAttribute('fill', '#fbbf24');
    keyTeeth.appendChild(rect);
  }
});

document.querySelector('#toggle-login-pw')?.addEventListener('click', () => {
  if (!loginPass) return;
  loginPass.type = loginPass.type === 'password' ? 'text' : 'password';
});

formLoginReal?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const errEl = document.querySelector('#login-error');
  if (errEl) errEl.textContent = '';

  try {
    const res = await fetch('./api/login.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: loginEmail?.value.trim() ?? '',
        password: loginPass?.value ?? ''
      })
    });
    const data = await res.json();
    if (!res.ok || data.status !== 'success') {
      if (lockStage) lockStage.dataset.state = 'error';
      if (errEl) errEl.textContent = data.error || 'Email atau password salah.';
      setTimeout(() => { if (lockStage) lockStage.dataset.state = 'locked'; }, 600);
      return;
    }

    if (lockStage) lockStage.dataset.state = 'unlocked';
    setTimeout(() => {
      if (authScreen) authScreen.hidden = true;
      location.reload();
    }, 950);
  } catch (err) {
    if (errEl) errEl.textContent = 'Gagal terhubung ke server.';
  }
});

formRegReal?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const nama = document.querySelector('#reg-nama')?.value.trim() || '';
  const jenis_kelamin = document.querySelector('#reg-gender')?.value.trim() || '';
  const email = document.querySelector('#reg-email')?.value.trim() || '';
  const password = document.querySelector('#reg-password')?.value || '';
  const msg = document.querySelector('#register-status');

  if (!nama || !jenis_kelamin || !email || password.length < 8) {
    if (msg) msg.textContent = 'Lengkapi nama, jenis kelamin, email, dan password minimal 8 karakter.';
    return;
  }

  try {
    const res = await fetch('api/register.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nama, jenis_kelamin, email, password })
    });
    const data = await res.json();
    if (!res.ok || data.status !== 'success') {
      if (msg) msg.textContent = data.error || 'Pendaftaran gagal dikirim.';
      return;
    }
    if (lockStage) lockStage.dataset.state = 'locked';
    if (msg) msg.textContent = data.message;
    formRegReal.reset();
  } catch (err) {
    if (msg) msg.textContent = 'Gagal terhubung ke server.';
  }
});

// Sinkronisasi Hero Kiri dengan status login server
ambilPeranServer().then(async (peran) => {
  const elNama = document.querySelector('#hero-nama-pengguna');
  const elRole = document.querySelector('#hero-role-pengguna');
  if (!peran) {
    if (elNama) elNama.textContent = 'Pengunjung Portal';
    if (elRole) elRole.textContent = 'Status: Belum Login';
    if (typeof renderAntreanPencairan === 'function') renderAntreanPencairan();
    return;
  }
  try {
    const r = await fetch(URL_ME);
    const d = await r.json();
    if (elNama && d?.data?.nama) elNama.textContent = d.data.nama;
    if (elRole) elRole.textContent = `Peran: ${d?.data?.role || labelPeran(peran)}`;
  } catch (e) { /* diabaikan */ }
});

/* ===== TAHAP 2: ALUR ROLE GATE + ANIMASI GEMBOK & KUNCI ===== */
const roleGate = document.querySelector('#role-gate');
const roleIndicator = document.querySelector('#auth-role-indicator');
const starBurst = document.querySelector('#star-burst');

function spawnGoldStars() {
  if (!starBurst) return;
  starBurst.replaceChildren();
  for (let i = 0; i < 12; i++) {
    const p = document.createElement('span');
    p.className = 'star-particle';
    const ang = (Math.PI * 2 * i) / 12;
    const dist = 70 + (i % 3) * 24;
    p.style.setProperty('--tx', `${Math.cos(ang) * dist}px`);
    p.style.setProperty('--ty', `${Math.sin(ang) * dist}px`);
    starBurst.appendChild(p);
  }
}

// Tampilkan halaman pemilihan role jika belum ada sesi login server
ambilPeranServer().then((peran) => {
  if (!peran && roleGate) {
    roleGate.hidden = false;
  }
});

// Klik salah satu dari 3 lingkaran role -> atur tampilan login sesuai jalur
document.querySelectorAll('.role-orb').forEach(btn => {
  btn.addEventListener('click', () => {
    btn.classList.add('selected');
    const jalur = btn.dataset.jalur || 'Portal PASTIKAN';
    const hanyaLogin = /admin|notaris|kepala/i.test(jalur);

    if (roleIndicator) roleIndicator.textContent = `Jalur Akses: ${jalur}`;

    const authTabs = document.querySelector('.auth-tabs');
    const tabRegister = document.querySelector('#tab-register');
    const authSwitch = document.querySelector('#form-login-real .auth-switch');
    if (authTabs) authTabs.hidden = hanyaLogin;
    if (tabRegister) tabRegister.hidden = hanyaLogin;
    if (authSwitch) authSwitch.hidden = hanyaLogin;
    switchAuthTab('login');
    document.querySelector('#form-login-real')?.reset();

    setTimeout(() => {
      btn.classList.remove('selected');
      if (roleGate) roleGate.hidden = true;
      if (authScreen) authScreen.hidden = false;
      document.querySelector('#login-email')?.focus();
    }, 240);
  });
});// Klik salah satu dari 3 lingkaran role -> hanya menentukan jalur ke halaman login
document.querySelectorAll('.role-orb').forEach(btn => {
  btn.addEventListener('click', () => {
    btn.classList.add('selected');
    const jalur = btn.dataset.jalur || 'Portal PASTIKAN';
    if (roleIndicator) roleIndicator.textContent = `Jalur Akses: ${jalur}`;
    setTimeout(() => {
      btn.classList.remove('selected');
      if (roleGate) roleGate.hidden = true;
      if (authScreen) authScreen.hidden = false;
      document.querySelector('#login-email')?.focus();
    }, 240);
  });
});

// Tombol kembali dari Login ke Pilihan Role
document.querySelector('#auth-back-role')?.addEventListener('click', () => {
  if (authScreen) authScreen.hidden = true;
  if (roleGate) roleGate.hidden = false;
});

// Panggil kilau emas saat #lock-stage berubah ke unlocked
if (lockStage) {
  new MutationObserver(() => {
    if (lockStage.dataset.state === 'unlocked') spawnGoldStars();
  }).observe(lockStage, { attributes: true, attributeFilter: ['data-state'] });
}

/* ===== TAHAP 3: ORBITAL 5 MENU UTAMA + SUBMENU EKSPANSI + OVERLAY GLOBAL ===== */
const orbitalWrapper = document.querySelector('#orbital-host-beranda');
const orbitalHostBeranda = orbitalWrapper?.parentElement;
const orbitalOverlay = document.querySelector('#orbital-overlay');
const orbitalOverlaySlot = document.querySelector('#orbital-overlay-slot');
const floatingOrbBtn = document.querySelector('#floating-orbital-btn');
const subPanel = document.querySelector('#orbital-submenu-panel');
const subParentName = document.querySelector('#sub-parent-name');
const subBtnMain = document.querySelector('#sub-btn-main');
const subBtnChild = document.querySelector('#sub-btn-child');

let pendingMainPage = null;
let pendingChildPage = null;

function bukaHalamanDenganReveal(targetPage, triggerEl) {
  if (subPanel) subPanel.hidden = true;
  if (triggerEl) triggerEl.classList.add('orbit-to-center');
  if (circularReveal) circularReveal.classList.add('active');

  setTimeout(() => {
    location.hash = `#${targetPage}`;
    if (triggerEl) triggerEl.classList.remove('orbit-to-center');
    tutupOrbitalOverlay();
    setTimeout(() => circularReveal?.classList.remove('active'), 260);
  }, 340);
}

function tutupOrbitalOverlay() {
  if (orbitalOverlay && !orbitalOverlay.hidden && orbitalHostBeranda && orbitalWrapper) {
    orbitalHostBeranda.appendChild(orbitalWrapper);
    orbitalOverlay.hidden = true;
  }
}

floatingOrbBtn?.addEventListener('click', () => {
  if (orbitalOverlay && orbitalOverlaySlot && orbitalWrapper) {
    orbitalOverlaySlot.appendChild(orbitalWrapper);
    orbitalOverlay.hidden = false;
  }
});
document.querySelector('#orbital-overlay-close')?.addEventListener('click', tutupOrbitalOverlay);

document.querySelectorAll('#orbital-nav .orbital-item').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#orbital-nav .orbital-item').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const page = btn.dataset.page;
    const sub = btn.dataset.sub;
    const subLabel = btn.dataset.subLabel;

    if (sub && subPanel && subBtnMain && subBtnChild) {
      pendingMainPage = page;
      pendingChildPage = sub;
      if (subParentName) subParentName.textContent = btn.querySelector('.orb-label')?.textContent || 'MENU';
      subBtnMain.textContent = `Buka ${btn.querySelector('.orb-label')?.textContent || 'Halaman'}`;
      subBtnChild.textContent = subLabel || 'Submenu';
      subPanel.hidden = false;
      return;
    }

    bukaHalamanDenganReveal(page, btn);
  });
});

subBtnMain?.addEventListener('click', () => {
  if (pendingMainPage) bukaHalamanDenganReveal(pendingMainPage);
});
subBtnChild?.addEventListener('click', () => {
  if (pendingChildPage) bukaHalamanDenganReveal(pendingChildPage);
});

// Tombol kembali dari Ringkasan Beranda ke Hero
document.getElementById('btn-kembali-hero')?.addEventListener('click', (e) => {
    bukaHalamanDenganReveal('beranda', e.currentTarget);
});

// Klik pusat lingkaran MENU -> kembali ke tampilan Hero awal
const orbitalCore = document.getElementById('orbital-core');
if (orbitalCore) {
    const kembaliAwal = () => bukaHalamanDenganReveal('beranda', orbitalCore);
    orbitalCore.addEventListener('click', kembaliAwal);
    orbitalCore.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            kembaliAwal();
        }
    });
}

// Tab Pembagian Warisan (KUHPerdata vs KHI / Faraid)
document.querySelectorAll('.warisan-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
        const target = tab.dataset.warisTab;
        document.querySelectorAll('.warisan-tab').forEach((t) => {
            t.classList.toggle('active', t === tab);
            t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
        });
        const pPerdata = document.getElementById('waris-panel-perdata');
        const pIslam = document.getElementById('waris-panel-islam');
        if (pPerdata) pPerdata.hidden = target !== 'perdata';
        if (pIslam) pIslam.hidden = target !== 'islam';
        modeHukumWaris = target;
        renderHalamanWarisan();
    });
});

// Pratinjau UI Pengajuan Pencairan
/* ===== PENGAJUAN PENCAIRAN: ROLE VISIBILITY + CROSS-CHECK + SURAT PENGANTAR ===== */
const KUNCI_PENCAIRAN = 'pastikan_pencairan_antrean_v1';

function muatAntreanPencairan() {
  try {
    const raw = localStorage.getItem(KUNCI_PENCAIRAN);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function simpanAntreanPencairan(daftar) {
  try {
    localStorage.setItem(KUNCI_PENCAIRAN, JSON.stringify(daftar));
  } catch {}
}

function sinkronVisibilitasFormPencairan() {
  const cardForm = document.getElementById('card-form-pencairan');
  if (!cardForm) return;
  // Admin (Notaris) tidak mengajukan pencairan; hanya memeriksa & membuat surat pengantar
  cardForm.hidden = adalahAdmin();
}

function renderAntreanPencairan() {
  sinkronVisibilitasFormPencairan();
  const tbody = document.getElementById('tabel-pencairan-body');
  if (!tbody) return;

  const daftar = muatAntreanPencairan();
  if (!daftar.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">Belum ada riwayat pengajuan pencairan.</td></tr>';
    return;
  }

  tbody.innerHTML = '';
  daftar.forEach((item) => {
    const tr = document.createElement('tr');

    let badgeClass = 'chip-status';
    if (item.status === 'Surat Pengantar Terbit') badgeClass += ' ok';
    else if (item.status.includes('Ditolak')) badgeClass += ' bad';
    else badgeClass += ' warn';

    let aksiHtml = '';
    if (adalahAdmin()) {
      if (item.status === 'Menunggu Cross-Check Notaris') {
        aksiHtml = `
          <div class="aksi-baris">
            <button type="button" class="btn-kecil ya" data-pencairan-aksi="lolos" data-id="${item.id}">Tandai Diperiksa → Kepala Keluarga</button>
            <button type="button" class="btn-kecil tidak" data-pencairan-aksi="tolak-notaris" data-id="${item.id}">Tolak</button>
          </div>`;
      } else if (item.status === 'Menunggu Surat Pengantar Notaris') {
        aksiHtml = `
          <div class="aksi-baris">
            <button type="button" class="btn-kecil ya" data-pencairan-aksi="buat-surat" data-id="${item.id}">Buat Surat Pengantar</button>
          </div>`;
      } else if (item.status === 'Surat Pengantar Terbit') {
        aksiHtml = `
          <div class="aksi-baris">
            <button type="button" class="btn-kecil" data-pencairan-aksi="lihat-surat" data-id="${item.id}">Lihat Surat Pengantar</button>
          </div>`;
      } else {
        aksiHtml = `<small style="color:var(--text-muted);">${item.catatan || '—'}</small>`;
      }
    } else if (adalahKepala()) {
      if (item.status === 'Menunggu Persetujuan Kepala Keluarga') {
        aksiHtml = `
          <div class="aksi-baris">
            <button type="button" class="btn-kecil ya" data-pencairan-aksi="setuju" data-id="${item.id}">Setujui Pencairan</button>
            <button type="button" class="btn-kecil tidak" data-pencairan-aksi="tolak-kepala" data-id="${item.id}">Tolak</button>
          </div>`;
      } else if (item.status === 'Surat Pengantar Terbit') {
        aksiHtml = `<button type="button" class="btn-kecil" data-pencairan-aksi="lihat-surat" data-id="${item.id}">Lihat Surat Pengantar</button>`;
      } else {
        aksiHtml = `<small style="color:var(--text-muted);">${item.catatan || '—'}</small>`;
      }
    } else {
      if (item.status === 'Surat Pengantar Terbit') {
        aksiHtml = `<button type="button" class="btn-kecil" data-pencairan-aksi="lihat-surat" data-id="${item.id}">Lihat Surat Pengantar</button>`;
      } else {
        aksiHtml = `<small style="color:var(--text-muted);">${item.catatan || '—'}</small>`;
      }
    }

    tr.innerHTML = `
      <td><strong>${item.waktu}</strong><br><small>${item.pemohon}</small></td>
      <td><strong>Jalur ${item.jalur}</strong><br><small>${item.aset}</small></td>
      <td>${item.alasan}</td>
      <td><span class="${badgeClass}">${item.status}</span>${item.catatan ? `<br><small style="color:var(--text-muted);">${item.catatan}</small>` : ''}</td>
      <td>${aksiHtml}</td>
    `;
    tbody.appendChild(tr);
  });
}

const formPencairan = document.getElementById('form-pencairan-ui');
if (formPencairan) {
  formPencairan.addEventListener('submit', (e) => {
    e.preventDefault();
    if (adalahAdmin()) return;

    const jalur = document.getElementById('pencairan-jalur')?.value || 'Normal';
    const aset = document.getElementById('pencairan-aset')?.value.trim() || '';
    const alasan = document.getElementById('pencairan-alasan')?.value.trim() || '';
    if (!aset || !alasan) return;

    const dariKepala = adalahKepala();
    const daftar = muatAntreanPencairan();
    daftar.unshift({
      id: Date.now(),
      waktu: new Date().toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }),
      pemohon: namaPeranSaatIni(),
      jalur,
      aset,
      alasan,
      status: dariKepala ? 'Menunggu Surat Pengantar Notaris' : 'Menunggu Cross-Check Notaris',
      catatan: dariKepala
        ? 'Diajukan langsung oleh Kepala Keluarga; menunggu pembuatan Surat Pengantar Notaris.'
        : 'Menunggu pemeriksaan keaslian & anti-penipuan oleh Admin (Notaris).',
      nomorSurat: ''
    });
    simpanAntreanPencairan(daftar);
    renderAntreanPencairan();
    formPencairan.reset();

    const st = document.getElementById('status-pencairan-ui');
    if (st) {
      st.textContent = dariKepala
        ? 'Pengajuan Kepala Keluarga dicatat dan langsung diteruskan ke Notaris untuk pembuatan Surat Pengantar.'
        : 'Pengajuan dicatat dan dikirim ke antrean pemeriksaan Notaris (pratinjau lokal browser).';
    }
  });
}

document.addEventListener('click', (e) => {
  const btnInfo = e.target.closest('#btn-info-pencairan, [data-buka-info-pencairan]');
  if (btnInfo) {
    const dlg = document.getElementById('dialog-info-pencairan');
    if (dlg && !dlg.open) dlg.showModal();
    return;
  }

  const dlgInfo = document.getElementById('dialog-info-pencairan');
  if (dlgInfo && dlgInfo.open && (e.target.id === 'btn-tutup-info-pencairan' || e.target === dlgInfo)) {
    dlgInfo.close();
    return;
  }

  const btnAksi = e.target.closest('[data-pencairan-aksi]');
  if (btnAksi) {
    const id = Number(btnAksi.dataset.id);
    const aksi = btnAksi.dataset.pencairanAksi;
    const daftar = muatAntreanPencairan();
    const item = daftar.find((x) => x.id === id);
    if (!item) return;

    if (aksi === 'lolos' && adalahAdmin()) {
      item.status = 'Menunggu Persetujuan Kepala Keluarga';
      item.catatan = 'Sudah diperiksa Notaris (lolos cross-check). Menunggu persetujuan Kepala Keluarga.';
    } else if (aksi === 'tolak-notaris' && adalahAdmin()) {
      item.status = 'Ditolak Notaris';
      item.catatan = 'Ditolak saat pemeriksaan Notaris (indikasi tidak sah / perlu klarifikasi).';
    } else if (aksi === 'setuju' && adalahKepala()) {
      item.status = 'Menunggu Surat Pengantar Notaris';
      item.catatan = 'Disetujui Kepala Keluarga. Siap dibuatkan Surat Pengantar oleh Notaris.';
    } else if (aksi === 'tolak-kepala' && adalahKepala()) {
      item.status = 'Ditolak Kepala Keluarga';
      item.catatan = 'Ditolak oleh Kepala Keluarga.';
    } else if (aksi === 'buat-surat' && adalahAdmin()) {
      item.nomorSurat = `SP-WARIS/${new Date().getFullYear()}/${String(item.id).slice(-4)}`;
      item.status = 'Surat Pengantar Terbit';
      item.catatan = `Surat Pengantar (${item.nomorSurat}) telah dibuat Notaris untuk keperluan pencairan/penjualan aset.`;
    } else if (aksi === 'lihat-surat') {
      tampilPesan(
        `Surat Pengantar Pencairan (${item.nomorSurat || 'DRAFT'})`,
        `Pemohon: ${item.pemohon} | Jalur: ${item.jalur} | Objek/Tujuan: ${item.aset} | Keperluan: ${item.alasan}. Surat ini diterbitkan Notaris setelah pemeriksaan & persetujuan keluarga.`
      );
      return;
    }

    simpanAntreanPencairan(daftar);
    renderAntreanPencairan();
  }
});

// Sinkronkan ulang saat peran berubah
const targetPeranEl = document.getElementById('info-peran');
if (targetPeranEl) {
  new MutationObserver(() => renderAntreanPencairan()).observe(targetPeranEl, {
    childList: true,
    characterData: true,
    subtree: true
  });
}

renderAntreanPencairan();

// Tampilkan tombol melayang hanya saat berada di halaman selain Beranda
function sinkronFloatingOrbital() {
  const hash = location.hash.slice(1) || 'beranda';
  if (floatingOrbBtn) floatingOrbBtn.hidden = (hash === 'beranda');
  const cariWrap = document.querySelector('.search-global');
  if (cariWrap) cariWrap.hidden = (hash === 'beranda');
  document.querySelectorAll('#orbital-nav .orbital-item').forEach(b => {
    const aktif = b.dataset.page === hash || b.dataset.sub === hash;
    b.classList.toggle('active', aktif);
  });
}
window.addEventListener('hashchange', sinkronFloatingOrbital);
sinkronFloatingOrbital();

// Kurs Live USD/IDR (API Publik ECB/Frankfurter) + Pilihan Kategori Grafik
let kursUsdLive = 0;
let riwayatUsd = null;

async function muatKursUSD() {
  const elKurs = document.getElementById('kurs-usd-idr');
  const elUsd = document.getElementById('valuasi-usd');
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD');
    const json = await res.json();
    const rate = Number(json?.rates?.IDR);
    if (rate > 0) {
     kursUsdLive = rate;
      window.__kursUsdLive = rate;
      if (elKurs) elKurs.textContent = `1 USD = Rp ${Math.round(rate).toLocaleString('id-ID')}`;
      const totalAsetRp = Number(cacheWarisan?.ringkasan?.total_nilai_aset || 0);
      if (elUsd) elUsd.textContent = totalAsetRp > 0 ? `$ ${Math.round(totalAsetRp / rate).toLocaleString('en-US')}` : '$ 0';
    } else if (elKurs) {
      elKurs.textContent = 'Kurs USD tidak tersedia';
    }
  } catch (e) {
    if (elKurs) elKurs.textContent = 'Kurs USD tidak tersedia';
  }
}

muatKursUSD();

  // Coba ambil riwayat 7 hari terakhir untuk kurva Kurs USD
  try {
    const akhir = new Date();
    const awal = new Date(Date.now() - 9 * 86400000);
    const fmt = d => d.toISOString().slice(0, 10);
    const resHist = await fetch(`https://api.frankfurter.app/${fmt(awal)}..${fmt(akhir)}?from=USD&to=IDR`);
    const jsonHist = await resHist.json();
    if (jsonHist?.rates) {
      const entri = Object.entries(jsonHist.rates).slice(-7);
      if (entri.length > 0) {
        riwayatUsd = {
          labels: entri.map(([tgl]) => tgl.slice(5)),
          data: entri.map(([, v]) => Math.round(v.IDR))
        };
      }
    }
  } catch (e) { /* pakai cadangan jika frankfurter tidak terjangkau */ }

muatKursUSD();

const LABEL_TAHUN_ASET = ['2021', '2022', '2023', '2024', '2025 (Sekarang)', '2026 (Proyeksi)', '2027 (Proyeksi)'];
const DATA_GRAFIK_ASET = {
  total:    { label: 'Total Valuasi (Miliar Rp)', data: [9.5, 10.2, 11.0, 11.8, 12.5, 13.4, 14.2] },
  emas:     { label: 'Harga Emas & Pusaka (Juta Rp/100g)', data: [92, 98, 106, 119, 138, 149, 158] },
  properti: { label: 'Nilai Properti & Tanah (Miliar Rp)', data: [5.4, 5.8, 6.2, 6.7, 7.2, 7.7, 8.2] },
  saham:    { label: 'Portofolio Saham (Miliar Rp)', data: [2.1, 2.3, 2.5, 2.8, 3.1, 3.4, 3.7] }
};

let kategoriGrafikAktif = 'total';

function perbaruiKetGrafik(jenis = kategoriGrafikAktif) {
  kategoriGrafikAktif = jenis;
  const elKet = document.getElementById('ket-grafik');
  if (!elKet) return;
  const teksKurs = kursUsdLive > 0 ? `1 USD = Rp ${Math.round(kursUsdLive).toLocaleString('id-ID')}` : 'Memuat kurs USD...';
  const teksTotalUsd = kursUsdLive > 0 ? `$ ${Math.round(12500000000 / kursUsdLive).toLocaleString('id-ID')}` : '-';

  if (jenis === 'usd') {
    const sumberUsd = riwayatUsd
      ? 'Pasar Internasional (European Central Bank / Frankfurter)'
      : 'Pasar Internasional (ExchangeRate-API • Hari Ini live, H-6 s/d Kemarin simulasi)';
    elKet.innerHTML = `Sumber: <strong>${sumberUsd}</strong> • Rentang: <strong>Harian (7 hari)</strong> • Kurs: <strong>${teksKurs}</strong>`;
  } else {
    elKet.innerHTML = `Sumber: <strong>Estimasi Valuasi Keluarga (Indonesia)</strong> • Rentang: <strong>Tahunan (2021–2027)</strong> • <strong>${teksKurs}</strong> (Total ≈ <strong>${teksTotalUsd}</strong>)`;
  }
}

document.querySelectorAll('[data-aset-grafik]').forEach(btn => {
  btn.addEventListener('click', () => {
    const grafik = ambilGrafik();
    const jenis = btn.dataset.asetGrafik;
    if (grafik) {
      if (jenis === 'usd') {
        const base = Math.round(kursUsdLive || 16000);
        const seriUsd = riwayatUsd || {
          labels: ['H-6', 'H-5', 'H-4', 'H-3', 'H-2', 'Kemarin', 'Hari Ini'],
          data: [base - 80, base - 45, base - 60, base - 20, base + 15, base - 10, base]
        };
        grafik.data.labels = seriUsd.labels;
        grafik.data.datasets[0].label = 'Kurs 1 USD (Rupiah)';
        grafik.data.datasets[0].data = seriUsd.data;
        grafik.update();
      } else if (DATA_GRAFIK_ASET[jenis]) {
        grafik.data.labels = LABEL_TAHUN_ASET;
        grafik.data.datasets[0].label = DATA_GRAFIK_ASET[jenis].label;
        grafik.data.datasets[0].data = DATA_GRAFIK_ASET[jenis].data;
        grafik.update();
      }
    }
    document.querySelectorAll('[data-aset-grafik]').forEach(b => {
      const aktif = b === btn;
      b.classList.toggle('active', aktif);
      b.setAttribute('aria-pressed', String(aktif));
    });
  });
});

document.querySelectorAll('[data-minggu]').forEach(btn => {
  btn.addEventListener('click', () => {
    filterMingguAktif = btn.dataset.minggu;
    document.querySelectorAll('[data-minggu]').forEach(b => {
      const aktif = b === btn;
      b.classList.toggle('active', aktif);
      b.setAttribute('aria-pressed', String(aktif));
    });
    renderAktivitas();
  });
});

var modeHukumRiwayat = 'perdata';

function renderDistribusiWarisDinamis() {
  const wadah = document.getElementById('daftar-porsi-dinamis');
  const ket = document.getElementById('ringkasan-waris-aset');
  if (!wadah) return;

  const jumlahAset = dataAset.length;
  const totalUnit = dataAset.reduce((s, a) => s + (Number(a.jumlah) || 0), 0);
  if (ket) {
    ket.textContent = jumlahAset > 0
      ? `Berdasarkan ${jumlahAset} jenis aset terdaftar (${totalUnit.toLocaleString('id-ID')} unit) • ${modeHukumRiwayat === 'islam' ? 'Hukum Waris Islam (KHI 2:1)' : 'KUHPerdata (Pasal 852 sama rata)'}.`
      : 'Belum ada aset terdaftar untuk dihitung pembagiannya.';
  }

  wadah.replaceChildren();
  if (jumlahAset === 0) return;

  const daftarAhli = modeHukumRiwayat === 'islam'
    ? [
        { nama: 'Ahli Waris 1 (Laki-laki)', bobot: 2 },
        { nama: 'Ahli Waris 2 (Laki-laki)', bobot: 2 },
        { nama: 'Ahli Waris 3 (Perempuan)', bobot: 1 },
        { nama: 'Ahli Waris 4 (Perempuan)', bobot: 1 },
        { nama: 'Ahli Waris 5 (Perempuan)', bobot: 1 }
      ]
    : [1, 2, 3, 4, 5].map(i => ({ nama: `Ahli Waris ${i} (Golongan I)`, bobot: 1 }));

  const totalBobot = daftarAhli.reduce((s, x) => s + x.bobot, 0);
  daftarAhli.forEach(a => {
    const persen = (a.bobot / totalBobot) * 100;
    const unitBagian = (totalUnit * a.bobot) / totalBobot;
    const item = buatEl('div', 'bar-glass-item');
    const head = buatEl('div', 'bar-glass-head');
    head.append(
      buatEl('span', '', a.nama),
      buatEl('span', '', `${persen.toFixed(1)}% (${unitBagian.toFixed(1)} unit)`)
    );
    const track = buatEl('div', 'bar-glass-track');
    const fill = buatEl('div', 'bar-glass-fill');
    fill.style.width = `${persen}%`;
    track.append(fill);
    item.append(head, track);
    wadah.append(item);
  });
}

document.querySelectorAll('[data-hukum-riwayat]').forEach(btn => {
  btn.addEventListener('click', () => {
    modeHukumRiwayat = btn.dataset.hukumRiwayat;
    document.querySelectorAll('[data-hukum-riwayat]').forEach(b => {
      const aktif = b === btn;
      b.classList.toggle('active', aktif);
      b.setAttribute('aria-pressed', String(aktif));
    });
    renderDistribusiWarisDinamis();
  });
});                                                                                                                                                     

let cacheWarisan = null;
let grafikSimulasiWaris = null;
let modeHukumWaris = 'perdata';

async function muatDataWarisan() {
  if (!sesi?.peran || sesi.sumber !== 'server') return;
  try {
    const res = await fetch('./api/warisan.php');
    const json = await res.json();
    if (!res.ok || json.status !== 'success') return;
    cacheWarisan = json.data;
    renderHalamanWarisan();
  } catch (e) { /* diabaikan jika offline */ }
}
window.muatDataWarisan = muatDataWarisan;

function renderHalamanWarisan() {
  if (!cacheWarisan) return;
  const r = cacheWarisan.ringkasan;
  const elNilai = document.getElementById('waris-total-nilai');
  const elAset = document.getElementById('waris-jumlah-aset');
  const elAhli = document.getElementById('waris-jumlah-ahli');
  const elDoc = document.getElementById('waris-status-doc');

  if (elNilai) elNilai.textContent = r.total_nilai_aset > 0 ? `Rp ${r.total_nilai_aset.toLocaleString('id-ID')}` : 'Belum dinilai';
  if (elAset) elAset.textContent = `${r.jumlah_aset} Aset`;
  if (elAhli) elAhli.textContent = `${r.jumlah_ahli_waris} Orang`;
  if (elDoc) elDoc.textContent = r.status_verifikasi;
  const elStatVal = document.getElementById('stat-valuasi');
  const elStatAhli = document.getElementById('stat-ahli-waris');
  if (elStatVal) {
    elStatVal.textContent = r.total_nilai_aset > 0
      ? `Rp ${Number(r.total_nilai_aset).toLocaleString('id-ID')}`
      : 'Belum dinilai';
  }
  if (elStatAhli) {
    elStatAhli.textContent = `${r.jumlah_ahli_waris || 0} Orang`;
  }

  // Kontrol Admin
  const ctrlAdmin = document.getElementById('admin-waris-controls');
  const thAksi = document.getElementById('th-aksi-waris');
  if (ctrlAdmin) ctrlAdmin.hidden = !adalahAdmin();
  if (thAksi) thAksi.hidden = !adalahAdmin();

  // Tabel Ahli Waris
  const tbAhli = document.getElementById('tabel-ahli-waris');
  if (tbAhli) {
    tbAhli.replaceChildren();
    if (cacheWarisan.ahli_waris.length === 0) {
      const tr = buatEl('tr');
      const td = buatEl('td', 'kosong', 'Belum ada ahli waris terdata.');
      td.colSpan = adalahAdmin() ? 6 : 5;
      tr.append(td);
      tbAhli.append(tr);
    } else {
      cacheWarisan.ahli_waris.forEach(a => {
        const tr = buatEl('tr');
        tr.append(
          buatEl('td', '', a.nama),
          buatEl('td', '', `${a.hubungan_keluarga} (${a.jenis_kelamin})`),
          buatEl('td', '', a.status_dokumen),
          buatEl('td', '', a.status_verifikasi),
          buatEl('td', '', a.keterangan || a.dokumen_pendukung || '-')
        );
        if (adalahAdmin()) {
          const tdAksi = buatEl('td');
          const bEdit = tombolAksi('Edit', 'ya', () => bukaFormWaris('Ubah', a));
          const bNon = tombolAksi('Nonaktifkan', 'tolak', () => ajukanNonaktifWaris(a));
          tdAksi.append(bEdit, ' ', bNon);
          tr.append(tdAksi);
        }
        tbAhli.append(tr);
      });
    }
  }

  // Simulasi Pembagian + Grafik
  const aktifList = cacheWarisan.ahli_waris.filter(a => Number(a.aktif) === 1);
  const tbSim = document.getElementById('tabel-simulasi-waris');
  if (tbSim) {
    tbSim.replaceChildren();
    const bobotList = aktifList.map(a => ({
      nama: a.nama,
      bobot: modeHukumWaris === 'islam' ? (a.jenis_kelamin === 'Laki-laki' ? 2 : 1) : 1
    }));
    const totBobot = bobotList.reduce((s, x) => s + x.bobot, 0) || 1;
    bobotList.forEach(b => {
      const persen = (b.bobot / totBobot) * 100;
      const nom = r.total_nilai_aset > 0 ? `Rp ${Math.round((r.total_nilai_aset * b.bobot) / totBobot).toLocaleString('id-ID')}` : 'Menunggu nilai aset';
      const tr = buatEl('tr');
      tr.append(buatEl('td', '', b.nama), buatEl('td', '', `${persen.toFixed(1)}%`), buatEl('td', '', nom));
      tbSim.append(tr);
    });

    const ctx = document.getElementById('grafik-waris-simulasi');
    if (ctx && typeof Chart !== 'undefined') {
      if (grafikSimulasiWaris) grafikSimulasiWaris.destroy();
      grafikSimulasiWaris = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: bobotList.map(x => x.nama),
          datasets: [{ data: bobotList.map(x => Number(((x.bobot / totBobot) * 100).toFixed(1))), backgroundColor: ['#7c3aed', '#a78bfa', '#fbbf24', '#c084fc', '#f59e0b'] }]
        }
      });
    }
  }

  // Panel Persetujuan Kepala Keluarga & Riwayat (Admin & Kepala Keluarga)
  const panelP = document.getElementById('panel-persetujuan-waris');
  if (panelP) {
    panelP.hidden = !(adalahAdmin() || adalahKepala());
    const menunggu = cacheWarisan.permintaan.filter(p => p.status === 'Menunggu Kepala Keluarga').length;
    const badge = document.getElementById('badge-notif-waris');
    if (badge) { badge.hidden = menunggu === 0; badge.textContent = `${menunggu} Menunggu`; }

    const tbPerm = document.getElementById('tabel-permintaan-waris');
    if (tbPerm) {
      tbPerm.replaceChildren();
      cacheWarisan.permintaan.forEach(p => {
        const tr = buatEl('tr');
        tr.append(
          buatEl('td', '', formatWaktu(p.created_at)),
          buatEl('td', '', `${p.jenis_aksi}: ${p.alasan}`),
          buatEl('td', '', p.bukti_pendukung || '-'),
          buatEl('td', '', p.status)
        );
        const tdKep = buatEl('td');
        if (adalahKepala() && p.status === 'Menunggu Kepala Keluarga') {
          tdKep.append(
            tombolAksi('Setujui', 'ya', () => putuskanPermintaanWaris(p.id, 'Disetujui')),
            ' ',
            tombolAksi('Tolak', 'tolak', () => putuskanPermintaanWaris(p.id, 'Ditolak'))
          );
        } else {
          tdKep.textContent = p.catatan_keputusan || '-';
        }
        tr.append(tdKep);
        tbPerm.append(tr);
      });
    }

    const tbRiw = document.getElementById('tabel-riwayat-waris');
    if (tbRiw) {
      tbRiw.replaceChildren();
      cacheWarisan.riwayat.forEach(rw => {
        const tr = buatEl('tr');
        tr.append(buatEl('td', '', formatWaktu(rw.created_at)), buatEl('td', '', rw.aksi), buatEl('td', '', `${rw.aktor_nama} (${rw.aktor_role})`), buatEl('td', '', rw.detail || '-'));
        tbRiw.append(tr);
      });
    }
  }
}

function bukaFormWaris(aksi, data = {}) {
  const f = document.getElementById('form-pengajuan-waris');
  if (!f) return;
  f.hidden = false;
  document.getElementById('judul-form-waris').textContent = `Ajukan ${aksi} Ahli Waris`;
  document.getElementById('pw-aksi').value = aksi;
  document.getElementById('pw-id').value = data.id || '';
  document.getElementById('pw-nama').value = data.nama || '';
  document.getElementById('pw-hubungan').value = data.hubungan_keluarga || '';
  document.getElementById('pw-gender').value = data.jenis_kelamin || 'Laki-laki';
  document.getElementById('pw-dokumen').value = data.status_dokumen || 'Perlu Verifikasi';
  document.getElementById('pw-bukti').value = '';
  document.getElementById('pw-alasan').value = '';
}

document.getElementById('btn-ajukan-ahli-waris')?.addEventListener('click', () => bukaFormWaris('Tambah'));
document.getElementById('btn-batal-pw')?.addEventListener('click', () => { document.getElementById('form-pengajuan-waris').hidden = true; });

document.getElementById('form-pengajuan-waris')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const res = await fetch('./api/warisan.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': sesi.csrf },
    body: JSON.stringify({
      csrf: sesi.csrf,
      jenis_aksi: document.getElementById('pw-aksi').value,
      ahli_waris_id: document.getElementById('pw-id').value || null,
      alasan: document.getElementById('pw-alasan').value.trim(),
      bukti_pendukung: document.getElementById('pw-bukti').value.trim(),
      payload: {
        nama: document.getElementById('pw-nama').value.trim(),
        hubungan_keluarga: document.getElementById('pw-hubungan').value.trim(),
        jenis_kelamin: document.getElementById('pw-gender').value,
        status_dokumen: document.getElementById('pw-dokumen').value
      }
    })
  });
  const json = await res.json();
  toast(json.message || json.error, res.ok ? 'ok' : 'bad');
  if (res.ok) { document.getElementById('form-pengajuan-waris').hidden = true; muatDataWarisan(); }
});

async function ajukanNonaktifWaris(a) {
  const alasan = prompt(`Masukkan alasan penonaktifan administratif untuk "${a.nama}":`);
  if (!alasan || alasan.trim().length < 5) return toast('Alasan minimal 5 karakter.', 'bad');
  const res = await fetch('./api/warisan.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': sesi.csrf },
    body: JSON.stringify({ csrf: sesi.csrf, jenis_aksi: 'Nonaktifkan', ahli_waris_id: a.id, alasan: alasan.trim(), payload: { nama: a.nama } })
  });
  const json = await res.json();
  toast(json.message || json.error, res.ok ? 'ok' : 'bad');
  if (res.ok) muatDataWarisan();
}

async function putuskanPermintaanWaris(id, keputusan) {
  const catatan = prompt(`Catatan keputusan (${keputusan}) — opsional:`) || '';
  const res = await fetch('./api/warisan.php', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': sesi.csrf },
    body: JSON.stringify({ csrf: sesi.csrf, permintaan_id: id, keputusan, catatan })
  });
  const json = await res.json();
  toast(json.message || json.error, res.ok ? 'ok' : 'bad');
  if (res.ok) muatDataWarisan();
}

/* ===== POPUP DETAIL HUKUM WARIS ===== */
const DETAIL_HUKUM_WARIS = {
  'perdata-dasar': {
    badge: 'Hukum Perdata (BW)',
    judul: 'Dasar Hukum Waris Perdata Indonesia',
    sumber: 'Kitab Undang-Undang Hukum Perdata (KUHPerdata / Burgerlijk Wetboek, Staatsblad 1847 No. 23), Buku II Bab XII–XVIII Pasal 830–1130, khususnya Pasal 832–852a.',
    isi: 'Pasal 830 menegaskan bahwa pewarisan hanya terjadi karena kematian. Pasal 832 menetapkan bahwa yang berhak menjadi ahli waris adalah keluarga sedarah (sah maupun luar kawin yang diakui) dan suami atau istri yang hidup terlama.',
    kaitan: 'Menjadi rujukan utama pada tab KUHPerdata di PORTAL PASTIKAN untuk menentukan siapa saja ahli waris yang berhak masuk dalam daftar dan simulasi pembagian.'
  },
  'perdata-ketentuan': {
    badge: 'Hukum Perdata (BW)',
    judul: 'Ketentuan Golongan & Porsi Pembagian',
    sumber: 'KUHPerdata Pasal 852, Pasal 852a, Pasal 854, dan Pasal 858.',
    isi: 'KUHPerdata membagi ahli waris ke dalam 4 golongan berurutan. Golongan I (pasangan sah yang hidup terlama dan anak-anak beserta keturunannya) mendapat bagian yang sama besar (per kepala) dan menutup golongan di bawahnya.',
    kaitan: 'Simulasi KUHPerdata di PORTAL PASTIKAN menghitung porsi merata antar ahli waris Golongan I aktif, dengan catatan kondisi golongan tetap diverifikasi Notaris.'
  },
  'perdata-syarat': {
    badge: 'Hukum Perdata (BW)',
    judul: 'Syarat & Kondisi Ahli Waris (Onwaardig)',
    sumber: 'KUHPerdata Pasal 836, Pasal 838, dan Pasal 2 (bayi dalam kandungan).',
    isi: 'Ahli waris harus sudah ada/hidup saat pewaris meninggal dunia (termasuk anak dalam kandungan jika lahir hidup) serta tidak dinyatakan tidak patut mewaris (onwaardig), misalnya karena membunuh/mencoba membunuh pewaris atau memalsukan surat wasiat (Pasal 838).',
    kaitan: 'Status "Terverifikasi" dan "Nonaktif" pada tabel Ahli Waris serta persetujuan Kepala Keluarga membantu menjaga akurasi data, namun pencabutan hak waris tetap hanya sah menurut hukum.'
  },
  'perdata-faktor': {
    badge: 'Hukum Perdata (BW)',
    judul: 'Faktor Penentu Perhitungan Harta Waris',
    sumber: 'UU No. 1 Tahun 1974 tentang Perkawinan (Pasal 35–37) jo. KUHPerdata Pasal 119 & Pasal 913–929 (Legitieme Portie).',
    isi: 'Harta peninggalan harus dibedakan antara harta bawaan dan harta bersama (gono-gini). Selain itu, jika ada surat wasiat (testamen), pelaksanaannya tidak boleh melanggar bagian mutlak (legitieme portie) ahli waris garis lurus.',
    kaitan: 'Total Nilai Aset di ringkasan adalah estimasi kotor dari inventaris aset; Notaris tetap harus memisahkan harta gono-gini dan memeriksa ada tidaknya wasiat.'
  },
  'perdata-metode': {
    badge: 'Hukum Perdata (BW)',
    judul: 'Metode Perhitungan Waris Perdata',
    sumber: 'KUHPerdata Pasal 128–129 (pemisahan harta bersama) & Pasal 852–852a.',
    isi: 'Langkah pertama: pisahkan 50% harta bersama sebagai hak pasangan hidup (bukan warisan). Langkah kedua: 50% sisanya ditambah harta bawaan pewaris menjadi boedel waris, lalu dibagi sama rata kepada seluruh ahli waris Golongan I.',
    kaitan: 'Grafik dan tabel simulasi PASTIKAN memvisualisasikan pembagian estimasi agar keluarga mendapat gambaran awal yang transparan sebelum akta resmi dibuat.'
  },
  'perdata-catatan': {
    badge: 'Hukum Perdata (BW)',
    judul: 'Pengesahan & Akta Resmi Notaris',
    sumber: 'UU No. 2 Tahun 2014 tentang Jabatan Notaris & Peraturan Pemerintah No. 24 Tahun 1997 tentang Pendaftaran Tanah (Pasal 42).',
    isi: 'Untuk balik nama sertifikat tanah, pencairan rekening bank, atau pengalihan aset resmi, diperlukan Akta Keterangan Hak Waris (AKHW) dari Notaris atau Penetapan Pengadilan Negeri bagi golongan tertentu.',
    kaitan: 'Admin (Notaris) dapat memantau kelengkapan dokumen ahli waris di portal ini sebelum menerbitkan Akta Keterangan Hak Waris resmi.'
  },
  'islam-dasar': {
    badge: 'Hukum Waris Islam (KHI)',
    judul: 'Dasar Hukum Waris Islam (Faraid & KHI)',
    sumber: 'Instruksi Presiden No. 1 Tahun 1991 tentang Kompilasi Hukum Islam (KHI) Buku II Pasal 171–214 & Al-Qur’an Surah An-Nisa ayat 11, 12, dan 176.',
    isi: 'Hukum kewarisan Islam mengatur pemindahan hak pemilikan harta peninggalan (tirkah) pewaris, menentukan siapa yang berhak menjadi ahli waris, dan berapa bagian masing-masing secara pasti (faraid).',
    kaitan: 'Menjadi acuan pada tab Hukum Waris Islam di PORTAL PASTIKAN dalam mengelompokkan ahli waris dan porsi simulasinya.'
  },
  'islam-ketentuan': {
    badge: 'Hukum Waris Islam (KHI)',
    judul: 'Ketentuan Bagian Pasti (Ashabul Furud) & 2:1',
    sumber: 'KHI Pasal 176–182.',
    isi: 'Ahli waris utama memiliki porsi pasti: anak perempuan tunggal mendapat 1/2, dua anak perempuan atau lebih mendapat 2/3, sedangkan jika bersama anak laki-laki maka bagian anak laki-laki 2 berbanding 1 dengan anak perempuan (Pasal 176). Pasangan hidup mendapat 1/4 atau 1/8 (istri), 1/2 atau 1/4 (suami) tergantung keberadaan anak.',
    kaitan: 'Simulasi KHI di PASTIKAN membedakan jenis kelamin (Laki-laki/Perempuan) dan hubungan keluarga ahli waris untuk mendekati rasio faraid.'
  },
  'islam-syarat': {
    badge: 'Hukum Waris Islam (KHI)',
    judul: 'Syarat & Penghalang Kewarisan Islam',
    sumber: 'KHI Pasal 171 huruf c, Pasal 172, dan Pasal 173.',
    isi: 'Pewaris dan ahli waris harus beragama Islam dan memiliki hubungan darah atau perkawinan yang sah. Seseorang terhalang menjadi ahli waris (Pasal 173) apabila dipersalahkan telah membunuh, mencoba membunuh, atau memfitnah pewaris dengan hukuman 5 tahun atau lebih.',
    kaitan: 'Data hubungan keluarga, jenis kelamin, dan verifikasi dokumen di tabel Ahli Waris menjadi dasar pengecekan syarat awal oleh Notaris dan Kepala Keluarga.'
  },
  'islam-faktor': {
    badge: 'Hukum Waris Islam (KHI)',
    judul: 'Kewajiban Sebelum Harta Waris Dibagi',
    sumber: 'KHI Pasal 175 & Pasal 195 (batas maksimal wasiat 1/3).',
    isi: 'Sebelum harta dibagi kepada ahli waris, pewaris/ahli waris wajib menyelesaikan: (1) biaya pengurusan jenazah hingga pemakaman, (2) pelunasan seluruh utang pewaris, dan (3) pelaksanaan wasiat maksimal 1/3 dari harta bersih.',
    kaitan: 'Nilai estimasi aset pada portal masih bersifat bruto; pengurangan biaya jenazah, utang, dan wasiat dihitung secara terpisah saat musyawarah keluarga.'
  },
  'islam-metode': {
    badge: 'Hukum Waris Islam (KHI)',
    judul: 'Metode Perhitungan Faraid & Perdamaian (Shulhu)',
    sumber: 'KHI Pasal 175–183 (khususnya Pasal 183 tentang pembagian secara damai).',
    isi: 'Pertama, keluarkan harta bersama (gono-gini) 50% untuk pasangan jika ada, lunasi utang & wasiat. Kedua, hitung bagian faraid. Ketiga, berdasarkan Pasal 183 KHI, para ahli waris dapat bersepakat melakukan perdamaian setelah masing-masing menyadari bagiannya.',
    kaitan: 'Tab Hukum Islam di PASTIKAN membantu keluarga melihat estimasi porsi masing-masing secara transparan sebelum menyepakati pembagian.'
  },
  'islam-catatan': {
    badge: 'Hukum Waris Islam (KHI)',
    judul: 'Kewenangan Pengadilan Agama & Pengesahan',
    sumber: 'UU No. 3 Tahun 2006 jo. UU No. 50 Tahun 2009 tentang Perubahan atas UU Peradilan Agama (Pasal 49 huruf b).',
    isi: 'Pengadilan Agama bertugas dan berwenang memeriksa, memutus, dan menyelesaikan perkara di tingkat pertama antara orang-orang yang beragama Islam di bidang waris, termasuk penerbitan Penetapan Ahli Waris.',
    kaitan: 'Hasil simulasi di PASTIKAN hanya bersifat edukatif/perencanaan awal dan tidak menggantikan Penetapan Pengadilan Agama maupun akta otentik Notaris.'
  }
};

function bukaModalHukum(kode) {
  const data = DETAIL_HUKUM_WARIS[kode];
  const dlg = document.getElementById('dialog-hukum');
  if (!data || !dlg) return;
  document.getElementById('hukum-badge').textContent = data.badge;
  document.getElementById('hukum-judul').textContent = data.judul;
  document.getElementById('hukum-sumber').textContent = data.sumber;
  document.getElementById('hukum-isi').textContent = data.isi;
  document.getElementById('hukum-kaitan').textContent = data.kaitan;
  if (!dlg.open) dlg.showModal();
}

document.addEventListener('click', (e) => {
  const card = e.target.closest('.warisan-law-card[data-law]');
  if (card) {
    bukaModalHukum(card.getAttribute('data-law'));
    return;
  }
  const dlg = document.getElementById('dialog-hukum');
  if (dlg && dlg.open && (e.target.id === 'btn-tutup-hukum' || e.target === dlg)) {
    dlg.close();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    const card = e.target.closest?.('.warisan-law-card[data-law]');
    if (card) {
      e.preventDefault();
      bukaModalHukum(card.getAttribute('data-law'));
    }
  }
});

document.querySelectorAll('.law-item[data-law]').forEach(card => {
  card.addEventListener('click', () => {
    const info = DETAIL_HUKUM_WARIS[card.dataset.law];
    if (info) tampilPesan(info.judul, info.isi);
  });
});

/* ===== SINKRONISASI PENCAIRAN & DOKUMEN RESMI KE BACKEND (api/dokumen.php) ===== */
let cacheDokumenResmi = [];

async function muatDataDokumenServer() {
  if (!sesi?.peran || sesi.sumber !== 'server') return;
  try {
    const res = await fetch('./api/dokumen.php');
    const json = await res.json();
    if (!res.ok || json.status !== 'success') return;

    const pencairanServer = (json.data?.pencairan || []).map(p => ({
      id: Number(p.id),
      waktu: formatWaktu(p.created_at),
      pemohon: `${p.pemohon_nama} (${p.pemohon_role})`,
      jalur: p.jalur,
      aset: p.aset_tujuan,
      alasan: p.alasan,
      status: p.status,
      catatan: p.catatan_kepala || p.catatan_notaris || '',
      nomorSurat: p.nomor_surat || ''
    }));

    simpanAntreanPencairan(pencairanServer);
    cacheDokumenResmi = json.data?.dokumen_resmi || [];
    renderAntreanPencairan();
    if (typeof renderDashboardDokumen === 'function') renderDashboardDokumen();
  } catch {}
}

async function kirimPencairanKeServer(jalur, aset, alasan) {
  if (!sesi?.peran || sesi.sumber !== 'server') return false;
  const res = await fetch('./api/dokumen.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': sesi.csrf },
    body: JSON.stringify({ csrf: sesi.csrf, aksi: 'ajukan_pencairan', jalur, aset_tujuan: aset, alasan })
  });
  const json = await res.json();
  toast(json.message || json.error, res.ok ? 'ok' : 'bad');
  if (res.ok) await muatDataDokumenServer();
  return res.ok;
}

async function prosesAksiPencairanServer(id, aksi) {
  if (!sesi?.peran || sesi.sumber !== 'server') return false;
  const res = await fetch('./api/dokumen.php', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': sesi.csrf },
    body: JSON.stringify({ csrf: sesi.csrf, id, aksi })
  });
  const json = await res.json();
  toast(json.message || json.error, res.ok ? 'ok' : 'bad');
  if (res.ok) await muatDataDokumenServer();
  return res.ok;
}

// Intercept submit & aksi tombol pencairan supaya langsung tersimpan di MySQL jika login server
document.addEventListener('submit', async (e) => {
  if (sesi.sumber !== 'server') return;
  if (e.target.id === 'form-pencairan-ui') {
    e.preventDefault();
    e.stopImmediatePropagation();
    const asetTxt = $('#pencairan-aset')?.value.trim() || '';
    const rekTxt = $('#pencairan-rekening')?.value.trim() || '';
    const tujuanGabung = rekTxt ? `${asetTxt} (Rek: ${rekTxt})` : asetTxt;
    const ok = await kirimPencairanKeServer($('#pencairan-jalur').value, tujuanGabung, $('#pencairan-alasan').value.trim());
 if (ok) e.target.reset(); 
  } else if (e.target.id === 'form-kepala-doc') {
    e.preventDefault();
    e.stopImmediatePropagation();
    const ok = await kirimPencairanKeServer('Normal', $('#kep-aset-tujuan').value.trim(), $('#kep-alasan').value.trim());
    if (ok) e.target.reset();
  } else if (e.target.id === 'form-anggota-doc') {
    e.preventDefault();
    e.stopImmediatePropagation();
    const ok = await kirimPencairanKeServer($('#ang-jalur').value, $('#ang-aset-tujuan').value.trim(), $('#ang-alasan').value.trim());
    if (ok) e.target.reset();
  }
}, true);

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-pencairan-aksi]');
  if (!btn || sesi.sumber !== 'server') return;
  const aksi = btn.dataset.pencairanAksi;
  if (aksi === 'lihat-surat') return; // biarkan tampilPesan membuka pratinjau surat
  e.preventDefault();
  e.stopImmediatePropagation();
  prosesAksiPencairanServer(Number(btn.dataset.id), aksi);
}, true);

/* ===== DASHBOARD DOKUMEN RESMI LENGKAP (PER ROLE + FILTER + EMPTY STATE) ===== */
var docFilterStatus = 'semua';
var docSearchKeyword = '';

function statusKategoriDoc(st) {
  const s = String(st || '').toLowerCase();
  if (s.includes('cross-check') || s.includes('pemeriksaan')) return 'periksa';
  if (s.includes('menunggu persetujuan kepala')) return 'kepala';
  if (s.includes('siap') || s.includes('menunggu surat pengantar') || s === 'disetujui') return 'setuju';
  if (s.includes('terbit') || s === 'surat keluar' || s === 'surat masuk') return 'terbit';
  return 'lainnya';
}

function renderDashboardDokumen() {
  const elGuest = document.getElementById('dash-doc-guest');
  const elMain = document.getElementById('dash-doc-main');
  const subRole = document.getElementById('sub-dokumen-role');
  const btnCatat = document.getElementById('btn-tambah-arsip-doc');
  if (!elGuest || !elMain) return;

  const sudahLogin = Boolean(sesi.peran);
  elGuest.hidden = sudahLogin;
  elMain.hidden = !sudahLogin;
  if (btnCatat) btnCatat.hidden = !adalahAdmin();
  const docFilterTabs = document.querySelector('#page-dokumen-resmi [aria-label="Filter status dokumen"]');
  if (docFilterTabs) docFilterTabs.hidden = !(adalahAdmin() || adalahKepala());
  if (!sudahLogin) return;

  if (subRole) {
    subRole.textContent = adalahAdmin()
      ? 'Panel Admin (Notaris): Pemeriksaan dokumen, cross-check, & penerbitan Surat Pengantar.'
      : adalahKepala()
      ? 'Panel Kepala Keluarga: Persetujuan dokumen lolos Notaris & pemantauan arsip keluarga.'
      : 'Panel Anggota Keluarga: Status pengajuan Surat Pengantar & dokumen yang diizinkan.';
  }

  const antrean = typeof muatAntreanPencairan === 'function' ? muatAntreanPencairan() : [];
  const arsip = Array.isArray(cacheDokumenResmi) ? cacheDokumenResmi : [];

  // Gabungkan dokumen aktual dari antrean pencairan + arsip dokumen_resmi (tanpa duplikasi pencairan_id)
  const pencairanIdsSudahTerbit = new Set(arsip.filter(d => d.pencairan_id).map(d => Number(d.pencairan_id)));
  const itemDariAntrean = antrean.map(p => ({
    uid: `p-${p.id}`,
    pencairanId: p.id,
    nama: p.nomorSurat ? `${p.nomorSurat} — ${p.aset}` : `Pengajuan: ${p.aset}`,
    jenis: `Jalur ${p.jalur}`,
    pemohon: p.pemohon,
    tanggal: p.waktu,
    statusLabel: p.status === 'Menunggu Cross-Check Notaris' ? 'Menunggu Pemeriksaan'
      : p.status === 'Menunggu Surat Pengantar Notaris' ? 'Disetujui (Siap Surat Pengantar)'
      : p.status,
    rawStatus: p.status,
    kategori: statusKategoriDoc(p.status),
    detail: `Keperluan: ${p.alasan}`,
    riwayat: p.catatan || 'Diproses sesuai alur Notaris dan Kepala Keluarga.',
    bisaCetak: p.status === 'Surat Pengantar Terbit'
  }));

  const itemDariArsip = arsip
    .filter(d => !d.pencairan_id || !pencairanIdsSudahTerbit.has(Number(d.pencairan_id)) || d.arah === 'Surat Keluar')
    .map(d => ({
      uid: `a-${d.id}`,
      pencairanId: d.pencairan_id ? Number(d.pencairan_id) : null,
      nama: d.nomor_surat ? `${d.nomor_surat} — ${d.judul}` : d.judul,
      jenis: `${d.arah} (${d.jenis_dokumen})`,
      pemohon: d.dibuat_oleh,
      tanggal: formatWaktu(d.created_at),
      statusLabel: d.arah === 'Surat Keluar' ? 'Surat Pengantar Terbit' : 'Surat Masuk',
      rawStatus: d.arah,
      kategori: 'terbit',
      detail: d.ringkasan || d.judul,
      riwayat: `Tercatat oleh ${d.dibuat_oleh} • Hak akses: ${d.visibilitas}`,
      bisaCetak: d.arah === 'Surat Keluar'
    }));

  const semuaDokumen = [...itemDariAntrean, ...itemDariArsip];

  // Hitung ringkasan status
  if ($('#doc-stat-periksa')) $('#doc-stat-periksa').textContent = String(semuaDokumen.filter(x => x.kategori === 'periksa').length);
  if ($('#doc-stat-kepala')) $('#doc-stat-kepala').textContent = String(semuaDokumen.filter(x => x.kategori === 'kepala').length);
  if ($('#doc-stat-setuju')) $('#doc-stat-setuju').textContent = String(semuaDokumen.filter(x => x.kategori === 'setuju').length);
  if ($('#doc-stat-terbit')) $('#doc-stat-terbit').textContent = String(semuaDokumen.filter(x => x.kategori === 'terbit').length);

  // Filter pencarian & status
  const q = docSearchKeyword.toLowerCase();
  const tampil = semuaDokumen.filter(d => {
    const cocokStatus = docFilterStatus === 'semua' || d.kategori === docFilterStatus;
    const cocokCari = !q || d.nama.toLowerCase().includes(q) || d.pemohon.toLowerCase().includes(q) || d.statusLabel.toLowerCase().includes(q);
    return cocokStatus && cocokCari;
  });

  const tbody = document.getElementById('doc-tabel-body');
  const emptyBox = document.getElementById('doc-empty-state');
  if (!tbody || !emptyBox) return;

  tbody.replaceChildren();
  emptyBox.hidden = tampil.length > 0;
  if (tampil.length === 0) return;

  tampil.forEach(doc => {
    const tr = document.createElement('tr');
    const badgeCls = doc.kategori === 'terbit' || doc.kategori === 'setuju' ? 'ok'
      : doc.rawStatus.includes('Ditolak') ? 'bad' : 'warn';

    let aksiHtml = `<button type="button" class="btn-kecil" data-doc-detail="${doc.uid}">Detail</button>`;
    if (doc.bisaCetak) {
      aksiHtml += ` <button type="button" class="btn-kecil ya" data-doc-cetak="${doc.uid}">Cetak</button>`;
    }
    if (adalahAdmin() && doc.pencairanId) {
      if (doc.rawStatus === 'Menunggu Cross-Check Notaris') {
        aksiHtml += ` <button type="button" class="btn-kecil ya" data-pencairan-aksi="lolos" data-id="${doc.pencairanId}">Lolos Periksa</button> <button type="button" class="btn-kecil tidak" data-pencairan-aksi="tolak-notaris" data-id="${doc.pencairanId}">Tolak</button>`;
      } else if (doc.rawStatus === 'Menunggu Surat Pengantar Notaris') {
        aksiHtml += ` <button type="button" class="btn-kecil ya" data-pencairan-aksi="buat-surat" data-id="${doc.pencairanId}">Buat Surat Pengantar</button>`;
      }
    } else if (adalahKepala() && doc.pencairanId && doc.rawStatus === 'Menunggu Persetujuan Kepala Keluarga') {
      aksiHtml += ` <button type="button" class="btn-kecil ya" data-pencairan-aksi="setuju" data-id="${doc.pencairanId}">Setujui</button> <button type="button" class="btn-kecil tidak" data-pencairan-aksi="tolak-kepala" data-id="${doc.pencairanId}">Tolak</button>`;
    }

    tr.innerHTML = `
      <td><strong>${doc.nama}</strong><br><small style="color:var(--text-muted);">${doc.jenis}</small></td>
      <td>${doc.pemohon}</td>
      <td>${doc.tanggal}</td>
      <td><span class="chip-status ${badgeCls}">${doc.statusLabel}</span></td>
      <td><div class="aksi-baris">${aksiHtml}</div></td>
    `;
    tbody.appendChild(tr);
  });

  window.__cacheRenderDoc = semuaDokumen;
}

document.getElementById('doc-search-input')?.addEventListener('input', (e) => {
  docSearchKeyword = e.target.value.trim();
  renderDashboardDokumen();
});

document.querySelectorAll('[data-doc-filter]').forEach(btn => {
  btn.addEventListener('click', () => {
    docFilterStatus = btn.dataset.docFilter;
    document.querySelectorAll('[data-doc-filter]').forEach(b => {
      b.classList.toggle('active', b === btn);
      b.setAttribute('aria-pressed', String(b === btn));
    });
    renderDashboardDokumen();
  });
});

document.getElementById('btn-tambah-arsip-doc')?.addEventListener('click', () => {
  const p = document.getElementById('panel-tambah-arsip-doc');
  if (p) p.hidden = !p.hidden;
});
document.getElementById('btn-batal-arsip-doc')?.addEventListener('click', () => {
  const p = document.getElementById('panel-tambah-arsip-doc');
  if (p) p.hidden = true;
});

document.getElementById('form-arsip-doc')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!adalahAdmin() || sesi.sumber !== 'server') return;
  const res = await fetch('./api/dokumen.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': sesi.csrf },
    body: JSON.stringify({
      csrf: sesi.csrf,
      aksi: 'tambah_arsip',
      arah: $('#arsip-arah').value,
      jenis_dokumen: $('#arsip-jenis').value.trim(),
      nomor_surat: $('#arsip-nomor').value.trim(),
      visibilitas: $('#arsip-visibilitas').value,
      judul: $('#arsip-judul').value.trim(),
      ringkasan: $('#arsip-ringkasan').value.trim()
    })
  });
  const json = await res.json();
  toast(json.message || json.error, res.ok ? 'ok' : 'bad');
  if (res.ok) {
    e.target.reset();
    document.getElementById('panel-tambah-arsip-doc').hidden = true;
    await muatDataDokumenServer();
  }
});

document.addEventListener('click', (e) => {
  const btnDetail = e.target.closest('[data-doc-detail], [data-doc-cetak]');
  if (btnDetail) {
    const uid = btnDetail.dataset.docDetail || btnDetail.dataset.docCetak;
    const doc = (window.__cacheRenderDoc || []).find(x => x.uid === uid);
    const dlg = document.getElementById('dialog-detail-dokumen');
    if (doc && dlg) {
      $('#doc-modal-badge').textContent = doc.statusLabel;
      $('#doc-modal-judul').textContent = doc.nama;
      $('#doc-modal-info').textContent = `${doc.jenis} | Pemohon: ${doc.pemohon} | Tanggal: ${doc.tanggal} | ${doc.detail}`;
      $('#doc-modal-riwayat').textContent = doc.riwayat;
      $('#btn-cetak-doc-modal').hidden = !doc.bisaCetak;
      if (!dlg.open) dlg.showModal();
    }
    return;
  }
  const dlgDoc = document.getElementById('dialog-detail-dokumen');
  if (dlgDoc && dlgDoc.open) {
    if (e.target.id === 'btn-tutup-doc-modal' || e.target === dlgDoc) dlgDoc.close();
    if (e.target.id === 'btn-cetak-doc-modal') window.print();
  }
});

renderDashboardDokumen();

async function muatPendaftaranAnggota() {
  const card = document.querySelector('#card-pendaftaran-anggota');
  const tbody = document.querySelector('#tabel-pendaftaran-anggota');
  if (!card || !tbody) return;

  if (!(adalahAdmin() || adalahKepala())) {
    card.hidden = true;
    return;
  }
  card.hidden = false;

  try {
    const res = await fetch('api/register.php');
    const json = await res.json();
    const rows = Array.isArray(json?.data) ? json.data : [];
    tbody.replaceChildren();

    if (rows.length === 0) {
      const tr = buatEl('tr');
      const td = buatEl('td', 'kosong', 'Belum ada pendaftaran akun anggota baru.');
      td.colSpan = 5;
      tr.append(td);
      tbody.append(tr);
      return;
    }

    rows.forEach(item => {
      const tr = buatEl('tr');
      const tgl = item.created_at ? new Date(item.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

      const tdAksi = buatEl('td');
      const kirimAksi = async (aksi, masukAhliWaris = false) => {
        const r = await fetch('api/register.php', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: item.id, aksi, masuk_ahli_waris: masukAhliWaris, csrf: sesi.csrf })
        });
        const d = await r.json();
        if (!r.ok || d.status !== 'success') {
          toast(d.error || 'Gagal memproses pendaftaran.', 'bad');
          return;
        }
        toast(d.message, 'ok');
        muatPendaftaranAnggota();
        muatDataWarisan();
      };

      if (adalahKepala() && item.status === 'Menunggu Kepala Keluarga') {
        tdAksi.append(
          tombolAksi('Setujui + Ahli Waris', 'ok', () => kirimAksi('izin-kepala', true)),
          ' ',
          tombolAksi('Anggota Biasa', 'netral', () => kirimAksi('izin-kepala', false)),
          ' ',
          tombolAksi('Tolak', 'bad', () => kirimAksi('tolak-kepala'))
        );
      } else if (adalahAdmin() && item.status === 'Menunggu Notaris') {
        tdAksi.append(
          tombolAksi('Verifikasi Akun', 'ok', () => kirimAksi('verifikasi-notaris')),
          ' ',
          tombolAksi('Tolak', 'bad', () => kirimAksi('tolak-notaris'))
        );
      } else {
        tdAksi.textContent = item.status === 'Disetujui' ? 'Akun Aktif' : item.status === 'Ditolak' ? 'Ditolak' : 'Menunggu tahap sebelumnya';
      }

      const infoStatus = item.catatan ? `${item.status} (${item.catatan})` : item.status;
      tr.append(
        buatEl('td', '', tgl),
        buatEl('td', '', item.nama),
        buatEl('td', '', `${item.email} (${item.jenis_kelamin})`),
        buatEl('td', '', infoStatus),
        tdAksi
      );
      tbody.append(tr);
    });
  } catch (err) {
    tbody.replaceChildren();
    const tr = buatEl('tr');
    const td = buatEl('td', 'kosong', 'Gagal memuat antrean pendaftaran.');
    td.colSpan = 5;
    tr.append(td);
    tbody.append(tr);
  }
}

document.getElementById('btn-dokumen-terbit')?.addEventListener('click', () => {
  const dlg = document.getElementById('dialog-pilih-dokumen');
  const list = document.getElementById('list-pilih-dokumen');
  if (!dlg || !list) return;

  const antrean = typeof muatAntreanPencairan === 'function' ? muatAntreanPencairan() : [];
  const arsip = Array.isArray(cacheDokumenResmi) ? cacheDokumenResmi : [];
  const siap = [
    ...antrean.filter(p => /disetujui|terbit|siap/i.test(p.status || '')).map(p => ({
      judul: p.nomorSurat ? `Surat Pengantar (${p.nomorSurat})` : `Pengajuan: ${p.aset}`,
      pemohon: p.pemohon || '-',
      status: p.status,
      isi: `DOKUMEN RESMI PORTAL PASTIKAN\nJudul: ${p.aset}\nPemohon: ${p.pemohon || '-'}\nStatus: ${p.status}\nNomor Surat: ${p.nomorSurat || '-'}\nKeterangan: ${p.alasan || '-'}`
    })),
    ...arsip.map(d => ({
      judul: d.jenis_dokumen + (d.nomor_surat ? ` (${d.nomor_surat})` : ''),
      pemohon: d.dibuat_oleh_nama || 'Notaris',
      status: d.arah || 'Arsip',
      isi: `ARSIP SURAT PORTAL PASTIKAN\nJenis: ${d.jenis_dokumen}\nNomor: ${d.nomor_surat || '-'}\nArah: ${d.arah || '-'}\nRingkasan: ${d.ringkasan || '-'}`
    }))
  ];

  list.replaceChildren();
  if (siap.length === 0) {
    const p = document.createElement('p');
    p.className = 'stat-desc';
    p.textContent = 'Belum ada dokumen yang siap terbit saat ini.';
    list.append(p);
  } else {
    siap.forEach((doc, idx) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--border);border-radius:10px;';
      const info = document.createElement('div');
      info.innerHTML = `<strong>${doc.judul}</strong><br><small style="color:var(--text-muted)">${doc.pemohon} • ${doc.status}</small>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-kecil ya';
      btn.textContent = 'Unduh';
      btn.addEventListener('click', () => {
        const blob = new Blob([doc.isi], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `dokumen-pastikan-${idx + 1}.txt`;
        a.click();
        URL.revokeObjectURL(a.href);
      });
      row.append(info, btn);
      list.append(row);
    });
  }
  dlg.showModal();
});

document.getElementById('btn-tutup-pilih-doc')?.addEventListener('click', () => {
  document.getElementById('dialog-pilih-dokumen')?.close();
});






