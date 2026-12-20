const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const multer = require("multer");

const app = express();
const uploadDirectory = path.join(__dirname, "uploads");

fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDirectory,
  filename: (request, file, callback) => {
    callback(null, `${crypto.randomUUID()}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 10,
  },
});

app.use(express.static(path.join(__dirname, "public")));

app.post("/upload/single", upload.single("file"), (request, response) => {
  if (!request.file) {
    return response.status(400).json({ error: "Select a file to upload." });
  }

  return response.status(201).json({
    message: "File uploaded successfully.",
    file: {
      originalName: request.file.originalname,
      savedAs: request.file.filename,
      size: request.file.size,
    },
  });
});

app.post("/upload/multiple", upload.array("files", 10), (request, response) => {
  if (!request.files || request.files.length === 0) {
    return response.status(400).json({ error: "Select at least one file to upload." });
  }

  return response.status(201).json({
    message: "Files uploaded successfully.",
    files: request.files.map((file) => ({
      originalName: file.originalname,
      savedAs: file.filename,
      size: file.size,
    })),
  });
});

app.use((error, request, response, next) => {
  if (error instanceof multer.MulterError) {
    const statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    return response.status(statusCode).json({ error: error.message });
  }

  console.error(error);
  return response.status(500).json({ error: "An unexpected error occurred." });
});

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
  });
}

module.exports = app;
