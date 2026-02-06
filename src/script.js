// === AUTHENTICATION LOGIC ===

let currentUser = null;

// Cek Session saat load
function checkSession() {
    const sessionUser = localStorage.getItem('currentUser');
    if (sessionUser) {
        currentUser = JSON.parse(sessionUser);
        showApp();
    } else {
        showAuth();
    }
}

// Pindah tampilan Login <-> Register
function toggleAuth(mode) {
    const loginForm = document.getElementById('login-form');
    const regForm = document.getElementById('register-form');
    
    if (mode === 'register') {
        loginForm.classList.add('hidden');
        regForm.classList.remove('hidden');
    } else {
        regForm.classList.add('hidden');
        loginForm.classList.remove('hidden');
    }
}

// Handle Register
function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const pass = document.getElementById('reg-pass').value;

    const users = JSON.parse(localStorage.getItem('users')) || [];

    if (users.find(u => u.email === email)) {
        showToast("Email sudah terdaftar!");
        return;
    }

    const newUser = { name, email, pass };
    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));

    showToast("Registrasi berhasil! Silakan login.");
    toggleAuth('login');
    document.getElementById('login-email').value = email;
}

// Handle Login
function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const pass = document.getElementById('login-pass').value;

    const users = JSON.parse(localStorage.getItem('users')) || [];
    const user = users.find(u => u.email === email && u.pass === pass);

    if (user) {
        const sessionData = { name: user.name, email: user.email };
        localStorage.setItem('currentUser', JSON.stringify(sessionData));
        currentUser = sessionData;
        
        showToast(`Selamat datang, ${user.name}!`);
        showApp();
    } else {
        showToast("Email atau password salah!");
    }
}

// Handle Logout
function handleLogout() {
    localStorage.removeItem('currentUser');
    currentUser = null;
    showToast("Berhasil keluar.");
    showAuth();
}

// Tampilan Manager
function showApp() {
    document.getElementById('auth-view').classList.add('hidden');
    document.getElementById('app-view').classList.remove('hidden');
    document.getElementById('user-name-display').innerText = currentUser.name;
    initApp();
}

function showAuth() {
    document.getElementById('app-view').classList.add('hidden');
    document.getElementById('auth-view').classList.remove('hidden');
    document.getElementById('login-email').value = '';
    document.getElementById('login-pass').value = '';
}


// === EXPENSE TRACKER LOGIC ===

let transactions = [];
let currentHistoryType = null;
let selectedMonthIndex = null; // Simpan index bulan yg dipilih
let selectedDate = null; // Simpan tanggal yg dipilih

const balance = document.getElementById('balance');
const money_plus = document.getElementById('money-plus');
const money_minus = document.getElementById('money-minus');
const list = document.getElementById('list');
const text = document.getElementById('text');
const amount = document.getElementById('amount');
const type = document.getElementById('type');

// Helper: LocalStorage Key
function getTransactionKey() {
    if (!currentUser) return 'transactions_guest'; 
    return `transactions_${currentUser.email}`;
}

// Helper: Format Rupiah
function formatRupiah(num) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
}

function addTransaction(e) {
    e.preventDefault();
    
    if (!currentUser) {
        showToast("Error: Session hilang. Silakan login ulang.");
        return;
    }

    if (text.value.trim() === '' || amount.value.trim() === '') {
        showToast("Isi semua data!");
        return;
    }

    const val = +amount.value;
    const finalAmount = type.value === 'expense' ? -Math.abs(val) : Math.abs(val);

    // Ambil waktu sekarang
    const now = new Date();

    const transaction = {
        id: generateID(),
        text: text.value,
        amount: finalAmount,
        // Simpan Tanggal (Untuk Filter Bulan/Tahun)
        date: now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
        // SIMPAN JAM BARU (Untuk ditampil di List)
        time: now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    };

    transactions.push(transaction);
    
    updateLocalStorage();
    
    text.value = '';
    amount.value = '';

    initApp();
    showToast("Transaksi ditambahkan");
}

function generateID() {
    return Math.floor(Math.random() * 100000000);
}

