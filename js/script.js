// Menyiapkan elemen penampung dari HTML
const output = document.querySelector('#api-output');
const message = document.querySelector('#api-message');

// Konfigurasi endpoint (bisa ubah ke true jika ingin pakai data lokal users.json)
const USE_LOCAL_DATA = false;
const endpoint = USE_LOCAL_DATA 
    ? './data/users.json' 
    : 'https://jsonplaceholder.typicode.com/users';

async function loadUsers() {
    // 1. Loading State: Menampilkan pesan saat data sedang dimuat
    message.textContent = 'Memuat data...';
    
    try {
        // 2. Melakukan request GET ke endpoint
        const response = await fetch(endpoint);
        
        // 3. Periksa apakah response sukses (response.ok)
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        // 4. Parse data ke format JSON
        const users = await response.json();
        
        // Bersihkan tampilan sebelumnya
        if (output) output.replaceChildren();
        
        // 5. Render data ke DOM secara aman
        users.slice(0, 5).forEach(user => {
            const li = document.createElement('li');
            li.textContent = `${user.name} - ${user.email}`;
            output.append(li);
        });
        
        // Status Berhasil
        message.textContent = `Berhasil memuat ${users.length} data.`;
        
    } catch (error) {
        // 6. Error Handling: Menangani jika terjadi kesalahan jaringan atau server
        console.error(error);
        message.textContent = 'Data belum dapat dimuat. Coba kembali.';
    }
}

// Jalankan fungsi saat halaman dimuat
loadUsers();