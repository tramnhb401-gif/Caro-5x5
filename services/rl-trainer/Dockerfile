FROM python:3.11-slim
WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY train_onnx.py ./
CMD ["python", "train_onnx.py", "--output", "/models/caro15_v1.onnx"]
