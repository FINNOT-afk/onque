// 1. Firebase Sozlamalari
const firebaseConfig = {
    apiKey: "AIzaSyCl5X7z3Z9UndGiwJra4yE7G9e7dyjBOAU",
    authDomain: "onque-c21de.firebaseapp.com",
    databaseURL: "https://onque-c21de-default-rtdb.firebaseio.com",
    projectId: "onque-c21de",
    storageBucket: "onque-c21de.firebasestorage.app",
    messagingSenderId: "300980194891",
    appId: "1:300980194891:web:b637d21d528cf39b3d87ce"
};

// Firebase-ni ishga tushirish
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const database = firebase.database();

// 2. SELEKTLARNI DINAMIK YANGILASH (Firebase bilan)

// Tumanlarni yuklash
function updateDistricts() {
    const region = document.getElementById('region-select').value;
    const districtSelect = document.getElementById('district-select');
    const hospitalSelect = document.getElementById('hospital-select');
    
    // Tozalash
    districtSelect.disabled = false;
    districtSelect.innerHTML = '<option value="" selected disabled>Yuklanmoqda...</option>';
    hospitalSelect.innerHTML = '<option value="" selected disabled>Avval tumanni tanlang</option>';
    hospitalSelect.disabled = true;

    // Admin panel kiritgan settings/regions/VILOYAT/districts dan o'qiymiz
    database.ref('settings/regions/' + region + '/districts').once('value', (snapshot) => {
        districtSelect.innerHTML = '<option value="" selected disabled>Tumanni tanlang</option>';
        if (snapshot.exists()) {
            snapshot.forEach(child => {
                const d = child.val();
                districtSelect.innerHTML += `<option value="${d}">${d}</option>`;
            });
        } else {
            districtSelect.innerHTML = '<option value="" disabled>Tumanlar topilmadi</option>';
        }
    });
}

// Klinikalarni yuklash
function updateHospitals() {
    const region = document.getElementById('region-select').value;
    const district = document.getElementById('district-select').value;
    const hospitalSelect = document.getElementById('hospital-select');
    
    hospitalSelect.disabled = false;
    hospitalSelect.innerHTML = '<option value="" selected disabled>Yuklanmoqda...</option>';

    // Admin panel kiritgan settings/regions/VILOYAT/hospitals/TUMAN dan o'qiymiz
    database.ref('settings/regions/' + region + '/hospitals/' + district).once('value', (snapshot) => {
        hospitalSelect.innerHTML = '<option value="" selected disabled>Klinikani tanlang</option>';
        if (snapshot.exists()) {
            snapshot.forEach(child => {
                const h = child.val();
                hospitalSelect.innerHTML += `<option value="${h}">${h}</option>`;
            });
        } else {
            hospitalSelect.innerHTML = '<option value="" disabled>Klinikalar topilmadi</option>';
        }
    });
}

// Bo'limlarni yuklash (Statik qolsa ham bo'ladi)
function updateDepartments() {
    const deptSelect = document.getElementById('department-select');
    deptSelect.disabled = false;
    deptSelect.innerHTML = '<option value="" selected disabled>Bo\'limni tanlang</option>';
    const depts = ["Terapevt", "Kardiolog", "Stomatolog", "Xirurg", "Nevropatolog", "Pediatr", "LOR"];
    depts.forEach(dept => {
        deptSelect.innerHTML += `<option value="${dept}">${dept}</option>`;
    });
}

function toggleRelativeInput() {
    const type = document.getElementById('patient-type').value;
    document.getElementById('relative-input-group').style.display = (type === 'relative') ? 'block' : 'none';
}

// 3. NAVBAT OLISH VA FIREBASEGA YUBORISH
function generateQueue() {
    const region = document.getElementById('region-select').value;
    const district = document.getElementById('district-select').value;
    const hospital = document.getElementById('hospital-select').value;
    const dept = document.getElementById('department-select').value;
    const patientType = document.getElementById('patient-type').value;
    const relativeName = document.getElementById('relative-name').value.trim();
    
    // Foydalanuvchi ismini localStorage'dan olish (Ro'yxatdan o'tgandagi ismi)
    const userName = localStorage.getItem('userName') || "Bemor";
    const finalPatientName = (patientType === 'me') ? userName : relativeName;

    // Tekshirish
    if (!region || !district || !hospital || !dept || (patientType === 'relative' && !relativeName)) {
        showError("Iltimos, barcha maydonlarni to'ldiring!");
        return;
    }

    const submitBtn = document.getElementById('submit-btn');
    submitBtn.disabled = true;
    submitBtn.innerText = "Yuborilmoqda...";

    const patientId = "ID-" + Date.now(); 
    const timeNow = new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });

    const bookingData = {
        id: patientId,
        name: finalPatientName,
        region: region,
        district: district,
        hospital: hospital,
        department: dept,
        time: timeNow,
        status: "Kutilmoqda",
        timestamp: firebase.database.ServerValue.TIMESTAMP
    };

    // MUHIM: Shifokor ko'rishi uchun to'g'ri manzilga saqlaymiz
    // Manzil: queues/Viloyat/Tuman/Klinika/BemorID
    const path = `queues/${region}/${district}/${hospital}/${patientId}`;

    database.ref(path).set(bookingData)
    .then(() => {
        showSuccess(patientId);
    })
    .catch((error) => {
        console.error("Firebase xatosi:", error);
        alert("Xatolik: Navbat saqlanmadi.");
        submitBtn.disabled = false;
        submitBtn.innerText = "Navbatga turish";
    });
}

// 4. MUVAFFAQIYATLI NATIJA VA QR KOD
function showSuccess(patientId) {
    document.getElementById('submit-btn').style.display = 'none';
    const resultDiv = document.getElementById('queue-result');
    resultDiv.style.display = 'block';

    // Tasodifiy navbat raqami (Sizning kodingizdagidek)
    const displayNum = Math.floor(Math.random() * 50) + 1;
    document.getElementById('q-num').innerText = `#${displayNum}`;

    // QR Kod generatsiya qilish
    const qrContainer = document.getElementById('qrcode');
    qrContainer.innerHTML = ""; 
    
    try {
        new QRCode(qrContainer, {
            text: patientId,
            width: 150,
            height: 150,
            colorDark : "#1a73e8",
            colorLight : "#ffffff",
            correctLevel : QRCode.CorrectLevel.H
        });
    } catch (e) {
        console.error("QR kod yaratishda xato:", e);
    }

    resultDiv.scrollIntoView({ behavior: 'smooth' });
}

// 5. XATOLIK MODALI
function showError(message) {
    const errorText = document.getElementById('error-text');
    if(errorText) {
        errorText.innerText = message;
        document.getElementById('error-modal').style.display = 'flex';
    } else {
        alert(message);
    }
}

function closeError() {
    document.getElementById('error-modal').style.display = 'none';
}