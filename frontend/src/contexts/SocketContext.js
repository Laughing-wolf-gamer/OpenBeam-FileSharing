import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { inProduction } from '../config';
import logger from '../utils/logger.utils';
import { useToast } from '../hooks/use-toast';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
	const [socket, setSocket] = useState(null);
	const {toast} = useToast();
	useEffect(() => {
		const newSocket = io(process.env.REACT_APP_BASE_API, {
			maxHttpBufferSize: 16 * 1024 * 1024, // 16 MB
			pingTimeout: 30000,
  			pingInterval: 25000,
			transports: ['websocket'],
			withCredentials: true,
			secure: inProduction ? true : false,
		});

		newSocket.on('connect_error', (err) => {
			logger.error('Socket connect_error:', err);
			toast({
				title: "Error",
				description: "Failed to connect to the socket server. Please try again later.",
				variant: "destructive",
			})
			setSocket(null);
		});
		newSocket.on('error', (err) => {
			logger.error('Socket error:', err);
			toast({
				title: "Error",
				description: "An undefined socket error occurred. Please try again later.",
				variant: "destructive",
			})
			setSocket(null);
		});
		newSocket.on('disconnect', (reason) => {
			logger.error('Socket disconnected:', reason);
			setSocket(null);
		});

		setSocket(newSocket);

		return () => {
			newSocket.disconnect();
			
		};
	}, []);

	return (
		<SocketContext.Provider value={{ socket }}>
			{children}
		</SocketContext.Provider>
	);
};

export const useSocket = () => {
	const context = useContext(SocketContext);
	if (!context) {
		throw new Error("useSocket must be used within a SocketProvider");
	}
	return context;
};
