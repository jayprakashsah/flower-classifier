const fileInput = document.getElementById('fileInput');
const uploadBtn = document.getElementById('uploadBtn');
const cameraBtn = document.getElementById('cameraBtn');
const clearBtn = document.getElementById('clearBtn');
const predictBtn = document.getElementById('predictBtn');
const previewImage = document.getElementById('previewImage');
const camera = document.getElementById('camera');
const snapshot = document.getElementById('snapshot');
const result = document.getElementById('result');
const chartCanvas = document.getElementById('confidenceChart');
const langBtn = document.getElementById('langBtn');
const title = document.getElementById('title');
const subtitle = document.getElementById('subtitle');

let imageData = null;
let stream = null;
let chart = null;
let language = "en";

// 🌍 Multi-language Support
const translations = {
  en: {
    title: "🌼 Flower Classifier AI",
    subtitle: "Upload or capture a flower photo, and our AI will identify it!",
    upload: "📂 Upload Flower Image",
    capture: "📸 Capture Using Camera",
    clear: "🧹 Clear",
    detect: "🔍 Detect Flower"
  },
  hi: {
    title: "🌸 फूल पहचानने वाला एआई",
    subtitle: "फूल की तस्वीर अपलोड या कैप्चर करें, और हमारा एआई इसे पहचान लेगा!",
    upload: "📂 फूल की तस्वीर अपलोड करें",
    capture: "📸 कैमरे से फोटो लें",
    clear: "🧹 साफ करें",
    detect: "🔍 फूल पहचानें"
  }
};

langBtn.onclick = () => {
  language = language === "en" ? "hi" : "en";
  const t = translations[language];
  title.textContent = t.title;
  subtitle.textContent = t.subtitle;
  uploadBtn.textContent = t.upload;
  cameraBtn.textContent = t.capture;
  clearBtn.textContent = t.clear;
  predictBtn.textContent = t.detect;
  langBtn.textContent = language === "en" ? "🌐 English" : "🌐 हिंदी";
};

// 📂 Upload Image
uploadBtn.onclick = () => fileInput.click();
fileInput.onchange = e => {
  const file = e.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = () => {
      previewImage.src = reader.result;
      previewImage.hidden = false;
      camera.hidden = true;
      snapshot.hidden = true;
      imageData = reader.result;
    };
    reader.readAsDataURL(file);
  }
};

// 📸 Camera Capture
cameraBtn.onclick = async () => {
  if (!stream) {
    stream = await navigator.mediaDevices.getUserMedia({ video: true });
    camera.srcObject = stream;
    camera.hidden = false;
    previewImage.hidden = true;
    snapshot.hidden = true;
  } else {
    const ctx = snapshot.getContext('2d');
    snapshot.width = camera.videoWidth;
    snapshot.height = camera.videoHeight;
    ctx.drawImage(camera, 0, 0);
    imageData = snapshot.toDataURL('image/png');
    snapshot.hidden = false;
    camera.hidden = true;
    stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
};

// 🧹 Clear
clearBtn.onclick = () => {
  previewImage.hidden = true;
  snapshot.hidden = true;
  camera.hidden = true;
  result.innerHTML = '';
  imageData = null;
  chartCanvas.hidden = true;
};

// 🔍 Predict
predictBtn.onclick = async () => {
  if (!imageData) {
    alert("Please upload or capture an image first!");
    return;
  }

  result.innerHTML = "Predicting... 🌸";

  const response = await fetch("http://127.0.0.1:5001/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image: imageData })
  });

  const data = await response.json();
  result.innerHTML = `🌺 <b>${data.class}</b> <br> Confidence: ${(data.confidence * 100).toFixed(2)}%`;

  // Chart
  const labels = data.top3_labels;
  const confidences = data.top3_confidences;

  chartCanvas.hidden = false;
  if (chart) chart.destroy();
  chart = new Chart(chartCanvas, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Confidence (%)',
        data: confidences,
        backgroundColor: ['#f472b6', '#c084fc', '#a78bfa']
      }]
    },
    options: {
      scales: { y: { beginAtZero: true, max: 100 } },
      plugins: { legend: { display: false } }
    }
  });
};