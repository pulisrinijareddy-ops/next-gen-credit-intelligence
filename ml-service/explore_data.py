import pandas as pd

# Load dataset
data = pd.read_excel("data/credit_data.xls", header=1)

# Remove customer ID
data = data.drop(columns=["ID"])

target = "default payment next month"

print("=== OVERALL DEFAULT RATE ===")
print(data[target].mean() * 100)

print("\n=== DEFAULT RATE BY PAYMENT STATUS (PAY_0) ===")
print(
    data.groupby("PAY_0")[target]
    .mean()
    .mul(100)
    .round(2)
    .sort_index()
)

print("\n=== DEFAULT RATE BY CREDIT LIMIT RANGE ===")

data["LIMIT_GROUP"] = pd.cut(
    data["LIMIT_BAL"],
    bins=[0, 50000, 100000, 200000, 500000, float("inf")],
    labels=[
        "0-50K",
        "50K-100K",
        "100K-200K",
        "200K-500K",
        "500K+"
    ]
)

print(
    data.groupby("LIMIT_GROUP", observed=True)[target]
    .mean()
    .mul(100)
    .round(2)
)

print("\n=== DEFAULT RATE BY AGE GROUP ===")

data["AGE_GROUP"] = pd.cut(
    data["AGE"],
    bins=[0, 25, 35, 45, 55, 100],
    labels=[
        "<=25",
        "26-35",
        "36-45",
        "46-55",
        "56+"
    ]
)

print(
    data.groupby("AGE_GROUP", observed=True)[target]
    .mean()
    .mul(100)
    .round(2)
)