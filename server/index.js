import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();
const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json({ limit: "5mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
});

app.post("/api/simplify", async (req, res) => {
  try {
    const { text, language = "English", mode = "simple explanation" } = req.body ?? {};
    if (!text || typeof text !== "string" || text.trim().length < 20) {
      return res.status(400).json({ error: "Please provide at least 20 characters of document text." });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: "Gemini is not configured. Add GEMINI_API_KEY to your .env file and restart the server."
      });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || "gemini-2.0-flash" });
    const prompt = `
You are an assistant that explains legal documents in accessible language.
Task: ${mode}
Output language: ${language}
Use only the supplied document text. Do not invent facts, dates, sections, case outcomes, or legal rights.
If information is absent or unclear, say so. Preserve names, amounts, dates and legal section numbers exactly.
Do not provide legal advice or predict judicial decisions. State that a qualified lawyer should verify the explanation.
Organize the answer with headings: Short summary, Important points, Dates and conditions (if present), What is unclear.
Document text:
"""${text.slice(0, 25000)}"""
`;
    const result = await model.generateContent(prompt);
    res.json({ result: result.response.text() });
  } catch (error) {
    console.error("Gemini request failed:", error);
    res.status(500).json({ error: "AI processing failed. Check your API key, model access and server terminal." });
  }
});

app.post("/api/ask", async (req, res) => {
  try {
    const { question, documentText, language = "English" } = req.body ?? {};
    if (!question || !documentText) return res.status(400).json({ error: "Question and document text are required." });
    if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: "Add GEMINI_API_KEY to the server .env file first." });
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || "gemini-2.0-flash" });
    const prompt = `Answer in ${language}. Answer ONLY from this document. If the answer is not present, say "This document does not provide that information." Do not invent page references or legal advice. Recommend verification by a qualified lawyer.\nDOCUMENT:\n${documentText.slice(0, 25000)}\nQUESTION:\n${question}`;
    const result = await model.generateContent(prompt);
    res.json({ answer: result.response.text() });
  } catch (error) {
    console.error("Question failed:", error);
    res.status(500).json({ error: "Could not answer this question. Check the server terminal." });
  }
});

const port = Number(process.env.PORT || 3001);
app.listen(port, () => console.log(`NYAYA AI API running at http://localhost:${port}`));
