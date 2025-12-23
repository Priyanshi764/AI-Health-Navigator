/************ 1. FIREBASE CONFIG ************/
const firebaseConfig = {
  apiKey: "AIzaSyAmQiY6rpr82daMw2AL6YbRkuEBR9EXkvc",
  authDomain: "ai-health-navigator-6bad7.firebaseapp.com",
  projectId: "ai-health-navigator-6bad7"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firestore
const db = firebase.firestore();

const auth = firebase.auth();

document.getElementById("signupBtn").addEventListener("click", async () => {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  try {
    await auth.createUserWithEmailAndPassword(email, password);
    document.getElementById("authStatus").innerText = "✅ Signed up successfully";
  } catch (err) {
    document.getElementById("authStatus").innerText = err.message;
  }
});

document.getElementById("loginBtn").addEventListener("click", async () => {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  try {
    await auth.signInWithEmailAndPassword(email, password);
    document.getElementById("authStatus").innerText = "✅ Logged in";
  } catch (err) {
    document.getElementById("authStatus").innerText = err.message;
  }
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await auth.signOut();
  document.getElementById("authStatus").innerText = "👋 Logged out";
});




/************ 2. GEMINI API KEY ************/
const GEMINI_API_KEY = "AIzaSyCvw0gWJTi5YuAMTxFLy7NxWwvdN3i6SVY";

/************ 3. MAIN FUNCTION ************/
async function checkHealth() {
  const symptoms = document.getElementById("symptoms").value;

  if (!symptoms) {
    alert("Please enter your symptoms");
    return;
  }

  // Save to Firestore
  await db.collection("symptom_logs").add({
    symptoms: symptoms,
    createdAt: new Date()
  });

  try {
    const response = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.0-pro:generateContent?key=${GEMINI_API_KEY}`,

  {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: `
You are an AI health assistant for students.

Classify symptoms into:
1. Visit a Doctor
2. Talk to a Counselor
3. Home Care & Rest

Rules:
- Do NOT diagnose
- Use simple language

Symptoms:
${symptoms}
              `
            }
          ]
        }
      ]
    })
  }
);


    const data = await response.json();

    // ✅ SAFE CHECK
    if (!data.candidates || !data.candidates.length) {
      document.getElementById("result").innerText =
        "⚠️ AI could not generate a response. Please try again.";
      return;
    }

    document.getElementById("result").innerText =
      data.candidates[0].content.parts[0].text;

  } catch (error) {
    console.error(error);
    document.getElementById("result").innerText =
      "❌ Error connecting to AI service. Please try later.";
  }
}


/************ 4. MENTAL HEALTH CHECK-IN ************/
function submitCheckin() {
  const mood = document.getElementById("mood").value;
  const sleep = document.getElementById("sleep").value;
  const stress = document.getElementById("stress").value;

  if (!sleep) {
    alert("Please enter sleep hours");
    return;
  }

  if (!currentUser) {
  alert("Please login first");
  return;
}

db.collection("checkins").add({
  userId: currentUser.uid,
  mood,
  sleep,
  stress,
  timestamp: firebase.firestore.FieldValue.serverTimestamp()
});


  document.getElementById("checkinResult").innerText =
    "✅ Check-in saved. Take care of yourself 💙";
}

const canvas = document.getElementById("symptomCanvas");
const ctx = canvas.getContext("2d");
let drawing = false;

canvas.addEventListener("mousedown", () => drawing = true);
canvas.addEventListener("mouseup", () => drawing = false);
canvas.addEventListener("mousemove", draw);

function draw(e) {
  if (!drawing) return;
  ctx.fillStyle = "red";
  ctx.beginPath();
  ctx.arc(e.offsetX, e.offsetY, 3, 0, Math.PI * 2);
  ctx.fill();
}

function clearCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}
async function analyzeSketch() {
  document.getElementById("sketchResult").innerText =
    "Analyzing sketch...";

  const prompt = `
You are a wellness assistant.

A student has drawn areas where they feel discomfort or stress.
Based on the drawing pattern (general interpretation only),
explain what it could mean in a non-medical, supportive way.

Rules:
- Do NOT diagnose
- Do NOT mention diseases
- Give general wellness advice
`;

  try {
    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=YOUR_API_KEY",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      }
    );

    const data = await res.json();
    document.getElementById("sketchResult").innerText =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Could not analyze the sketch right now.";
  } catch (err) {
    document.getElementById("sketchResult").innerText =
      "Error analyzing sketch.";
  }
}

let recognition;
let transcript = "";

function startVoiceAnalysis() {
  transcript = "";
  recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
  recognition.lang = "en-US";
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onresult = (event) => {
    transcript = "";
    for (let i = 0; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    document.getElementById("transcriptText").innerText =
      "📝 Transcript: " + transcript;
  };

  recognition.start();
  document.getElementById("voiceStatus").innerText = "🎙️ Listening...";
}


function stopVoiceAnalysis() {
  recognition.stop();
  document.getElementById("voiceStatus").innerText = "⏹️ Processing voice...";
  analyzeVoiceWithAI(transcript);
}

async function analyzeVoiceWithAI(text) {
  if (!text || text.length < 5) {
    document.getElementById("voiceResult").innerText =
      "Please speak a bit more for analysis.";
    return;
  }

  const prompt = `
You are a student wellness AI assistant.

Analyze the student's spoken text and return the result in this EXACT format:

Stress Level: Calm | Moderate Stress | High Stress
Emotion: one word (calm, anxious, overwhelmed, happy, neutral)
Confidence: number between 0 and 100
Message: short supportive advice

Rules:
- Do NOT diagnose diseases
- This is NOT medical advice
- Be student-friendly

Student speech:
"${text}"
`;


  try {
    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=YOUR_API_KEY",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      }
    );

    const data = await res.json();
    const output =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Unable to analyze voice right now.";

    document.getElementById("voiceResult").innerText = output;


  } catch (error) {
    document.getElementById("voiceResult").innerText =
      "AI analysis failed.";
  }
  await db.collection("voiceStressLogs").add({
  transcript: text,
  aiResult: output,
  timestamp: firebase.firestore.FieldValue.serverTimestamp()
});

}

document.addEventListener("DOMContentLoaded", () => {
  const startBtn = document.getElementById("startVoiceBtn");
  const stopBtn = document.getElementById("stopVoiceBtn");

  if (startBtn && stopBtn) {
    startBtn.addEventListener("click", startVoiceAnalysis);
    stopBtn.addEventListener("click", stopVoiceAnalysis);
  }
});

let currentUser = null;

auth.onAuthStateChanged(user => {
  if (user) {
    currentUser = user;
    console.log("Logged in:", user.uid);
  } else {
    currentUser = null;
    console.log("No user logged in");
  }
});
