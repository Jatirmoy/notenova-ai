import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
    apiKey: "AIzaSyBx9NQXAhlcPCjLT0-37lzxmpaEKx5iA0I",
    authDomain: "notenova-ai-a9ebc.firebaseapp.com",
    projectId: "notenova-ai-a9ebc",
    storageBucket: "notenova-ai-a9ebc.firebasestorage.app",
    messagingSenderId: "734712417083",
    appId: "1:734712417083:web:4edf8270ee89543cc7451e"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);