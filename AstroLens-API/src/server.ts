import dotenv from "dotenv";
dotenv.config();

import express, { Request, Response, NextFunction } from "express";
import axios from "axios";
import Redis from "ioredis";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 4000;
const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379");

app.use(cors());
app.use(express.json());

// 🔹 Cache middleware
async function cache(req: Request, res: Response, next: NextFunction) {
  try {
    const key = req.originalUrl;
    const cached = await redis.get(key);
    if (cached) {
      console.log(`Cache hit for ${key}`);
      return res.json(JSON.parse(cached));
    }
    res.locals.cacheKey = key;
    next();
  } catch (err) {
    console.error("Cache error", err);
    next();
  }
}

// 🔹 Search celestial object using HORIZONS API
app.get("/api/search", cache, async (req: Request, res: Response) => {
  try {
    const query = req.query.q as string;
    if (!query) return res.status(400).json({ error: "Missing search query" });

    // Get current date for ephemeris
    const now = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    const horizonsUrl = `https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=${encodeURIComponent(
      query
    )}&EPHEM_TYPE=OBSERVER&QUANTITIES=1,9&CENTER=500@399&START_TIME=${now}&STOP_TIME=${now}&STEP_SIZE=1d`;

    const { data } = await axios.get(horizonsUrl);

    if (!data.result || typeof data.result !== "string") {
      return res.status(404).json({ error: "Object not found or API error" });
    }

    // Parse RA/Dec from table text
    const raDecMatch = data.result.match(/J2000\sRA_DEC\s*=\s*([\d\.\s\-]+)/);
    let ra = 0,
      dec = 0;
    if (raDecMatch) {
      const coords = raDecMatch[1].trim().split(/\s+/).map(Number);
      if (coords.length >= 2) [ra, dec] = coords;
    }

    const obj = {
      name: query,
      ra,
      dec,
      raw: data.result, // optional: keep full text for debugging
    };

    // Cache for 1 hour
    await redis.set(res.locals.cacheKey, JSON.stringify(obj), "EX", 60 * 60);
    res.json(obj);
  } catch (err) {
    console.error("HORIZONS search error", err);
    res.status(500).json({ error: "Failed to fetch object data" });
  }
});

// 🔹 Optionally, keep HORIZONS detailed ephemeris by ID
app.get("/api/horizons/:id", cache, async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const now = new Date().toISOString().slice(0, 10);
    const url = `https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=${encodeURIComponent(
      id
    )}&EPHEM_TYPE=OBSERVER&TABLE_TYPE=OBSERVER&QUANTITIES=1,9&CENTER=500@399&START_TIME=${now}&STOP_TIME=${now}&STEP_SIZE=1h`;

    const { data } = await axios.get(url);

    const raDecMatch = data.result.match(/J2000\sRA_DEC\s*=\s*([\d\.\s\-]+)/);
    let ra = 0,
      dec = 0;
    if (raDecMatch) {
      const coords = raDecMatch[1].trim().split(/\s+/).map(Number);
      if (coords.length >= 2) [ra, dec] = coords;
    }

    const obj = { name: id, ra, dec, raw: data.result };
    await redis.set(res.locals.cacheKey, JSON.stringify(obj), "EX", 60 * 60);
    res.json(obj);
  } catch (err) {
    console.error("HORIZONS API error", err);
    res.status(500).json({ error: "Failed to fetch object" });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 AstroLens API running on http://localhost:${PORT}`);
});
