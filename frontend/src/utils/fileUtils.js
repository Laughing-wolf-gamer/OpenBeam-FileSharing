import CryptoJS from 'crypto-js';

export const formatBytes = (bytes, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

export const readFileAsDataURL = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const getFileTypeIcon = (type) => {
  const fileType = type.split('/')[0];
  
  switch (fileType) {
    case 'image':
      return 'image';
    case 'video':
      return 'video';
    case 'audio':
      return 'music';
    case 'application':
      if (type.includes('pdf')) return 'file-text';
      if (type.includes('zip') || type.includes('compressed')) return 'archive';
      if (type.includes('spreadsheet') || type.includes('excel')) return 'table';
      if (type.includes('presentation') || type.includes('powerpoint')) return 'presentation';
      if (type.includes('document') || type.includes('word')) return 'file-text';
      return 'file';
    case 'text':
      return 'file-text';
    default:
      return 'file';
  }
};

export const generateRandomPassword = (length = 10) => {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+';
  let password = '';
  
  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * charset.length);
    password += charset[randomIndex];
  }
  
  return password;
};

export const encryptFile = (fileData, password) => {
  return CryptoJS.AES.encrypt(fileData, password).toString();
};

export const decryptFile = (encryptedData, password) => {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedData, password);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error('Decryption error:', error);
    throw new Error('Invalid password or corrupted data');
  }
};
