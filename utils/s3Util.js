const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} = require('@aws-sdk/client-s3');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

async function uploadToS3(fileBuffer, fileName, tempFileName = null) {
  // If fileBuffer is a string (file path), read the file
  let fileContent;
  if (typeof fileBuffer === 'string') {
    fileContent = fs.readFileSync(fileBuffer);
  } else {
    // If it's already a buffer, use it directly
    fileContent = fileBuffer;
  }

  const command = new PutObjectCommand({
    Bucket: process.env.S3_BUCKET_NAME,
    Key: fileName,
    Body: fileContent,
  });

  await s3.send(command);
  console.log(`✅ Backup uploaded to S3: ${fileName}`);
}

async function downloadFromS3(fileName, outputPath = null) {
  const command = new GetObjectCommand({
    Bucket: process.env.S3_BUCKET_NAME,
    Key: fileName,
  });

  const response = await s3.send(command);
  
  // Convert the response body stream to buffer
  const chunks = [];
  for await (const chunk of response.Body) {
    chunks.push(chunk);
  }
  const fileContent = Buffer.concat(chunks);
  
  // If outputPath is provided, write to file, otherwise return buffer
  if (outputPath) {
    fs.writeFileSync(outputPath, fileContent);
    console.log(`✅ File restored from S3: ${fileName}`);
  } else {
    console.log(`✅ File downloaded from S3: ${fileName}`);
    return fileContent;
  }
}

module.exports = { uploadToS3, downloadFromS3 };
