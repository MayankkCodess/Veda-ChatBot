import express from "express"; 
import cors from "cors";
import multer from 'multer' ; 

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, './uploads')
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, `${uniqueSuffix}-${file.originalname}`); 
  }
})

//below hamne ek instance create kiya hai 
const upload = multer ({storage:storage});

const app = express(); 
app.use(cors()); 

app.get("/" , (req,res) =>{
    return res.json({status:"all good!"}); 
})

app.post("/upload/pdf" , upload.single('pdf'),(req,res)=>{
    // basically kya jb pdf field ki file upload ho jayegi toh woh uploads folder ke andar aa jayegi 
    return res.json({message:"file uploaded successfully."}); 
}); 

app.listen(8000 , () =>{
    console.log('server is running at port 8000')
});

