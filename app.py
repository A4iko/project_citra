import base64
import os
import re

import cv2
import numpy as np
from flask import Flask, jsonify, render_template, request
from ultralytics import YOLO

app = Flask(__name__)
MODEL_NAME = os.getenv("YOLO_MODEL", "yolov8n.pt")
model = YOLO(MODEL_NAME)

COLOR_PALETTE = {
    "Merah": (255, 0, 0),
    "Merah tua": (139, 0, 0),
    "Oranye": (255, 140, 0),
    "Kuning": (255, 255, 0),
    "Hijau": (0, 180, 0),
    "Hijau muda": (144, 238, 144),
    "Biru": (0, 90, 255),
    "Biru muda": (100, 180, 255),
    "Ungu": (140, 50, 180),
    "Pink": (255, 105, 180),
    "Cokelat": (139, 90, 43),
    "Hitam": (25, 25, 25),
    "Putih": (245, 245, 245),
    "Abu-abu": (128, 128, 128),
}


def decode_image(data_url):
    match = re.match(r"^data:image/\w+;base64,(.+)$", data_url)
    if not match:
        raise ValueError("Format gambar tidak valid.")
    raw = base64.b64decode(match.group(1))
    image = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError("Gambar tidak dapat dibaca.")
    return image


def dominant_color(image):
    height, width = image.shape[:2]
    # Area tengah membantu mengurangi latar belakang di sekitar objek.
    x1, x2 = int(width * 0.2), max(int(width * 0.8), 1)
    y1, y2 = int(height * 0.2), max(int(height * 0.8), 1)
    sample = image[y1:y2, x1:x2]
    if sample.size == 0:
        sample = image

    pixels = cv2.cvtColor(sample, cv2.COLOR_BGR2RGB).reshape(-1, 3)
    if len(pixels) > 5000:
        rng = np.random.default_rng(42)
        pixels = pixels[rng.choice(len(pixels), 5000, replace=False)]

    pixels = np.float32(pixels)
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0)
    _, labels, centers = cv2.kmeans(pixels, 1, None, criteria, 3, cv2.KMEANS_PP_CENTERS)
    rgb = tuple(int(round(v)) for v in centers[0])
    color_name = min(
        COLOR_PALETTE,
        key=lambda name: sum((rgb[i] - COLOR_PALETTE[name][i]) ** 2 for i in range(3)),
    )
    hex_code = "#{:02X}{:02X}{:02X}".format(*rgb)
    return {"name": color_name, "hex": hex_code, "rgb": list(rgb)}


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/detect", methods=["POST"])
def detect():
    payload = request.get_json(silent=True) or {}
    try:
        frame = decode_image(payload.get("image", ""))
        height, width = frame.shape[:2]
        results = model.predict(frame, imgsz=640, conf=0.35, verbose=False)
        detections = []

        for result in results:
            for box in result.boxes:
                x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())
                x1, y1 = max(0, x1), max(0, y1)
                x2, y2 = min(width, x2), min(height, y2)
                if x2 <= x1 or y2 <= y1:
                    continue

                crop = frame[y1:y2, x1:x2]
                color = dominant_color(crop)
                class_id = int(box.cls[0].item())
                detections.append({
                    "object": model.names[class_id],
                    "confidence": round(float(box.conf[0].item()) * 100, 1),
                    "box": [x1, y1, x2, y2],
                    "color": color,
                })

        detections.sort(key=lambda item: item["confidence"], reverse=True)
        return jsonify({"success": True, "detections": detections})
    except (ValueError, TypeError) as error:
        return jsonify({"success": False, "error": str(error)}), 400
    except Exception as error:
        app.logger.exception("Detection failed")
        return jsonify({"success": False, "error": "Proses deteksi gagal. Periksa log server."}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "5000")), debug=False)
