"use client";

import { useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

export default function Home() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const [satellite, setSatellite] = useState("SAT-501");
  const [altitude, setAltitude] = useState("290");
  const [velocity, setVelocity] = useState("6.1");
  const [temperature, setTemperature] = useState("82");

  const runAnalysis = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/analyze");
      const result = await res.json();
      setData(result);
    } catch (error) {
      console.error(error);
      alert("Failed to load analysis result.");
    } finally {
      setLoading(false);
    }
  };

  const runManualAnalysis = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          satellite,
          altitude,
          velocity,
          temperature,
        }),
      });

      const result = await res.json();
      setData(result);
    } catch (error) {
      console.error(error);
      alert("Failed to run manual analysis.");
    } finally {
      setLoading(false);
    }
  };

  const makePointColors = (
    length: number,
    anomalyIndex: number,
    isAnomaly: boolean,
    normalColor: string
  ) =>
    Array.from({ length }, (_, i) =>
      isAnomaly && i === anomalyIndex ? "#ef4444" : normalColor
    );

  const altitudeChart = data && {
    labels: data.chart.labels,
    datasets: [
      {
        label: "Altitude (km)",
        data: data.chart.altitudeSeries,
        borderColor: "#60a5fa",
        backgroundColor: "#60a5fa",
        pointBackgroundColor: makePointColors(
          data.chart.altitudeSeries.length,
          data.chart.anomalyIndex,
          data.anomaly,
          "#60a5fa"
        ),
        pointRadius: data.chart.altitudeSeries.map((_: number, i: number) =>
          data.anomaly && i === data.chart.anomalyIndex ? 7 : 4
        ),
        tension: 0.3,
      },
    ],
  };

  const velocityChart = data && {
    labels: data.chart.labels,
    datasets: [
      {
        label: "Velocity (km/s)",
        data: data.chart.velocitySeries,
        borderColor: "#34d399",
        backgroundColor: "#34d399",
        pointBackgroundColor: makePointColors(
          data.chart.velocitySeries.length,
          data.chart.anomalyIndex,
          data.anomaly,
          "#34d399"
        ),
        pointRadius: data.chart.velocitySeries.map((_: number, i: number) =>
          data.anomaly && i === data.chart.anomalyIndex ? 7 : 4
        ),
        tension: 0.3,
      },
    ],
  };

  const temperatureChart = data && {
    labels: data.chart.labels,
    datasets: [
      {
        label: "Temperature (°C)",
        data: data.chart.temperatureSeries,
        borderColor: "#f59e0b",
        backgroundColor: "#f59e0b",
        pointBackgroundColor: makePointColors(
          data.chart.temperatureSeries.length,
          data.chart.anomalyIndex,
          data.anomaly,
          "#f59e0b"
        ),
        pointRadius: data.chart.temperatureSeries.map((_: number, i: number) =>
          data.anomaly && i === data.chart.anomalyIndex ? 7 : 4
        ),
        tension: 0.3,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        labels: {
          color: "#ffffff",
        },
      },
    },
    scales: {
      x: {
        ticks: { color: "#cbd5e1" },
        grid: { color: "#24304f" },
      },
      y: {
        ticks: { color: "#cbd5e1" },
        grid: { color: "#24304f" },
      },
    },
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#0b1020",
        color: "white",
        padding: "32px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <h1 style={{ fontSize: "32px", marginBottom: "24px" }}>
        Space Event Intelligence Dashboard
      </h1>

      <div
        style={{
          background: "#121a33",
          padding: "20px",
          borderRadius: "16px",
          marginBottom: "24px",
        }}
      >
        <h2 style={{ marginBottom: "16px" }}>Manual Input</h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: "12px",
            marginBottom: "16px",
          }}
        >
          <input
            value={satellite}
            onChange={(e) => setSatellite(e.target.value)}
            placeholder="Satellite ID"
            style={{ padding: "10px", borderRadius: "8px" }}
          />
          <input
            value={altitude}
            onChange={(e) => setAltitude(e.target.value)}
            placeholder="Altitude"
            style={{ padding: "10px", borderRadius: "8px" }}
          />
          <input
            value={velocity}
            onChange={(e) => setVelocity(e.target.value)}
            placeholder="Velocity"
            style={{ padding: "10px", borderRadius: "8px" }}
          />
          <input
            value={temperature}
            onChange={(e) => setTemperature(e.target.value)}
            placeholder="Temperature"
            style={{ padding: "10px", borderRadius: "8px" }}
          />
        </div>

        <div style={{ display: "flex", gap: "12px" }}>
          <button
            onClick={runAnalysis}
            style={{
              background: "#2563eb",
              color: "white",
              border: "none",
              padding: "12px 20px",
              borderRadius: "10px",
              cursor: "pointer",
              fontSize: "16px",
            }}
          >
            {loading ? "Running..." : "Run Simulation"}
          </button>

          <button
            onClick={runManualAnalysis}
            style={{
              background: "#16a34a",
              color: "white",
              border: "none",
              padding: "12px 20px",
              borderRadius: "10px",
              cursor: "pointer",
              fontSize: "16px",
            }}
          >
            {loading ? "Running..." : "Use Manual Input"}
          </button>
        </div>
      </div>

      {data && (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: "20px",
              marginBottom: "20px",
            }}
          >
            <div style={{ background: "#121a33", padding: "20px", borderRadius: "16px" }}>
              <h2>Satellite Status</h2>
              <p><strong>Satellite:</strong> {data.satellite}</p>
              <p><strong>Status:</strong> {data.anomaly ? "Anomaly Detected" : "Normal"}</p>
              <p><strong>Risk Level:</strong> {data.risk}</p>
              <p><strong>Confidence:</strong> {data.confidence}</p>
            </div>

            <div style={{ background: "#121a33", padding: "20px", borderRadius: "16px" }}>
              <h2>Telemetry</h2>
              <p><strong>Altitude:</strong> {data.altitude} km</p>
              <p><strong>Velocity:</strong> {data.velocity} km/s</p>
              <p><strong>Temperature:</strong> {data.temperature} °C</p>
              <p><strong>Anomaly Type:</strong> {data.anomalyType}</p>
            </div>

            <div style={{ background: "#121a33", padding: "20px", borderRadius: "16px" }}>
              <h2>ML Finding</h2>
              <p>{data.mlSummary}</p>
            </div>

            <div style={{ background: "#121a33", padding: "20px", borderRadius: "16px" }}>
              <h2>AI Explanation</h2>
              <p>{data.aiExplanation}</p>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: "20px",
              marginBottom: "20px",
            }}
          >
            <div style={{ background: "#121a33", padding: "20px", borderRadius: "16px" }}>
              <h2>Altitude Trend</h2>
              <Line data={altitudeChart} options={chartOptions} />
            </div>

            <div style={{ background: "#121a33", padding: "20px", borderRadius: "16px" }}>
              <h2>Velocity Trend</h2>
              <Line data={velocityChart} options={chartOptions} />
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: "20px",
            }}
          >
            <div style={{ background: "#121a33", padding: "20px", borderRadius: "16px" }}>
              <h2>Temperature Trend</h2>
              <Line data={temperatureChart} options={chartOptions} />
            </div>

            <div style={{ background: "#121a33", padding: "20px", borderRadius: "16px" }}>
              <h2>Incident Visualization</h2>
              {data.imageDataUrl ? (
                <img
                  src={data.imageDataUrl}
                  alt="Generated incident visualization"
                  style={{
                    width: "100%",
                    borderRadius: "12px",
                    marginTop: "8px",
                  }}
                />
              ) : (
                <p>No generated image returned.</p>
              )}
            </div>
          </div>
        </>
      )}
    </main>
  );
}