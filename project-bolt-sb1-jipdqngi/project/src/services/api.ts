import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';

// For demo purposes, we'll use a mock API base URL
// In a real app, this would be your actual API endpoint
const API_URL = 'https://api.example.com';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor to include auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add a response interceptor to handle errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const { logout } = useAuth.getState();
    
    if (error.response) {
      // Handle specific error codes
      switch (error.response.status) {
        case 401:
          toast.error('Session expired. Please login again.');
          logout();
          break;
        case 403:
          toast.error('You do not have permission to perform this action.');
          break;
        case 404:
          toast.error('Resource not found.');
          break;
        case 500:
          toast.error('Server error. Please try again later.');
          break;
        default:
          toast.error(error.response.data.message || 'Something went wrong.');
      }
    } else if (error.request) {
      toast.error('Network error. Please check your connection.');
    } else {
      toast.error('An unexpected error occurred.');
    }
    
    return Promise.reject(error);
  }
);

// Mock API functions for demonstration
export const authAPI = {
  login: async (email: string, password: string) => {
    // In a real app, this would be a real API call
    // For demo, we'll simulate a successful login
    return new Promise<{ token: string }>((resolve) => {
      setTimeout(() => {
        // Mock JWT token (DO NOT use this in production!)
        const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEyMzQ1Njc4OTAiLCJlbWFpbCI6InVzZXJAZXhhbXBsZS5jb20iLCJuYW1lIjoiSm9obiBEb2UiLCJleHAiOjE5MTYyMzkwMjJ9.4pcPyMD09olPSyXPKgVDCCcVwxQ0VKvMJbiHn9WLQjw';
        resolve({ token });
      }, 1000);
    });
  },
  
  register: async (name: string, email: string, password: string) => {
    // Simulate API call
    return new Promise<{ success: boolean }>((resolve) => {
      setTimeout(() => {
        resolve({ success: true });
      }, 1000);
    });
  },
};

export const filesAPI = {
  getFiles: async () => {
    // Simulate API call to get user's files
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          data: [
            {
              id: '1',
              name: 'document.pdf',
              type: 'application/pdf',
              size: 1024 * 1024 * 2.5, // 2.5MB
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              path: '/documents/work',
              isShared: false,
              tags: ['work', 'important']
            },
            {
              id: '2',
              name: 'image.jpg',
              type: 'image/jpeg',
              size: 1024 * 1024 * 1.2, // 1.2MB
              createdAt: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
              updatedAt: new Date(Date.now() - 86400000).toISOString(),
              path: '/images',
              isShared: true,
              tags: ['vacation', 'photos']
            },
            {
              id: '3',
              name: 'presentation.pptx',
              type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
              size: 1024 * 1024 * 5.7, // 5.7MB
              createdAt: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
              updatedAt: new Date(Date.now() - 172800000).toISOString(),
              path: '/documents/presentations',
              isShared: false,
              tags: ['work', 'presentation']
            }
          ]
        });
      }, 1000);
    });
  },
  
  uploadFile: async (file: File, path: string, tags: string[] = []) => {
    // Simulate file upload with progress
    return new Promise((resolve) => {
      let progress = 0;
      const interval = setInterval(() => {
        progress += 10;
        // Here you would normally emit progress events
        if (progress >= 100) {
          clearInterval(interval);
          resolve({
            id: Math.random().toString(36).substring(2, 15),
            name: file.name,
            type: file.type,
            size: file.size,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            path,
            isShared: false,
            tags
          });
        }
      }, 300);
    });
  },
  
  deleteFile: async (fileId: string) => {
    // Simulate API call
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ success: true });
      }, 500);
    });
  },
  
  shareFile: async (fileId: string, options: { password?: string, expiresAt?: Date }) => {
    // Simulate API call
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          shareLink: `https://filevault.example.com/share/${fileId}/${Math.random().toString(36).substring(2, 10)}`,
          expiresAt: options.expiresAt,
          isPasswordProtected: !!options.password
        });
      }, 500);
    });
  }
};

export default api;