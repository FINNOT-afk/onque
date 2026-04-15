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

// 2. DINAMIK SELECTLARNI BOSHQARISH

function updateDistricts() {
    const region = document.getElementById('region-select').value;
    const districtSelect = document.getElementById('district-select');
    const hospitalSelect = document.getElementById('hospital-select');
    const deptSelect = document.getElementById('department-select');

    // Tozalash va yuklanish holati
    districtSelect.disabled = false;
    districtSelect.innerHTML = '<option value="" selected disabled>Yuklanmoqda...</option>';
    
    hospitalSelect.disabled = true;
    hospitalSelect.innerHTML = '<option value="" selected disabled>Avval tumanni tanlang</option>';
    
    deptSelect.disabled = true;
    deptSelect.innerHTML = '<option value="" selected disabled>Avval shifoxonani tanlang</option>';

    database.ref(`settings/regions/${region}/districts`).once('value')
        .then((snapshot) => {
            districtSelect.innerHTML = '<option value="" selected disabled>Tumanni tanlang</option>';
            if (snapshot.exists()) {
                snapshot.forEach(child => {
                    const d = child.val();
                    districtSelect.innerHTML += `<option value="${d}">${d}</option>`;
                });
            } else {
                districtSelect.innerHTML = '<option value="" disabled>Tumanlar topilmadi</option>';
            }
        })
        .catch(error => {
            console.error("Xato:", error);
            showError("Ma'lumotni yuklashda xatolik yuz berdi.");
        });
}

function updateHospitals() {
    const region = document.getElementById('region-select').value;
    const district = document.getElementById('district-select').value;
    const hospitalSelect = document.getElementById('hospital-select');

    hospitalSelect.disabled = false;
    hospitalSelect.innerHTML = '<option value="" selected disabled>Yuklanmoqda...</option>';

    database.ref(`settings/regions/${region}/hospitals/${district}`).once('value')
        .then((snapshot) => {
            hospitalSelect.innerHTML = '<option value="" selected disabled>Klinikani tanlang</option>';
            if (snapshot.exists()) {
                snapshot.forEach(child => {
                    const h = child.val();
                    hospitalSelect.innerHTML += `<option value="${h}">${h}</option>`;
                });
            } else {
                hospitalSelect.innerHTML = '<option value="" disabled>Klinikalar topilmadi</option>';
            }
        })
        .catch(error => {
            console.error("Xato:", error);
        });
}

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

// 3. NAVBATNI GENERATSIYA QILISH
async function generateQueue() {
    const region = document.getElementById('region-select').value;
    const district = document.getElementById('district-select').value;
    const hospital = document.getElementById('hospital-select').value;
    const dept = document.getElementById('department-select').value;
    const patientType = document.getElementById('patient-type').value;
    const relativeName = document.getElementById('relative-name').value.trim();
    
    const userName = localStorage.getItem('userName') || "Bemor";
    const finalPatientName = (patientType === 'me') ? userName : relativeName;

    if (!region || !district || !hospital || !dept || (patientType === 'relative' && !relativeName)) {
        showError("Iltimos, barcha maydonlarni to'ldiring!");
        return;
    }

    const submitBtn = document.getElementById('submit-btn');
    submitBtn.disabled = true;
    submitBtn.innerText = "Yuborilmoqda...";

    const queueRef = database.ref(`queues/${region}/${district}/${hospital}/${dept}`);
    
    try {
        const snapshot = await queueRef.once('value');
        let nextNumber = 1;
        
        if (snapshot.exists()) {
            // Eng oxirgi raqamni aniqlash
            snapshot.forEach(child => {
                const val = child.val();
                if (val.number >= nextNumber) {
                    nextNumber = val.number + 1;
                }
            });
        }

        const patientId = "ID-" + Date.now(); 
        const timeNow = new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });

        const bookingData = {
            id: patientId,
            name: finalPatientName,
            number: nextNumber,
            region: region,
            district: district,
            hospital: hospital,
            department: dept,
            time: timeNow,
            status: "Kutilmoqda",
            timestamp: firebase.database.ServerValue.TIMESTAMP
        };

        await queueRef.child(patientId).set(bookingData);
        showSuccess(patientId, nextNumber);

    } catch (error) {
        console.error("Xato:", error);
        showError("Server bilan bog'lanishda xato!");
        submitBtn.disabled = false;
        submitBtn.innerText = "Navbat olish";
    }
}

function showSuccess(patientId, queueNumber) {
    document.getElementById('submit-btn').style.display = 'none';
    const resultDiv = document.getElementById('queue-result');
    resultDiv.style.display = 'block';

    document.getElementById('q-num').innerText = `#${queueNumber}`;

    const qrContainer = document.getElementById('qrcode');
    qrContainer.innerHTML = ""; 
    
    new QRCode(qrContainer, {
        text: patientId,
        width: 150,
        height: 150,
        colorDark : "#1a73e8",
        colorLight : "#ffffff",
        correctLevel : QRCode.CorrectLevel.H
    });

    resultDiv.scrollIntoView({ behavior: 'smooth' });
}

// 4. XATOLIK MODALI
function showError(message) {
    document.getElementById('error-text').innerText = message;
    document.getElementById('error-modal').style.display = 'flex';
}

function closeError() {
    document.getElementById('error-modal').style.display = 'none';
}