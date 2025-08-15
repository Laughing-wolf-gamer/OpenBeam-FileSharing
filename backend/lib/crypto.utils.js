import crypto from 'crypto';

const DEFAULT_ALGO = 'aes-256-gcm';

export function generateFileKey(){
  return crypto.randomBytes(32); // 256-bit key
}

export function generateIv(){
  return crypto.randomBytes(12); // 96-bit IV for GCM
}

export function hashBuffer(buf){
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export async function hashFileStream(stream){
  return new Promise((resolve, reject)=>{
    const h = crypto.createHash('sha256');
    stream.on('data', d=> h.update(d));
    stream.on('error', reject);
    stream.on('end', ()=> resolve(h.digest('hex')));
  });
}

export function encryptBuffer(buffer, key, iv){
  const cipher = crypto.createCipheriv(DEFAULT_ALGO, key, iv);
  const enc = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return { enc, authTag: authTag.toString('hex') };
}

export function decryptBuffer(encBuffer, key, iv, authTagHex){
  const decipher = crypto.createDecipheriv(DEFAULT_ALGO, key, iv);
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  const dec = Buffer.concat([decipher.update(encBuffer), decipher.final()]);
  return dec;
}
