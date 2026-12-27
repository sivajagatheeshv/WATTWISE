
import { useEffect, useMemo, useRef, useState } from "react";
import Papa from "papaparse";
import {
  Activity, AlertTriangle, ArrowUpRight, Zap,
  Upload, Plus, TrendingUp, IndianRupee,
  CalendarDays, ShieldCheck, RefreshCw,
  SlidersHorizontal, SearchCheck, ClipboardCheck,
  LayoutDashboard, BarChart3
} from "lucide-react";

import {
  ResponsiveContainer, BarChart, Bar, XAxis,
  YAxis, CartesianGrid, Tooltip, ReferenceLine
} from "recharts";

import "./index.css";

const sampleBills = [
  { id: 1, period: "Aug 2026", days: 30, kwh: 300, amount: 2100 },
  { id: 2, period: "Sep 2026", days: 30, kwh: 315, amount: 2205 },
  { id: 3, period: "Oct 2026", days: 31, kwh: 310, amount: 2170 },
  { id: 4, period: "Nov 2026", days: 30, kwh: 306, amount: 2142 },
  { id: 5, period: "Dec 2026", days: 30, kwh: 420, amount: 2940 }
];

function analyzeBills(bills, threshold) {
  const sorted = [...bills].sort((a, b) => a.id - b.id);

  return sorted.map((bill, index) => {
    const dailyAverage = bill.kwh / bill.days;
    const previous = sorted.slice(0, index);

    const baseline = previous.length
      ? previous.reduce(
          (sum, item) => sum + item.kwh / item.days,
          0
        ) / previous.length
      : dailyAverage;

    const change = baseline > 0
      ? ((dailyAverage - baseline) / baseline) * 100
      : 0;

    const anomaly = previous.length >= 2 && change > threshold;

    return {
      ...bill,
      dailyAverage,
      baseline,
      change,
      anomaly
    };
  });
}

