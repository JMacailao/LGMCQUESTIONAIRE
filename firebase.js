// One place for the Firebase SDK version and setup
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
export * from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
export const configured = !String(firebaseConfig.apiKey || "").startsWith("PASTE");
export const app = configured ? initializeApp(firebaseConfig) : null;
export const db = configured ? getFirestore(app) : null;
