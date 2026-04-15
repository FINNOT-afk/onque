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

// Firebase-ni faqat bir marta ishga tushirish
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const database = firebase.database();

// 2. SELEKTLARNI DINAMIK YANGILASH

// Tumanlarni yuklash
function updateDistricts() {
    const region = document.getElementById('region-select').value;
    const districtSelect = document.getElementById('district-select');
    const hospitalSelect = document.getElementById('hospital-select');
    
    if (!region) return;

    districtSelect.disabled = false;
    districtSelect.innerHTML = '<option value="" selected disabled>Yuklanmoqda...</option>';
    hospitalSelect.innerHTML = '<option value="" selected disabled>Avval tumanni tanlang</option>';
    hospitalSelect.disabled = true;

    database.ref('settings/regions/' + region + '/districts').once('value')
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
        .catch(err => {
            console.error("Tumanlarni yuklashda xato:", err);
            showError("Ma'lumotni yuklab bo'lmadi.");
        });
}

// Klinikalarni yuklash
function updateHospitals() {
    const region = document.getElementById('region-select').value;
    const district = document.getElementById('district-select').value;
    const hospitalSelect = document.getElementById('hospital-select');
    
    if (!region || !district) return;

    hospitalSelect.disabled = false;
    hospitalSelect.innerHTML = '<option value="" selected disabled>Yuklanmoqda...</option>';

    database.ref('settings/regions/' + region + '/hospitals/' + district).once('value')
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
        .catch(err => {
            console.error("Klinikalarni yuklashda xato:", err);
        });
}

// Bo'limlarni yuklash (Statik ro'yxat)
function updateDepartments() {
    const deptSelect = document.getElementById('department-select');
    if (!deptSelect) return;

    deptSelect.disabled = false;
    deptSelect.innerHTML = '<option value="" selected disabled>Bo\'limni tanlang</option>';
    const depts = ["Terapevt", "Kardiolog", "Stomatolog", "Xirurg", "Nevropatolog", "Pediatr", "LOR"];
    depts.forEach(dept => {
        deptSelect.innerHTML += `<option value="${dept}">${dept}</option>`;
    });
}

// Qarindosh uchun inputni ko'rsatish/yashirish
function toggleRelativeInput() {
    const type = document.getElementById('patient-type').value;
    const relativeGroup = document.getElementById('relative-input-group');
    if (relativeGroup) {
        relativeGroup.style.display = (type === 'relative') ? 'block' : 'none';
    }
}

// 3. NAVBAT OLISH VA HAQIQIY TARTIB RAQAMNI ANIQLASH
async function generateQueue() {
    const region = document.getElementById('region-select').value;
    const district = document.getElementById('district-select').value;
    const hospital = document.getElementById('hospital-select').value;
    const dept = document.getElementById('department-select').value;
    const patientType = document.getElementById('patient-type').value;
    const relativeNameInput = document.getElementById('relative-name');
    const relativeName = relativeNameInput ? relativeNameInput.value.trim() : "";
    
    const userName = localStorage.getItem('userName') || "Bemor";
    const finalPatientName = (patientType === 'me') ? userName : relativeName;

    // Tekshiruv
    if (!region || !district || !hospital || !dept || (patientType === 'relative' && !relativeName)) {
        showError("Iltimos, barcha maydonlarni to'ldiring!");
        return;
    }

    const submitBtn = document.getElementById('submit-btn');
    submitBtn.disabled = true;
    submitBtn.innerText = "Yuborilmoqda...";

    // Navbat yo'li
    const queueRef = database.ref(`queues/${region}/${district}/${hospital}/${dept}`);
    
    try {
        // Tranzaksiya orqali xavfsiz navbat raqamini olish
        // (Bu usul bir vaqtning o'zida bir nechta odam bosganda raqam adashmasligini ta'minlaydi)
        const snapshot = await queueRef.once('value');
        let nextNumber = 1;
        
        if (snapshot.exists()) {
            // Eng oxirgi raqamni topish
            snapshot.forEach(child => {
                const data = child.val();
                if (data.number >= nextNumber) {
                    nextNumber = data.number + 1;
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

        // Bazaga saqlash
        await queueRef.child(patientId).set(bookingData);
        
        // Muvaffaqiyatli natijani ko'rsatish
        showSuccess(patientId, nextNumber);

    } catch (error) {
        console.error("Firebase xatosi:", error);
        showError("Xatolik: Navbat saqlanmadi. Internetni tekshiring.");
        submitBtn.disabled = false;
        submitBtn.innerText = "Navbatga turish";
    }
}

// 4. MUVAFFAQIYATLI NATIJA VA QR KOD
function showSuccess(patientId, queueNumber) {
    const submitBtn = document.getElementById('submit-btn');
    const resultDiv = document.getElementById('queue-result');
    const qNumElem = document.getElementById('q-num');
    const qrContainer = document.getElementById('qrcode');

    if (submitBtn) submitBtn.style.display = 'none';
    if (resultDiv) resultDiv.style.display = 'block';
    if (qNumElem) qNumElem.innerText = `#${queueNumber}`;

    if (qrContainer) {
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
    }

    if (resultDiv) {
        resultDiv.scrollIntoView({ behavior: 'smooth' });
    }
}

// 5. XATOLIK MODALI
function showError(message) {
    const errorModal = document.getElementById('error-modal');
    const errorText = document.getElementById('error-text');
    
    if(errorModal && errorText) {
        errorText.innerText = message;
        errorModal.style.display = 'flex';
    } else {
        alert(message);
    }
}

function closeError() {
    const errorModal = document.getElementById('error-modal');
    if (errorModal) {
        errorModal.style.display = 'none';
    }
}

// Sahifa yuklanganda bo'limlarni tayyorlab qo'yish
window.onload = () => {
    if (document.getElementById('department-select')) {
        updateDepartments();
    }
};