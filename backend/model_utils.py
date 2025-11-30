# backend/model_utils.py
import numpy as np
from tensorflow.keras.models import load_model
from PIL import Image, ImageOps
import io
import os

MODEL_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "model", "keras_Model.h5")
LABELS_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "model", "labels.txt")

# Load model once
model = load_model(MODEL_PATH, compile=False)

# Load labels as stripped strings
with open(LABELS_PATH, "r") as f:
    raw_labels = [line.strip() for line in f.readlines()]
# Teachable Machine sometimes prefixes labels, adjust if necessary
# Example label lines might be "0 Rose" or "rose". We'll try to clean:
class_names = []
for line in raw_labels:
    # remove leading index + spaces like "0 " if present
    parts = line.split()
    if len(parts) > 1 and parts[0].isdigit():
        class_names.append(" ".join(parts[1:]))
    else:
        class_names.append(line)

# Preprocess function: takes PIL.Image or bytes -> numpy array ready for model
def preprocess_image(image_bytes, target_size=(224, 224)):
    # Open image from bytes
    image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    # Resize and crop to square center 224x224 as teachable machine expects
    image = ImageOps.fit(image, target_size, Image.Resampling.LANCZOS)
    image_array = np.asarray(image).astype(np.float32)
    # Normalize as in the example: (x / 127.5) - 1
    normalized = (image_array / 127.5) - 1.0
    # Model expects shape (1,224,224,3)
    data = np.expand_dims(normalized, axis=0)
    return data

def predict_from_bytes(image_bytes):
    data = preprocess_image(image_bytes)
    prediction = model.predict(data)
    # prediction is [ [p0, p1, ...] ]
    index = int(np.argmax(prediction[0]))
    confidence = float(prediction[0][index])
    label = class_names[index] if index < len(class_names) else f"class_{index}"
    # return tidy JSON-friendly dict
    return {
        "label": label,
        "confidence": confidence,
        "raw_scores": prediction[0].tolist()
    }