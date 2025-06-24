// context/SocketContext.jsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { BASE_URL, SOCKET_URL } from '../config';
import { useToast } from './ToastContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
    const{toast} = useToast();
    const [socket, setSocket] = useState(null);

    useEffect(() => {
        const newSocket = io(SOCKET_URL, {
            // transports: ['websocket'],
            // withCredentials: true,
            reconnection: true
        });

        // Log successful connection
        newSocket.on('connect', () => {
            console.log('✅ Connected to socket server');
            toast('success',"Connected","Successfully connected to the socket server.");
        });

        // Log disconnection
        newSocket.on('disconnect', (reason) => {
            console.log('❌ Disconnected from socket server:', reason);
            toast('error',"Disconnected","Disconnected from the socket server.");
        });

        setSocket(newSocket);

        return () => {
            newSocket.disconnect();
            console.log('🛑 Socket manually disconnected on unmount');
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
