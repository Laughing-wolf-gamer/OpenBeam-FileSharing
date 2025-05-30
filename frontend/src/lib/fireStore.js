import CryptoJS from 'crypto-js';

// Mock database using localStorage
const STORAGE_KEY = 'beamdrop_files';

// Generate a unique ID
export const generateId = () => {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
};

// Save share to localStorage
export const saveShare = (share) => {
  const storage = localStorage.getItem(STORAGE_KEY);
  const shares = storage ? JSON.parse(storage) : {};
  shares[share.id] = share;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(shares));
};

// Get share by ID
export const getShare = (id) => {
  const storage = localStorage.getItem(STORAGE_KEY);
  if (!storage) return null;
  
  const shares = JSON.parse(storage);
  const share = shares[id];
  
  if (!share) return null;
  
  // Check if share has expired
  if (share.expiresAt < Date.now()) {
    // Delete the expired share
    delete shares[id];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(shares));
    return null;
  }
  
  return share;
};

// Delete share by ID
export const deleteShare = (id) => {
  const storage = localStorage.getItem(STORAGE_KEY);
  if (!storage) return;
  
  const shares = JSON.parse(storage);
  delete shares[id];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(shares));
};

// Get all shares for a user
export const getUserShares = (userId) => {
  const storage = localStorage.getItem(STORAGE_KEY);
  if (!storage) return [];
  
  const shares = JSON.parse(storage);
  const userShares = Object.values(shares);
  
  // Filter out expired shares
  const validShares = userShares.filter(share => share.expiresAt > Date.now());
  
  // If some shares were filtered out, update storage
  if (userShares.length !== validShares.length) {
    const updatedShares = validShares.reduce((acc, share) => {
      acc[share.id] = share;
      return acc;
    }, {});
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedShares));
  }
  
  return validShares;
};

// Encrypt file data
export const encryptData = (data, password) => {
  	return CryptoJS.AES.encrypt(data, password).toString();
};

// Decrypt file data
export const decryptData = (encryptedData, password) => {
	const bytes = CryptoJS.AES.decrypt(encryptedData, password);
	return bytes.toString(CryptoJS.enc.Utf8);
};

// Increment download count
export const incrementDownloadCount = (id) => {
	const share = getShare(id);
	if (share) {
		share.downloadCount += 1;
		saveShare(share);
	}
};
