import { useRef, useState, useCallback } from 'react';
import streamSaver from 'streamsaver';

/**
 * useFileTransfer hook
 * Handles chunked file sending/receiving over RTCDataChannel with backpressure, streaming, and E2E encryption.
 *
 * @param {object} params
 * @param {RTCDataChannel} dataChannel - The RTCDataChannel instance
 * @param {object} [encryption] - { key, encryptFn, decryptFn }
 * @returns {object} - { sendFile, receiveFile, progress, pause, resume, ... }
 */
export function useFileTransfer({ dataChannel, encryption }) {
  const [progress, setProgress] = useState({});
  const paused = useRef(false);
  const offset = useRef(0);
  const fileWriter = useRef(null);
  const fileMeta = useRef(null);
  const CHUNK_SIZE = 256 * 1024; // 256KB

  // Sender: send file in chunks with backpressure
  const sendFile = useCallback(async (file, onProgress) => {
    if (!dataChannel) return;
    offset.current = 0;
    paused.current = false;
    // Send metadata first
    const meta = { fileName: file.name, fileSize: file.size, fileType: file.type };
    dataChannel.send(JSON.stringify({ type: 'meta', ...meta }));
    let sent = 0;
    while (offset.current < file.size) {
      if (paused.current) break;
      // Backpressure: wait if bufferedAmount is high
      while (dataChannel.bufferedAmount > 2 * CHUNK_SIZE) {
        await new Promise(res => setTimeout(res, 10));
      }
      const end = Math.min(offset.current + CHUNK_SIZE, file.size);
      let chunk = await file.slice(offset.current, end).arrayBuffer();
      if (encryption && encryption.encryptFn) {
        chunk = await encryption.encryptFn(chunk, encryption.key);
      }
      dataChannel.send(chunk);
      sent += chunk.byteLength;
      offset.current = end;
      const percent = Math.floor((sent / file.size) * 100);
      setProgress(p => ({ ...p, upload: percent }));
      if (onProgress) onProgress(percent);
    }
    if (!paused.current) {
      dataChannel.send(JSON.stringify({ type: 'done' }));
    }
  }, [dataChannel, encryption]);

  // Receiver: handle incoming data
  const receiveFile = useCallback((onComplete) => {
    if (!dataChannel) return;
    let writer;
    let received = 0;
    dataChannel.onmessage = async (event) => {
      if (typeof event.data === 'string') {
        const msg = JSON.parse(event.data);
        if (msg.type === 'meta') {
          fileMeta.current = msg;
          const fileStream = streamSaver.createWriteStream(msg.fileName, { size: msg.fileSize });
          writer = fileStream.getWriter();
          fileWriter.current = writer;
          received = 0;
        } else if (msg.type === 'done') {
          if (writer) await writer.close();
          if (onComplete) onComplete();
        }
      } else {
        let chunk = event.data;
        if (encryption && encryption.decryptFn) {
          chunk = await encryption.decryptFn(chunk, encryption.key);
        }
        if (writer) {
          await writer.write(new Uint8Array(chunk));
          received += chunk.byteLength;
          const percent = Math.floor((received / fileMeta.current.fileSize) * 100);
          setProgress(p => ({ ...p, download: percent }));
        }
      }
    };
  }, [dataChannel, encryption]);

  const pause = () => { paused.current = true; };
  const resume = () => { paused.current = false; };

  return {
    sendFile,
    receiveFile,
    progress,
    pause,
    resume,
  };
}
