import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
    Users, 
    Plus, 
    Share2, 
    Lock, 
    Globe, 
    Copy, 
    Check,
    Settings,
    Clock,
    FileUp,
    Download
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useToast } from '../contexts/ToastingContext';
import logger from '../utils/logger.utils';


export const LiveSharePage = () => {
	const { user } = useAuth();
	const{toast} = useToast();
    const{socket} = useSocket();
	const navigate = useNavigate();
	const [activeTab, setActiveTab] = useState('create');
	const [roomName, setRoomName] = useState('');
	const [roomPassword, setRoomPassword] = useState('');
	const [maxUsers, setMaxUsers] = useState(10);
	const [isPasswordProtected, setIsPasswordProtected] = useState(false);
	const [joinCode, setJoinCode] = useState('');
	const [activeRooms, setActiveRooms] = useState([]);
	const [copied, setCopied] = useState(null);


    const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);

    const [selectedRoom, setSelectedRoom] = useState(null);
    const [inputPassword, setInputPassword] = useState('');
    const [passwordError, setPasswordError] = useState('');
    useEffect(() => {
        if (socket && socket.connected) {
            socket.on('room-list',(data)=>{
                logger.log('Room list:', data);
                setActiveRooms(data);
            })
            socket.on('room-meta',(data)=>{
                logger.log('Room meta:', data);
            })
			socket.on('password-verified', ({room,verified}) => {
				logger.log("Password verified for room:",room,verified);
				if(verified){
					navigate(`/live-room/${room.roomId}`, {
						state: { room:{...room,userId: user._id}, password: inputPassword }
					});
				}else{
					setPasswordError('Incorrect password. Please try again.');
					toast('error','Incorrect password. Please try again.');
				}
			});
            return ()=>{
                socket.off('room-list');
                socket.off('room-meta');
				socket.off('password-verified')
            }
        }else{
			navigate('/');
		}
    }, [socket]);
	useEffect(()=>{
		if(!user) navigate('/login');
	},[user])
    useEffect(()=>{
        if(socket) socket.emit('room-list');
    },[socket])
	const generateRoomCode = () => {
		return Math.random().toString(36).substring(2, 8).toUpperCase();
	};

	const handleCreateRoom = () => {
		if(!socket) return;
        if(!user) return;
		const newRoom = {
			name: roomName,
			roomId: generateRoomCode(),
			isPasswordProtected,
            password:isPasswordProtected  ?roomPassword : null,
			maxUsers: parseInt(maxUsers),
			currentUsers: 1,
			createdAt: new Date().toISOString(),
			expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
			isActive: true,
			createdBy: user.name || 'anonymous',
			userId: user._id
		};
		navigate(`/live-room/${newRoom.roomId}`,{
            state: { room: newRoom}
        });
	};

	const handleJoinRoom = () => {

		try {
			if (!joinCode.trim()) return;
			if(!socket) return;
			if(!user) return;
			if(activeRooms.length === 0) return;
			const room = activeRooms.find(r => r.roomId === joinCode.toUpperCase());
			if(!room){
				toast('warning','Room not found');
				return;
			}
			if(room.isPasswordProtected && !roomPassword.trim()){
				toast('warning','Please enter the room password');
				return;
			}
			setSelectedRoom({...room,userId:user._id});
			if(socket) socket.emit('verify-password', { roomId: room.roomId, password: roomPassword });
		} catch (error) {
			logger.error("❌ Error in handleJoinRoom:", error);
			toast('error',error.message);
		}
	};
    

	const copyRoomLink = (room) => {
		const link = `${window.location.origin}/live-room/${room.roomId}`;
		navigator.clipboard.writeText(link);
		setCopied(room.roomId);
		setTimeout(() => setCopied(null), 2000);
	};
    const handleJoinCreatedRoom = (room) => {
        logger.log("Joining created room: ", room);
        if (room.isPasswordProtected) {
            setSelectedRoom(room);
            setShowPasswordPrompt(true);
        } else {
            navigate(`/live-room/${room.roomId}`, { state: { room } });
        }
    };
    const handleConfirmPassword = () => {
		if(socket) socket.emit('verify-password', { roomId: selectedRoom.roomId, password: inputPassword });
    };

	const formatTimeRemaining = (expiresAt) => {
		const now = new Date();
		const expiry = new Date(expiresAt);
		const diff = expiry.getTime() - now.getTime();

		if (diff <= 0) return 'Expired';

		const hours = Math.floor(diff / (1000 * 60 * 60));
		const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
		const seconds = Math.floor((diff % (1000 * 60)) / 1000);

		if (hours > 0) {
			return `${hours}h ${minutes}m ${seconds}s remaining`;
		} else if (minutes > 0) {
			return `${minutes}m ${seconds}s remaining`;
		}
		return `${seconds}s remaining`;
	};

	if (!user) {
		return (
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					className="max-w-md mx-auto"
				>
					<Users className="h-16 w-16 text-primary-500 mx-auto mb-6" />
					<h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
						Live File Sharing
					</h1>
					<p className="text-lg text-gray-600 dark:text-gray-300 mb-8">
						Create rooms and share files in real-time with your team. Login required to access this feature.
					</p>
					<div className="space-y-4">
						<Button
							fullWidth
							onClick={() => navigate('/login')}
						>
							Login to Continue
						</Button>
						<Button
							variant="outline"
							fullWidth
							onClick={() => navigate('/signup')}
						>
							Create Account
						</Button>
					</div>
				</motion.div>
			</div>
		);
	}

	


	return (
        <div className="bg-gray-50 dark:bg-gray-900">
            <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-12">
                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-3xl font-bold text-gray-900 dark:text-white sm:text-4xl"
                    >
                        Live File Sharing
                    </motion.h1>
                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="mt-4 text-xl text-gray-600 dark:text-gray-300"
                    >
                        Create rooms and share files in real-time with your team
                    </motion.p>
                </div>

                <div className="max-w-4xl mx-auto">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Create/Join Room */}
                        <div className="lg:col-span-2">
                            <Card>
                                <CardHeader>
                                    <div className="flex space-x-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
                                        <button
                                            onClick={() => setActiveTab('create')}
                                            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                                            activeTab === 'create'
                                                ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                                                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                                            }`}
                                        >
                                            <Plus className="h-4 w-4 inline-block mr-2" />
                                            Create Room
                                        </button>
                                        <button
                                            onClick={() => setActiveTab('join')}
                                            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                                            activeTab === 'join'
                                                ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                                                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                                            }`}
                                        >
                                            <Users className="h-4 w-4 inline-block mr-2" />
                                            Join Room
                                        </button>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    {activeTab === 'create' ? (
                                        <motion.div
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            className="space-y-4"
                                        >
                                            <Input
                                                label="Room Name"
                                                value={roomName}
                                                onChange={(e) => setRoomName(e.target.value)}
                                                placeholder="Enter room name"
                                                fullWidth
                                            />
                                            
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                        Maximum Users
                                                    </label>
                                                    <select
                                                        value={maxUsers}
                                                        onChange={(e) => setMaxUsers(e.target.value)}
                                                        className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
                                                    >
                                                        <option value="2">2 users</option>
                                                        <option value="5">5 users</option>
                                                        <option value="10">10 users</option>
                                                        <option value="20">20 users</option>
                                                        <option value="50">50 users</option>
                                                    </select>
                                                </div>
                                                
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                        Room Duration
                                                    </label>
                                                    <select className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-gray-800 dark:text-white">
                                                        <option value="1">1 hour</option>
                                                        <option value="6">6 hours</option>
                                                        <option value="24">24 hours</option>
                                                        <option value="168">7 days</option>
                                                    </select>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                                    Password Protection
                                                </span>
                                                <button
                                                    onClick={() => setIsPasswordProtected(!isPasswordProtected)}
                                                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
                                                        isPasswordProtected ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'
                                                    }`}
                                                >
                                                    <span
                                                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                                            isPasswordProtected ? 'translate-x-5' : 'translate-x-0'
                                                        }`}
                                                    />
                                                </button>
                                            </div>

                                            {isPasswordProtected && (
                                                <Input
                                                    label="Room Password"
                                                    type="password"
                                                    value={roomPassword}
                                                    onChange={(e) => setRoomPassword(e.target.value)}
                                                    placeholder="Enter room password"
                                                    leftIcon={<Lock className="h-4 w-4" />}
                                                    fullWidth
                                                />
                                            )}

                                            <Button
                                                fullWidth
                                                onClick={handleCreateRoom}
                                                disabled={!roomName.trim()}
                                                leftIcon={<Plus className="h-5 w-5" />}
                                            >
                                                Create Room
                                            </Button>
                                        </motion.div>
                                    ) : (
                                        <motion.div
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            className="space-y-4"
                                        >
                                            <Input
                                                label="Room Code"
                                                value={joinCode}
                                                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                                                placeholder="Enter 6-digit room code"
                                                maxLength={6}
                                                fullWidth
                                            />

                                            <Input
                                                label="Password (if required)"
                                                type="password"
                                                value={roomPassword}
                                                onChange={(e) => setRoomPassword(e.target.value)}
                                                placeholder="Enter room password"
                                                leftIcon={<Lock className="h-4 w-4" />}
                                                fullWidth
                                            />

                                            <Button
                                                fullWidth
                                                onClick={handleJoinRoom}
                                                disabled={!joinCode.trim()}
                                                leftIcon={<Users className="h-5 w-5" />}
                                            >
                                                Join Room
                                            </Button>
                                        </motion.div>
                                    )}
                                </CardContent>
                            </Card>
                        </div>

                        {/* Quick Stats */}
                        <div className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">Quick Stats</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-gray-600 dark:text-gray-400">Active Rooms</span>
                                            <span className="text-lg font-semibold text-gray-900 dark:text-white">
                                                {activeRooms.filter(r => r.isActive).length}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-gray-600 dark:text-gray-400">Total Users</span>
                                            <span className="text-lg font-semibold text-gray-900 dark:text-white">
                                                {activeRooms.reduce((sum, room) => sum + room.usersCount, 0)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-gray-600 dark:text-gray-400">Files Shared Today</span>
                                            <span className="text-lg font-semibold text-gray-900 dark:text-white">24</span>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">Features</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3">
                                        <div className="flex items-center text-sm">
                                            <FileUp className="h-4 w-4 text-primary-500 mr-2" />
                                            <span className="text-gray-700 dark:text-gray-300">Real-time file sharing</span>
                                        </div>
                                        <div className="flex items-center text-sm">
                                            <Download className="h-4 w-4 text-primary-500 mr-2" />
                                            <span className="text-gray-700 dark:text-gray-300">Instant downloads</span>
                                        </div>
                                        <div className="flex items-center text-sm">
                                            <Users className="h-4 w-4 text-primary-500 mr-2" />
                                            <span className="text-gray-700 dark:text-gray-300">Multi-user collaboration</span>
                                        </div>
                                        <div className="flex items-center text-sm">
                                            <Lock className="h-4 w-4 text-primary-500 mr-2" />
                                            <span className="text-gray-700 dark:text-gray-300">Password protection</span>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>

                    {/* My Rooms */}
                    {activeRooms.length > 0 && (
                        <div className="mt-12">
                            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">My Rooms</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {activeRooms.map((room, index) => (
                                    <motion.div
                                    key={room.roomId}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    >
                                        <Card className="hover:shadow-lg transition-shadow">
                                            <CardHeader>
                                            <div className="flex items-start justify-between">
                                                <div>
                                                    <CardTitle className="text-lg">{room.name}</CardTitle>
                                                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                                        Code: {room.roomId}
                                                    </p>
                                                </div>
                                                <div className="flex items-center space-x-1">
                                                    {room.isPasswordProtected && (
                                                        <Lock className="h-4 w-4 text-gray-400" />
                                                    )}
                                                    <Globe className="h-4 w-4 text-primary-500" />
                                                </div>
                                            </div>
                                            </CardHeader>
                                            <CardContent>
                                                <div className="space-y-3">
                                                    <div className="flex items-center justify-between text-sm">
                                                        <span className="text-gray-600 dark:text-gray-400">Participants</span>
                                                        <span className="font-medium">
                                                            {room.usersCount}/{room.maxUsers}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center justify-between text-sm">
                                                        <span className="text-gray-600 dark:text-gray-400">Status</span>
                                                        <span className={`font-medium ${room.isActive ? 'text-success-600' : 'text-error-600'}`}>
                                                            {room.isActive ? 'Active' : 'Inactive'}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                                                        <Clock className="h-4 w-4 mr-1" />
                                                        {formatTimeRemaining(room.expiresAt)}
                                                    </div>
                                                    <div className="flex space-x-2 pt-2">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            fullWidth
                                                            onClick={() => handleJoinCreatedRoom(room)}
                                                        >
                                                            Enter
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => copyRoomLink(room)}
                                                        >
                                                            {copied === room.id ? (
                                                                <Check className="h-4 w-4" />
                                                            ) : (
                                                                <Copy className="h-4 w-4" />
                                                            )}
                                                        </Button>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Recent Rooms */}
                    {/* {activeRooms.length > 0 && (
                        <div className="mt-12">
                            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Active Rooms</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {activeRooms.map((room, index) => (
                                    <motion.div
                                        key={room.roomId}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.1 }}
                                    >
                                        <Card className="hover:shadow-lg transition-shadow">
                                            <CardHeader>
                                                <div className="flex items-start justify-between">
                                                    <div>
                                                        <CardTitle className="text-lg">{room.name}</CardTitle>
                                                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                                            Code: {room.roomId}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center space-x-1">
                                                        {room.isPasswordProtected && (
                                                            <Lock className="h-4 w-4 text-gray-400" />
                                                        )}
                                                        <Users className="h-4 w-4 text-primary-500" />
                                                    </div>
                                                </div>
                                            </CardHeader>
                                            <CardContent>
                                                <div className="space-y-3">
                                                    <div className="flex items-center justify-between text-sm">
                                                        <span className="text-gray-600 dark:text-gray-400">Users</span>
                                                        <span className="font-medium">
                                                            {room.usersCount}/{room.maxUsers}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                                                        <Clock className="h-4 w-4 mr-1" />
                                                        {formatTimeRemaining(room.expiresAt)}
                                                    </div>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        fullWidth
                                                        onClick={() => handleJoinCreatedRoom(room)}
                                                    >
                                                        Join Room
                                                    </Button>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    )} */}
                    {showPasswordPrompt && selectedRoom && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-sm shadow-lg">
                                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                                    Enter Password for "{selectedRoom.name}"
                                </h2>
                                <Input
                                    label="Room Password"
                                    type="password"
                                    value={inputPassword}
                                    onChange={(e) => {
                                        setInputPassword(e.target.value);
                                        setPasswordError('');
                                    }}
                                    placeholder="Enter password"
                                    fullWidth
                                />
                                {passwordError && (
                                    <p className="text-red-500 text-sm mt-2">{passwordError}</p>
                                )}
                                <div className="flex justify-end space-x-2 mt-4">
                                    <Button variant="ghost" onClick={() => setShowPasswordPrompt(false)}>
                                        Cancel
                                    </Button>
                                    <Button onClick={handleConfirmPassword}>
                                        Join Room
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </div>
	);
};