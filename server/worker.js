import { Worker } from "bullmq";

const worker = new Worker(
  "file-upload-queue", // this line means worker konse queue ke upar listen krega check in index.js
  async (job) => {
    console.log(`Job:`, job.data);// ab dekho worker ko krna kya hai ki 
    const data = JSON.parse(job.data); 
    /* 
    Path : data.path , 
    read the pdf from path , 
    chunk the pdf,
    call the openai embedding model for every chunk ,
    store the chunk in qdrant DB
    */
  },
  { concurrency: 100 , // worker ko below connection chahiye hota hai like redis ka connection 
    connection: { // or ye same hi connection aap apne queue ko bhi do 
        host:'localhost',
        port:'6379',

    }
   },
);

// so worker waise toh khud hi listen krna start krdeta hai 