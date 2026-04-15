// 1. NAVBATGA YOZISH FUNKSIYASI (ASOSIY QISM)
async function addToQueue(region, district, hospital, dept, finalPatientName) {
    const submitBtn = document.getElementById('submit-btn');
    submitBtn.disabled = true;
    submitBtn.innerText = "Yuklanmoqda...";

    const queueRef = database.ref(`queues/${region}/${district}/${hospital}/${dept}`);
    
    try {
        // Navbat raqamini olish: Bazadagi mavjud bolalar sonini sanaymiz
        const snapshot = await queueRef.once('value');
        let nextNumber = 1;
        if (snapshot.exists()) {
            nextNumber = snapshot.numChildren() + 1; 
        }

        const patientId = "ID-" + Date.now(); // Noyob ID yaratish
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

        // Firebase Realtime Database-ga saqlash
        await queueRef.child(patientId).set(bookingData);
        
        // Muvaffaqiyatli natijani va QR kodni ko'rsatish
        showSuccess(patientId, nextNumber);

    } catch (error) {
        console.error("Firebase xatosi:", error);
        showError("Xatolik: Ma'lumotlarni bazaga saqlab bo'lmadi.");
        submitBtn.disabled = false;
        submitBtn.innerText = "Navbatga turish";
    }
}

// 2. MUVAFFAQIYATLI NATIJA VA QR KOD GENERATSIYASI
function showSuccess(patientId, queueNumber) {
    // Formani yashirish va natija oynasini ko'rsatish
    const submitBtn = document.getElementById('submit-btn');
    if(submitBtn) submitBtn.style.display = 'none';

    const resultDiv = document.getElementById('queue-result');
    resultDiv.style.display = 'block';

    // Navbat raqamini ekranga chiqarish
    const qNumElement = document.getElementById('q-num');
    if(qNumElement) qNumElement.innerText = `#${queueNumber}`;

    // QR kod konteynerini tozalash
    const qrContainer = document.getElementById('qrcode');
    qrContainer.innerHTML = ""; 
    
    // MUHIM: QR kod skanerlanganda natijani ko'rish uchun havola yaratish
    // window.location.origin - saytingizning asosiy manzili
    const currentUrl = window.location.origin + window.location.pathname;
    const fullQrLink = `${currentUrl}?checkID=${patientId}`;

    try {
        // QRCode kutubxonasi yuklanganligini tekshiramiz
        if (typeof QRCode !== "undefined") {
            new QRCode(qrContainer, {
                text: fullQrLink, // ID emas, to'liq havola (URL) yoziladi
                width: 160,
                height: 160,
                colorDark : "#1a73e8", // Professional moviy rang
                colorLight : "#ffffff",
                correctLevel : QRCode.CorrectLevel.H
            });
        } else {
            qrContainer.innerHTML = "<p style='color:red'>QR kutubxonasi yuklanmagan!</p>";
        }
    } catch (e) {
        console.error("QR kod yaratishda texnik xato:", e);
    }

    // Sahifani natija qismiga ohista tushirish
    resultDiv.scrollIntoView({ behavior: 'smooth' });
}

// 3. XATOLIKLARNI KO'RSATISH (MODAL OYNA)
function showError(message) {
    const errorModal = document.getElementById('error-modal');
    const errorText = document.getElementById('error-text');
    
    if(errorModal && errorText) {
        errorText.innerText = message;
        errorModal.style.display = 'flex';
    } else {
        alert(message); // Agar modal topilmasa, oddiy alert chiqaradi
    }
}

// 4. MODALNI YOPISH
function closeError() {
    const errorModal = document.getElementById('error-modal');
    if(errorModal) {
        errorModal.style.display = 'none';
    }
}