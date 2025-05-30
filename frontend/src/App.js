import React, { useState } from "react";
import axios from "axios";

const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB chunk size
const MAX_RETRIES = 3;
function App() {
    const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  // Utility to upload a single chunk with retry logic
  async function uploadChunk(chunk, fileId, chunkNumber, totalChunks, retries = 0) {
    const formData = new FormData();
    formData.append("chunk", chunk);

    try {
      await axios.post("http://localhost:5000/api/upload-chunk", formData, {
        headers: {
          "file-id": fileId,
          "chunk-number": chunkNumber,
          "total-chunks": totalChunks,
        },
        onUploadProgress: (event) => {
          // Optionally: handle per-chunk progress here if needed
        },
      });
    } catch (err) {
      if (retries < MAX_RETRIES) {
        console.log(`Retrying chunk ${chunkNumber}, attempt ${retries + 1}`);
        await uploadChunk(chunk, fileId, chunkNumber, totalChunks, retries + 1);
      } else {
        throw err;
      }
    }
  }

  // Main upload function
  async function uploadFile(file) {
    setUploading(true);
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    const fileId = `${file.name}-${Date.now()}`;

    try {
      for (let chunkNumber = 0; chunkNumber < totalChunks; chunkNumber++) {
        const start = chunkNumber * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        await uploadChunk(chunk, fileId, chunkNumber, totalChunks);

        // Update overall progress
        setUploadProgress(Math.round(((chunkNumber + 1) / totalChunks) * 100));
      }

      // After all chunks uploaded, request server to merge chunks
      const response = await axios.post("http://localhost:5000/api/merge", {
        fileId,
        filename: file.name,
      });

      alert(`Upload complete! Download URL: ${response.data.fileUrl}`);
    } catch (error) {
      alert("Upload failed: " + error.message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }

  return (
    <div>
      <h2>Chunked File Upload</h2>
      <input
        type="file"
        disabled={uploading}
        onChange={(e) => {
          if (e.target.files.length) uploadFile(e.target.files[0]);
        }}
      />
      {uploading && <progress value={uploadProgress} max="100" />}
      {uploading && <p>{uploadProgress}% uploaded</p>}
    </div>
  );
}

export default App;
