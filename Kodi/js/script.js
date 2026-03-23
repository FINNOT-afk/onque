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

// Firebase-ni xavfsiz ishga tushirish
let database, auth;
try {
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }
    database = firebase.database();
    auth = firebase.auth();
} catch (e) {
    console.error("Firebase yuklanishda xato yuz berdi:", e);
}

// 2. Tumanlarni bazadan dinamik yuklash
function updateDistricts() {
    const region = document.getElementById('r-region').value;
    const distSelect = document.getElementById('r-district');
    
    if (!distSelect) return;

    distSelect.innerHTML = '<option value="">Yuklanmoqda...</option>';
    
    if (region) {
        database.ref('settings/regions/' + region + '/districts').once('value')
        .then((snapshot) => {
            distSelect.innerHTML = '<option value="">Tumanni tanlang</option>';
            
            if (snapshot.exists()) {
                snapshot.forEach((childSnapshot) => {
                    const tumanNomi = childSnapshot.val();
                    const opt = document.createElement('option');
                    opt.value = tumanNomi;
                    opt.textContent = tumanNomi;
                    distSelect.appendChild(opt);
                });
            } else {
                distSelect.innerHTML = '<option value="">Tumanlar topilmadi</option>';
            }
        })
        .catch((error) => {
            console.error("Tumanlarni yuklashda xato:", error);
            distSelect.innerHTML = '<option value="">Xatolik yuz berdi</option>';
        });
    } else {
        distSelect.innerHTML = '<option value="">Avval viloyatni tanlang</option>';
    }
}

// 3. Oynalarni silliq almashtirish (Login/Register)
function toggleAuth(mode) {
    const loginSection = document.getElementById('login-section');
    const regSection = document.getElementById('reg-section');
    const mainTitle = document.getElementById('main-title');

    if (mode === 'reg') {
        loginSection.style.display = 'none';
        regSection.style.display = 'block';
        mainTitle.innerText = "Ro'yxatdan o'tish";
    } else {
        regSection.style.display = 'none';
        loginSection.style.display = 'block';
        mainTitle.innerText = "Tizimga kirish";
    }
}

// 4. Parolni ko'rsatish/yashirish
function togglePass(inputId, icon) {
    const input = document.getElementById(inputId);
    if (input.type === "password") {
        input.type = "text";
        icon.classList.replace("fa-eye", "fa-eye-slash");
    } else {
        input.type = "password";
        icon.classList.replace("fa-eye-slash", "fa-eye");
    }
}

// 5. Markaziy Alert (Xabarnoma)
function showMsg(title, text, type) {
    const alertBox = document.getElementById('custom-alert');
    if(!alertBox) { alert(text); return; }

    const icon = alertBox.querySelector('i');
    document.getElementById('alert-title').innerText = title;
    document.getElementById('alert-msg').innerText = text;

    if(type === 'success') {
        alertBox.style.borderTopColor = "#28a745";
        icon.className = "fas fa-check-circle";
        icon.style.color = "#28a745";
    } else {
        alertBox.style.borderTopColor = "#d93025";
        icon.className = "fas fa-times-circle";
        icon.style.color = "#d93025";
    }
    alertBox.style.display = 'block';
}

function closeAlert() {
    document.getElementById('custom-alert').style.display = 'none';
}

// 6. RO'YXATDAN O'TISH
function handleRegister() {
    const name = document.getElementById('r-name').value.trim();
    const nick = document.getElementById('r-nick').value.trim();
    const pass1 = document.getElementById('r-pass').value;
    const pass2 = document.getElementById('r-pass2').value;
    const region = document.getElementById('r-region').value;
    const district = document.getElementById('r-district').value;
    const role = document.getElementById('r-role').value;

    if (!name || !nick || !pass1 || !pass2 || !region || !district) {
        showMsg("Xatolik", "Barcha maydonlarni to'ldiring!", "error");
        return;
    }

    if (pass1.length < 8) {
        showMsg("Xatolik", "Parol kamida 8 ta belgi bo'lishi kerak!", "error");
        return;
    }

    if (pass1 !== pass2) {
        showMsg("Xatolik", "Parollar mos kelmadi!", "error");
        return;
    }

    const virtualEmail = nick.toLowerCase() + "@onque.uz";

    auth.createUserWithEmailAndPassword(virtualEmail, pass1)
        .then((userCredential) => {
            const user = userCredential.user;
            const userData = {
                fullName: name,
                nickname: nick,
                region: region,
                district: district,
                role: role,
                createdAt: new Date().toISOString()
            };

            database.ref('users/' + user.uid).set(userData).then(() => {
                // Ma'lumotlarni saqlash
                localStorage.setItem('userName', userData.fullName);
                localStorage.setItem('userRole', userData.role);
                localStorage.setItem('userRegion', userData.region);
                localStorage.setItem('userDistrict', userData.district);

                showMsg("Muvaffaqiyatli", "Xush kelibsiz, " + userData.fullName + "!", "success");

                // DASHBOARDga yo'naltirish
                setTimeout(() => {
                    if (userData.role === 'doctor') {
                        window.location.href = "pages/doctor_dashboard.html";
                    } else {
                        // BU YERDA booking.html o'rniga dashboard.html qo'yildi
                        window.location.href = "pages/dashboard.html"; 
                    }
                }, 1500);
            });
        })
        .catch((error) => {
            console.error(error);
            showMsg("Xatolik", "Bu nickname band yoki tarmoqda xato!", "error");
        });
}

// 7. TIZIMGA KIRISH
function handleLogin() {
    const lNick = document.getElementById('l-nick').value.trim();
    const lPass = document.getElementById('l-pass').value;

    if (!lNick || !lPass) {
        showMsg("Xatolik", "Login va parolni kiriting!", "error");
        return;
    }

    const virtualEmail = lNick.toLowerCase() + "@onque.uz";

    auth.signInWithEmailAndPassword(virtualEmail, lPass)
        .then((userCredential) => {
            const user = userCredential.user;
            
            database.ref('users/' + user.uid).once('value').then((snapshot) => {
                if (snapshot.exists()) {
                    const userData = snapshot.val();
                    
                    localStorage.setItem('userName', userData.fullName);
                    localStorage.setItem('userRole', userData.role);
                    localStorage.setItem('userRegion', userData.region);
                    localStorage.setItem('userDistrict', userData.district);

                    showMsg("Xush kelibsiz!", userData.fullName, "success");
                    
                    setTimeout(() => {
                        if (userData.role === 'doctor') {
                            window.location.href = "pages/doctor_dashboard.html";
                        } else {
                            // BU YERDA booking.html o'rniga dashboard.html qo'yildi
                            window.location.href = "pages/dashboard.html"; 
                        }
                    }, 1000);
                }
            });
        })
        .catch((error) => {
            console.error(error);
            showMsg("Xatolik", "Login yoki parol noto'g'ri!", "error");
        });
}