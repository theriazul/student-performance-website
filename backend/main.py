import os
from pathlib import Path
from typing import Any

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = Path(os.getenv("MODEL_PATH", BASE_DIR / "models" / "final_svm_model.joblib"))

FEATURES = [
    "school", "sex", "age", "address", "famsize", "Pstatus", "Medu", "Fedu",
    "Mjob", "Fjob", "reason", "guardian", "traveltime", "studytime", "failures",
    "schoolsup", "famsup", "fatherd", "activities", "nursery", "higher",
    "internet", "romantic", "famrel", "freetime", "goout", "Dalc", "Walc",
    "health", "absences"
]
CATEGORIES = {
    "school": ["GP", "MS"], "sex": ["F", "M"], "address": ["R", "U"],
    "famsize": ["GT3", "LE3"], "Pstatus": ["A", "T"],
    "Mjob": ["at_home", "health", "other", "services", "teacher"],
    "Fjob": ["at_home", "health", "other", "services", "teacher"],
    "reason": ["course", "home", "other", "reputation"],
    "guardian": ["father", "mother", "other"],
    "schoolsup": ["no", "yes"], "famsup": ["no", "yes"],
    "fatherd": ["no", "yes"], "activities": ["no", "yes"],
    "nursery": ["no", "yes"], "higher": ["no", "yes"],
    "internet": ["no", "yes"], "romantic": ["no", "yes"]
}
RANGES = {
    "age": (15, 22), "Medu": (0, 4), "Fedu": (0, 4), "traveltime": (1, 4),
    "studytime": (1, 4), "failures": (0, 3), "famrel": (1, 5),
    "freetime": (1, 5), "goout": (1, 5), "Dalc": (1, 5), "Walc": (1, 5),
    "health": (1, 5), "absences": (0, 32)
}

app = FastAPI(
    title="Student Performance Research API",
    description="Research demonstration API. Do not use for high-stakes decisions.",
    version="1.0.0"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Public static GitHub Pages frontend; restrict to your exact site URL for production.
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"]
)

model = None
model_error = None
try:
    if MODEL_PATH.exists():
        model = joblib.load(MODEL_PATH)
    else:
        model_error = f"Model file not found at {MODEL_PATH}"
except Exception as exc:
    model_error = f"Could not load model: {type(exc).__name__}: {exc}"


class PredictionRequest(BaseModel):
    features: dict[str, Any] = Field(..., description="Exactly 30 dataset input features")


@app.get("/")
def root():
    return {"service": "Student Performance Research API", "docs": "/docs", "health": "/health"}


@app.get("/health")
def health():
    return {"status": "ok" if model is not None else "model_unavailable", "model_loaded": model is not None, "model_error": model_error}


@app.post("/predict")
def predict(request: PredictionRequest):
    if model is None:
        raise HTTPException(status_code=503, detail="Model is not loaded. Add final_svm_model.joblib to backend/models/ and redeploy.")

    received = request.features
    missing = [name for name in FEATURES if name not in received]
    extra = [name for name in received if name not in FEATURES]
    if missing or extra:
        raise HTTPException(status_code=422, detail={"missing_features": missing, "unexpected_features": extra})

    clean = {}
    for name in FEATURES:
        value = received[name]
        if name in CATEGORIES:
            if value not in CATEGORIES[name]:
                raise HTTPException(status_code=422, detail=f"Invalid value for {name}. Allowed values: {CATEGORIES[name]}")
            clean[name] = value
        else:
            try:
                number = float(value)
            except (TypeError, ValueError):
                raise HTTPException(status_code=422, detail=f"{name} must be numeric")
            low, high = RANGES[name]
            if not number.is_integer() or not low <= number <= high:
                raise HTTPException(status_code=422, detail=f"{name} must be an integer from {low} to {high}")
            clean[name] = int(number)

    try:
        frame = pd.DataFrame([[clean[name] for name in FEATURES]], columns=FEATURES)
        output = model.predict(frame)[0]
        prediction = str(output)
        if prediction not in ("Pass", "Below-pass"):
            raise ValueError(f"Unexpected model label: {prediction}")
        return {
            "prediction": prediction,
            "notice": "Experimental research output only. Human review is required; not for high-stakes decisions."
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Model prediction failed: {type(exc).__name__}: {exc}")
