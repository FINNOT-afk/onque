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

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const database = firebase.database();

// 2. Tuman qo'shish (Takrorlanishni tekshirish bilan)
async function addDistrictToDB() {
    const region = document.getElementById('admin-region-select').value;
    const distName = document.getElementById('admin-dist-name').value.trim();

    if (distName === "") { 
        alert("Tuman nomini kiriting!"); 
        return; 
    }

    const dbPath = 'settings/regions/' + region + '/districts';
    
    // Bazadan mavjud tumanlarni tekshirish
    const snapshot = await database.ref(dbPath).once('value');
    let exists = false;
    
    snapshot.forEach((child) => {
        if (child.val().toLowerCase() === distName.toLowerCase()) {
            exists = true;
        }
    });

    if (exists) {
        alert("Xatolik: " + region + " viloyatida '" + distName + "' tumani allaqachon mavjud!");
        return;
    }

    // Agar mavjud bo'lmasa, qo'shish
    database.ref(dbPath).push(distName).then(() => {
        alert(region + " viloyatiga " + distName + " tumani qo'shildi!");
        document.getElementById('admin-dist-name').value = "";
    }).catch((error) => {
        console.error("Xatolik yuz berdi:", error);
    });
}

// 3. Tumanlarni bazadan o'qib, select menyusiga chiqarish (O'zgarishsiz qoldi)
database.ref('settings/regions').on('value', (snapshot) => {
    const select = document.getElementById('admin-dist-select');
    if(!select) return;
    
    select.innerHTML = '<option value="">Tuman tanlang</option>';
    
    snapshot.forEach((regionSnapshot) => {
        const regionName = regionSnapshot.key;
        const districts = regionSnapshot.child('districts');
        
        districts.forEach((distSnapshot) => {
            const dName = distSnapshot.val();
            const optionValue = regionName + "|" + dName;
            select.innerHTML += `<option value="${optionValue}">${regionName} - ${dName}</option>`;
        });
    });
});

// 4. Klinika qo'shish (Takrorlanishni tekshirish bilan)
async function addHospitalToDB() {
    const distValue = document.getElementById('admin-dist-select').value;
    const hospName = document.getElementById('admin-hosp-name').value.trim();

    if (!distValue || hospName === "") { 
        alert("Tuman va klinika nomini kiriting!"); 
        return; 
    }

    const parts = distValue.split('|');
    const region = parts[0];
    const district = parts[1];

    const dbPath = 'settings/regions/' + region + '/hospitals/' + district;

    // Bazadan mavjud klinikalarni tekshirish
    const snapshot = await database.ref(dbPath).once('value');
    let exists = false;

    snapshot.forEach((child) => {
        if (child.val().toLowerCase() === hospName.toLowerCase()) {
            exists = true;
        }
    });

    if (exists) {
        alert("Xatolik: " + district + " tumanida '" + hospName + "' klinikasi allaqachon mavjud!");
        return;
    }

    // Agar mavjud bo'lmasa, saqlash
    database.ref(dbPath).push(hospName).then(() => {
        alert(hospName + " klinikasi " + district + " tumaniga muvaffaqiyatli qo'shildi!");
        document.getElementById('admin-hosp-name').value = "";
    }).catch((error) => {
        alert("Xatolik: " + error.message);
    });
}