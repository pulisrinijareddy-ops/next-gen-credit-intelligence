import pandas as pd
import joblib

# -----------------------------
# 1. Load trained model
# -----------------------------
model = joblib.load("credit_risk_model.pkl")

# -----------------------------
# 2. Feature names
# -----------------------------
features = [
    "LIMIT_BAL",
    "SEX",
    "EDUCATION",
    "MARRIAGE",
    "AGE",
    "PAY_0",
    "PAY_2",
    "PAY_3",
    "PAY_4",
    "PAY_5",
    "PAY_6",
    "BILL_AMT1",
    "BILL_AMT2",
    "BILL_AMT3",
    "BILL_AMT4",
    "BILL_AMT5",
    "BILL_AMT6",
    "PAY_AMT1",
    "PAY_AMT2",
    "PAY_AMT3",
    "PAY_AMT4",
    "PAY_AMT5",
    "PAY_AMT6"
]

# -----------------------------
# 3. Sample customer
# -----------------------------
customer = {
    "LIMIT_BAL": 200000,
    "SEX": 2,
    "EDUCATION": 2,
    "MARRIAGE": 1,
    "AGE": 30,
    "PAY_0": 0,
    "PAY_2": 0,
    "PAY_3": 0,
    "PAY_4": 0,
    "PAY_5": 0,
    "PAY_6": 0,
    "BILL_AMT1": 30000,
    "BILL_AMT2": 28000,
    "BILL_AMT3": 27000,
    "BILL_AMT4": 26000,
    "BILL_AMT5": 25000,
    "BILL_AMT6": 24000,
    "PAY_AMT1": 5000,
    "PAY_AMT2": 5000,
    "PAY_AMT3": 5000,
    "PAY_AMT4": 5000,
    "PAY_AMT5": 5000,
    "PAY_AMT6": 5000
}

customer_df = pd.DataFrame([customer])

# -----------------------------
# 4. Predict default probability
# -----------------------------
default_probability = model.predict_proba(customer_df)[0][1]

# -----------------------------
# 5. Risk score
# -----------------------------
risk_score = (1 - default_probability) * 100

# -----------------------------
# 6. Risk level and decision
# -----------------------------
if default_probability < 0.20:
    risk_level = "LOW"
    decision = "APPROVE"
elif default_probability < 0.50:
    risk_level = "MEDIUM"
    decision = "REVIEW"
else:
    risk_level = "HIGH"
    decision = "REJECT"

# -----------------------------
# 7. Model feature importance
# -----------------------------
importance = pd.DataFrame({
    "Feature": features,
    "Importance": model.feature_importances_
})

importance = importance.sort_values(
    by="Importance",
    ascending=False
)

top_features = importance.head(5)

# -----------------------------
# 8. Display result
# -----------------------------
print("\n==============================")
print("   CREDIT UNDERWRITING RESULT")
print("==============================")

print(f"Default Probability : {default_probability:.2%}")
print(f"Risk Score          : {risk_score:.2f}/100")
print(f"Risk Level          : {risk_level}")
print(f"Decision            : {decision}")

print("\n=== TOP MODEL FACTORS ===")

for _, row in top_features.iterrows():
    print(
        f"{row['Feature']:12} "
        f"{row['Importance']:.2%}"
    )

print("==============================")