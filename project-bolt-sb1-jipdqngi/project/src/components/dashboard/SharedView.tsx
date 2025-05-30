import React, { useState, useEffect } from 'react';
import { File, Image, FileText, Video, Music, Archive, FileDown as FileUnknown, MoreVertical, Download, Trash2, Link2, Clock, Lock, Eye } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

interface SharedFile {
  id: string;
  name: string;
  type: string;
  size: number;
  sharedAt: string;
  expiresAt: string | null;
  shareLink: string;
  isPasswordProtected: boolean;
  accessCount: number;
}

interface SharedViewProps {
  searchQuery: string;
}

const SharedView: React.FC<SharedViewProps> = ({ searchQuery }) => {
  const [sharedFiles, setSharedFiles] = useState<SharedFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  useEffect(() => {
    // Simulate API call to get shared files
    const fetchSharedFiles = async () => {
      try {
        setIsLoading(true);
        // Mock data for demonstration
        setTimeout(() => {
          setSharedFiles([
            {
              id: '1',
              name: 'project-proposal.pdf',
              type: 'application/pdf',
              size: 1024 * 1024 * 3.2, // 3.2MB
              sharedAt: new Date().toISOString(),
              expiresAt: new Date(Date.now() + 86400000 * 7).toISOString(), // 7 days from now
              shareLink: 'https://filevault.example.com/share/abc123',
              isPasswordProtected: true,
              accessCount: 5
            },
            {
              id: '2',
              name: 'vacation-photos.zip',
              type: 'application/zip',
              size: 1024 * 1024 * 15.7, // 15.7MB
              sharedAt: new Date(Date.now() - 86400000 * 2).toISOString(), // 2 days ago
              expiresAt: new Date(Date.now() + 86400000 * 30).toISOString(), // 30 days from now
              shareLink: 'https://filevault.example.com/share/def456',
              isPasswordProtected: false,
              accessCount: 12
            },
            {
              id: '3',
              name: 'presentation.pptx',
              type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
              size: 1024 * 1024 * 5.8, // 5.8MB
              sharedAt: new Date(Date.now() - 86400000 * 5).toISOString(), // 5 days ago
              expiresAt: null, // No expiry
              shareLink: 'https://filevault.example.com/share/ghi789',
              isPasswordProtected: false,
              accessCount: 8
            }
          ]);
          setIsLoading(false);
        }, 1000);
      } catch (error) {
        console.error('Error fetching shared files:', error);
        toast.error('Failed to load shared files');
        setIsLoading(false);
      }
    };

    fetchSharedFiles();
  }, []);

  const toggleDropdown = (fileId: string) => {
    if (activeDropdown === fileId) {
      setActiveDropdown(null);
    } else {
      setActiveDropdown(fileId);
    }
  };

  const handleClickOutside = () => {
    setActiveDropdown(null);
  };

  const handleCopyLink = (link: string) => {
    navigator.clipboard.writeText(link)
      .then(() => {
        toast.success('Link copied to clipboard');
      })
      .catch(() => {
        toast.error('Failed to copy link');
      });
  };

  const handleRemoveShare = (fileId: string) => {
    // Simulate API call to remove share
    setSharedFiles(sharedFiles.filter(file => file.id !== fileId));
    toast.success('Sharing removed successfully');
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.startsWith('image/')) {
      return <Image className="h-10 w-10 text-blue-500" />;
    } else if (fileType.startsWith('video/')) {
      return <Video className="h-10 w-10 text-purple-500" />;
    } else if (fileType.startsWith('audio/')) {
      return <Music className="h-10 w-10 text-green-500" />;
    } else if (fileType.startsWith('application/pdf')) {
      return <FileText className="h-10 w-10 text-red-500" />;
    } else if (fileType.includes('zip') || fileType.includes('compressed') || fileType.includes('archive')) {
      return <Archive className="h-10 w-10 text-yellow-500" />;
    } else if (fileType.includes('document') || fileType.includes('sheet') || fileType.includes('presentation')) {
      return <FileText className="h-10 w-10 text-blue-500" />;
    } else {
      return <FileUnknown className="h-10 w-10 text-gray-500" />;
    }
  };

  const filteredFiles = sharedFiles.filter(file => 
    file.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (filteredFiles.length === 0) {
    return (
      <div className="text-center py-12">
        <File className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">No shared files found</h3>
        <p className="mt-1 text-sm text-gray-500">
          {searchQuery ? 'No shared files match your search criteria.' : 'You haven\'t shared any files yet.'}
        </p>
      </div>
    );
  }

  return (
    <div onClick={handleClickOutside}>
      <div className="bg-white shadow-sm rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                File
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Shared
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Expires
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Security
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Views
              </th>
              <th scope="col" className="relative px-6 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredFiles.map((file) => (
              <tr key={file.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    {getFileIcon(file.type)}
                    <div className="ml-4">
                      <div className="text-sm font-medium text-gray-900">{file.name}</div>
                      <div className="text-sm text-gray-500">{formatFileSize(file.size)}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">{format(new Date(file.sharedAt), 'MMM d, yyyy')}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">
                    {file.expiresAt 
                      ? format(new Date(file.expiresAt), 'MMM d, yyyy')
                      : <span className="text-green-600">Never</span>
                    }
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    {file.isPasswordProtected ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        <Lock className="h-3 w-3 mr-1" />
                        Protected
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        Public
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center text-sm text-gray-900">
                    <Eye className="h-4 w-4 mr-1 text-gray-400" />
                    {file.accessCount}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div className="relative">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleDropdown(file.id);
                      }}
                      className="p-1 rounded-full text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                    >
                      <MoreVertical className="h-5 w-5" />
                    </button>
                    {activeDropdown === file.id && (
                      <div className="absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-10">
                        <div className="py-1" role="menu" aria-orientation="vertical">
                          <button
                            className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full text-left"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyLink(file.shareLink);
                            }}
                          >
                            <Link2 className="h-4 w-4 mr-2" />
                            Copy Link
                          </button>
                          <button
                            className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full text-left"
                            onClick={(e) => {
                              e.stopPropagation();
                              // Handle download
                            }}
                          >
                            <Download className="h-4 w-4 mr-2" />
                            Download
                          </button>
                          <button
                            className="flex items-center px-4 py-2 text-sm text-red-600 hover:bg-gray-100 w-full text-left"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveShare(file.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Remove Share
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SharedView;