function addTransactionDOM(transaction) {
    const sign = transaction.amount < 0 ? '-' : '+';
    const itemClass = transaction.amount < 0 ? 'minus' : 'plus';
    const absAmount = Math.abs(transaction.amount);

    const item = document.createElement('li');
    item.classList.add('transaction-item');
    item.setAttribute('data-id', transaction.id); // Tambahkan data-id untuk event delegation
    
    item.innerHTML = `
        <div class="transaction-info">
            <h4>${transaction.text}</h4>
            <span>${transaction.date} • ${transaction.time || '--:--'}</span>
        </div>
        <span class="transaction-amount ${itemClass}">${sign}${formatRupiah(absAmount).replace('Rp','')}</span>
        <button class="delete-btn" data-id="${transaction.id}">×</button>
    `;
    list.appendChild(item);
}

function updateValues() {
    const amounts = transactions.map(t => t.amount);
    const total = amounts.reduce((acc, item) => (acc += item), 0);
    const income = amounts.filter(item => item > 0).reduce((acc, item) => (acc += item), 0);
    const expense = (amounts.filter(item => item < 0).reduce((acc, item) => (acc += item), 0) * -1);

    balance.innerText = formatRupiah(total);
    money_plus.innerText = `+${formatRupiah(income)}`;
    money_minus.innerText = `-${formatRupiah(expense)}`;
    
    if(transactions.length === 0) {
        list.innerHTML = '<div class="empty-state">Belum ada transaksi yang dicatat</div>';
    }
}

function removeTransaction(id) {
    transactions = transactions.filter(t => t.id !== id);
    updateLocalStorage();
    initApp();
    showToast("Data dihapus");
}

function updateLocalStorage() {
    const key = getTransactionKey();
    localStorage.setItem(key, JSON.stringify(transactions));
}

function initApp() {
    const currentKey = getTransactionKey();
    transactions = JSON.parse(localStorage.getItem(currentKey)) || [];
    
    list.innerHTML = '';
    
    if(transactions.length > 0) {
        transactions.forEach(addTransactionDOM);
    } else {
        list.innerHTML = '<div class="empty-state">Belum ada transaksi yang dicatat</div>';
    }
    
    updateValues();
}

function showToast(msg) {
    const x = document.getElementById("toast");
    x.innerText = msg;
    x.className = "show";
    setTimeout(function(){ x.className = x.className.replace("show", ""); }, 3000);
}

// === FUNGSI MODAL KELUAR ===
function showLogoutModal() {
    document.getElementById('logout-modal').classList.add('show');
}

function hideLogoutModal() {
    document.getElementById('logout-modal').classList.remove('show');
}

function confirmLogout() {
    handleLogout();
    hideLogoutModal();
}

// === FUNGSI RIWAYAT (FINAL VERSION) ===

// 1. Buka Modal
function showHistoryModal(type) {
    const modal = document.getElementById('history-modal');
    const title = document.getElementById('history-title');
    const monthSelector = document.getElementById('month-selector');
    const dateSelector = document.getElementById('date-selector');

    currentHistoryType = type;

    if (type === 'income') {
        title.innerText = 'Riwayat Pemasukan';
    } else {
        title.innerText = 'Riwayat Pengeluaran';
    }

    modal.classList.add('show');
    
    // Reset state: Sembunyiin semua grid
    monthSelector.classList.add('hidden');
    dateSelector.classList.add('hidden');

    // Default buka 7 Hari Terakhir
    filterHistory('7days');
}

