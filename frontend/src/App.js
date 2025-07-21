import { Routes, Route, Navigate } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { UploadPage } from './pages/UploadPage';
import { SharePage } from './pages/SharePage';
import { DownloadPage } from './pages/DownloadPage';
import { LoginPage, SignUpPage } from './pages/AuthPage';
import { useAuth } from './contexts/AuthContext';
import { Layout } from './components/layouts/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { MyFilesPage } from './pages/MyFilesPage';
import { MyInboxPage } from './pages/MyInboxPage';
import { SettingsPage } from './pages/SettingsPage';
import { PricingPage } from './pages/PricingPage';
import AboutPage from './pages/AboutPage';
import { LiveSharePage } from './pages/LiveSharePage';
import { LiveRoomPage } from './pages/LiveRoomPage';
import { GitHubCallbackPage } from './pages/GitHubCallbackPage';
import { FolderUploadPage } from './pages/FolderUploadPage';
import { FolderHistoryPage } from './pages/FolderHistoryPage';
import { FolderPreviewPage } from './pages/FolderPreviewPage';
import { FAQPage } from './pages/FAQPages';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsPage } from './pages/TermsPage';
import { ContactUsPage } from './pages/ContactUsPage';


// Protected route component
const ProtectedRoute = ({ children }) => {
	const { user, isLoading } = useAuth();
	
	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
			</div>
		);
	}
	
	if (!user) {
		return <Navigate to="/login" replace />;
	}
	
	return <>{children}</>;
};

function App() {
	return (
		<Layout>
			<Routes>
				<Route path="/" element={<HomePage />} />
				<Route path="/upload" element={<UploadPage />} />
				<Route path="/share/:id" element={<SharePage />} />
				<Route path="/d/:id" element={<DownloadPage />} />
				<Route path="/login" element={<LoginPage />} />
				<Route path="/signup" element={<SignUpPage />} />
				<Route path="/github/callback" element={<GitHubCallbackPage />} />
				<Route path="/pricing" element={<PricingPage />} />
				
				{/* Protected routes */}
				<Route path="/profile" element={
					<ProtectedRoute>
						<DashboardPage/>
					</ProtectedRoute>
				} />
				<Route path="/files" element={
					<ProtectedRoute>
						<MyFilesPage />
					</ProtectedRoute>
				} />
				<Route path="/folder-upload" element={
					<ProtectedRoute>
						<FolderUploadPage />
					</ProtectedRoute>
				} />
				{/* Folder History and Preview Routes */}
				<Route path="/folder-history" element={
					<ProtectedRoute>
						<FolderHistoryPage />
					</ProtectedRoute>
				} />
				
				<Route path="/folder-preview/:folderId" element={
					<ProtectedRoute>
						<FolderPreviewPage />
					</ProtectedRoute>
				} />
				<Route path="/inbox" element={
					<ProtectedRoute>
						<MyInboxPage />
					</ProtectedRoute>
				} />

				<Route path="/settings" element={
					<ProtectedRoute>
						<SettingsPage />
					</ProtectedRoute>
				} />
                <Route path="/live-share" element={
					<ProtectedRoute>
						<LiveSharePage />
					</ProtectedRoute>
				} />
				
				<Route path="/live-room/:roomId" element={
					<ProtectedRoute>
						<LiveRoomPage />
					</ProtectedRoute>
				} />
                
                <Route path="/about" element={<AboutPage />} />
                <Route path="/faq" element={<FAQPage />} />
                <Route path="/contact" element={<ContactUsPage />} />
				<Route path="/terms" element={<TermsPage />} />
				<Route path="/privacy" element={<PrivacyPolicyPage />} />
				{/* Catch all route */}
				<Route path="*" element={<Navigate to="/" replace />} />
			</Routes>
		</Layout>
	);
}

export default App;



/* 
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

*/
