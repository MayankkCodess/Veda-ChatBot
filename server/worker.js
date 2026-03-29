import { Worker } from "bullmq";
import { QdrantVectorStore } from "@langchain/qdrant";
import { OpenAIEmbeddings } from "@langchain/openai";
import { Document } from "@langchain/core/documents";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const worker = new Worker(
  "file-upload-queue", // this line means worker konse queue ke upar listen krega check in index.js
  async (job) => {
    console.log(`Job:`, job.data); // ab dekho worker ko krna kya hai ki
    const data = JSON.parse(job.data);
    /* 
    Path : data.path , 
    read the pdf from path , 
    chunk the pdf,
    call the openai embedding model for every chunk ,
    store the chunk in qdrant DB
    */

    //sabse phle abb Load the pdf
    const loader = new PDFLoader(data.path);
    const docs = await loader.load();
    // console.log(docs); // ynha pr tumhe dikhega ki ye keval ek hi document create kr rha hai but tumhe isse kaafi chunks mai divide krna hoga nahi toh program crash kr jayega
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 500,
      chunkOverlap: 50,
    });
    const texts = await splitter.splitDocuments(docs)//why don't we use await here 
    console.log(texts); 
  },
  {
    concurrency: 100, // worker ko below connection chahiye hota hai like redis ka connection
    connection: {
      // or ye same hi connection aap apne queue ko bhi do
      host: "localhost",
      port: "6379",
    },
  },
);

// so worker waise toh khud hi listen krna start krdeta hai