// 2. Logika Filter Utama (State Manager)
function filterHistory(period) {
    const list = document.getElementById('history-list');
    const totalDisplay = document.getElementById('period-total-display');
    const monthSelector = document.getElementById('month-selector');
    const dateSelector = document.getElementById('date-selector');

    // --- MODE 1: RENDER MONTHS (Panggil pas klik Periode) ---
    if (period === 'render-months') {
        list.innerHTML = '';
        totalDisplay.innerHTML = '';
        monthSelector.classList.remove('hidden');
        dateSelector.classList.add('hidden');
        
        const buttons = document.querySelectorAll('.tab-btn');
        buttons.forEach(btn => {
            if (btn.innerText.toLowerCase().includes('periode')) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
        return; // STOP
    }

    // --- MODE NORMAL (7 Hari / 30 Hari) ---
    monthSelector.classList.add('hidden');
    dateSelector.classList.add('hidden');

    const buttons = document.querySelectorAll('.tab-btn');
    buttons.forEach(btn => {
        if(btn.innerText.toLowerCase().includes('periode')) return; // Abaikan tombol Periode
        
        if (btn.innerText.toLowerCase().includes(period === '7days' ? '7' : '30')) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    const now = new Date();
    let threshold = 0;
    let filteredData = [];

    if (period === '7days') {
        threshold = 7 * 24 * 60 * 60 * 1000;
    } else if (period === '30days') {
        threshold = 30 * 24 * 60 * 60 * 1000;
    }

    if (period === '7days' || period === '30days') {
        filteredData = transactions.filter(t => {
            const isTypeMatch = currentHistoryType === 'income' ? t.amount > 0 : t.amount < 0;
            if (!isTypeMatch) return false;
            const tDate = new Date(t.date);
            const diff = now - tDate; 
            return diff <= threshold;
        });
        totalDisplay.innerHTML = ` ${period === '7days' ? '7 Hari Terakhir' : '30 Hari Terakhir'} <br><span style="color:inherit; font-size:1.1rem;">${getTotalString(filteredData)}</span>`;
    }

    renderHistoryList(filteredData);
}

// 3. Render Grid Bulan
function renderMonths() {
    filterHistory('render-months');

    const container = document.getElementById('month-selector');
    const now = new Date();
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

    container.innerHTML = '';

    for (let i = 0; i < 12; i++) {
        const btn = document.createElement('button');
        btn.classList.add('month-btn');
        btn.innerText = monthNames[i];
        btn.dataset.monthIndex = i; // Gunakan dataset untuk menyimpan data
        
        if (i === now.getMonth()) {
            btn.classList.add('active-month'); 
        }
        container.appendChild(btn);
    }
}

// 4. Render Grid Tanggal
function renderDates(monthIndex) {
    const monthSelector = document.getElementById('month-selector');
    const dateSelector = document.getElementById('date-selector');
    const totalDisplay = document.getElementById('period-total-display');
    const list = document.getElementById('history-list');

    selectedMonthIndex = monthIndex;

    monthSelector.classList.add('hidden');
    dateSelector.classList.remove('hidden');
    
    list.innerHTML = '';
    totalDisplay.innerHTML = '';
    dateSelector.innerHTML = '';

    // 🔹 TOMBOL KEMBALI
    const btnBack = document.createElement('button');
    btnBack.classList.add('btn-back-month');
    btnBack.innerText = '⬅ Kembali ke Bulan';
    dateSelector.appendChild(btnBack);

    // 🔹 HITUNG JUMLAH HARI BULAN (TAHUN 2026)
    const year = new Date().getFullYear();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

    // 🔹 LOOP SESUAI JUMLAH HARI ASLI
    for (let day = 1; day <= daysInMonth; day++) {
        const btn = document.createElement('button');
        btn.classList.add('date-btn');
        btn.innerText = day;
        btn.dataset.day = day;
        dateSelector.appendChild(btn);
    }
}

// 5. Filter Berdasarkan Tanggal Spesifik
function selectDate(day, monthIndex) {
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    const monthName = monthNames[monthIndex];
    const searchStr = `${day} ${monthName}`;

    const filteredData = transactions.filter(t => {
        const isTypeMatch = currentHistoryType === 'income' ? t.amount > 0 : t.amount < 0;
        if (!isTypeMatch) return false;
        return t.date.includes(searchStr);
    });

    const totalDisplay = document.getElementById('period-total-display');
    totalDisplay.innerHTML = ` (${day} ${monthName}): <br><span style="color:inherit; font-size:1.1rem;">${getTotalString(filteredData)}</span>`;

    renderHistoryList(filteredData);
}

// Helper: Hitung Total String
function getTotalString(data) {
    const total = data.reduce((acc, curr) => acc + curr.amount, 0);
    const sign = currentHistoryType === 'income' ? '+' : '-';
    const color = currentHistoryType === 'income' ? 'var(--success)' : 'var(--danger)';
    return `<span style="color:${color};">${sign}${formatRupiah(Math.abs(total))}</span>`;
}

// Helper: Render List
function renderHistoryList(filteredData) {
    const list = document.getElementById('history-list');
    list.innerHTML = '';
    if (filteredData.length === 0) {
        list.innerHTML = '<div class="text-center" style="padding:20px; color:#999; font-size:0.8rem;">Tidak ada data</div>';
    } else {
        [...filteredData].reverse().forEach(t => {
            const li = document.createElement('li');
            const sign = currentHistoryType === 'income' ? '+' : '-';
            const colorClass = currentHistoryType === 'income' ? 'history-text-inc' : 'history-text-exp';
            const absAmount = Math.abs(t.amount);

            li.innerHTML = `
                <div class="history-item-info">
                    <span style="font-weight:500; font-size: 0.85rem;">${t.text}</span>
                    <span class="history-item-date" style="font-size: 0.7rem;">${t.date} • ${t.time || '--:--'}</span>
                </div>
                <span class="history-item-amount ${colorClass}" style="font-size:0.85rem;">
                    ${sign}${formatRupiah(absAmount).replace('Rp','')}
                </span>
            `;
            list.appendChild(li);
        });
    }
}

function closeHistoryModal() {
    document.getElementById('history-modal').classList.remove('show');
}

// === FUNGSI MODAL FOOTER ===
function showAbout() {
    document.getElementById('about-modal').classList.add('show');
}
function closeAboutModal() {
    document.getElementById('about-modal').classList.remove('show');
}
function showPrivacy() {
    document.getElementById('privacy-modal').classList.add('show');
}
function closePrivacyModal() {
    document.getElementById('privacy-modal').classList.remove('show');
}
function showContact() {
    document.getElementById('contact-modal').classList.add('show');
}
function closeContactModal() {
    document.getElementById('contact-modal').classList.remove('show');
}


// === EVENT DELEGATION & INISIALISASI AKHIR ===
// Jalankan setelah DOM sepenuhnya dimuat
document.addEventListener('DOMContentLoaded', () => {
    // 1. Inisialisasi Aplikasi
    checkSession();

    // 2. Event Delegation untuk elemen yang ada dan akan datang
    document.addEventListener('click', (e) => {
        // Target untuk tombol hapus transaksi
        if (e.target.classList.contains('delete-btn')) {
            const id = parseInt(e.target.dataset.id);
            removeTransaction(id);
        }

        // Target untuk tombol bulan di modal riwayat
        if (e.target.classList.contains('month-btn')) {
            const allBtns = document.querySelectorAll('.month-btn');
            allBtns.forEach(b => b.classList.remove('active-month'));
            e.target.classList.add('active-month');
            
            const monthIndex = parseInt(e.target.dataset.monthIndex);
            renderDates(monthIndex);
        }

        // Target untuk tombol tanggal di modal riwayat
        if (e.target.classList.contains('date-btn')) {
            const allDateBtns = document.querySelectorAll('.date-btn');
            allDateBtns.forEach(b => b.classList.remove('active-date'));
            e.target.classList.add('active-date');

            const day = parseInt(e.target.dataset.day);
            selectDate(day, selectedMonthIndex);
        }
        
        // Target untuk tombol kembali ke bulan
        if (e.target.classList.contains('btn-back-month')) {
            document.getElementById('date-selector').classList.add('hidden');
            document.getElementById('month-selector').classList.remove('hidden');
        }
    });

    // 3. EKSPOR FUNGSI KE GLOBAL WINDOW (SOLUSI UTAMA MASALAH ANDA)
    // Ini membuat fungsi-fungsi ini bisa dipanggil dari atribut onclick di HTML
    window.toggleAuth = toggleAuth;
    window.handleLogin = handleLogin;
    window.handleRegister = handleRegister;
    window.addTransaction = addTransaction;
    window.removeTransaction = removeTransaction; // Tidak akan dipakai lagi karena delegation, tapi tidak apa-apa
    window.showLogoutModal = showLogoutModal;
    window.hideLogoutModal = hideLogoutModal;
    window.confirmLogout = confirmLogout;
    window.showHistoryModal = showHistoryModal;
    window.filterHistory = filterHistory;
    window.renderMonths = renderMonths;
    window.closeHistoryModal = closeHistoryModal;
    window.showAbout = showAbout;
    window.closeAboutModal = closeAboutModal;
    window.showPrivacy = showPrivacy;
    window.closePrivacyModal = closePrivacyModal;
    window.showContact = showContact;
    window.closeContactModal = closeContactModal;
});