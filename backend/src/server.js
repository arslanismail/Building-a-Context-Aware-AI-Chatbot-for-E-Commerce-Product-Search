// backend/src/server.js
import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import multer from "multer";
import fs from "fs";
import path from "path";
import OpenAI from "openai";
import { initPinecone, pineconeClient } from "./utils/pinecone.js";
import { GoogleGenerativeAI } from "@google/generative-ai"; // if installed

const app = express();
const upload = multer({ dest: "uploads/" });
app.use(cors());
app.use(express.json());
app.use(express.static(path.resolve("../web"))); // serve web UI

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
let genAI = null;
if (process.env.GEMINI_API_KEY) {
  // instantiate Google GenAI client (SDK may vary by version)
  try {
    genAI = new GoogleGenerativeAI({ apiKey: process.env.GEMINI_API_KEY });
  } catch (e) {
    console.warn("Could not init GoogleGenerativeAI client — ensure package version matches: ", e.message);
    genAI = null;
  }
}

let PRODUCTS = [];
const PRODUCTS_FILE = path.resolve("products.json");

async function init() {
  await initPinecone();
  // load products file for product pages
  if (fs.existsSync(PRODUCTS_FILE)) {
    PRODUCTS = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8"));
  }
}
init().catch(console.error);

async function pineconeQuery(embedding, topK = 5) {
    const index = pineconeClient.Index(process.env.PINECONE_INDEX_NAME);
    const queryResp = await index.query({
      vector: embedding,
      topK,
      includeMetadata: true,
      includeValues: false
    });
    return queryResp.matches || [];
  }
  

// Generate standalone question from user input and conversation history
async function generateStandaloneQuestion(userMessage, conversationHistory) {
  const historyContext = conversationHistory.slice(-6).map(msg => 
    `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`
  ).join('\n');

  const prompt = `Given the conversation history and the user's latest message, create a clear, standalone search query that captures what the user is looking for.

Conversation History:
${historyContext}

User's Latest Message: ${userMessage}

Generate a concise, standalone search query (max 20 words) that would help find relevant products:`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 50,
      temperature: 0.3
    });
    return response.choices[0].message.content.trim();
  } catch (error) {
    console.error("Error generating standalone question:", error);
    return userMessage; // fallback to original message
  }
}

// Generate AI response using context and conversation history
async function generateAIResponse(originalQuery, searchResults, conversationHistory) {
  const context = searchResults.map(result => {
    const md = result.metadata || {};
    return `Product: ${md.name || 'Unknown'}\nDescription: ${md.description || 'No description'}\nRelevance Score: ${(result.score * 100).toFixed(0)}%`;
  }).join('\n\n');

  const historyContext = conversationHistory.slice(-4).map(msg => 
    `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`
  ).join('\n');

  const prompt = `You are a helpful AI shopping assistant. Based on the user's query, conversation history, and product search results, provide a helpful response.

Conversation History:
${historyContext}

User's Current Query: ${originalQuery}

Relevant Products Found:
${context}

Provide a conversational response that:
1. Acknowledges the user's request
2. Highlights the most relevant products found
3. Explains why these products match their needs
4. Keeps the tone friendly and helpful
5. Limit response to 150 words

Response:`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 200,
      temperature: 0.7
    });
    return response.choices[0].message.content.trim();
  } catch (error) {
    console.error("Error generating AI response:", error);
    return "I found some products that might interest you. Take a look at the options below!";
  }
}

// Enhanced chat endpoint
app.post("/chat", async (req, res) => {
  try {
    const { message, conversationHistory = [] } = req.body;
    if (!message) return res.status(400).json({ error: "message required" });

    // Step 1: Generate standalone question
    const standaloneQuestion = await generateStandaloneQuestion(message, conversationHistory);
    console.log("Standalone question:", standaloneQuestion);

    // Step 2: Create embeddings and search
    const embResp = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: standaloneQuestion
    });
    const embedding = embResp.data[0].embedding;
    const searchResults = await pineconeQuery(embedding, 5);

    // Step 3: Generate AI response with context
    const aiResponse = await generateAIResponse(message, searchResults, conversationHistory);

    res.json({ 
      response: aiResponse,
      products: searchResults,
      standaloneQuestion // for debugging
    });
  } catch (err) {
    console.error("chat error:", err);
    res.status(500).json({ error: "chat failed" });
  }
});

// Keep original search endpoint for backward compatibility
app.post("/search", async (req, res) => {
  try {
    const { query } = req.body;
    if (!query) return res.status(400).json({ error: "query required" });

    const embResp = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: query
    });
    const embedding = embResp.data[0].embedding;
    const results = await pineconeQuery(embedding, 6);

    res.json({ query, results });
  } catch (err) {
    console.error("text search error:", err);
    res.status(500).json({ error: "search failed" });
  }
});

// product page route
app.get("/product/:id", (req, res) => {
  const pid = req.params.id;
  const product = PRODUCTS.find(p => p.id === pid);
  console.log("product:", product);
  console.log('pid', pid)
  if (!product) return res.status(404).send("<h1>Product not found</h1>");
  // serve a minimal HTML product page
  res.send(`
    <html><head><title>${product.name}</title></head><body>
      <h1>${product.name}</h1>
      <img src="${product.image}" width="300"/>
      <p>${product.description}</p>
      <p><a href="/">← Back to search</a></p>
    </body></html>
  `);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
