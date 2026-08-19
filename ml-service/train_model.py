import pandas as pd
import joblib

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix
)

# -----------------------------
# 1. Load dataset
# -----------------------------
data = pd.read_excel("data/credit_data.xls", header=1)

# Remove ID
data = data.drop(columns=["ID"])

target = "default payment next month"

X = data.drop(columns=[target])
y = data[target]

# -----------------------------
# 2. Train-test split
# -----------------------------
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.2,
    random_state=42,
    stratify=y
)

print("Training samples:", len(X_train))
print("Testing samples:", len(X_test))

# -----------------------------
# 3. Train Random Forest
# -----------------------------
model = RandomForestClassifier(
    n_estimators=200,
    max_depth=12,
    min_samples_leaf=5,
    class_weight="balanced",
    random_state=42,
    n_jobs=-1
)

model.fit(X_train, y_train)

# -----------------------------
# 4. Predictions
# -----------------------------
y_pred = model.predict(X_test)
y_prob = model.predict_proba(X_test)[:, 1]

# -----------------------------
# 5. Model performance
# -----------------------------
print("\n=== RANDOM FOREST PERFORMANCE ===")

print("Accuracy :", round(accuracy_score(y_test, y_pred), 4))
print("Precision:", round(precision_score(y_test, y_pred), 4))
print("Recall   :", round(recall_score(y_test, y_pred), 4))
print("F1 Score :", round(f1_score(y_test, y_pred), 4))
print("ROC-AUC  :", round(roc_auc_score(y_test, y_prob), 4))

print("\n=== CONFUSION MATRIX ===")
print(confusion_matrix(y_test, y_pred))

# -----------------------------
# 6. Feature importance
# -----------------------------
importance = pd.DataFrame({
    "Feature": X.columns,
    "Importance": model.feature_importances_
})

importance = importance.sort_values(
    by="Importance",
    ascending=False
)

print("\n=== TOP 10 IMPORTANT FEATURES ===")
print(importance.head(10).to_string(index=False))

# -----------------------------
# 7. Save model
# -----------------------------
joblib.dump(model, "credit_risk_model.pkl")

print("\nModel saved as: credit_risk_model.pkl")