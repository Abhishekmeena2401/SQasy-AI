const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const History = require("./History");

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/schemacraft";

// Middleware
app.use(cors());
app.use(express.json());

// Connect to local MongoDB
mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log("Connected to MongoDB:", MONGODB_URI);
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
  });

// Build the right Gemini prompt based on the selected tool
function buildPrompt(tool, userInput) {
  if (tool === "schema") {
    return `You are a database design assistant.
Design a clean relational SQL database schema for the following requirements.
Return ONLY valid JSON matching this exact structure (no markdown code fences):
{
  "summary": "Brief 1-2 sentence summary of the database design",
  "tables": [
    {
      "name": "table_name",
      "columns": [
        { "name": "column_name", "type": "DATA_TYPE", "key": "PK or FK or UNIQUE or empty string" }
      ]
    }
  ],
  "relationships": [
    "child_table.fk_column references parent_table.pk_column (relationship type)"
  ],
  "sql": "Complete SQL CREATE TABLE statements separated by blank lines"
}

User requirements:
${userInput}`;
  } else if (tool === "sql") {
    return `You are an SQL query generator assistant.
Convert the user's instructions into a clean, correct SQL query.
If the user included table structures in their input, use those exact table and column names.
Return ONLY valid JSON matching this exact structure (no markdown code fences):
{
  "sql": "The generated SQL query",
  "explanation": "A short, beginner-friendly explanation of how the query works"
}

User instructions:
${userInput}`;
  } else {
    return `You are an SQL explainer assistant.
Explain the following SQL query in simple English for a beginner.
Return ONLY valid JSON matching this exact structure (no markdown code fences):
{
  "purpose": "A short 1-2 sentence summary of what the entire query does",
  "clauses": [
    { "clause": "SQL clause snippet", "explanation": "Simple English explanation of this step" }
  ]
}

SQL query to explain:
${userInput}`;
  }
}

// POST /api/generate - Call Gemini API, save successful result to MongoDB, return record
app.post("/api/generate", async (req, res) => {
  try {
    const { tool, input } = req.body;

    // Validate tool and empty input
    if (!tool || !["schema", "sql", "explain"].includes(tool)) {
      return res.status(400).json({ error: "Invalid tool selected." });
    }

    if (!input || !input.trim()) {
      return res.status(400).json({ error: "Please enter some input first." });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL;

    if (!apiKey || apiKey === "your_api_key") {
      return res.status(500).json({
        error: "GEMINI_API_KEY is not configured in backend/.env.",
      });
    }

    if (!model || model === "your_supported_gemini_model") {
      return res.status(500).json({
        error: "GEMINI_MODEL is not configured in backend/.env.",
      });
    }

    const cleanInput = input.trim();
    const prompt = buildPrompt(tool, cleanInput);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    // Call Gemini REST API using native fetch (API key stays strictly on the backend)
    const aiRes = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
        },
      }),
    });

    const aiData = await aiRes.json();

    if (!aiRes.ok) {
      const msg =
        aiData?.error?.message || "Gemini API returned an unexpected error.";
      return res.status(502).json({ error: msg });
    }

    // Extract text from the first candidate
    const rawText = aiData?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return res
        .status(502)
        .json({ error: "Gemini did not return any content." });
    }

    // Parse JSON safely (strip optional ```json ... ``` fences if present)
    const cleanedJson = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let parsedResponse;
    try {
      parsedResponse = JSON.parse(cleanedJson);
    } catch (parseErr) {
      return res.status(502).json({
        error: "Failed to parse structured JSON from Gemini response.",
      });
    }

    // Save only successful AI responses in MongoDB
    const savedRecord = await History.create({
      tool,
      input: cleanInput,
      response: parsedResponse,
    });

    return res.status(201).json(savedRecord);
  } catch (err) {
    console.error("Error in POST /api/generate:", err.message);
    return res.status(500).json({
      error: "Server error while generating response. Please check MongoDB and backend logs.",
    });
  }
});

// GET /api/history - Return previously generated requests, newest first
app.get("/api/history", async (req, res) => {
  try {
    const items = await History.find().sort({ createdAt: -1 });
    return res.json(items);
  } catch (err) {
    console.error("Error in GET /api/history:", err.message);
    return res.status(500).json({
      error: "Failed to load history from MongoDB.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`SQasy AI backend running on http://localhost:${PORT}`);
});
