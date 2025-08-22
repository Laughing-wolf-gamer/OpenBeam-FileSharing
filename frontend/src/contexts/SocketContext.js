// context/SocketContext.jsx
import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { inProduction } from '../config';
import logger from '../utils/logger.utils';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
	const [socket, setSocket] = useState(null);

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
		});
		newSocket.on('error', (err) => {
			logger.error('Socket error:', err);
		});
		newSocket.on('disconnect', (reason) => {
			logger.error('Socket disconnected:', reason);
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
