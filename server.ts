import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Crucial for receiving big base64 images of business cards
  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ limit: "15mb", extended: true }));

  // API Route for card extraction
  app.post("/api/ocr-card", async (req, res) => {
    try {
      const { image, mimeType, locations, industries } = req.body;
      if (!image || !mimeType) {
        return res.status(400).json({ error: "Missing image data or mimeType" });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        // Return clear user-friendly guidance so they configure API key in AI Studio Secrets panel
        return res.status(500).json({
          error: "GEMINI_API_KEY is not configured yet. Please provide your Gemini API Key in Settings > Secrets."
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const imagePart = {
        inlineData: {
          mimeType,
          data: image,
        },
      };

      let industryPrompt = "suggest a suitable industry sector category (e.g., Teknologi, Ekspor, Keuangan, Manufaktur, Berita, dll.) based on the business context on the card.";
      if (Array.isArray(industries) && industries.length > 0) {
        industryPrompt = `determine the matching industry sector from the following list of active industries based on the business context: [${industries.join(", ")}]. If one of these matches the card, return that EXACT industry name. If none of these match, suggest a suitable major industry name in Indonesian representing the business sector.`;
      }

      let locationPrompt = "suggest a clean, simplified location/branch name (e.g., Jakarta, Singapore, Tokyo) representing the city or region found in the address.";
      if (Array.isArray(locations) && locations.length > 0) {
        locationPrompt = `determine the matching location/branch from the following active list of locations based on the physical address info: [${locations.join(", ")}]. If one of these matches the address's city/region, return that EXACT branch/location name. If none matches, suggest the city or region name found in the address.`;
      }

      const promptPart = {
        text: `Extract all relevant contact information. Also analyze the company/position/context and suggest: 1) ${industryPrompt}, 2) ${locationPrompt}, and 3) An appropriate project priority (High, Medium, or Low).`
      };

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: { parts: [imagePart, promptPart] },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING, description: "Full name of the contact" },
              email: { type: Type.STRING, description: "Email address if present, otherwise empty" },
              phone: { type: Type.STRING, description: "Clean phone number, otherwise empty" },
              company: { type: Type.STRING, description: "Company or business name, otherwise empty" },
              jobTitle: { type: Type.STRING, description: "Job title or position, otherwise empty" },
              address: { type: Type.STRING, description: "Address, otherwise empty" },
              website: { type: Type.STRING, description: "Website URL, otherwise empty" },
              notes: { type: Type.STRING, description: "Any slogan, social handles, or interesting notes on the card" },
              suggestedIndustry: { type: Type.STRING, description: "Highly relevant industry category for this business card. In Indonesian" },
              suggestedLocation: { type: Type.STRING, description: "Location, city, or country. In Indonesian" },
              suggestedPriority: { type: Type.STRING, description: "Suggested priority (High, Medium, or Low)" }
            },
            required: ["name"]
          }
        }
      });

      const jsonStr = response.text ? response.text.trim() : "";
      if (!jsonStr) {
        throw new Error("Empty response from AI model");
      }

      const extractedData = JSON.parse(jsonStr);
      return res.json(extractedData);

    } catch (err: any) {
      console.error("OCR API error:", err);
      return res.status(500).json({ error: err.message || "Failed to process card with AI" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // In production, serve the compiled build files
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
