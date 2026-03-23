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
let html5QrCode;

// 2. Sahifa yuklanganda holatni tekshirish
window.onload = function() {
    const savedRegion = localStorage.getItem('docRegion');
    const savedDistrict = localStorage.getItem('docDistrict');
    const savedClinic = localStorage.getItem('docClinic');
    
    if (savedRegion && savedDistrict && savedClinic) {
        showDashboard(savedRegion, savedDistrict, savedClinic);
    } else {
        console.log("Setup kutilmoqda...");
    }
};

// --- DINAMIK YUKLASH FUNKSIYALARI ---

// Tumanlarni yuklash
function updateDistricts() {
    const region = document.getElementById('r-region').value;
    const distSelect = document.getElementById('r-district');
    const hospSelect = document.getElementById('workplace');

    if (!distSelect) return;

    distSelect.innerHTML = '<option value="">Yuklanmoqda...</option>';
    hospSelect.innerHTML = '<option value="">Avval tumanni tanlang</option>';

    if (region) {
        database.ref('settings/regions/' + region + '/districts').once('value')
        .then((snapshot) => {
            distSelect.innerHTML = '<option value="">Tumanni tanlang</option>';
            if (snapshot.exists()) {
                snapshot.forEach((child) => {
                    // Tuman nomini olish (obyekt yoki oddiy qiymat bo'lishiga qarab)
                    const tumanNomi = child.hasChildren() ? child.key : child.val();
                    distSelect.innerHTML += `<option value="${tumanNomi}">${tumanNomi}</option>`;
                });
            }
        }).catch(err => console.error("Tuman yuklashda xato:", err));
    }
}

// Shifoxonalarni yuklash (Sizning bazangiz tuzilishiga moslandi)
function updateHospitals() {
    const region = document.getElementById('r-region').value;
    const district = document.getElementById('r-district').value;
    const hospSelect = document.getElementById('workplace');

    if (!hospSelect) return;

    hospSelect.innerHTML = '<option value="">Yuklanmoqda...</option>';

    if (region && district) {
        // MUHIM: Skrinshotingizga ko'ra manzil: settings/regions/Namangan/hospitals/Norin
        const path = `settings/regions/${region}/hospitals/${district}`;
        console.log("Klinikalar qidirilayotgan manzil: ", path);

        database.ref(path).once('value')
        .then((snapshot) => {
            hospSelect.innerHTML = '<option value="">Shifoxonani tanlang</option>';
            if (snapshot.exists()) {
                snapshot.forEach((child) => {
                    const hospName = child.val();
                    hospSelect.innerHTML += `<option value="${hospName}">${hospName}</option>`;
                });
                console.log("Hospitals topildi!");
            } else {
                hospSelect.innerHTML = '<option value="">Klinikalar topilmadi</option>';
                console.warn("Bazada ushbu manzil bo'sh: " + path);
            }
        }).catch(err => {
            console.error("Firebase xatosi:", err);
            hospSelect.innerHTML = '<option value="">Xatolik yuz berdi</option>';
        });
    }
}

// 3. Shifokor sozlamalarini tasdiqlash
function confirmDoctorSetup() {
    const docName = document.getElementById('doctor_name').value.trim();
    const region = document.getElementById('r-region').value;
    const district = document.getElementById('r-district').value;
    const clinic = document.getElementById('workplace').value;
    const department = document.getElementById('department').value;
    const pos = document.getElementById('position').value;
    const exp = document.getElementById('experience').value;

    if (!docName || !region || !district || !clinic) {
        alert("Barcha muhim maydonlarni tanlang (Ism, Viloyat, Tuman, Shifoxona)!");
        return;
    }

    localStorage.setItem('docName', docName);
    localStorage.setItem('docRegion', region);
    localStorage.setItem('docDistrict', district);
    localStorage.setItem('docClinic', clinic);
    localStorage.setItem('docDept', department);
    localStorage.setItem('docPosition', pos);
    localStorage.setItem('docExperience', exp);

    showDashboard(region, district, clinic);
}

// 4. Dashboardni chiqarish
function showDashboard(region, district, clinic) {
    const setupDiv = document.getElementById('doctor-setup');
    const dashboardDiv = document.getElementById('main-dashboard');
    
    if(setupDiv) setupDiv.style.display = 'none';
    if(dashboardDiv) dashboardDiv.style.display = 'block';

    const docName = localStorage.getItem('docName') || "Shifokor";
    const dept = localStorage.getItem('docDept') || "Umumiy";
    
    document.getElementById('doc-name-display').innerText = docName;
    document.getElementById('doc-info-display').innerText = `${region}, ${district} | ${clinic} | Bo'lim: ${dept}`;
    
    listenToQueue(region, district, clinic);
}

// 5. Navbatlarni tinglash
function listenToQueue(region, district, clinic) {
    const queueList = document.getElementById('queue-list');
    const queueCountBadge = document.getElementById('queue-count');

    // Navbatlar manzili: queues/Namangan/Norin/Klinika_Nomi
    database.ref(`queues/${region}/${district}/${clinic}`).on('value', (snapshot) => {
        queueList.innerHTML = "";
        let count = 0;

        if (snapshot.exists()) {
            snapshot.forEach((childSnapshot) => {
                const patient = childSnapshot.val();
                const patientId = childSnapshot.key;
                count++;

                queueList.innerHTML += `
                    <tr id="row-${patientId}">
                        <td><strong>${count}</strong></td>
                        <td>${patient.name}</td>
                        <td><i class="far fa-clock"></i> ${patient.time}</td>
                        <td><span class="status-check"><i class="fas fa-spinner fa-spin"></i> Kutilmoqda</span></td>
                        <td><button class="btn-done" onclick="finishAppointment('${patientId}')">Qabul qilish</button></td>
                    </tr>
                `;
            });
        } else {
            queueList.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:20px; color:#999;">Hozircha navbatlar yo'q</td></tr>`;
        }
        queueCountBadge.innerText = `${count} ta navbat`;
    });
}

// 6. QR Skaner Funksiyalari
function toggleScanner() {
    const readerDiv = document.getElementById('qr-reader');
    if (readerDiv.style.display === 'none') {
        readerDiv.style.display = 'block';
        html5QrCode = new Html5Qrcode("qr-reader");
        const config = { fps: 10, qrbox: { width: 250, height: 250 } };
        
        html5QrCode.start({ facingMode: "environment" }, config, (decodedText) => {
            finishAppointment(decodedText);
            stopScanner();
        }).catch(err => console.error("Scanner xatosi:", err));
    } else {
        stopScanner();
    }
}

function stopScanner() {
    if (html5QrCode) {
        html5QrCode.stop().then(() => {
            document.getElementById('qr-reader').style.display = 'none';
        });
    }
}

// 7. Navbatdan o'chirish
function finishAppointment(patientId) {
    const region = localStorage.getItem('docRegion');
    const district = localStorage.getItem('docDistrict');
    const clinic = localStorage.getItem('docClinic');

    const path = `queues/${region}/${district}/${clinic}/${patientId}`;

    database.ref(path).once('value').then((snapshot) => {
        if (snapshot.exists()) {
            const pName = snapshot.val().name;
            if(confirm(pName + " qabul qilindimi?")) {
                database.ref(path).remove().then(() => {
                    console.log("Navbat yakunlandi.");
                });
            }
        } else {
            alert("Xato: Bemor topilmadi!");
        }
    });
}