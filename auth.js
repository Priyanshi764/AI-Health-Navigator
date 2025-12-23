// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyAmQiY6rpr82daMw2AL6YbRkuEBR9EXkvc",
  authDomain: "ai-health-navigator-6bad7.firebaseapp.com",
  projectId: "ai-health-navigator-6bad7"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

// Gemini API Key
const GEMINI_API_KEY = "AIzaSyDNz_y9Hn3jomIRP0bhWn7EO_6F6sNFV9w";

// Authentication check function
function requireAuth() {
  return new Promise((resolve, reject) => {
    auth.onAuthStateChanged(user => {
      if (user) {
        resolve(user);
      } else {
        alert("Please login first to access this page");
        window.location.href = "login.html";
        reject(new Error("Not authenticated"));
      }
    });
  });
}