function App() {
  // INTRO ANIMATION
  const [introExiting, setIntroExiting] = useState(false);
  const [introComplete, setIntroComplete] = useState(false);

  useEffect(() => {
    const exitTimer = setTimeout(() => {
      setIntroExiting(true);
    }, 3500);

    const completeTimer = setTimeout(() => {
      setIntroComplete(true);
    }, 4200);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(completeTimer);
    };
  }, []);

  // APPLICATION STATE
  const [bills, setBills] = useState(sampleBills);
  const [period, setPeriod] = useState("");
  const [days, setDays] = useState("30");
  const [kwh, setKwh] = useState("");
  const [amount, setAmount] = useState("");
  const [threshold, setThreshold] = useState(20);
  const [savings, setSavings] = useState(10);
  const [message, setMessage] = useState(
    "Illustrative sample data loaded."
  );
  const [activeSection, setActiveSection] = useState("overview");

  const fileRef = useRef(null);
  const overviewRef = useRef(null);
  const analysisRef = useRef(null);
  const investigationRef = useRef(null);

  // SIDEBAR NAVIGATION
  function navigateTo(section) {
    setActiveSection(section);

    const targets = {
      overview: overviewRef,
      analysis: analysisRef,
      investigation: investigationRef
    };

    targets[section]?.current?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  // ANALYSIS
  const analyzed = useMemo(
    () => analyzeBills(bills, threshold),
    [bills, threshold]
  );

  const latest = analyzed[analyzed.length - 1];
  const previous = analyzed[analyzed.length - 2];

  const flagged = analyzed.filter(item => item.anomaly);

  const average = analyzed.length
    ? analyzed.reduce(
        (sum, item) => sum + item.dailyAverage,
        0
      ) / analyzed.length
    : 0;

  const estimatedSavings = latest
    ? latest.amount * savings / 100
    : 0;

  // INVESTIGATION GUIDANCE
  const investigationChecks = latest?.anomaly
    ? [
        "Verify the meter reading and billing duration.",
        "Review changes in appliance usage and operating hours.",
        "Consider seasonal changes or household occupancy.",
        "Check whether the increase continues in the next billing period."
      ]
    : analyzed.length < 3
    ? [
        "At least three billing periods are needed for anomaly detection.",
        "Import more historical records for a meaningful comparison."
      ]
    : [
        "The latest period does not exceed your selected threshold.",
        "Continue monitoring future billing periods.",
        "Review the bill if its total amount changes unexpectedly."
      ];

  // ADD BILL
  function addBill(e) {
    e.preventDefault();

    const numericDays = Number(days);
    const numericKwh = Number(kwh);
    const numericAmount = Number(amount);

    if (
      !period.trim() ||
      days.trim() === "" ||
      kwh.trim() === "" ||
      amount.trim() === "" ||
      !Number.isFinite(numericDays) ||
      numericDays <= 0 ||
      !Number.isFinite(numericKwh) ||
      numericKwh < 0 ||
      !Number.isFinite(numericAmount) ||
      numericAmount < 0
    ) {
      setMessage("Please enter valid bill details.");
      return;
    }

    setBills(current => [
      ...current,
      {
        id: Date.now(),
        period: period.trim(),
        days: numericDays,
        kwh: numericKwh,
        amount: numericAmount
      }
    ]);

    setPeriod("");
    setKwh("");
    setAmount("");
    setMessage("Bill added and analysis updated successfully.");
  }

  // CSV IMPORT
  function uploadCSV(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,

      complete: results => {
        const imported = results.data
          .map((row, index) => {
            const daysRaw = row.days ?? row.billing_days;
            const kwhRaw = row.kwh ?? row.units;
            const amountRaw = row.amount ?? row.bill_amount;

            if (
              daysRaw === undefined ||
              kwhRaw === undefined ||
              amountRaw === undefined ||
              String(daysRaw).trim() === "" ||
              String(kwhRaw).trim() === "" ||
              String(amountRaw).trim() === ""
            ) {
              return null;
            }

            const daysValue = Number(daysRaw);
            const kwhValue = Number(kwhRaw);
            const amountValue = Number(amountRaw);

            const periodValue = String(
              row.period ?? row.month ?? ""
            ).trim();

            if (
              !periodValue ||
              !Number.isFinite(daysValue) ||
              daysValue <= 0 ||
              !Number.isFinite(kwhValue) ||
              kwhValue < 0 ||
              !Number.isFinite(amountValue) ||
              amountValue < 0
            ) {
              return null;
            }

            return {
              id: Date.now() + index,
              period: periodValue,
              days: daysValue,
              kwh: kwhValue,
              amount: amountValue
            };
          })
          .filter(Boolean);

        if (!imported.length) {
          setMessage(
            "No valid records found. Check the CSV column names."
          );
          return;
        }

        setBills(current => [...current, ...imported]);

        setMessage(
          `${imported.length} valid bill records imported.`
        );
      },

      error: () => {
        setMessage("Could not read this CSV file.");
      }
    });

    event.target.value = "";
  }

  // RESET
  function resetData() {
    setBills(sampleBills);
    setThreshold(20);
    setSavings(10);
    setMessage("Illustrative sample data restored.");
    navigateTo("overview");
  }

  // ANIMATED INTRO SCREEN
  if (!introComplete) {
    return (
      <div className={`intro-screen ${introExiting ? "intro-exit" : ""}`}>
        <div className="intro-energy" />

        <div className="intro-content">
          <div className="intro-logo">
            <Zap size={44} fill="currentColor" />
          </div>

          <h1>WATTWISE</h1>

          <p className="intro-brand-subtitle">
            ENERGY INTELLIGENCE
          </p>

          <div className="intro-line" />

          <span className="intro-tagline">
            Understand every unit. Investigate every spike.
          </span>

          <div className="intro-loader">
            <div className="intro-loader-fill" />
          </div>

          <span className="intro-loading">
            INITIALIZING ENERGY ANALYSIS
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">
            <Zap size={23} fill="currentColor" />
          </div>

          <div>
            <h2>WATTWISE</h2>
            <span>ENERGY INTELLIGENCE</span>
          </div>
        </div>

        <div className="side-label">WORKSPACE</div>

        <button
          type="button"
          className={`nav-item ${activeSection === "overview" ? "active" : ""}`}
          onClick={() => navigateTo("overview")}
        >
          <LayoutDashboard size={18} />
          Overview
        </button>

        <button
          type="button"
          className={`nav-item ${activeSection === "investigation" ? "active" : ""}`}
          onClick={() => navigateTo("investigation")}
        >
          <TrendingUp size={18} />
          Investigation
        </button>

        <button
          type="button"
          className={`nav-item ${activeSection === "analysis" ? "active" : ""}`}
          onClick={() => navigateTo("analysis")}
        >
          <BarChart3 size={18} />
          Analysis
        </button>

        <div className="sidebar-bottom">
          <div className="status-dot" />
          Local analysis active
          <p>No external API required</p>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content" ref={overviewRef}>

        {/* HEADER */}
        <header className="topbar">
          <div>
            <span className="eyebrow">
              CLIMATE ACTION · HLT-CA-04
            </span>

            <h1>Energy Overview</h1>

            <p>
              Understand every unit. Investigate every spike.
            </p>
          </div>

          <div className="top-actions">
            <span className="live-status">
              <span /> LIVE ANALYSIS
            </span>

            <button
              className="outline-btn"
              onClick={resetData}
            >
              <RefreshCw size={15} />
              Reset
            </button>
          </div>
        </header>

        {/* NOTICE */}
        <section className="notice">
          <div>
            <Activity size={18} />
          </div>

          <p>
            <strong>Investigation engine active.</strong>{" "}
            Consumption is normalized by billing days to enable fair comparisons.
          </p>
        </section>

        {/* METRICS */}
        <section className="metrics-grid">

          <div className="metric-card">
            <div className="metric-heading">
              LATEST CONSUMPTION <Zap size={18} />
            </div>

            <h2>
              {latest?.kwh.toFixed(1) ?? "0"} <small>kWh</small>
            </h2>

            <span>Latest billing period</span>
          </div>

          <div className="metric-card">
            <div className="metric-heading">
              DAILY AVERAGE <Activity size={18} />
            </div>

            <h2>
              {latest?.dailyAverage.toFixed(2) ?? "0"}{" "}
              <small>kWh/day</small>
            </h2>

            <span>Billing-day normalized</span>
          </div>

          <div className="metric-card">
            <div className="metric-heading">
              LATEST BILL <IndianRupee size={18} />
            </div>

            <h2>
              ₹{(latest?.amount ?? 0).toLocaleString("en-IN")}
            </h2>

            <span>Recorded bill amount</span>
          </div>

          <div className="metric-card">
            <div className="metric-heading">
              PERIODS FLAGGED <AlertTriangle size={18} />
            </div>

            <h2>
              {flagged.length.toString().padStart(2, "0")}
            </h2>

            <span>Require further investigation</span>
          </div>

        </section>

        {/* ANALYSIS */}
        <section
          className="content-grid"
          ref={analysisRef}
          id="analysis-section"
        >

          {/* CHART */}
          <div className="panel chart-panel">

            <div className="panel-heading">
              <div>
                <span className="eyebrow">
                  CONSUMPTION HISTORY
                </span>

                <h3>Daily energy usage</h3>

                <p>
                  Average kWh consumed per billing day
                </p>
              </div>

              <span className="chart-unit">kWh / day</span>
            </div>

            <div className="chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analyzed}
                  margin={{
                    top: 15,
                    right: 10,
                    left: -18,
                    bottom: 5
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#253746"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="period"
                    stroke="#8498a9"
                    tick={{ fontSize: 11 }}
                  />

                  <YAxis
                    stroke="#8498a9"
                    tick={{ fontSize: 11 }}
                  />

                  <Tooltip
                  cursor={false}
                    contentStyle={{
                      background: "#132534",
                      border: "1px solid #315061",
                      borderRadius: 10
                    }}
                    formatter={value => [
                      `${Number(value).toFixed(2)} kWh/day`,
                      "Daily average"
                    ]}
                  />

                  <ReferenceLine
                    y={average}
                    stroke="#f0b85a"
                    strokeDasharray="5 5"
                  />

                  <Bar
                    dataKey="dailyAverage"
                    fill="#4bd6c2"
                    radius={[5, 5, 0, 0]}
                    animationDuration={900}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-legend">
              <span /> Daily average <i /> Overall average
            </div>

          </div>

          {/* INVESTIGATION SUMMARY */}
          <div className="panel insight-panel">

            <span className="eyebrow">
              INVESTIGATION SUMMARY
            </span>

            <h3>What changed?</h3>

            {latest && previous ? (
              <>
                <div
                  className={`insight-status ${
                    latest.anomaly ? "warning" : "normal"
                  }`}
                >
                  {latest.anomaly
                    ? <AlertTriangle size={19} />
                    : <ShieldCheck size={19} />}

                  {latest.anomaly
                    ? "Unusual increase detected"
                    : "No unusual increase detected"}
                </div>

                <div className="change-number">
                  {latest.change >= 0 ? "+" : ""}
                  {latest.change.toFixed(1)}%

                  <ArrowUpRight size={20} />
                </div>

                <p className="insight-copy">
                  Daily consumption compared with the average of all preceding available periods.
                </p>

                <div className="detail-row">
                  <span>Current daily average</span>
                  <strong>
                    {latest.dailyAverage.toFixed(2)} kWh
                  </strong>
                </div>

                <div className="detail-row">
                  <span>Previous baseline</span>
                  <strong>
                    {latest.baseline.toFixed(2)} kWh
                  </strong>
                </div>

                <div className="detail-row">
                  <span>Billing duration</span>
                  <strong>{latest.days} days</strong>
                </div>
              </>
            ) : (
              <p>
                Add at least two billing records to compare consumption.
              </p>
            )}

            <div className="threshold-control">

              <div className="threshold-heading">
                <span>
                  <SlidersHorizontal size={16} />
                  Anomaly sensitivity
                </span>

                <strong>{threshold}%</strong>
              </div>

              <input
                className="savings-slider"
                type="range"
                min="5"
                max="50"
                step="5"
                value={threshold}
                onChange={e =>
                  setThreshold(Number(e.target.value))
                }
              />

              <div className="slider-labels">
                <span>5% · Sensitive</span>
                <span>50% · Strict</span>
              </div>

              <p className="disclaimer">
                A period is flagged when its daily consumption increases beyond this threshold, with at least two earlier periods available.
              </p>

            </div>

            <p className="disclaimer">
              A flag indicates a change worth reviewing, not proof of an appliance fault.
            </p>

          </div>

        </section>

        {/* INVESTIGATION INTELLIGENCE */}
        <section
          className="panel"
          ref={investigationRef}
          id="investigation-section"
        >

          <div className="panel-heading">
            <div>
              <span className="eyebrow">
                WATTWISE INTELLIGENCE
              </span>

              <h3>Investigation guidance</h3>

              <p>
                Practical checks for your latest billing period.
              </p>
            </div>

            <SearchCheck size={23} />
          </div>

          <div
            className={`insight-status ${
              latest?.anomaly ? "warning" : "normal"
            }`}
          >
            {latest?.anomaly
              ? <AlertTriangle size={19} />
              : <ShieldCheck size={19} />}

            {latest?.anomaly
              ? "Further investigation recommended"
              : "No threshold breach in the latest period"}
          </div>

          <div
            style={{
              display: "grid",
              gap: "14px",
              marginTop: "20px"
            }}
          >
            {investigationChecks.map((check, index) => (
              <div key={index} className="detail-row">
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px"
                  }}
                >
                  <ClipboardCheck size={17} />
                  {check}
                </span>
              </div>
            ))}
          </div>

          <p
            className="disclaimer"
            style={{ marginTop: "18px" }}
          >
            These are investigation suggestions, not confirmed causes.
            Electricity bill totals alone cannot identify a faulty appliance.
          </p>

        </section>

        {/* DATA MANAGEMENT AND SAVINGS */}
        <section className="content-grid lower-grid">

          {/* ADD BILL */}
          <div className="panel">

            <div className="panel-heading">
              <div>
                <span className="eyebrow">
                  DATA MANAGEMENT
                </span>

                <h3>Add electricity bill</h3>

                <p>
                  Enter a billing record to update the analysis.
                </p>
              </div>

              <CalendarDays size={22} />
            </div>

            <form
              className="bill-form"
              onSubmit={addBill}
            >

              <label>
                Billing period

                <input
                  value={period}
                  onChange={e => setPeriod(e.target.value)}
                  placeholder="e.g. Jan 2027"
                  required
                />
              </label>

              <div className="form-row">

                <label>
                  Billing days

                  <input
                    type="number"
                    min="1"
                    value={days}
                    onChange={e => setDays(e.target.value)}
                    required
                  />
                </label>

                <label>
                  Units (kWh)

                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={kwh}
                    onChange={e => setKwh(e.target.value)}
                    required
                  />
                </label>

              </div>

              <label>
                Bill amount (₹)

                <input
                  type="number"
                  min="0"
                  step="any"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </label>

              <button
                className="primary-btn"
                type="submit"
              >
                <Plus size={17} />
                Add bill & analyse
              </button>

            </form>

            <div
              className="upload-area"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={20} />

              <strong>Import CSV records</strong>

              <span>
                Upload a structured electricity bill CSV
              </span>

              <input
                ref={fileRef}
                type="file"
                accept=".csv"
                hidden
                onChange={uploadCSV}
              />
            </div>

            <p className="message">{message}</p>

          </div>

          {/* SAVINGS SIMULATOR */}
          <div className="panel">

            <div className="panel-heading">
              <div>
                <span className="eyebrow">
                  SCENARIO SIMULATOR
                </span>

                <h3>Explore potential savings</h3>

                <p>
                  Test a hypothetical reduction in consumption.
                </p>
              </div>

              <TrendingUp size={22} />
            </div>

            <div className="savings-value">
              {savings}%
            </div>

            <input
              className="savings-slider"
              type="range"
              min="0"
              max="30"
              value={savings}
              onChange={e =>
                setSavings(Number(e.target.value))
              }
            />

            <div className="slider-labels">
              <span>0%</span>
              <span>30%</span>
            </div>

            <div className="savings-result">
              <span>Illustrative bill reduction</span>

              <strong>
                ₹{estimatedSavings.toFixed(2)}
              </strong>
            </div>

            <p className="disclaimer">
              Hypothetical scenario only. Actual savings depend on tariffs,
              usage and behaviour. This is not a guaranteed saving.
            </p>

          </div>

        </section>

        {/* BILLING HISTORY */}
        <section className="panel history-panel">

          <div className="panel-heading">
            <div>
              <span className="eyebrow">
                BILLING RECORDS
              </span>

              <h3>Consumption history</h3>
            </div>

            <span className="record-count">
              {bills.length} records
            </span>
          </div>

          <div className="table-wrap">

            <table>

              <thead>
                <tr>
                  <th>Period</th>
                  <th>Days</th>
                  <th>Units</th>
                  <th>Daily average</th>
                  <th>Amount</th>
                  <th>Review</th>
                </tr>
              </thead>

              <tbody>
                {analyzed.map(item => (
                  <tr key={item.id}>
                    <td>{item.period}</td>
                    <td>{item.days}</td>
                    <td>{item.kwh.toFixed(1)}</td>
                    <td>{item.dailyAverage.toFixed(2)}</td>
                    <td>
                      ₹{item.amount.toLocaleString("en-IN")}
                    </td>

                    <td>
                      {item.anomaly
                        ? <span className="flag">Review</span>
                        : <span className="clear">Normal</span>}
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>

          </div>

        </section>

        <footer>
          WATTWISE · TEAM SOLOVATE · HLT-CA-04 · CLIMATE ACTION
        </footer>

      </main>
    </div>
  );
}

export default App;
