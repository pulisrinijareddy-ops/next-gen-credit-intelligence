from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import joblib
import pandas as pd

# ---------------------------------
# CREATE FASTAPI APPLICATION
# ---------------------------------
app = FastAPI(
    title="Next-Gen Credit Intelligence API",
    description="AI-Powered Credit Risk Assessment",
    version="1.0.0"
)

# ---------------------------------
# CORS CONFIGURATION
# ---------------------------------
# Allow React frontend on both possible Vite ports
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------
# LOAD TRAINED MODEL
# ---------------------------------
model = joblib.load("credit_risk_model.pkl")


# ---------------------------------
# HOME ENDPOINT
# ---------------------------------
@app.get("/")
def home():
    return {
        "message": "Next-Gen Credit Intelligence API is running",
        "model": "Random Forest",
        "status": "connected"
    }


# ---------------------------------
# CREDIT PREDICTION ENDPOINT
# ---------------------------------
@app.post("/predict")
def predict(customer: dict):

    # Convert customer information into DataFrame
    data = pd.DataFrame([customer])

    # Arrange columns in exactly the same order
    # used during model training
    data = data[model.feature_names_in_]

    # ---------------------------------
    # MODEL PREDICTION
    # ---------------------------------
    probability = model.predict_proba(data)[0][1]

    # Convert probability to percentage
    default_probability = probability * 100

    # Risk score
    # Higher score = lower risk
    risk_score = 100 - default_probability

    # ---------------------------------
    # RISK CLASSIFICATION
    # ---------------------------------
    if default_probability < 20:
        risk_level = "LOW"
        decision = "APPROVE"

    elif default_probability < 50:
        risk_level = "MEDIUM"
        decision = "REVIEW"

    else:
        risk_level = "HIGH"
        decision = "REJECT"

    # ---------------------------------
    # RETURN RESULT
    # ---------------------------------
    return {
        "default_probability": round(default_probability, 2),
        "risk_score": round(risk_score, 2),
        "risk_level": risk_level,
        "decision": decision
    }