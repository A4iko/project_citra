const video = document.getElementById("camera");
const canvas = document.getElementById("overlay");
const ctx = canvas.getContext("2d");
const startButton = document.getElementById("startCamera");
const stopButton = document.getElementById("stopCamera");
const statusLabel = document.getElementById("cameraStatus");
const placeholder = document.getElementById("cameraPlaceholder");
const emptyResult = document.getElementById("emptyResult");
const resultPanel = document.getElementById("result");
const message = document.getElementById("message");

let stream = null;
let timer = null;
let busy = false;

async function startCamera() {
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Browser tidak mendukung akses kamera. Gunakan HTTPS atau localhost.");
    }
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: "user" }, width: { ideal: 960 }, height: { ideal: 720 } }
    });
    video.srcObject = stream;
    await video.play();
    placeholder.classList.add("hidden");
    startButton.disabled = true;
    stopButton.disabled = false;
    statusLabel.textContent = "Kamera aktif";
    message.textContent = "Arahkan objek ke tengah kamera.";
    timer = setInterval(analyzeFrame, 900);
  } catch (error) {
    message.textContent = error.message || "Tidak dapat mengakses kamera. Periksa izin kamera browser.";
    statusLabel.textContent = "Kamera gagal aktif";
  }
}

function stopCamera() {
  if (timer) clearInterval(timer);
  timer = null;
  if (stream) stream.getTracks().forEach(track => track.stop());
  stream = null;
  video.srcObject = null;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  placeholder.classList.remove("hidden");
  startButton.disabled = false;
  stopButton.disabled = true;
  statusLabel.textContent = "Kamera belum aktif";
  message.textContent = "Kamera dimatikan.";
}

async function analyzeFrame() {
  if (busy || !video.videoWidth) return;
  busy = true;
  try {
    const capture = document.createElement("canvas");
    capture.width = 640;
    capture.height = Math.round(640 * video.videoHeight / video.videoWidth);
    capture.getContext("2d").drawImage(video, 0, 0, capture.width, capture.height);
    const response = await fetch("/detect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: capture.toDataURL("image/jpeg", 0.78) })
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.error || "Deteksi gagal.");
    drawDetections(data.detections, capture.width, capture.height);
    if (data.detections.length) showResult(data.detections[0]);
    else {
      emptyResult.classList.remove("hidden");
      resultPanel.classList.add("hidden");
      message.textContent = "Objek belum terdeteksi. Dekatkan objek dan pastikan pencahayaan cukup.";
    }
  } catch (error) {
    message.textContent = error.message;
  } finally {
    busy = false;
  }
}

function drawDetections(detections, sourceWidth, sourceHeight) {
  const width = video.clientWidth;
  const height = video.clientHeight;
  canvas.width = width;
  canvas.height = height;
  ctx.clearRect(0, 0, width, height);
  const scaleX = width / sourceWidth;
  const scaleY = height / sourceHeight;
  detections.forEach(item => {
    const [x1, y1, x2, y2] = item.box;
    // Video ditampilkan mirror, jadi koordinat kotak ikut dibalik.
    const left = width - x2 * scaleX;
    const top = y1 * scaleY;
    const boxWidth = (x2 - x1) * scaleX;
    const boxHeight = (y2 - y1) * scaleY;
    ctx.strokeStyle = "#71f0b5";
    ctx.lineWidth = 2;
    ctx.strokeRect(left, top, boxWidth, boxHeight);
    ctx.fillStyle = "#71f0b5";
    ctx.font = "12px sans-serif";
    ctx.fillText(item.object, left + 4, Math.max(14, top - 6));
  });
}

function showResult(item) {
  emptyResult.classList.add("hidden");
  resultPanel.classList.remove("hidden");
  const color = item.color;
  document.getElementById("colorPreview").style.background = color.hex;
  document.getElementById("colorName").textContent = color.name;
  document.getElementById("hexCode").textContent = color.hex;
  document.getElementById("objectName").textContent = item.object;
  document.getElementById("confidence").textContent = item.confidence + "%";
  document.getElementById("rgbCode").textContent = color.rgb.join(", ");
  message.textContent = "Warna dominan dihitung dari area tengah objek yang terdeteksi.";
}

document.getElementById("copyHex").addEventListener("click", async () => {
  const hex = document.getElementById("hexCode").textContent;
  try {
    await navigator.clipboard.writeText(hex);
    message.textContent = "Kode warna " + hex + " berhasil disalin.";
  } catch {
    message.textContent = "Kode warna: " + hex;
  }
});

startButton.addEventListener("click", startCamera);
stopButton.addEventListener("click", stopCamera);
window.addEventListener("beforeunload", stopCamera);
