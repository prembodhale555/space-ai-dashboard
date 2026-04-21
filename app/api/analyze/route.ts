import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

function detectAnomaly(altitude: number, velocity: number, temperature: number) {
  let score = 0;

  if (altitude < 300) score += 1;
  if (velocity < 6.2 || velocity > 7.8) score += 1;
  if (temperature > 75) score += 1;

  const anomaly = score >= 2;

  return {
    anomaly,
    risk: anomaly ? "High" : "Low",
    confidence: `${80 + score * 5}%`,
    anomalyType: anomaly ? "Orbital Instability" : "None",
  };
}

async function generateAI(text: string) {
  try {
    const res = await axios.post(
      "https://api-inference.huggingface.co/models/gpt2",
      { inputs: text },
      {
        headers: {
          Authorization: `Bearer ${process.env.HF_API_KEY}`,
        },
        timeout: 30000,
      }
    );

    return res.data?.[0]?.generated_text || text;
  } catch {
    return text;
  }
}

async function generateIncidentImage(prompt: string) {
  try {
    const res = await axios.post(
      "https://api-inference.huggingface.co/models/runwayml/stable-diffusion-v1-5",
      {
        inputs: prompt,
        options: {
          wait_for_model: true,
        },
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.HF_API_KEY}`,
          Accept: "image/png",
          "Content-Type": "application/json",
        },
        responseType: "arraybuffer",
        timeout: 120000,
      }
    );

    const contentType = res.headers["content-type"] || "";

    if (!contentType.includes("image")) {
      return null;
    }

    const base64 = Buffer.from(res.data).toString("base64");
    return `data:image/png;base64,${base64}`;
  } catch {
    return null;
  }
}

function makeSeries(base: number, variance: number, length = 12) {
  return Array.from({ length }, () =>
    Number((base + (Math.random() * 2 - 1) * variance).toFixed(2))
  );
}

function fallbackImageDataUrl(anomaly: boolean) {
  const bg = anomaly ? "#2b0b12" : "#0f172a";
  const accent = anomaly ? "#ef4444" : "#22c55e";
  const title = anomaly ? "ANOMALY DETECTED" : "NORMAL ORBIT";
  const subtitle = anomaly
    ? "Satellite orbital instability event"
    : "Satellite operating within expected range";

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="700">
      <rect width="100%" height="100%" fill="${bg}" />
      <circle cx="930" cy="120" r="55" fill="#1e293b" />
      <circle cx="220" cy="520" r="170" fill="#1d4ed8" opacity="0.75" />
      <ellipse cx="220" cy="520" rx="230" ry="95" fill="none" stroke="#93c5fd" stroke-width="4" opacity="0.5" />
      <ellipse cx="220" cy="520" rx="280" ry="120" fill="none" stroke="${accent}" stroke-width="5" opacity="0.9" />
      <rect x="700" y="250" width="140" height="60" rx="8" fill="#94a3b8" />
      <rect x="620" y="230" width="90" height="18" rx="4" fill="#64748b" />
      <rect x="830" y="230" width="90" height="18" rx="4" fill="#64748b" />
      <line x1="760" y1="310" x2="760" y2="390" stroke="#cbd5e1" stroke-width="6" />
      <polygon points="760,390 730,440 790,440" fill="${accent}" />
      <text x="70" y="90" fill="white" font-size="42" font-family="Arial" font-weight="700">${title}</text>
      <text x="70" y="140" fill="#cbd5e1" font-size="24" font-family="Arial">${subtitle}</text>
    </svg>
  `;

  const base64 = Buffer.from(svg).toString("base64");
  return `data:image/svg+xml;base64,${base64}`;
}

async function buildResponse(
  satellite: string,
  altitude: number,
  velocity: number,
  temperature: number
) {
  const mlResult = detectAnomaly(altitude, velocity, temperature);

  const altitudeSeries = makeSeries(410, 6);
  const velocitySeries = makeSeries(7.2, 0.25);
  const temperatureSeries = makeSeries(58, 6);

  const anomalyIndex = altitudeSeries.length - 1;
  altitudeSeries[anomalyIndex] = altitude;
  velocitySeries[anomalyIndex] = velocity;
  temperatureSeries[anomalyIndex] = temperature;

  const prompt = mlResult.anomaly
    ? `Satellite anomaly detected. Altitude ${altitude} km, velocity ${velocity} km/s, temperature ${temperature}°C. Explain likely cause and risk in two sentences.`
    : `Satellite operating normally. Altitude ${altitude} km, velocity ${velocity} km/s, temperature ${temperature}°C. Summarize the healthy operating condition in two sentences.`;

  const explanation = await generateAI(prompt);

  const imagePrompt = mlResult.anomaly
    ? "A technical mission-control style illustration of a satellite in Earth orbit experiencing orbital instability, warning overlays, red alert styling, realistic scientific visualization"
    : "A technical mission-control style illustration of a satellite in stable Earth orbit with calm telemetry overlays, blue and green styling, realistic scientific visualization";

  let imageDataUrl = await generateIncidentImage(imagePrompt);

  if (!imageDataUrl) {
    imageDataUrl = fallbackImageDataUrl(mlResult.anomaly);
  }

  return {
    satellite,
    altitude,
    velocity,
    temperature,
    anomaly: mlResult.anomaly,
    risk: mlResult.risk,
    confidence: mlResult.confidence,
    anomalyType: mlResult.anomalyType,
    mlSummary: mlResult.anomaly
      ? "The ML system detected abnormal telemetry patterns indicating orbital instability."
      : "Telemetry values are within the expected orbital operating range.",
    aiExplanation: explanation,
    imageDataUrl,
    chart: {
      labels: altitudeSeries.map((_, i) => `T${i + 1}`),
      altitudeSeries,
      velocitySeries,
      temperatureSeries,
      anomalyIndex,
    },
  };
}

export async function GET() {
  const altitude = Math.floor(Math.random() * 200) + 250;
  const velocity = Number((Math.random() * 2 + 5.5).toFixed(2));
  const temperature = Math.floor(Math.random() * 50) + 40;
  const satellite = `SAT-${Math.floor(Math.random() * 900) + 100}`;

  const result = await buildResponse(satellite, altitude, velocity, temperature);
  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  const satellite = body.satellite || "SAT-MANUAL";
  const altitude = Number(body.altitude);
  const velocity = Number(body.velocity);
  const temperature = Number(body.temperature);

  const result = await buildResponse(satellite, altitude, velocity, temperature);
  return NextResponse.json(result);
}