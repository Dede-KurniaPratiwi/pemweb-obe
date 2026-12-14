import { ringkasInventaris } from './utils.js';

const inventaris = [
  { id: 1, nama: 'Sertifikat Tanah', kategori: 'Legal', jumlah: 2, kondisi: 'Baik', lokasi: 'Brankas Utama Notaris' },
  { id: 2, nama: 'Arsip Surat Berharga Keluarga', kategori: 'Dokumen', jumlah: 15, kondisi: 'Baik', lokasi: 'Ruang Arsip Khusus' },
  { id: 3, nama: 'Perhiasan Emas Warisan', kategori: 'Berharga', jumlah: 5, kondisi: 'Perlu Cek', lokasi: 'Kotak Deposit Bank' },
  { id: 4, nama: 'Properti Ruko Komersial', kategori: 'Properti', jumlah: 1, kondisi: 'Baik', lokasi: 'Kantor Pengelola' },
  { id: 5, nama: 'Saham Perusahaan Keluarga', kategori: 'Saham', jumlah: 1000, kondisi: 'Baik', lokasi: 'Portofolio Digital' },
  { id: 6, nama: 'Barang Peninggalan Keluarga', kategori: 'Pusaka', jumlah: 8, kondisi: 'Perlu Cek', lokasi: 'Ruang Khusus Pusaka' }
];

const penggunaAktif = {
  nama: "",
  peran: "",
  csrf: ""
};

function getAsetAman(user, targetLokasi) {
  const hasilFilter = inventaris.filter(item => item.lokasi === targetLokasi);
  return hasilFilter.map(item => {
    if (user.peran.toLowerCase() !== "admin") {
      return {
        ...item,
        lokasi: "[DISEMBUNYIKAN - HAK AKSES TERBATAS]"
      };
    }
    return item;
  });
}

function cariAsetBerdasarkanId(idCari) {
  const hasilCari = inventaris.find(item => item.id === idCari);
  return hasilCari ? hasilCari : "Aset dengan ID tersebut tidak ditemukan.";
}

function buatRingkasanAset(dataInventaris) {
  return dataInventaris.map(item => {
    const { nama, kategori, jumlah, kondisi } = item;
    return `Aset "${nama}" masuk dalam kategori [${kategori}], total ${jumlah} unit, dengan kondisi saat ini: ${kondisi}.`;
  });
}

// --- BAGIAN UJI COBA KE CONSOLE ---
console.log(`=== PENCARIAN ASET BERDASARKAN LOKASI (Akses: ${penggunaAktif.peran}) ===`);
console.table(getAsetAman(penggunaAktif, 'Brankas Utama Notaris'));

console.log('=== PENCARIAN ASET BERDASARKAN ID ===');
console.log(cariAsetBerdasarkanId(3));

console.log('=== RINGKASAN STRING SETIAP ASET (SOAL 3) ===');
const hasilRingkasan = buatRingkasanAset(inventaris);
hasilRingkasan.forEach(ringkasan => console.log(ringkasan));

console.log('=== RINGKASAN INVENTARIS DARI UTILS ===');
console.log(ringkasInventaris(inventaris));


