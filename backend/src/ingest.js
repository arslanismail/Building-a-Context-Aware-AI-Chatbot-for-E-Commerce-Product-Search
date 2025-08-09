import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import OpenAI from "openai";
import { pineconeClient } from "./utils/pinecone.js";

// --------------------
// Setup
// --------------------
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// --------------------
// CHANGED: Updated ensureIndex() for Pinecone v2+
// --------------------
async function ensureIndex(indexName, dimension) {
  const existing = await pineconeClient.listIndexes();
  const existingNames = existing.indexes.map(i => i.name);

  if (!existingNames.includes(indexName)) {
    console.log(`Creating index "${indexName}" with dimension ${dimension}...`);
    await pineconeClient.createIndex({
      name: indexName,
      dimension,
      metric: "cosine",
      spec: { // ✅ REQUIRED in new SDK
        serverless: {
          cloud: "aws",
          region: "us-east-1" // change if you want a different region
        }
      }
    });

    // ✅ Wait until index is ready
    let isReady = false;
    while (!isReady) {
      console.log("Waiting for index to be ready...");
      const desc = await pineconeClient.describeIndex(indexName);
      if (desc.status?.ready) {
        isReady = true;
      } else {
        await new Promise(r => setTimeout(r, 5000));
      }
    }
  }
}

// --------------------
// Embed product data
// --------------------
async function embedText(text) {
  const embedding = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });
  return embedding.data[0].embedding;
}

async function ingest() {
  const indexName = "products";
  const dimension = 1536;

  await ensureIndex(indexName, dimension);

  const index = pineconeClient.Index(indexName);

  // Load your products JSON
  const productsPath = path.join(__dirname, "products.json");
  const products = JSON.parse(fs.readFileSync(productsPath, "utf8"));

  console.log(`Ingesting ${products.length} products...`);

  const vectors = [];
  for (const product of products) {
    const embedding = await embedText(product.description);
    vectors.push({
      id: product.id,
      values: embedding,
      metadata: {
        title: product.title,
        description: product.description,
        url: product.url
      }
    });
  }

  await index.upsert(vectors);
  console.log("✅ Ingestion completed!");
}

ingest().catch(err => {
  console.error("❌ Error during ingestion:", err);
  process.exit(1);
});
