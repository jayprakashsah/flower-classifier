from flask import Flask, request, jsonify
from flask_cors import CORS
from keras.models import load_model
from PIL import Image, ImageOps
import numpy as np
import io, base64

app = Flask(__name__)
CORS(app)

# Load model and labels
model = load_model("keras_Model.h5", compile=False)
class_names = [line.strip() for line in open("labels.txt", "r").readlines()]

@app.route("/predict", methods=["POST"])
def predict():
    data = request.get_json()
    if "image" not in data:
        return jsonify({"error": "No image data received"})

    # Decode base64 image
    image_data = data["image"].split(",")[1]
    image = Image.open(io.BytesIO(base64.b64decode(image_data))).convert("RGB")

    # Preprocess image
    size = (224, 224)
    image = ImageOps.fit(image, size, Image.Resampling.LANCZOS)
    image_array = np.asarray(image).astype(np.float32)
    normalized_image = (image_array / 127.5) - 1
    data = np.ndarray(shape=(1, 224, 224, 3), dtype=np.float32)
    data[0] = normalized_image

    # Prediction
    prediction = model.predict(data)[0]

    # Get top 3 predictions
    top_indices = prediction.argsort()[-3:][::-1]
    top_labels = [class_names[i] for i in top_indices]
    top_confidences = [float(prediction[i]) for i in top_indices]

    # Prepare response
    return jsonify({
        "class": top_labels[0],
        "confidence": top_confidences[0],
        "top3_labels": top_labels,
        "top3_confidences": [round(c * 100, 2) for c in top_confidences]
    })

if __name__ == "__main__":
    app.run(debug=True, port=5001)