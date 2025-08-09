# AI Shopping Chatbot

An intelligent e-commerce chatbot powered by OpenAI and Pinecone that provides conversational product recommendations through semantic search and context-aware responses.

## Overview

This project implements a sophisticated AI-powered shopping assistant that understands natural language queries, maintains conversation context, and provides intelligent product recommendations. Unlike traditional keyword-based search systems, this chatbot uses vector embeddings and semantic similarity to understand user intent and deliver relevant results.

## Key Features

- **Context-Aware Conversations**: Maintains chat history and handles follow-up questions naturally
- **Semantic Product Search**: Uses OpenAI embeddings for intelligent product discovery beyond keyword matching
- **Standalone Question Generation**: Converts conversational queries into focused search terms
- **AI-Powered Responses**: Generates personalized explanations for product recommendations
- **Modern Chat Interface**: Real-time messaging with product cards and responsive design
- **Vector Database Integration**: Leverages Pinecone for fast similarity search at scale

## Technology Stack

### Frontend
- **HTML5/CSS3/JavaScript**: Vanilla implementation for lightweight performance
- **Responsive Design**: Mobile-first approach with modern UI components
- **Real-time Chat**: Dynamic message bubbles and conversation flow

### Backend
- **Node.js**: Runtime environment with ES6 modules
- **Express.js**: RESTful API server with CORS support
- **Async/Await**: Non-blocking operations for better performance

### AI Services
- **OpenAI GPT-3.5-turbo**: Context understanding and response generation
- **OpenAI text-embedding-3-small**: Text-to-vector conversion (1536 dimensions)
- **Pinecone Vector Database**: Serverless vector storage and similarity search

## Architecture & Data Flow

### Setup Phase (One-time)
1. **Data Ingestion**: Product data from JSON is processed
2. **Embedding Generation**: OpenAI converts product descriptions to vectors
3. **Vector Storage**: Embeddings stored in Pinecone with metadata
4. **Index Creation**: Pinecone index configured for cosine similarity

### Runtime Phase (Per conversation)
1. **User Input**: Natural language query received
2. **Context Analysis**: GPT-3.5 analyzes conversation history
3. **Question Generation**: Creates standalone search query from context
4. **Vector Search**: Query embedded and matched against product vectors
5. **Response Generation**: AI creates conversational response with recommendations
6. **UI Update**: Chat interface displays response with product cards

## Core Logic & Algorithms

### Context Understanding
```javascript
generateStandaloneQuestion(userMessage, conversationHistory)
```
- Analyzes last 6 conversation turns for context
- Uses GPT-3.5 with low temperature (0.3) for consistent results
- Converts "show me red ones" → "red running shoes" using conversation context

### Semantic Search
```javascript
pineconeQuery(embedding, topK)
```
- Creates 1536-dimensional embedding from standalone question
- Performs cosine similarity search in Pinecone
- Returns top 5 most relevant products with similarity scores

### Response Generation
```javascript
generateAIResponse(originalQuery, searchResults, conversationHistory)
```
- Combines user query, search results, and conversation context
- Uses GPT-3.5 with higher temperature (0.7) for conversational tone
- Generates explanations for why products match user needs

## API Endpoints

### POST /chat
Main conversational endpoint that handles the complete AI workflow:
- Input: User message + conversation history
- Process: Context analysis → Vector search → Response generation
- Output: AI response + product recommendations + debug info

### POST /search
Legacy endpoint for direct product search:
- Input: Search query string
- Process: Direct embedding → Vector search
- Output: Raw product matches with similarity scores

### GET /product/:id
Product detail pages:
- Input: Product ID parameter
- Output: HTML page with product information

## Installation & Setup

1. **Clone Repository**
   ```bash
   git clone <repository-url>
   cd myecom-chatbot
   ```

2. **Install Dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Environment Configuration**
   ```bash
   cp .env.example .env
   # Add your API keys:
   # OPENAI_API_KEY=your_openai_key
   # PINECONE_API_KEY=your_pinecone_key
   # PINECONE_INDEX_NAME=products
   ```

4. **Data Ingestion**
   ```bash
   node src/ingest.js
   ```

5. **Start Server**
   ```bash
   npm start
   # Server runs on http://localhost:3000
   ```

## Project Structure

```
myecom-chatbot/
├── backend/
│   ├── src/
│   │   ├── server.js          # Main API server
│   │   ├── ingest.js          # Data preparation script
│   │   ├── utils/pinecone.js  # Pinecone client setup
│   │   └── products.json      # Product data source
│   ├── .env.example           # Environment template
│   └── package.json           # Dependencies
├── web/
│   ├── index.html             # Chat interface
│   └── style.css              # UI styling
└── README.md                  # Project documentation
```

## Key Innovations

1. **Conversational Context**: Unlike simple search interfaces, maintains conversation state for natural follow-up questions

2. **Semantic Understanding**: Goes beyond keyword matching to understand intent and meaning

3. **Multi-Step AI Pipeline**: Combines multiple AI models for context analysis, search, and response generation

4. **Vector-First Architecture**: Built around semantic similarity rather than traditional database queries

5. **Stateless Backend**: Conversation history managed client-side for scalability

## Use Cases

- E-commerce product discovery and recommendations
- Customer support automation with product knowledge
- Conversational search interfaces for catalogs
- AI-powered shopping assistants
- Semantic search implementation examples

## Performance Considerations

- **Conversation History Limiting**: Only last 6 messages used for context to control token usage
- **Async Operations**: Non-blocking API calls for better responsiveness
- **Vector Caching**: Pinecone provides fast similarity search at scale
- **Error Handling**: Graceful fallbacks for AI service failures

## Future Enhancements

- Multi-language support for global e-commerce
- Image-based product search integration
- User preference learning and personalization
- Integration with inventory and pricing systems
- Advanced analytics and conversation insights