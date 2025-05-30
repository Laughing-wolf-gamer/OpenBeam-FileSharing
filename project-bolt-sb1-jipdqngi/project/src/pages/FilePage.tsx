import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Shield, Download, Lock, Eye, Clock, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';

interface FileDetails {
  id: string;
  name: string;
  type: string;
  size: number;
  owner: string;
  sharedAt: string;
  expiresAt: string | null;
  isPasswordProtected: boolean;
  accessCount: number;
}

const FilePage: React.FC = () => {
  const { fileId } = useParams<{ fileId: string }>();
  const [fileDetails, setFileDetails] = useState<FileDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [password, setPassword] = useState('');
  const [isPasswordRequired, setIsPasswordRequired] = useState(false);
  const [isPasswordVerified, setIsPasswordVerified] = useState(false);
  const [isExpired, setIsExpired] = useState(false);
  const [isTimeRestricted, setIsTimeRestricted] = useState(false);
  const [allowedTimeRange, setAllowedTimeRange] = useState<{ start: string; end: string } | null>(null);

  useEffect(() => {
    const fetchFileDetails = async () => {
      try {
        setIsLoading(true);
        
        // Simulate API call to get file details
        // In a real app, this would fetch the file details from your backend
        setTimeout(() => {
          // Mock data for demonstration
          const mockFile: FileDetails = {
            id: fileId || '1',
            name: 'important-document.pdf',
            type: 'application/pdf',
            size: 1024 * 1024 * 2.5, // 2.5MB
            owner: 'John Doe',
            sharedAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 86400000 * 7).toISOString(), // 7 days from now
            isPasswordProtected: true,
            accessCount: 5
          };
          
          setFileDetails(mockFile);
          setIsPasswordRequired(mockFile.isPasswordProtected);
          
          // Check if file is expired
          if (mockFile.expiresAt) {
            const expiryDate = new Date(mockFile.expiresAt);
            if (expiryDate < new Date()) {
              setIsExpired(true);
            }
          }
          
          // Simulate time restriction (9 AM to 5 PM)
          const now = new Date();
          const hours = now.getHours();
          if (hours < 9 || hours >= 17) {
            setIsTimeRestricted(true);
            setAllowedTimeRange({ start: '9:00 AM', end: '5:00 PM' });
          }
          
          setIsLoading(false);
        }, 1000);
      } catch (error) {
        console.error('Error fetching file details:', error);
        toast.error('Failed to load file details');
        setIsLoading(false);
      }
    };

    fetchFileDetails();
  }, [fileId]);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // In a real app, this would verify the password with your backend
    if (password === 'password') { // Demo password
      setIsPasswordVerified(true);
      toast.success('Password verified');
    } else {
      toast.error('Incorrect password');
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center py-12 sm:px-6 lg:px-8">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
        <p className="mt-4 text-gray-600">Loading file...</p>
      </div>
    );
  }

  if (!fileDetails) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="flex justify-center">
            <Shield className="h-12 w-12 text-primary-600" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            File Not Found
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            The file you're looking for doesn't exist or has been removed.
          </p>
          <div className="mt-6 flex justify-center">
            <Link to="/" className="btn btn-primary">
              Go Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isExpired) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="flex justify-center">
            <Calendar className="h-12 w-12 text-red-600" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Link Expired
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            This shared link has expired and is no longer available.
          </p>
          <div className="mt-6 flex justify-center">
            <Link to="/" className="btn btn-primary">
              Go Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isTimeRestricted && allowedTimeRange) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="flex justify-center">
            <Clock className="h-12 w-12 text-yellow-600" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Time Restricted Access
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            This file is only accessible between {allowedTimeRange.start} and {allowedTimeRange.end}.
          </p>
          <div className="mt-6 flex justify-center">
            <Link to="/" className="btn btn-primary">
              Go Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isPasswordRequired && !isPasswordVerified) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="flex justify-center">
            <Lock className="h-12 w-12 text-primary-600" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Password Protected
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            This file is password protected. Please enter the password to access it.
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            <form className="space-y-6" onSubmit={handlePasswordSubmit}>
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                <div className="mt-1">
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input"
                  />
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  Hint: For this demo, use "password"
                </p>
              </div>

              <div>
                <button
                  type="submit"
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                >
                  Access File
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-3xl">
        <div className="flex justify-center">
          <Shield className="h-12 w-12 text-primary-600" />
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
          Shared File
        </h2>
        
        <div className="mt-8 bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <div className="border-b border-gray-200 pb-5 mb-5">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              {fileDetails.name}
            </h3>
            <div className="mt-2 flex flex-col sm:flex-row sm:flex-wrap sm:space-x-6">
              <div className="mt-2 flex items-center text-sm text-gray-500">
                <Eye className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" />
                {fileDetails.accessCount} views
              </div>
              <div className="mt-2 flex items-center text-sm text-gray-500">
                <Calendar className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" />
                Shared on {new Date(fileDetails.sharedAt).toLocaleDateString()}
              </div>
              {fileDetails.expiresAt && (
                <div className="mt-2 flex items-center text-sm text-gray-500">
                  <Clock className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" />
                  Expires on {new Date(fileDetails.expiresAt).toLocaleDateString()}
                </div>
              )}
              <div className="mt-2 flex items-center text-sm text-gray-500">
                <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                {formatFileSize(fileDetails.size)}
              </div>
            </div>
          </div>
          
          <div className="flex flex-col items-center justify-center py-12">
            {/* File preview would go here */}
            <div className="bg-gray-100 rounded-lg p-12 flex items-center justify-center">
              <svg className="h-24 w-24 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            
            <div className="mt-8">
              <button
                type="button"
                className="btn btn-primary flex items-center"
              >
                <Download className="h-5 w-5 mr-2" />
                Download File
              </button>
            </div>
          </div>
          
          <div className="mt-6 border-t border-gray-200 pt-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                  <span className="text-primary-600 font-medium">
                    {fileDetails.owner.charAt(0)}
                  </span>
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">
                  Shared by {fileDetails.owner}
                </p>
                <p className="text-sm text-gray-500">
                  <a href="#" className="hover:underline">
                    View profile
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>
        
        <div className="mt-6 text-center">
          <Link to="/" className="text-sm font-medium text-primary-600 hover:text-primary-500">
            Return to home page
          </Link>
        </div>
      </div>
    </div>
  );
};

export default FilePage;