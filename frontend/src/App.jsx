import { useState } from "react";
import "./App.css";

const initialFormData = {
  LIMIT_BAL: 50000,
  SEX: 2,
  EDUCATION: 2,
  MARRIAGE: 1,
  AGE: 25,

  PAY_0: 2,
  PAY_2: 2,
  PAY_3: 1,
  PAY_4: 1,
  PAY_5: 1,
  PAY_6: 1,

  BILL_AMT1: 45000,
  BILL_AMT2: 42000,
  BILL_AMT3: 40000,
  BILL_AMT4: 38000,
  BILL_AMT5: 36000,
  BILL_AMT6: 35000,

  PAY_AMT1: 1000,
  PAY_AMT2: 1000,
  PAY_AMT3: 1500,
  PAY_AMT4: 1000,
  PAY_AMT5: 1000,
  PAY_AMT6: 1000,
};

function App() {
  const [formData, setFormData] = useState(initialFormData);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData({
      ...formData,
      [name]: Number(value),
    });
  };

  const predictRisk = async () => {
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/predict",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        }
      );

      if (!response.ok) {
        throw new Error("Prediction failed");
      }

      const data = await response.json();

      setResult(data);

      setTimeout(() => {
        document
          .getElementById("risk-result")
          ?.scrollIntoView({
            behavior: "smooth",
          });
      }, 100);
    } catch (error) {
      console.error(error);

      alert(
        "Could not connect to the FastAPI server. Make sure Uvicorn is running."
      );
    }

    setLoading(false);
  };

  const resetForm = () => {
    setFormData(initialFormData);
    setResult(null);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const getRiskClass = () => {
    if (!result) return "";

    if (result.risk_level === "LOW") return "low";
    if (result.risk_level === "MEDIUM") return "medium";

    return "high";
  };

  const getRiskColor = () => {
    if (!result) return "#2563eb";

    if (result.risk_level === "LOW") return "#16a34a";
    if (result.risk_level === "MEDIUM") return "#f59e0b";

    return "#dc2626";
  };

  const getRiskExplanation = () => {
    if (!result) return "";

    if (result.risk_level === "LOW") {
      return "The customer shows a relatively low probability of default based on the financial and payment information provided.";
    }

    if (result.risk_level === "MEDIUM") {
      return "The customer presents moderate credit risk. Additional review is recommended before making a final decision.";
    }

    return "The customer shows a high probability of default. Recent payment behavior and financial characteristics indicate elevated credit risk.";
  };

  /*
   * ---------------------------------------------------------
   * RISK FACTOR ANALYSIS
   * ---------------------------------------------------------
   * These are business-rule explanations based on the submitted
   * customer information. They explain the prediction but are
   * not direct Random Forest SHAP explanations.
   */
  const getRiskFactors = () => {
    if (!result) return [];

    const factors = [];

    const paymentStatuses = [
      formData.PAY_0,
      formData.PAY_2,
      formData.PAY_3,
      formData.PAY_4,
      formData.PAY_5,
      formData.PAY_6,
    ];

    const bills = [
      formData.BILL_AMT1,
      formData.BILL_AMT2,
      formData.BILL_AMT3,
      formData.BILL_AMT4,
      formData.BILL_AMT5,
      formData.BILL_AMT6,
    ];

    const payments = [
      formData.PAY_AMT1,
      formData.PAY_AMT2,
      formData.PAY_AMT3,
      formData.PAY_AMT4,
      formData.PAY_AMT5,
      formData.PAY_AMT6,
    ];

    const latestPayment = formData.PAY_0;

    const delayedMonths = paymentStatuses.filter(
      (value) => value >= 2
    ).length;

    const maximumDelay = Math.max(...paymentStatuses);

    const averageBill =
      bills.reduce((sum, value) => sum + value, 0) / bills.length;

    const totalBills = bills.reduce(
      (sum, value) => sum + Math.max(value, 0),
      0
    );

    const totalPayments = payments.reduce(
      (sum, value) => sum + Math.max(value, 0),
      0
    );

    const creditUtilization =
      formData.LIMIT_BAL > 0
        ? (averageBill / formData.LIMIT_BAL) * 100
        : 0;

    const paymentCoverage =
      totalBills > 0
        ? (totalPayments / totalBills) * 100
        : 100;

    // Payment behavior
    if (latestPayment >= 2) {
      factors.push({
        type: "high",
        title: "Recent payment delay",
        description:
          `Latest payment status indicates approximately ${latestPayment} months of delay.`,
      });
    } else if (latestPayment === 1) {
      factors.push({
        type: "medium",
        title: "Recent payment delay",
        description:
          "The latest payment history indicates a one-month payment delay.",
      });
    }

    // Repeated delays
    if (delayedMonths >= 3) {
      factors.push({
        type: "high",
        title: "Repeated payment delays",
        description:
          `${delayedMonths} of the six recorded payment periods show significant delays.`,
      });
    } else if (delayedMonths > 0) {
      factors.push({
        type: "medium",
        title: "Payment history requires attention",
        description:
          `${delayedMonths} payment period(s) show significant delay.`,
      });
    }

    // Severe historical delay
    if (maximumDelay >= 3) {
      factors.push({
        type: "high",
        title: "Historical severe delay",
        description:
          "The customer's payment history contains periods of three or more months of delay.",
      });
    }

    // Credit utilization
    if (creditUtilization >= 80) {
      factors.push({
        type: "high",
        title: "High credit utilization",
        description:
          `Average outstanding bills use approximately ${creditUtilization.toFixed(
            1
          )}% of the available credit limit.`,
      });
    } else if (creditUtilization >= 50) {
      factors.push({
        type: "medium",
        title: "Moderate credit utilization",
        description:
          `Average outstanding bills use approximately ${creditUtilization.toFixed(
            1
          )}% of the available credit limit.`,
      });
    }

    // Payment coverage
    if (paymentCoverage < 20) {
      factors.push({
        type: "high",
        title: "Low repayment coverage",
        description:
          `Recorded payments cover only approximately ${paymentCoverage.toFixed(
            1
          )}% of the submitted bill amounts.`,
      });
    } else if (paymentCoverage < 50) {
      factors.push({
        type: "medium",
        title: "Limited repayment coverage",
        description:
          `Recorded payments cover approximately ${paymentCoverage.toFixed(
            1
          )}% of the submitted bill amounts.`,
      });
    }

    // Positive factor
    if (
      factors.length === 0 &&
      result.risk_level === "LOW"
    ) {
      factors.push({
        type: "low",
        title: "Stable financial indicators",
        description:
          "The submitted payment and financial information does not show major warning indicators.",
      });
    }

    return factors.slice(0, 4);
  };

  const getRecommendation = () => {
    if (!result) return "";

    if (result.risk_level === "LOW") {
      return "Customer may be considered for approval under standard underwriting policies.";
    }

    if (result.risk_level === "MEDIUM") {
      return "Perform additional financial verification and manual credit review before approval.";
    }

    return "Consider rejecting the application or requiring additional security, documentation, or risk mitigation before extending credit.";
  };

  // Payment status dropdown options
  const paymentOptions = [
    {
      value: -2,
      label: "-2 — No consumption",
    },
    {
      value: -1,
      label: "-1 — Paid in full",
    },
    {
      value: 0,
      label: "0 — Revolving credit",
    },
    {
      value: 1,
      label: "1 — 1 month delay",
    },
    {
      value: 2,
      label: "2 — 2 months delay",
    },
    {
      value: 3,
      label: "3 — 3 months delay",
    },
    {
      value: 4,
      label: "4 — 4 months delay",
    },
    {
      value: 5,
      label: "5 — 5 months delay",
    },
    {
      value: 6,
      label: "6 — 6 months delay",
    },
    {
      value: 7,
      label: "7 — 7 months delay",
    },
    {
      value: 8,
      label: "8 — 8 months delay",
    },
    {
      value: 9,
      label: "9+ — Severe delay",
    },
  ];

  const paymentFields = [
    ["PAY_0", "Latest Payment Status"],
    ["PAY_2", "Payment Status — Month 2"],
    ["PAY_3", "Payment Status — Month 3"],
    ["PAY_4", "Payment Status — Month 4"],
    ["PAY_5", "Payment Status — Month 5"],
    ["PAY_6", "Payment Status — Month 6"],
  ];

  const billFields = [
    ["BILL_AMT1", "Bill Amount — Month 1"],
    ["BILL_AMT2", "Bill Amount — Month 2"],
    ["BILL_AMT3", "Bill Amount — Month 3"],
    ["BILL_AMT4", "Bill Amount — Month 4"],
    ["BILL_AMT5", "Bill Amount — Month 5"],
    ["BILL_AMT6", "Bill Amount — Month 6"],
  ];

  const paymentAmountFields = [
    ["PAY_AMT1", "Payment Amount — Month 1"],
    ["PAY_AMT2", "Payment Amount — Month 2"],
    ["PAY_AMT3", "Payment Amount — Month 3"],
    ["PAY_AMT4", "Payment Amount — Month 4"],
    ["PAY_AMT5", "Payment Amount — Month 5"],
    ["PAY_AMT6", "Payment Amount — Month 6"],
  ];

  return (
    <div className="app">

      {/* HEADER */}
      <header className="header">
        <div className="brand">
          <div className="brand-icon">
            CI
          </div>

          <div>
            <h1>Next-Gen Credit Intelligence</h1>

            <p>
              AI-Powered Credit Risk Assessment
            </p>
          </div>
        </div>

        <div className="api-status">
          <span className="status-dot"></span>
          API Connected
        </div>
      </header>

      <main className="container">

        {/* HERO */}
        <section className="hero">
          <div>
            <span className="eyebrow">
              INTELLIGENT UNDERWRITING
            </span>

            <h2>
              Credit Risk Assessment
            </h2>

            <p>
              Analyze customer financial behavior and estimate
              the probability of payment default using our
              machine-learning risk engine.
            </p>
          </div>

          <div className="model-badge">
            <span>MODEL</span>
            <strong>Random Forest</strong>
          </div>
        </section>

        {/* CUSTOMER FORM */}
        <section className="card">

          <div className="section-heading">
            <div>
              <h3>
                Customer Information
              </h3>

              <p>
                Enter the customer's financial and payment information.
              </p>
            </div>

            <span className="feature-count">
              24 FEATURES
            </span>
          </div>

          {/* CUSTOMER PROFILE */}
          <div className="form-section-title">
            <span>01</span>
            Customer Profile
          </div>

          <div className="form-grid">

            <div className="field">
              <label>Credit Limit</label>

              <input
                type="number"
                name="LIMIT_BAL"
                value={formData.LIMIT_BAL}
                onChange={handleChange}
              />
            </div>

            <div className="field">
              <label>Sex</label>

              <select
                name="SEX"
                value={formData.SEX}
                onChange={handleChange}
              >
                <option value={1}>Male</option>
                <option value={2}>Female</option>
              </select>
            </div>

            <div className="field">
              <label>Education</label>

              <select
                name="EDUCATION"
                value={formData.EDUCATION}
                onChange={handleChange}
              >
                <option value={1}>Graduate School</option>
                <option value={2}>University</option>
                <option value={3}>High School</option>
                <option value={4}>Others</option>
                <option value={5}>Unknown</option>
                <option value={6}>Unknown</option>
                <option value={0}>Unknown</option>
              </select>
            </div>

            <div className="field">
              <label>Marital Status</label>

              <select
                name="MARRIAGE"
                value={formData.MARRIAGE}
                onChange={handleChange}
              >
                <option value={1}>Married</option>
                <option value={2}>Single</option>
                <option value={3}>Others</option>
                <option value={0}>Unknown</option>
              </select>
            </div>

            <div className="field">
              <label>Age</label>

              <input
                type="number"
                name="AGE"
                min="18"
                max="100"
                value={formData.AGE}
                onChange={handleChange}
              />
            </div>

          </div>

          {/* PAYMENT STATUS */}
          <div className="form-section-title second">
            <span>02</span>
            Payment History
          </div>

          <div className="form-grid">

            {paymentFields.map(([name, label]) => (
              <div className="field" key={name}>

                <label>
                  {label}
                </label>

                <select
                  name={name}
                  value={formData[name]}
                  onChange={handleChange}
                >
                  {paymentOptions.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  ))}
                </select>

              </div>
            ))}

          </div>

          {/* BILLING */}
          <div className="form-section-title second">
            <span>03</span>
            Billing Information
          </div>

          <div className="form-grid">

            {billFields.map(([name, label]) => (
              <div className="field" key={name}>

                <label>
                  {label}
                </label>

                <input
                  type="number"
                  name={name}
                  value={formData[name]}
                  onChange={handleChange}
                />

              </div>
            ))}

          </div>

          {/* PAYMENT AMOUNTS */}
          <div className="form-section-title second">
            <span>04</span>
            Payment Amounts
          </div>

          <div className="form-grid">

            {paymentAmountFields.map(([name, label]) => (
              <div className="field" key={name}>

                <label>
                  {label}
                </label>

                <input
                  type="number"
                  min="0"
                  name={name}
                  value={formData[name]}
                  onChange={handleChange}
                />

              </div>
            ))}

          </div>

          {/* BUTTONS */}
          <div className="button-row">

            <button
              className="reset-button"
              onClick={resetForm}
            >
              Reset
            </button>

            <button
              className="predict-button"
              onClick={predictRisk}
              disabled={loading}
            >

              {loading ? (
                <>
                  <span className="spinner"></span>
                  Analyzing Customer...
                </>
              ) : (
                <>
                  Predict Credit Risk
                  <span className="arrow">
                    →
                  </span>
                </>
              )}

            </button>

          </div>

        </section>

        {/* RESULT */}
        {result && (
          <section
            id="risk-result"
            className={`result-card ${getRiskClass()}`}
          >

            {/* RESULT HEADER */}
            <div className="result-header">

              <div>

                <span className="eyebrow">
                  ASSESSMENT COMPLETE
                </span>

                <h2>
                  Credit Risk Result
                </h2>

              </div>

              <div
                className={`decision-badge ${getRiskClass()}`}
              >
                {result.decision}
              </div>

            </div>

            {/* RISK VISUALIZATION */}
            <div className="risk-main">

              <div
                className="risk-circle"
                style={{
                  background: `conic-gradient(
                    ${getRiskColor()} ${result.default_probability}%,
                    #e2e8f0 ${result.default_probability}%
                  )`,
                }}
              >

                <div className="circle-content">

                  <strong>
                    {result.default_probability}%
                  </strong>

                  <span>
                    Default Probability
                  </span>

                </div>

              </div>

              <div className="risk-description">

                <div className="risk-label">

                  <span>
                    Risk Level
                  </span>

                  <strong
                    style={{
                      color: getRiskColor(),
                    }}
                  >
                    {result.risk_level}
                  </strong>

                </div>

                <p>
                  {getRiskExplanation()}
                </p>

                <div className="risk-bar-container">

                  <div className="risk-bar-labels">
                    <span>LOW RISK</span>
                    <span>HIGH RISK</span>
                  </div>

                  <div className="risk-bar">

                    <div
                      className="risk-bar-fill"
                      style={{
                        width: `${result.default_probability}%`,
                        background: getRiskColor(),
                      }}
                    ></div>

                  </div>

                </div>

              </div>

            </div>

            {/* RESULT CARDS */}
            <div className="result-grid">

              <div className="result-box">
                <span>Default Probability</span>

                <strong>
                  {result.default_probability}%
                </strong>
              </div>

              <div className="result-box">
                <span>Risk Score</span>

                <strong>
                  {result.risk_score}/100
                </strong>
              </div>

              <div className="result-box">
                <span>Risk Level</span>

                <strong
                  style={{
                    color: getRiskColor(),
                  }}
                >
                  {result.risk_level}
                </strong>
              </div>

              <div className="result-box">
                <span>Underwriting Decision</span>

                <strong>
                  {result.decision}
                </strong>
              </div>

            </div>

            {/* NEW: RISK FACTORS */}
            <div className="risk-insights">

              <div className="insights-header">
                <div>
                  <span className="eyebrow">
                    RISK INTELLIGENCE
                  </span>

                  <h3>
                    Key Risk Factors
                  </h3>
                </div>
              </div>

              <div className="factor-list">

                {getRiskFactors().map((factor, index) => (
                  <div
                    className={`factor-item ${factor.type}`}
                    key={index}
                  >

                    <div className="factor-icon">
                      {factor.type === "high"
                        ? "!"
                        : factor.type === "medium"
                        ? "!"
                        : "✓"}
                    </div>

                    <div>
                      <strong>
                        {factor.title}
                      </strong>

                      <p>
                        {factor.description}
                      </p>
                    </div>

                  </div>
                ))}

              </div>

            </div>

            {/* NEW: RECOMMENDATION */}
            <div className={`recommendation ${getRiskClass()}`}>

              <div className="recommendation-icon">
                💡
              </div>

              <div>
                <strong>
                  Recommended Action
                </strong>

                <p>
                  {getRecommendation()}
                </p>
              </div>

            </div>

            {/* SUMMARY */}
            <div className="assessment-note">

              <strong>
                Assessment Summary
              </strong>

              <p>
                This prediction is generated by the Random
                Forest credit-risk model using the customer's
                submitted financial and payment information.
                The risk factors shown above are additional
                business-rule insights derived from the submitted
                customer information.
              </p>

            </div>

          </section>
        )}

        <footer>
          Next-Gen Credit Intelligence • AI-Powered Credit Risk Assessment
        </footer>

      </main>
    </div>
  );
}

export default App;