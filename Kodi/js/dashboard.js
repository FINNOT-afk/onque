document.addEventListener('DOMContentLoaded', () => {
    // LocalStorage'dan ma'lumotlarni olish
    const uName = localStorage.getItem('userName');
    const uReg = localStorage.getItem('userRegion') || "Viloyat";
    const uDist = localStorage.getItem('userDistrict') || "Tuman";

    // Tizimga kirmagan bo'lsa (Login qilmagan bo'lsa), index sahifasiga qaytarish
    if (!uName) {
        window.location.href = "../index.html";
        return;
    }

    // Ism va hududni asosiy ekranda chiqarish
    const welcomeName = document.getElementById('welcome-name');
    const locationInfo = document.getElementById('location-info');

    if (welcomeName) welcomeName.innerText = `Xush kelibsiz, ${uName}!`;
    if (locationInfo) {
        locationInfo.innerHTML = `<i class="fas fa-map-marker-alt"></i> Hudud: ${uReg}, ${uDist}`;
    }
});

// Sidebar'ni ochish va yopish
function toggleMenu() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
        sidebar.classList.toggle('active');
    }
}

// Profil modalini ochish
function openInfo() {
    const modal = document.getElementById('infoModal');
    const sidebar = document.getElementById('sidebar');
    
    // Sidebar ochiq bo'lsa, avval uni yopamiz
    if (sidebar && sidebar.classList.contains('active')) {
        sidebar.classList.remove('active');
    }
    
    // Foydalanuvchi ma'lumotlarini Modalga yuklash
    const uName = localStorage.getItem('userName') || "Foydalanuvchi";
    const uReg = localStorage.getItem('userRegion') || "Viloyat";
    const uDist = localStorage.getItem('userDistrict') || "Tuman";

    if (document.getElementById('modal-user-name')) {
        document.getElementById('modal-user-name').innerText = uName;
    }
    
    if (document.getElementById('view-full-name')) {
        document.getElementById('view-full-name').innerText = uName;
    }

    if (document.getElementById('modal-region')) {
        document.getElementById('modal-region').innerText = `${uReg}, ${uDist}`;
    }

    // Modalni ko'rsatish
    if (modal) {
        modal.style.display = 'flex'; 
    }
}

// Modalni yopish
function closeInfo() {
    const modal = document.getElementById('infoModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// Foydalanuvchi modal tashqarisini bossa, modalni yopish
window.onclick = function(event) {
    const modal = document.getElementById('infoModal');
    if (event.target === modal) {
        closeInfo();
    }
}