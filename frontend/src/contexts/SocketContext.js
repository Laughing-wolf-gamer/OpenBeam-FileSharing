// context/SocketContext.jsx
import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { inProduction, SOCKET_APP_BASE_API } from '../config';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
	const [socket, setSocket] = useState(null);

	useEffect(() => {
		const newSocket = io(SOCKET_APP_BASE_API, {
			maxHttpBufferSize: 16 * 1024 * 1024, // 16 MB
			pingTimeout: 30000,
  			pingInterval: 25000,
			transports: ['websocket'],
			withCredentials: true,
			secure: inProduction ? true : false,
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
