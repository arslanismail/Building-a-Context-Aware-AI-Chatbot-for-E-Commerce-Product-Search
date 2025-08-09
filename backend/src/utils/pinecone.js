// backend/src/utils/pinecone.js
import pineconePkg from "@pinecone-database/pinecone";
import dotenv from "dotenv";
dotenv.config();

const { Pinecone } = pineconePkg;

// Directly pass API key in constructor (no .init())
export const pineconeClient = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY
});

// Keeping for compatibility with older calls
export async function initPinecone() {
  // No init needed in new SDK
  return;
}