// --- SEMUA INTERAKSI DOM & EVENT LISTENER (MODUL 5 & MODUL 6) ---
document.addEventListener('DOMContentLoaded', () => {
    
    // --- PENGAMAN UTAMA: Mencegah link kosong (href="#") menarik halaman ke atas ---
    const emptyLinks = document.querySelectorAll('a[href="#"]');
    emptyLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
        });
    });

    // 1. Pemulihan Tema dari localStorage
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);

    const themeButton = document.querySelector('#theme-button');
    if (themeButton) {
      themeButton.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', nextTheme);
        localStorage.setItem('theme', nextTheme);
      });
    }

    // --- MODAL KUSTOM DI TENGAH LAYAR UNTUK PEMBERITAHUAN HAPUS ---
    function showCustomConfirm(message, onConfirm) {
        const overlay = document.createElement('div');
        overlay.style.position = 'fixed';
        overlay.style.top = '0';
        overlay.style.left = '0';
        overlay.style.width = '100%';
        overlay.style.height = '100%';
        overlay.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
        overlay.style.display = 'flex';
        overlay.style.justifyContent = 'center';
        overlay.style.alignItems = 'center';
        overlay.style.zIndex = '9999';

        const modal = document.createElement('div');
        modal.style.backgroundColor = '#ffffff';
        modal.style.padding = '24px';
        modal.style.borderRadius = '8px';
        modal.style.maxWidth = '400px';
        modal.style.width = '90%';
        modal.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
        modal.style.textAlign = 'center';

        const text = document.createElement('p');
        text.textContent = message;
        text.style.marginBottom = '20px';
        text.style.color = '#333333';
        text.style.fontSize = '1rem';

        const btnContainer = document.createElement('div');
        btnContainer.style.display = 'flex';
        btnContainer.style.justifyContent = 'center';
        btnContainer.style.gap = '12px';

        const btnYes = document.createElement('button');
        btnYes.textContent = 'Ya, Hapus';
        btnYes.style.backgroundColor = '#dc2626';
        btnYes.style.color = '#fff';
        btnYes.style.border = 'none';
        btnYes.style.padding = '8px 16px';
        btnYes.style.borderRadius = '4px';
        btnYes.style.cursor = 'pointer';

        const btnNo = document.createElement('button');
        btnNo.textContent = 'Batal';
        btnNo.style.backgroundColor = '#e5e7eb';
        btnNo.style.color = '#374151';
        btnNo.style.border = 'none';
        btnNo.style.padding = '8px 16px';
        btnNo.style.borderRadius = '4px';
        btnNo.style.cursor = 'pointer';

        btnYes.addEventListener('click', () => {
            document.body.removeChild(overlay);
            onConfirm();
        });

        btnNo.addEventListener('click', () => {
            document.body.removeChild(overlay);
        });

        btnContainer.append(btnYes, btnNo);
        modal.append(text, btnContainer);
        overlay.append(modal);
        document.body.append(overlay);
    }

    // 2. Fungsi Render Item secara Aman (Cegah XSS) & Tombol Hapus Khusus Admin/Notaris
    const daftar = document.querySelector('#daftar-alat');

    function renderItems(items) {
      if (!daftar) return;
      daftar.replaceChildren(); 
      
      if (items.length === 0) {
        const p = document.createElement('p');
        p.textContent = "Aset tidak ditemukan.";
        daftar.append(p);
        return;
      }

      for (const item of items) {
        const article = document.createElement('article');
        article.className = 'inventaris-card';

        const title = document.createElement('h3');
        title.textContent = item.nama;

        const info = document.createElement('p');
        const nilaiRp = Number(item.nilai_estimasi || 0);
        const teksNilai = nilaiRp > 0 ? `Rp ${nilaiRp.toLocaleString('id-ID')}` : 'Belum dinilai';
        const teksUsd = (nilaiRp > 0 && window.__kursUsdLive > 0)
          ? ` (≈ $ ${Math.round(nilaiRp / window.__kursUsdLive).toLocaleString('en-US')} USD)`
          : '';
        info.textContent = `${item.kategori} | ${item.jumlah} unit - Nilai: ${teksNilai}${teksUsd}`;

        const btnDetail = document.createElement('button');
        btnDetail.textContent = 'Detail';
        btnDetail.dataset.id = item.id;
        btnDetail.className = 'btn-detail';

        const detailContainer = document.createElement('div');
        detailContainer.className = 'detail-container';
        detailContainer.style.display = 'none';
        const garis = document.createElement('hr');
        garis.style.cssText = 'border:0; border-top:1px dashed var(--border); margin: 8px 0;';

        const judulDetail = document.createElement('strong');
        judulDetail.textContent = 'Info Lengkap:';

        const detailTeks = document.createElement('p');
        detailTeks.style.cssText = 'margin: 0; font-size: 0.78rem; color: var(--text-main);';

        detailTeks.append(
          judulDetail, document.createElement('br'),
          `Lokasi Detail: ${item.lokasi ?? '-'}`, document.createElement('br'),
          `Kondisi Fisik: ${item.kondisi ?? '-'}`, document.createElement('br'),
          `Jumlah Unit: ${item.jumlah}`, document.createElement('br'),
          `Estimasi Nilai Pasar: ${teksNilai}${teksUsd}`
        );
        detailContainer.append(garis, detailTeks);

        const bolehUbah = ['admin', 'notaris'].includes(penggunaAktif.peran);

        // Tombol edit hanya untuk admin/notaris; API tetap memvalidasi sesi & role.
        if (bolehUbah) {
            const btnEdit = document.createElement('button');
            btnEdit.textContent = 'Edit Aset';
            btnEdit.className = 'btn-edit';
            btnEdit.style.backgroundColor = '#2563eb';
            btnEdit.style.color = '#fff';
            btnEdit.style.border = 'none';
            btnEdit.style.padding = '6px 12px';
            btnEdit.style.borderRadius = '4px';
            btnEdit.style.cursor = 'pointer';
            btnEdit.addEventListener('click', () => mulaiEdit(item));
            detailContainer.append(document.createElement('br'), btnEdit);
        }

        // Tombol hapus hanya ditampilkan untuk admin/notaris; API tetap memvalidasi akses.
        if (bolehUbah) {
            const btnHapus = document.createElement('button');
            btnHapus.textContent = 'Hapus Aset';
            btnHapus.className = 'btn-hapus';
            btnHapus.style.marginLeft = '8px';
            btnHapus.style.backgroundColor = '#dc2626';
            btnHapus.style.color = '#fff';
            btnHapus.style.border = 'none';
            btnHapus.style.padding = '6px 12px';
            btnHapus.style.borderRadius = '4px';
            btnHapus.style.cursor = 'pointer';

            btnHapus.addEventListener('click', () => {
                showCustomConfirm(`Yakin ingin menghapus aset "${item.nama}" dari database?`, async () => {
                    try {
                        const response = await fetch(`./api/alat.php?id=${item.id}`, {
                            method: 'DELETE',
                            headers: {
                                'Content-Type': 'application/json',
                                'X-CSRF-Token': penggunaAktif.csrf
                            },
                            body: JSON.stringify({ csrf: penggunaAktif.csrf })
                        });
                        const result = await response.json();
                        if (response.ok && result.status === 'success') {
                            alert('Aset berhasil dihapus!');
                            muatAsetDariDatabase(); // Refresh data setelah dihapus
                            if (typeof window.muatDataWarisan === 'function') window.muatDataWarisan();
                        } else {
                            alert('Gagal menghapus: ' + (result.error || 'Terjadi kesalahan'));
                        }
                    } catch (err) {
                        console.error('Delete Error:', err);
                        alert('Terjadi kesalahan jaringan saat menghapus data.');
                    }
                });
            });

            detailContainer.append(btnHapus);
        }

        article.append(title, info, btnDetail, detailContainer);
        daftar.append(article);
      }
    }

    // --- TAMBAHAN KONEKSI DATABASE PHP (Menarik data dari database) ---
    async function muatAsetDariDatabase() {
        try {
            const response = await fetch('./api/alat.php');
            const result = await response.json();
            if (result.status === 'success' && result.data.length > 0) {
                renderItems(result.data);
            } else {
                renderItems(inventaris); // Fallback ke array lokal jika kosong
            }
        } catch (error) {
            console.error('Gagal memuat dari database, menggunakan data lokal:', error);
            renderItems(inventaris);
        }
    }

    async function muatProfilPengguna() {
        const roleBadge = document.querySelector('.role-badge');

        try {
            const response = await fetch('./api/me.php');
            const result = await response.json();

            if (response.status === 401 || result.status === 'guest') {
                if (roleBadge) roleBadge.textContent = 'Peran: Belum login';
                return false;
            }

            if (!response.ok || result.status !== 'success' || !result.data) {
                throw new Error(result.error || 'Gagal memuat profil pengguna.');
            }

            const role = String(result.data.role ?? '').trim();
            if (!role) {
                throw new Error('Role pengguna kosong di database.');
            }

            penggunaAktif.nama = result.data.nama;
            penggunaAktif.peran = role.toLowerCase();
            penggunaAktif.csrf = String(result.csrf ?? '');
            const csrfInput = document.querySelector('#csrf-token');
            if (csrfInput) {
                csrfInput.defaultValue = penggunaAktif.csrf;
                csrfInput.value = penggunaAktif.csrf;
            }
            if (roleBadge) roleBadge.textContent = `Peran: ${role}`;
            return true;
        } catch (error) {
            console.error('Gagal memuat profil pengguna:', error);
            if (roleBadge) roleBadge.textContent = 'Peran: Gagal dimuat';
            return false;
        }
    }

    muatProfilPengguna().then((sudahLogin) => {
        if (sudahLogin) {
            muatAsetDariDatabase();
            if (typeof window.muatDataWarisan === 'function') window.muatDataWarisan();
        } else {
            renderItems(inventaris);
        }
    });

    muatProfilPengguna().then((sudahLogin) => {
        if (sudahLogin) {
            muatAsetDariDatabase();
            if (typeof window.muatDataWarisan === 'function') window.muatDataWarisan();
        } else {
            renderItems(inventaris);
        }
    });

    muatProfilPengguna().then((sudahLogin) => {
    if (sudahLogin) {
        muatAsetDariDatabase();
        if (typeof window.muatDataWarisan === 'function') window.muatDataWarisan();
    } else {
        renderItems(inventaris);
    }
});

    // 3. Interaksi Filter berdasarkan Tombol
    const tombolFilter = document.querySelectorAll('[data-filter]');
    tombolFilter.forEach(button => {
      button.addEventListener('click', async () => {
        const filter = button.dataset.filter;
        try {
            const response = await fetch('./api/alat.php');
            const result = await response.json();
            if (result.status === 'success') {
                const hasil = filter === 'Semua'
                  ? result.data
                  : result.data.filter(item => item.kondisi === filter || item.kategori === filter);
                renderItems(hasil);
            }
        } catch (e) {
            const hasil = filter === 'Semua'
              ? inventaris
              : inventaris.filter(item => item.kondisi === filter || item.kategori === filter);
            renderItems(hasil);
        }
      });
    });

    // 4. Interaksi Pencarian Berdasarkan Nama/Kategori
    const inputPencarian = document.querySelector('#input-pencarian');
    if (inputPencarian) {
      inputPencarian.addEventListener('input', async (e) => {
        const keyword = e.target.value.toLowerCase();
        try {
            const response = await fetch('./api/alat.php');
            const result = await response.json();
            const sourceData = (result.status === 'success') ? result.data : inventaris;
            const hasilCari = sourceData.filter(item => 
              item.nama.toLowerCase().includes(keyword) || 
              item.kategori.toLowerCase().includes(keyword)
            );
            renderItems(hasilCari);
        } catch (err) {
            const hasilCari = inventaris.filter(item => 
              item.nama.toLowerCase().includes(keyword) || 
              item.kategori.toLowerCase().includes(keyword)
            );
            renderItems(hasilCari);
        }
      });
    }

    // 5. Interaksi Event Delegation untuk Tombol Detail
    if (daftar) {
      daftar.addEventListener('click', (e) => {
        if (e.target.classList.contains('btn-detail')) {
          const card = e.target.closest('.inventaris-card');
          const detailContainer = card.querySelector('.detail-container');
          
          if (detailContainer.style.display === 'none') {
            detailContainer.style.display = 'block';
            e.target.textContent = 'Tutup';
          } else {
            detailContainer.style.display = 'none';
            e.target.textContent = 'Detail';
          }
        }
      });
    }

    // 6. MODUL 6: VALIDASI FORM PENDATAAN ASET & LATIHAN
    const formAlat = document.querySelector('#form-alat');
    const formStatus = document.querySelector('#form-status');

    // --- MODE EDIT: form yang sama dipakai untuk tambah (POST) dan ubah (PUT) ---
    let editState = null; // { id, kategori } saat mengedit; null saat menambah
    const btnSimpan = formAlat ? formAlat.querySelector('button[type="submit"]') : null;
    let btnBatalEdit = null;

    function keluarModeEdit() {
        editState = null;
        if (btnSimpan) btnSimpan.textContent = 'Simpan Data Aset';
        if (btnBatalEdit) { btnBatalEdit.remove(); btnBatalEdit = null; }
        // buang opsi kategori sementara yang ditambahkan saat edit
        if (formAlat) formAlat.querySelectorAll('#kategori option[data-sementara]').forEach(o => o.remove());
    }

    function mulaiEdit(item) {
        if (!formAlat) return;
        keluarModeEdit();
        editState = { id: item.id, kategori: item.kategori };

        // buka panel form (panel ini disembunyikan oleh tampilan.js)
        const panel = document.querySelector('#panel-tambah');
        if (panel) panel.hidden = false;
        document.querySelector('#btn-tambah')?.setAttribute('aria-expanded', 'true');

        // isi form dengan data aset yang dipilih
        formAlat.elements['nama'].value = item.nama;
        const selKategori = formAlat.elements['kategori'];
        if (![...selKategori.options].some(o => o.value === item.kategori)) {
            const opt = document.createElement('option'); // kategori lama yang tidak ada di dropdown
            opt.value = item.kategori;
            opt.textContent = item.kategori;
            opt.dataset.sementara = '1';
            selKategori.append(opt);
        }
        selKategori.value = item.kategori;
        formAlat.elements['jumlah'].value = item.jumlah;
        formAlat.elements['kondisi'].value = item.kondisi ?? '';
        formAlat.elements['tanggal'].value = '';
        if (formAlat.elements['nilai_estimasi']) {
        formAlat.elements['nilai_estimasi'].value = item.nilai_estimasi ?? 0;
    }

        document.querySelectorAll('.error').forEach(el => el.textContent = '');
        formAlat.querySelectorAll('[aria-invalid="true"]').forEach(el => el.removeAttribute('aria-invalid'));

        if (btnSimpan) {
            btnSimpan.textContent = 'Simpan Perubahan';
            btnBatalEdit = document.createElement('button');
            btnBatalEdit.type = 'button';
            btnBatalEdit.className = 'btn-ghost';
            btnBatalEdit.textContent = 'Batal Edit';
            btnBatalEdit.style.marginLeft = '8px';
            btnBatalEdit.addEventListener('click', () => {
                keluarModeEdit();
                formAlat.reset();
                if (formStatus) formStatus.textContent = '';
            });
            btnSimpan.after(btnBatalEdit);
        }

        if (formStatus) {
            formStatus.textContent = `Mengedit aset ID ${item.id}. Ubah data lalu klik Simpan Perubahan.`;
            formStatus.style.color = '#2563eb';
        }
        formAlat.scrollIntoView({ behavior: 'smooth', block: 'start' });
        formAlat.elements['nama'].focus();
    }

    function validateForm(data) {
        const errors = {};
        
        const nama = String(data.get('nama') ?? '').trim();
        if (!nama) {
            errors.nama = 'Nama alat / aset wajib diisi.';
        } else if (nama.length < 3) {
            errors.nama = 'Format tidak valid: Nama alat minimal harus 3 karakter.';
        }

        const kategori = String(data.get('kategori') ?? '');
        const kategoriValid = ['Legal', 'Dokumen', 'Berharga', 'Properti', 'Saham', 'Pusaka', 'Tanah & Properti', 'Barang Pusaka', 'Saham & Surat Berharga'];
        if (!kategori) {
            errors.kategori = 'Kategori wajib dipilih.';
        } else if (!kategoriValid.includes(kategori) && !(editState && kategori === editState.kategori)) {
            errors.kategori = 'Format/Pilihan kategori tidak valid.';
        }

        const jumlahVal = data.get('jumlah');
        const jumlah = Number(jumlahVal);
        if (jumlahVal === '' || jumlahVal === null) {
            errors.jumlah = 'Jumlah wajib diisi.';
        } else if (!Number.isInteger(jumlah) || jumlah < 0) {
            errors.jumlah = 'Format tidak valid: Jumlah harus bilangan bulat 0 atau lebih.';
        }

        const kondisi = String(data.get('kondisi') ?? '');
        const kondisiValid = ['Baik', 'Perlu Cek', 'Rusak'];
        if (!kondisi) {
            if (!editState) errors.kondisi = 'Kondisi wajib dipilih.'; // kondisi belum disimpan di database
        } else if (!kondisiValid.includes(kondisi)) {
            errors.kondisi = 'Kondisi yang dipilih tidak valid.';
        }

        const tanggalStr = data.get('tanggal');
        if (tanggalStr) {
            const inputDate = new Date(tanggalStr);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            
            if (inputDate > today) {
                errors.tanggal = 'Format tidak valid: Tanggal perolehan tidak boleh melebihi hari ini.';
            }
        }

        return errors;
    }

    if (formAlat) {
        formAlat.addEventListener('submit', async event => {
            event.preventDefault();
            
            const data = new FormData(formAlat);
            const errors = validateForm(data);

            document.querySelectorAll('.error').forEach(el => el.textContent = '');
            formAlat.querySelectorAll('[aria-invalid="true"]').forEach(el => el.removeAttribute('aria-invalid'));

            if (Object.keys(errors).length > 0) {
                for (const [field, message] of Object.entries(errors)) {
                    const errorElement = document.querySelector(`#error-${field}`);
                    if (errorElement) {
                        errorElement.textContent = message;
                    }
                    formAlat.elements[field]?.setAttribute('aria-invalid', 'true');
                }

                const firstField = Object.keys(errors)[0];
                formAlat.elements[firstField]?.focus();
                
                if (formStatus) {
                    formStatus.textContent = 'Periksa kembali data yang belum valid.';
                    formStatus.style.color = '#dc2626';
                }
                return;
            }

            // --- PENGIRIMAN DATA KE DATABASE (POST untuk tambah, PUT untuk edit) ---
            const dataObj = Object.fromEntries(data.entries());
            dataObj.csrf = dataObj.csrf || penggunaAktif.csrf;
            const sedangEdit = editState !== null;
            const url = sedangEdit ? `./api/alat.php?id=${editState.id}` : './api/alat.php';
            try {
                const response = await fetch(url, {
                    method: sedangEdit ? 'PUT' : 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-Token': dataObj.csrf
                    },
                    body: JSON.stringify(dataObj)
                });
                const result = await response.json();

                if (!response.ok) throw new Error(result.error || 'Gagal menyimpan.');

                if (formStatus) {
                    formStatus.textContent = sedangEdit
                        ? 'Perubahan berhasil disimpan ke database!'
                        : 'Data berhasil disimpan ke database!';
                    formStatus.style.color = '#16a34a';
                }
                if (sedangEdit) keluarModeEdit();
                formAlat.reset();
                muatAsetDariDatabase(); // Refresh daftar aset dari database
                if (typeof window.muatDataWarisan === 'function') window.muatDataWarisan();
            } catch (err) {
                if (formStatus) {
                    formStatus.textContent = `Gagal menyimpan: ${err.message}`;
                    formStatus.style.color = '#dc2626';
                }
            }
        });
    }

    // --- 7. MODUL 7: FETCH API, JSON, & ASYNC/AWAIT ---
    const btnLoadApi = document.querySelector('#btn-load-api');
    const btnRetry = document.querySelector('#btn-retry');
    const apiMessage = document.querySelector('#api-message');
    const apiOutput = document.querySelector('#api-output');

    const USE_LOCAL_DATA = true; 
    const apiEndpoint = USE_LOCAL_DATA 
        ? './data/users.json' 
        : 'https://jsonplaceholder.typicode.com/users';

    async function loadUsers() {
        if (!apiMessage || !apiOutput) return;

        apiMessage.textContent = 'Memuat data dari server...';
        apiMessage.style.color = '#2563eb';
        apiOutput.replaceChildren();
        if (btnRetry) btnRetry.style.display = 'none';

        try {
            const response = await fetch(apiEndpoint);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status} Gagal mengambil data.`);
            }

            const users = await response.json();
            users.slice(0, 5).forEach(user => {
                const li = document.createElement('li');
                li.textContent = `${user.name} (${user.email}) - Kota: ${user.address?.city || 'N/A'}`;
                apiOutput.append(li);
            });

            apiMessage.textContent = `Berhasil memuat ${users.length} data lokal.`;
            apiMessage.style.color = '#16a34a';

        } catch (error) {
            console.error('Fetch Error:', error);
            apiMessage.textContent = 'Data belum dapat dimuat. Periksa koneksi internet Anda.';
            apiMessage.style.color = '#dc2626';
            if (btnRetry) btnRetry.style.display = 'inline-block';
        }
    }

    if (btnLoadApi) {
        btnLoadApi.addEventListener('click', loadUsers);
    }
    if (btnRetry) {
        btnRetry.addEventListener('click', loadUsers);
    }

    // --- INISIALISASI GRAFIK KURVA TREN VALUASI ASET (CHART.JS) ---
    const ctx = document.getElementById('valuasiChart');
    if (ctx && typeof Chart !== 'undefined') {
        new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['2021', '2022', '2023', '2024', '2025 (Sekarang)', '2026 (Proyeksi)', '2027 (Proyeksi)'],
                datasets: [{
                    label: 'Total Valuasi (Miliar Rupiah)',
                    data: [9.5, 10.2, 11.0, 11.8, 12.5, 13.4, 14.2],
                    borderColor: '#f59e0b',
                    backgroundColor: 'rgba(245, 158, 11, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false
                    }
                }
            }
        });
    }

    // --- TAMBAHAN INTERAKSI UI BARU (Menu Dropdown Beranda & Tombol About) ---
    const menuBerandaWrapper = document.querySelector('.menu-beranda-wrapper');
    if (menuBerandaWrapper) {
        menuBerandaWrapper.addEventListener('mouseenter', () => {
            menuBerandaWrapper.classList.add('aktif-dropdown');
        });
        menuBerandaWrapper.addEventListener('mouseleave', () => {
            menuBerandaWrapper.classList.remove('aktif-dropdown');
        });
    }
});