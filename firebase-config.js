// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyChhGLSzSddbT8LWpdmIhkMEdcHV62sEi4",
  authDomain: "post-system-3089e.firebaseapp.com",
  projectId: "post-system-3089e",
  storageBucket: "post-system-3089e.appspot.com",
  messagingSenderId: "615695984629",
  appId: "1:615695984629:web:0f66ece880b32b47f162bc",
  measurementId: "G-8SJ3NNDZJQ"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Firebase services
const auth = firebase.auth();
const db = firebase.firestore();
