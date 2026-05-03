Nova— AI-Powered PDF Chat using RAG (Retrieval-Augmented Generation)

Nova is a full-stack AI chatbot that lets you upload any PDF and chat with it intelligently.
Built with a production-ready queue-based architecture.


How it works:
📄 Upload PDF → 🗂️ BullMQ Queue → ⚙️ Worker Process → 🧩 Text Chunking → 
🔢 HuggingFace Embeddings → 🗄️ Qdrant Vector DB → 💬 User Query → 
🔍 Semantic Search → 🤖 Groq LLM (LLaMA 3.3 70B) → ✅ Contextual Answer


Tech Stack:

Backend:      Node.js + Express
Queue:        BullMQ + Valkey (Redis)
Embeddings:   HuggingFace (sentence-transformers/all-MiniLM-L6-v2)
Vector DB:    Qdrant
LLM:          Groq — LLaMA 3.3 70B Versatile
PDF Parsing:  LangChain PDFLoader
Infra:        Docker (Qdrant + Valkey)
