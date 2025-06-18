import React, { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useSocket } from '../contexts/SocketContext';
import { formatBytes } from '../utils/fileUtils';
import { Upload, Users } from 'lucide-react';
import { generateRandomRoomId } from '../config';

const FileReceivingRoomLive = () => {
    const { socket } = useSocket();
    const{id} = useParams();
    const [roomId, setRoomId] = useState('');
    const [users, setUsers] = useState([]);
    const chunkSize = 64 * 1024;    
    const [receivedFiles, setReceivedFiles] = useState([]); // Track received files
    const [uploadingFiles, setUploadingFiles] = useState([]);
    const incomingChunksMap = useRef(new Map());
    const incomingFilesMeta = useRef(new Map());
    const navigate = useNavigate();
    useEffect(() => {
        if (socket && roomId) {
            socket.on('room-users', (data)=>{
                console.log('Users in room:', data);
                setUsers(data)
            });
            socket.on('file-meta', ({ fileId, ...meta }) => {
                if (!fileId || !meta?.name) return;
                incomingFilesMeta.current.set(fileId, meta);
                incomingChunksMap.current.set(fileId, []);
            });

            socket.on('file-chunk', ({ fileId, chunk }) => {
                const chunks = incomingChunksMap.current.get(fileId);
                if (chunks) {
                    chunks.push(new Uint8Array(chunk));
                }
            });

            socket.on('file-end', ({ fileId }) => {
                const meta = incomingFilesMeta.current.get(fileId);
                const chunks = incomingChunksMap.current.get(fileId);

                if (!meta || !chunks) return;

                const totalBytes = chunks.reduce((sum, c) => sum + c.byteLength, 0);
                console.log(`Received file: ${meta.name} (${totalBytes} bytes)`);
                if (totalBytes !== meta.size) {
                    console.warn(`Mismatch: Expected ${meta.size}, received ${totalBytes}`);
                }

                const blob = new Blob(chunks); // assuming chunks are Uint8Array
                const url = URL.createObjectURL(blob);

                setReceivedFiles(prev => [
                    ...prev,
                    {
                        name: meta.name,
                        type: meta.type,
                        size: blob.size, // use blob.size, but compare to meta.size
                        url,
                    }
                ]);

                incomingFilesMeta.current.delete(fileId);
                incomingChunksMap.current.delete(fileId);
            });

            socket.on('leave-room', ({ roomId }) => {
                setUsers([]);
                setReceivedFiles([]);
                navigate(`/file-share-room-live`);
            });

            return () => {
                socket.off('room-users');
                socket.off('file-meta');
                socket.off('file-chunk');
                socket.off('file-end');
            };
        }
    }, [socket,roomId,id]);
    useEffect(()=>{
        if(id && socket){
            setRoomId(id);
            
        }
    },[id,socket])
    useEffect(()=>{
        if(roomId){
            joinRoom();
        }
    },[roomId])
    const joinRoom = () => {
        if (!roomId.trim()) return;
        if(!socket) return; 
        socket.emit('join-room', { roomId });
    };
    const leaveRoom = () => {
        if(!socket) return;
        socket.emit('leave-room', { roomId });
    }
    const handleFileUpload = (e) => {
        const files = e.target.files;
        if (!files || !files.length) return;

        Array.from(files).forEach((file) => {
            
            const fileId = `${file.name}-${Date.now()}-${generateRandomRoomId()}`;

            // Track upload progress
            setUploadingFiles(prev => [
                ...prev,
                { name: file.name, size: file.size, progress: 0 }
            ]);

            socket.emit('file-meta', {
                roomId,
                fileId,
                name: file.name,
                size: file.size,
                type: file.type,
            });

            const reader = new FileReader();
            let offset = 0;

            const readNextChunk = () => {
                const slice = file.slice(offset, offset + chunkSize);
                reader.readAsArrayBuffer(slice);
            };

            reader.onload = () => {
                const chunk = reader.result;

                // ✅ Attach fileId to every chunk
                socket.emit('file-chunk', { roomId, fileId, chunk });

                offset += chunkSize;

                // Update progress
                const percent = Math.min((offset / file.size) * 100, 100);
                setUploadingFiles(prev =>
                    prev.map(f => f.name === file.name ? { ...f, progress: percent } : f)
                );

                if (offset < file.size) {
                    readNextChunk();
                } else {
                    // ✅ Attach fileId to file-end
                    socket.emit('file-end', { roomId, fileId });

                    setUploadingFiles(prev => prev.filter(f => f.name !== file.name));
                }
            };

            readNextChunk();
        });
    };
    console.log("recivedFiles: ",receivedFiles,uploadingFiles);
    return (
        <div className="bg-white rounded-xl shadow-xl p-6 space-y-6">
            <h2 className="text-xl font-bold text-center">Room: {roomId}</h2>

            <div className="flex items-center justify-center gap-2 text-gray-600">
                <Users className="w-5 h-5" />
                <span>{users.length} participant(s)</span>
            </div>

            <div className="flex flex-col items-center gap-3">
                <label
                    htmlFor="file-upload"
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg cursor-pointer hover:bg-green-700 transition"
                >
                    <Upload className="w-5 h-5" />
                    Upload File
                </label>
                <input
                    id="file-upload"
                    type="file"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                />
            </div>

            <button
                onClick={leaveRoom}
                className="w-full text-sm text-red-500 mt-2 hover:underline"
            >
                Leave Room
            </button>
            {uploadingFiles.length > 0 && (
                <div className="mt-6">
                    <h3 className="text-lg font-semibold mb-2">Uploading Files:</h3>
                    <ul className="space-y-2">
                        {uploadingFiles.map((file, index) => (
                            <li key={index} className="bg-white p-3 rounded-lg shadow">
                                <div className="flex justify-between mb-1">
                                    <span className="font-medium text-sm">{file.name}</span>
                                    <span className="text-sm text-gray-600">{file.progress.toFixed(0)}%</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                    <div
                                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                                        style={{ width: `${file.progress}%` }}
                                    ></div>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {receivedFiles && receivedFiles.length > 0 && (
                <div className="mt-6">
                    <h3 className="text-lg font-semibold mb-2">Received Files:</h3>
                    <ul className="space-y-2">
                        {receivedFiles.map((file, index) => (
                            <li key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                                <div className="text-sm">
                                    <p className="font-medium">{file?.name}</p>
                                    <p className="text-gray-500 text-xs">{formatBytes(file?.size)}</p>
                                </div>
                                <a
                                    href={file?.url}
                                    download={file?.name}
                                    className="bg-indigo-600 text-white px-3 py-1 rounded hover:bg-indigo-700 text-sm"
                                >
                                    Download
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    )
}

export default FileReceivingRoomLive