import { Worker } from "bullmq";
import { QdrantVectorStore } from "@langchain/qdrant";
// import { OpenAIEmbeddings } from "@langchain/openai";
import { HuggingFaceTransformersEmbeddings } from "@langchain/community/embeddings/huggingface_transformers";
// import { Document } from "@langchain/core/documents";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
// import { QdrantClient } from "@qdrant/js-client-rest";
import dotenv from "dotenv";

dotenv.config({ path: "./.env" });

const worker = new Worker(
  "file-upload-queue", // this line means worker konse queue ke upar listen krega check in index.js
  async (job) => {
    console.log(`Job:`, job.data); // ab dekho worker ko krna kya hai ki
    try {
      const data = JSON.parse(job.data);
      /* 
    Path : data.path , 
    read the pdf from path , 
    chunk the pdf,
    call the openai embedding model for every chunk ,
    store the chunk in qdrant DB
    */

      //Step -1  Load the pdf
      const loader = new PDFLoader(data.path);
      const docs = await loader.load();
      console.log(`Loaded ${docs.length} page(s) from PDF`); // ynha pr tumhe dikhega ki ye keval ek hi document create kr rha hai
      // but tumhe isse kaafi chunks mai divide krna hoga nahi toh program crash kr jayega

      // Step 2: Split into chunks
      const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 500,
        chunkOverlap: 50,
      });
      const chunks = await splitter.splitDocuments(docs); //why don't we use await here
      console.log(`Split into ${chunks.length} chunks`);

      // // Check API key
      // if (!process.env.OPENAI_API_KEY) {
      //   throw new Error("Missing OpenAI API Key");
      // }
      // const qdrantClient = new QdrantClient({ url: "http://localhost:6333" }); // Connect to existing Qdrant instance
      // const embeddings = new OpenAIEmbeddings({
      //   model: "text-embedding-3-small",
      //   apiKey: process.env.OPENAI_API_KEY,
      // });

      // Step 3: Create embeddings using local HuggingFace model
      // NOTE: requires `pnpm add @xenova/transformers`
      const embeddings = new HuggingFaceTransformersEmbeddings({
        modelName: "sentence-transformers/all-MiniLM-L6-v2",
        dtype: "fp32",
      });

      // so ab hona kya chahiye jab ham below vector store ko run krenge toh ,
      // jo docs hamare paas hain unki vector embeddings ban jani chahiye
      // Step 4: Store in Qdrant
      await QdrantVectorStore.fromDocuments(chunks, embeddings, {
        url: "http://localhost:6333",
        collectionName: "pdf-docs",
      });
      console.log(`✅ Stored ${chunks.length} chunks in Qdrant`);

      // const vectorStore = await QdrantVectorStore.fromDocuments(
      //   texts,
      //   embeddings,
      //   {
      //     url: "http://localhost:6333",
      //     collectionName: "pdf-docs",
      //   },
      // );
      // await vectorStore.addDocuments(texts);
      // console.log(`All docs are added to Vector Store`);
    } catch (err) {
      console.error("❌ Worker job failed:", err?.message);
      console.error(err?.stack);
      throw err;
    }
  },
  {
    concurrency: 5, // worker ko below connection chahiye hota hai like redis ka connection
    connection: {
      // or ye same hi connection aap apne queue ko bhi do
      host: "localhost",
      port: "6379",
    },
  },
);

// so worker waise toh khud hi listen krna start krdeta hai
worker.on("failed", (job, err) => {
  console.error(`Job ${job?.id} failed with error:`, err); // log the whole object, not just .message
});

worker.on("completed", (job) => {
  console.log(`Job ${job?.id} completed successfully`);
});
