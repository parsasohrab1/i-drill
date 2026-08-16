FROM python:3.12-slim

# Python 3.12 is the standard version for this project
# Minimum required: Python 3.12+

WORKDIR /app

# Install dependencies. Only requirements/backend.txt - not the master
# requirements.txt (which also pulls in requirements/ml.txt's full
# PyTorch+CUDA/MLflow/OpenCV/scikit-* research toolchain and
# requirements/dev.txt's pytest/ruff/bandit tooling). This image runs the
# FastAPI dashboard backend, which imports torch/mlflow/cv2 only inside
# try/except ImportError blocks and degrades those features to
# "unavailable" without them - it doesn't need either set to serve the
# dashboard, and installing them turned a normal build into a 30+ minute
# multi-GB download. Use requirements/ml.txt separately for the RL/RUL
# training scripts (train_ppo.py, train_sac.py, etc.), which do need it.
COPY requirements ./requirements
RUN pip install --no-cache-dir -r requirements/backend.txt

# Copy entire project structure
COPY . .

# Set default environment variables
ENV PYTHONPATH=/app
ENV KAFKA_BOOTSTRAP_SERVERS=localhost:9092