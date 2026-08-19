FROM python:3.12-slim

# Python 3.12 is the standard version for this project
# Minimum required: Python 3.12+

WORKDIR /app

# Install dependencies. requirements/backend.txt - not the master
# requirements.txt (which also pulls in requirements/ml.txt's full
# research toolchain: torchvision, OpenCV, matplotlib, TensorBoard, ONNX,
# LPIPS, MLflow, ... plus requirements/dev.txt's pytest/ruff/bandit
# tooling). This image runs the FastAPI dashboard backend, which imports
# mlflow/cv2 only inside try/except ImportError blocks and degrades those
# features to "unavailable" without them - installing the full ml.txt set
# turned a normal build into a 30+ minute multi-GB download. Use
# requirements/ml.txt separately for the RL/RUL training scripts
# (train_ppo.py, train_sac.py, etc.).
#
# torch itself IS installed below (from the CPU-only wheel index, not the
# default CUDA build) because PredictionService's LSTM/Transformer/CNN-LSTM
# RUL inference (src/rul_prediction/models.py) requires it directly - the
# Equipment Monitoring / RUL pages would otherwise only ever show "RUL
# unavailable". The CPU-only wheel keeps this a few hundred MB instead of
# the multi-GB CUDA build, since this image never uses a GPU.
COPY requirements ./requirements
RUN pip install --no-cache-dir -r requirements/backend.txt \
    && pip install --no-cache-dir torch>=2.5.1,<2.6.0 --index-url https://download.pytorch.org/whl/cpu

# Copy entire project structure
COPY . .

# Set default environment variables
ENV PYTHONPATH=/app
ENV KAFKA_BOOTSTRAP_SERVERS=localhost:9092