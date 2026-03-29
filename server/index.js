import express from "express";
import cors from "cors";
import multer from "multer";
import { Queue } from "bullmq";
import { HuggingFaceTransformersEmbeddings } from "@langchain/community/embeddings/huggingface_transformers";
import { QdrantVectorStore } from "@langchain/qdrant";
import dotenv from "dotenv"; 

dotenv.config({
  path:"./.env"
}); 

const queue = new Queue("file-upload-queue", { // notice ynha object lega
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

app.get('/chat' , async (req,res)=>{
  // hame vectorDB se relevant documents query ke acc. mangane hain 
  const userQuery = 'What is network architecture and types';
   const embeddings = new HuggingFaceTransformersEmbeddings({
        modelName: "sentence-transformers/all-MiniLM-L6-v2",
        dtype: "fp32",
      });
  // Step 2: connect to EXISTING collection (not fromDocuments — that creates new)
    const vectorStore = await QdrantVectorStore.fromExistingCollection(embeddings, {
      url: "http://localhost:6333",
      collectionName: "pdf-docs",
    });
       const retriever = vectorStore.asRetriever({
        k:2,
       })
       const result = await retriever.invoke(userQuery);
       return res.json({ query: userQuery, results: result });
})

app.listen(8000, () => {
  console.log("server is running at port 8000");
});
