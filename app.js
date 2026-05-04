// ===========================
// FIREBASE SETUP
// ===========================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.11.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, GoogleAuthProvider, signInWithPopup } from "https://www.gstatic.com/firebasejs/10.11.0/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.11.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDLpNNSzYPRLTWI4CIc7j8oKnKGRDi3zY4",
  authDomain: "smart-health-89df4.firebaseapp.com",
  projectId: "smart-health-89df4",
  storageBucket: "smart-health-89df4.firebasestorage.app",
  messagingSenderId: "815846209806",
  appId: "1:815846209806:web:1089210404b5cdaaec7f5f"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();


// ===========================
// HELPER FUNCTIONS
// ===========================
function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const p1 = Array(4).fill(0).map(() => chars[Math.floor(Math.random() * chars.length)]).join('');
  const p2 = Array(4).fill(0).map(() => chars[Math.floor(Math.random() * chars.length)]).join('');
  return p1 + '-' + p2;
}

function defaultData(name, email) {
  return {
    name: name || 'New Patient',
    age: '', gender: '', city: '',
    blood: '', phone: '', emg: '',
    height: '', weight: '', insurance: '',
    allergies: [], meds: [], conditions: [], vaccines: [],
    visits: [],
    accessCode: generateCode(),
    email: email
  };
}

function showApp() {
  document.getElementById('authScreen').style.display = 'none';
  document.getElementById('mainApp').style.display = 'block';
}

function showAuth() {
  document.getElementById('authScreen').style.display = 'block';
  document.getElementById('mainApp').style.display = 'none';
}

function showAuthError(msg) {
  const el = document.getElementById('authError');
  el.textContent = msg;
  el.style.display = 'block';
}


// ===========================
// AUTH STATE LISTENER
// watches if user is logged in or not
// ===========================
onAuthStateChanged(auth, async (user) => {
  if (user) {
    // User is logged in — load their data
    const docRef = doc(db, 'patients', user.uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      window.state = docSnap.data();
    } else {
      // First time user — create default profile
      const name = user.displayName || user.email.split('@')[0];
      window.state = defaultData(name, user.email);
      await setDoc(docRef, window.state);
    }
    showApp();
    renderProfile();
  } else {
    // No user — show login screen
    showAuth();
  }
});


// ===========================
// SIGN UP
// ===========================
window.doSignUp = async function () {
  const name = document.getElementById('authName').value.trim();
  const email = document.getElementById('authEmail').value.trim();
  const password = document.getElementById('authPassword').value.trim();

  if (!name || !email || !password) {
    showAuthError('Please fill in all fields');
    return;
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const data = defaultData(name, email);
    await setDoc(doc(db, 'patients', cred.user.uid), data);
    window.state = data;
  } catch (e) {
    showAuthError(e.message.replace('Firebase: ', ''));
  }
};


// ===========================
// SIGN IN
// ===========================
window.doSignIn = async function () {
  const email = document.getElementById('authEmail').value.trim();
  const password = document.getElementById('authPassword').value.trim();

  if (!email || !password) {
    showAuthError('Please enter email and password');
    return;
  }

  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (e) {
    showAuthError('Invalid email or password');
  }
};


// ===========================
// GOOGLE SIGN IN
// ===========================
window.doGoogleSignIn = async function () {
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (e) {
    showAuthError(e.message.replace('Firebase: ', ''));
  }
};


// ===========================
// SIGN OUT
// ===========================
window.doSignOut = async function () {
  await signOut(auth);
};


// ===========================
// SWITCH AUTH TAB
// ===========================
window.switchTab = function (mode) {
  const signinTab = document.getElementById('signinTab');
  const signupTab = document.getElementById('signupTab');
  const nameInput = document.getElementById('authName');
  const authBtn = document.getElementById('authBtn');
  document.getElementById('authError').style.display = 'none';

  if (mode === 'signup') {
    signupTab.classList.add('active');
    signinTab.classList.remove('active');
    nameInput.style.display = 'block';
    authBtn.textContent = 'Create Account';
    authBtn.onclick = doSignUp;
  } else {
    signinTab.classList.add('active');
    signupTab.classList.remove('active');
    nameInput.style.display = 'none';
    authBtn.textContent = 'Sign In';
    authBtn.onclick = doSignIn;
  }
};


// ===========================
// SHOW TAB
// ===========================
window.showTab = function (t, btn) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
  document.getElementById(t).classList.add('active');
  if (btn) btn.classList.add('active');
  if (t === 'qr') drawQR();
  if (t === 'edit') populateEdit();
  if (t === 'profile') renderProfile();
};


// ===========================
// RENDER PROFILE
// ===========================
function renderProfile() {
  const s = window.state;
  if (!s) return;

  document.getElementById('profileName').textContent = s.name || 'Add your name';
  document.getElementById('profileSub').textContent = [s.age ? s.age + ' yrs' : '', s.gender, s.city].filter(Boolean).join(' • ');
  document.getElementById('profileBlood').textContent = 'Blood Group: ' + (s.blood || 'Not set');
  document.getElementById('profileCode').textContent = 'Access Code: ' + (s.accessCode || '');
}


