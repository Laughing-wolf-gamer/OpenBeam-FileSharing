import { useEffect, useRef, useState } from 'react';
import { useSocket } from '../contexts/SocketContext';
import { DoorOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { generateRandomRoomId, generateRoomRandId } from '../config';

const FileShareRoomLive = () => {
    const { socket } = useSocket();
    const [roomId, setRoomId] = useState('');
    const [joined, setJoined] = useState(false);
    const [users, setUsers] = useState([]);
    const chunkSize = 64 * 1024;    
    const [receivedFiles, setReceivedFiles] = useState([]); // Track received files
    const [uploadingFiles, setUploadingFiles] = useState([]);
    const incomingChunksMap = useRef(new Map());
    const incomingFilesMeta = useRef(new Map());
    const navigate = useNavigate();
    useEffect(() => {
        if (socket) {
            socket.on('room-users', setUsers);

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
                navigate(`/file-share-room-live`);
                setUsers([]);
                setReceivedFiles([]);
            });

            return () => {
                socket.off('room-users');
                socket.off('file-meta');
                socket.off('file-chunk');
                socket.off('file-end');
            };
        }
    }, [socket]);

    const joinRoom = () => {
        if (!roomId.trim()) return;
        if(!socket) return;
        navigate(`/file-share-room-join/${roomId}`);
    };
    console.log(`room-users `,users);

    return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                <div className="bg-white rounded-xl shadow-xl p-6 space-y-4">
                    <h2 className="text-2xl font-semibold text-gray-800 text-center flex items-center justify-center gap-2">
                        <DoorOpen className="w-6 h-6" /> Join a Room
                    </h2>
                    <input
                        className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter Room ID"
                        value={roomId}
                        onChange={(e) => setRoomId(e.target.value)}
                    />
                    <button
                        onClick={() => setRoomId(generateRoomRandId())}
                        className='w-full bg-yellow-600 text-white py-2 rounded-lg hover:bg-yellow-700 transition"'
                    >
                        Create Room
                    </button>
                    <button
                        onClick={joinRoom}
                        className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition"
                    >
                        Join Room
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FileShareRoomLive;
