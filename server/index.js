import express from "express";
import cors from "cors";
import multer from "multer";
import { Queue } from "bullmq";
import { HuggingFaceTransformersEmbeddings } from "@langchain/community/embeddings/huggingface_transformers";
import { QdrantVectorStore } from "@langchain/qdrant";
import { ChatGroq } from "@langchain/groq";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";

import dotenv from "dotenv";

dotenv.config({
  path: "./.env",
});

const queue = new Queue("file-upload-queue", {
  // notice ynha object lega
  connection: {
    host: "localhost",
    port: "6379",
  },
});

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "./uploads");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  },
});

//below hamne ek instance create kiya hai
const upload = multer({ storage: storage });

const app = express();
app.use(cors());

app.get("/", (req, res) => {
  return res.json({ status: "all good!" });
});
// so basically ham kya kar rahe hai ki ek file ko upload kiya then ek event ko in queue kiya aur frontend pr bheja okk
app.post("/upload/pdf", upload.single("pdf"), async (req, res) => {
  await queue.add(
    "file-ready",
    JSON.stringify({
      filename: req.file.originalname,
      destination: req.file.destination,
      path: req.file.path,
    }),
  );
  // basically kya jb pdf field ki file upload ho jayegi toh woh uploads folder ke andar aa jayegi
  return res.json({ message: "file uploaded successfully." });
});

app.get("/chat", async (req, res) => {
  try {
    // hame vectorDB se relevant documents query ke acc. mangane hain
    const userQuery =
      req?.query?.message || "What is network architecture and types";
    const embeddings = new HuggingFaceTransformersEmbeddings({
      modelName: "sentence-transformers/all-MiniLM-L6-v2",
      dtype: "fp32",
    });
    // Step 2: connect to EXISTING collection (not fromDocuments — that creates new)
    const vectorStore = await QdrantVectorStore.fromExistingCollection(
      embeddings,
      {
        url: "http://localhost:6333",
        collectionName: "pdf-docs",
      },
    );
    // Step 3: retrieve top 2 relevant chunks
    const retriever = vectorStore.asRetriever({ k: 2 });
    const result = await retriever.invoke(userQuery);

    // Step 4: build system prompt with context (same structure as tutorial)
    const SYSTEM_PROMPT = `
  You are a helpful AI assistant who answers user queries based on the available context from a PDF file.
  Only answer based on the context below. If the answer is not in the context, say "I don't have enough information to answer this."
  Context:
  ${result.map((doc, i) => `Chunk ${i + 1}: ${doc.pageContent}`).join("\n\n")}
`;

    // const chatResult = await client.chat.completions.create({
    //   model: "gpt-4.1",
    //   message: [
    //     { role: "system", content: SYSTEM_PROMPT },
    //     { role: "user", content: userQuery },
    //   ],
    // });

    // Step 5: call Gemini with the context + user query
    // const llm = new ChatGoogleGenerativeAI({
    //   model: "gemini-2.0-flash",
    //   apiKey: process.env.GEMINI_API_KEY,
    // });

    const llm = new ChatGroq({
      model: "llama-3.3-70b-versatile", // free, very capable model
      apiKey: process.env.GROQ_API_KEY,
    });

    const chatResult = await llm.invoke([
      new SystemMessage(SYSTEM_PROMPT),
      new HumanMessage(userQuery),
    ]);

    // return res.json({ //OPENAI Response
    //   message: chatResult.choices[0].message.content,
    //   relevantDocs: result,
    // });

    // Step 6: return response (same shape as tutorial's openai response)
    return res.json({
      message: chatResult.content, // same key as tutorial used
      relevantDocs: result,
    });
  } catch (err) {
    console.error("Chat error:", err?.message);
    return res.status(500).json({ error: err?.message });
  }
});

app.listen(8000, () => {
  console.log("server is running at port 8000");
});