// ===========================
// DRAW QR CODE
// ===========================
function drawQR() {
  const s = window.state;
  if (!s || !s.accessCode) return;

  const inner = document.getElementById('qrInner');
  inner.innerHTML = '';
  document.getElementById('qrCodeText').textContent = s.accessCode;

  new QRCode(inner, {
    text: 'SMARTHEALTH:' + s.accessCode,
    width: 170,
    height: 170,
    colorDark: '#0F6E56',
    colorLight: '#ffffff',
    correctLevel: QRCode.CorrectLevel.H
  });
}


// ===========================
// REGENERATE QR CODE
// ===========================
window.regenCode = async function () {
  const user = auth.currentUser;
  if (!user) return;
  window.state.accessCode = generateCode();
  await setDoc(doc(db, 'patients', user.uid), window.state);
  document.getElementById('qrCodeText').textContent = window.state.accessCode;
  drawQR();
};


// ===========================
// POPULATE EDIT FORM
// ===========================
function populateEdit() {
  const s = window.state;
  if (!s) return;
  document.getElementById('eName').value = s.name || '';
  document.getElementById('eAge').value = s.age || '';
  document.getElementById('ePhone').value = s.phone || '';
  document.getElementById('eBlood').value = s.blood || '';
  document.getElementById('eEmg').value = s.emg || '';
  document.getElementById('eCity').value = s.city || '';
}


// ===========================
// SAVE PROFILE TO FIREBASE
// ===========================
window.saveProfile = async function () {
  const user = auth.currentUser;
  if (!user) return;

  window.state.name = document.getElementById('eName').value;
  window.state.age = document.getElementById('eAge').value;
  window.state.phone = document.getElementById('ePhone').value;
  window.state.blood = document.getElementById('eBlood').value;
  window.state.emg = document.getElementById('eEmg').value;
  window.state.city = document.getElementById('eCity').value;

  try {
    await setDoc(doc(db, 'patients', user.uid), window.state);
    const msg = document.getElementById('saveMsg');
    msg.style.display = 'block';
    setTimeout(() => msg.style.display = 'none', 3000);
    renderProfile();
  } catch (e) {
    alert('Error saving: ' + e.message);
  }
};


// ===========================
// HOSPITAL PATIENT LOOKUP
// ===========================
window.lookupPatient = async function () {
  const code = document.getElementById('scanInput').value.toUpperCase().trim();
  const result = document.getElementById('scanResult');

  if (!code) return;

  result.innerHTML = '<p style="color:#6b6b6b;margin-top:1rem">Searching...</p>';

  try {
    const q = query(collection(db, 'patients'), where('accessCode', '==', code));
    const snap = await getDocs(q);

    if (snap.empty) {
      result.innerHTML = '<p style="color:#A32D2D;margin-top:1rem">No patient found. Please check the code.</p>';
      return;
    }

    const p = snap.docs[0].data();
    result.innerHTML = `
      <div style="margin-top:1rem;padding:1rem;background:#E1F5EE;border-radius:8px;border-left:3px solid #1D9E75">
        <p style="font-size:11px;font-weight:600;color:#0F6E56;text-transform:uppercase;margin-bottom:4px">Patient Verified ✓</p>
        <p style="font-size:15px;font-weight:600">${p.name}</p>
        <p style="font-size:13px;color:#5F5E5A">${p.age} yrs • ${p.gender} • Blood: ${p.blood}</p>
      </div>
      <div style="margin-top:8px;padding:10px;background:#FAECE7;border-radius:8px;border-left:3px solid #D85A30;font-size:13px;color:#993C1D">
        ⚠ <strong>Allergies:</strong> ${p.allergies?.join(', ') || 'None'}
      </div>
      <div style="margin-top:8px;padding:10px;background:#E6F1FB;border-radius:8px;border-left:3px solid #378ADD;font-size:13px;color:#185FA5">
        💊 <strong>Medications:</strong> ${p.meds?.join(', ') || 'None'}
      </div>
      <div style="margin-top:8px;padding:10px;background:#f5f5f3;border-radius:8px;font-size:13px">
        <strong>Conditions:</strong> ${p.conditions?.join(', ') || 'None'}<br/>
        <strong>Emergency Contact:</strong> ${p.emg || '—'} • ${p.phone || '—'}<br/>
        <strong>Insurance:</strong> ${p.insurance || '—'}
      </div>
      <p style="font-size:11px;color:#6b6b6b;text-align:center;margin-top:8px">Access logged at ${new Date().toLocaleTimeString()}</p>
    `;
  } catch (e) {
    result.innerHTML = `<p style="color:#A32D2D;margin-top:1rem">Error: ${e.message}</p>`;
  }
};