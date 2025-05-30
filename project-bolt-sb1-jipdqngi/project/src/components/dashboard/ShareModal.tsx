import React, { useState } from 'react';
import { X, Link2, Copy, Clock, Lock, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { filesAPI } from '../../services/api';
import { format, addDays } from 'date-fns';

interface File {
  id: string;
  name: string;
  type: string;
  size: number;
  createdAt: string;
  updatedAt: string;
  path: string;
  isShared: boolean;
  tags: string[];
}

interface ShareModalProps {
  file: File;
  onClose: () => void;
}

const ShareModal: React.FC<ShareModalProps> = ({ file, onClose }) => {
  const [isPasswordProtected, setIsPasswordProtected] = useState(false);
  const [password, setPassword] = useState('');
  const [expiryOption, setExpiryOption] = useState('never');
  const [customExpiry, setCustomExpiry] = useState<Date | null>(addDays(new Date(), 7));
  const [accessOption, setAccessOption] = useState('view');
  const [isGenerating, setIsGenerating] = useState(false);
  const [shareLink, setShareLink] = useState('');
  const [burnAfterRead, setBurnAfterRead] = useState(false);
  const [timeRestricted, setTimeRestricted] = useState(false);
  const [timeStart, setTimeStart] = useState('09:00');
  const [timeEnd, setTimeEnd] = useState('17:00');

  const handleGenerateLink = async () => {
    setIsGenerating(true);
    
    try {
      // Prepare expiry date based on selection
      let expiresAt: Date | null = null;
      
      if (expiryOption === '1day') {
        expiresAt = addDays(new Date(), 1);
      } else if (expiryOption === '7days') {
        expiresAt = addDays(new Date(), 7);
      } else if (expiryOption === '30days') {
        expiresAt = addDays(new Date(), 30);
      } else if (expiryOption === 'custom' && customExpiry) {
        expiresAt = customExpiry;
      }
      
      // In a real app, this would call your API to generate a share link
      const response = await filesAPI.shareFile(file.id, {
        password: isPasswordProtected ? password : undefined,
        expiresAt: expiresAt || undefined
      });
      
      setShareLink(response.shareLink);
      toast.success('Share link generated successfully');
    } catch (error) {
      console.error('Error generating share link:', error);
      toast.error('Failed to generate share link');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyLink = () => {
    if (!shareLink) return;
    
    navigator.clipboard.writeText(shareLink)
      .then(() => {
        toast.success('Link copied to clipboard');
      })
      .catch(() => {
        toast.error('Failed to copy link');
      });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={onClose}></div>

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

        <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6">
          <div className="absolute top-0 right-0 pt-4 pr-4">
            <button
              type="button"
              className="bg-white rounded-md text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              onClick={onClose}
            >
              <span className="sr-only">Close</span>
              <X className="h-6 w-6" />
            </button>
          </div>
          
          <div className="sm:flex sm:items-start">
            <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
              <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                Share "{file.name}"
              </h3>
              
              {shareLink ? (
                <div className="mt-4">
                  <label htmlFor="share-link" className="block text-sm font-medium text-gray-700">
                    Share Link
                  </label>
                  <div className="mt-1 flex rounded-md shadow-sm">
                    <div className="relative flex items-stretch flex-grow focus-within:z-10">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Link2 className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        type="text"
                        name="share-link"
                        id="share-link"
                        className="input pl-10 pr-20"
                        value={shareLink}
                        readOnly
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="-ml-px relative inline-flex items-center space-x-2 px-4 py-2 border border-gray-300 text-sm font-medium rounded-r-md text-gray-700 bg-gray-50 hover:bg-gray-100 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                    >
                      <Copy className="h-5 w-5 text-gray-400" />
                      <span>Copy</span>
                    </button>
                  </div>
                  
                  <div className="mt-4 bg-gray-50 p-4 rounded-md">
                    <h4 className="text-sm font-medium text-gray-900">Share Settings</h4>
                    <ul className="mt-2 text-sm text-gray-600 space-y-1">
                      <li className="flex items-center">
                        <Clock className="h-4 w-4 mr-2 text-gray-400" />
                        {expiryOption === 'never' ? (
                          'No expiration date'
                        ) : expiryOption === 'custom' ? (
                          `Expires on ${customExpiry ? format(customExpiry, 'MMM d, yyyy') : 'custom date'}`
                        ) : expiryOption === '1day' ? (
                          'Expires in 1 day'
                        ) : expiryOption === '7days' ? (
                          'Expires in 7 days'
                        ) : (
                          'Expires in 30 days'
                        )}
                      </li>
                      <li className="flex items-center">
                        <Lock className="h-4 w-4 mr-2 text-gray-400" />
                        {isPasswordProtected ? 'Password protected' : 'No password protection'}
                      </li>
                      <li className="flex items-center">
                        <Eye className="h-4 w-4 mr-2 text-gray-400" />
                        {accessOption === 'view' ? 'View only' : accessOption === 'download' ? 'Download allowed' : 'Edit allowed'}
                      </li>
                      {burnAfterRead && (
                        <li className="flex items-center">
                          <svg className="h-4 w-4 mr-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z" />
                          </svg>
                          Burn after read (one-time access)
                        </li>
                      )}
                      {timeRestricted && (
                        <li className="flex items-center">
                          <svg className="h-4 w-4 mr-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          Time restricted: {timeStart} - {timeEnd}
                        </li>
                      )}
                    </ul>
                  </div>
                  
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => setShareLink('')}
                      className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 sm:text-sm"
                    >
                      Change Settings
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {/* Password Protection */}
                  <div>
                    <div className="flex items-start">
                      <div className="flex items-center h-5">
                        <input
                          id="password-protection"
                          name="password-protection"
                          type="checkbox"
                          checked={isPasswordProtected}
                          onChange={(e) => setIsPasswordProtected(e.target.checked)}
                          className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                        />
                      </div>
                      <div className="ml-3 text-sm">
                        <label htmlFor="password-protection" className="font-medium text-gray-700">
                          Password Protection
                        </label>
                        <p className="text-gray-500">Require a password to access this file.</p>
                      </div>
                    </div>
                    
                    {isPasswordProtected && (
                      <div className="mt-2">
                        <label htmlFor="password" className="sr-only">Password</label>
                        <input
                          type="password"
                          name="password"
                          id="password"
                          className="input"
                          placeholder="Enter password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                  
                  {/* Expiration */}
                  <div>
                    <label htmlFor="expiry" className="block text-sm font-medium text-gray-700">
                      Link Expiration
                    </label>
                    <select
                      id="expiry"
                      name="expiry"
                      className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm rounded-md"
                      value={expiryOption}
                      onChange={(e) => setExpiryOption(e.target.value)}
                    >
                      <option value="never">Never</option>
                      <option value="1day">1 day</option>
                      <option value="7days">7 days</option>
                      <option value="30days">30 days</option>
                      <option value="custom">Custom date</option>
                    </select>
                    
                    {expiryOption === 'custom' && (
                      <div className="mt-2">
                        <label htmlFor="custom-expiry" className="sr-only">Custom expiry date</label>
                        <input
                          type="date"
                          name="custom-expiry"
                          id="custom-expiry"
                          className="input"
                          value={customExpiry ? format(customExpiry, 'yyyy-MM-dd') : ''}
                          onChange={(e) => setCustomExpiry(e.target.value ? new Date(e.target.value) : null)}
                          min={format(new Date(), 'yyyy-MM-dd')}
                        />
                      </div>
                    )}
                  </div>
                  
                  {/* Access Level */}
                  <div>
                    <label htmlFor="access" className="block text-sm font-medium text-gray-700">
                      Access Level
                    </label>
                    <select
                      id="access"
                      name="access"
                      className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm rounded-md"
                      value={accessOption}
                      onChange={(e) => setAccessOption(e.target.value)}
                    >
                      <option value="view">View only</option>
                      <option value="download">Allow download</option>
                      <option value="edit">Allow edit</option>
                    </select>
                  </div>
                  
                  {/* Advanced Options */}
                  <div className="border-t border-gray-200 pt-4">
                    <h4 className="text-sm font-medium text-gray-900">Advanced Options</h4>
                    
                    <div className="mt-2 space-y-2">
                      {/* Burn After Read */}
                      <div className="flex items-start">
                        <div className="flex items-center h-5">
                          <input
                            id="burn-after-read"
                            name="burn-after-read"
                            type="checkbox"
                            checked={burnAfterRead}
                            onChange={(e) => setBurnAfterRead(e.target.checked)}
                            className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                          />
                        </div>
                        <div className="ml-3 text-sm">
                          <label htmlFor="burn-after-read" className="font-medium text-gray-700">
                            Burn After Read
                          </label>
                          <p className="text-gray-500">File will be deleted after first access.</p>
                        </div>
                      </div>
                      
                      {/* Time Restriction */}
                      <div className="flex items-start">
                        <div className="flex items-center h-5">
                          <input
                            id="time-restriction"
                            name="time-restriction"
                            type="checkbox"
                            checked={timeRestricted}
                            onChange={(e) => setTimeRestricted(e.target.checked)}
                            className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                          />
                        </div>
                        <div className="ml-3 text-sm">
                          <label htmlFor="time-restriction" className="font-medium text-gray-700">
                            Time Restriction
                          </label>
                          <p className="text-gray-500">Only allow access during specific hours.</p>
                        </div>
                      </div>
                      
                      {timeRestricted && (
                        <div className="ml-7 mt-2 grid grid-cols-2 gap-2">
                          <div>
                            <label htmlFor="time-start" className="block text-xs font-medium text-gray-700">
                              Start Time
                            </label>
                            <input
                              type="time"
                              name="time-start"
                              id="time-start"
                              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                              value={timeStart}
                              onChange={(e) => setTimeStart(e.target.value)}
                            />
                          </div>
                          <div>
                            <label htmlFor="time-end" className="block text-xs font-medium text-gray-700">
                              End Time
                            </label>
                            <input
                              type="time"
                              name="time-end"
                              id="time-end"
                              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                              value={timeEnd}
                              onChange={(e) => setTimeEnd(e.target.value)}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {!shareLink && (
            <div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
              <button
                type="button"
                className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-primary-600 text-base font-medium text-white hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={handleGenerateLink}
                disabled={isGenerating || (isPasswordProtected && !password)}
              >
                {isGenerating ? 'Generating...' : 'Generate Link'}
              </button>
              <button
                type="button"
                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 sm:mt-0 sm:w-auto sm:text-sm"
                onClick={onClose}
                disabled={isGenerating}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShareModal;