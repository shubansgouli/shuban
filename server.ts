import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // AI Health Chatbot API (Server-side to protect GEMINI_API_KEY)
  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { message, history } = req.body;
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const chat = model.startChat({
        history: [
          {
            role: "user",
            parts: [{ text: "You are a helpful medical assistant for the 'Smart Health Record System'. Provide general health advice but ALWAYS include a disclaimer that you are not a doctor. Be professional, concise, and empathetic." }],
          },
          {
            role: "model",
            parts: [{ text: "Understood. I will provide general health information and reminders, always including a disclaimer that I am an AI, not a healthcare professional." }],
          },
          ...history
        ],
      });

      const result = await chat.sendMessage(message);
      const responseText = result.response.text();
      
      res.json({ text: responseText });
    } catch (error) {
      console.error("Gemini AI Error:", error);
      res.status(500).json({ error: "Failed to get AI response" });
    }
  });

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
