import { useEffect, useRef, useState, useCallback } from 'react';

export function useWebRTC({ socket, roomId, onDataChannel }) {
	const peersRef = useRef({}); // ✅ FIX: stable reference
	const pendingICE = useRef({}); // store ICE before peer ready

	const [dataChannels, setDataChannels] = useState({});

	const iceServers = [
		{ urls: 'stun:stun.l.google.com:19302' },
		// 🔥 ADD TURN HERE IN PRODUCTION
	];

	// ✅ Create Peer Connection
	const createPeerConnection = useCallback((peerId) => {
		if (peersRef.current[peerId]) return peersRef.current[peerId];

		const pc = new RTCPeerConnection({ iceServers });

		// ICE
		pc.onicecandidate = (event) => {
			if (event.candidate) {
				socket.emit('signal-ice', {
					to: peerId,
					candidate: event.candidate,
					roomId
				});
			}
		};

		// Connection state
		pc.onconnectionstatechange = () => {
			const state = pc.connectionState;

			if (state === 'disconnected' || state === 'failed') {
				console.log(`❌ Peer ${peerId} disconnected`);
				cleanupPeer(peerId);
			}

			if (state === 'connected') {
				console.log(`✅ Peer ${peerId} connected`);
			}
		};

		// Receive DataChannel
		pc.ondatachannel = (event) => {
			setupDataChannel(peerId, event.channel);
		};

		peersRef.current[peerId] = pc;

		// Apply pending ICE if exists
		if (pendingICE.current[peerId]) {
			pendingICE.current[peerId].forEach(candidate => {
				pc.addIceCandidate(new RTCIceCandidate(candidate));
			});
			delete pendingICE.current[peerId];
		}

		return pc;
	}, [socket, roomId]);
	
	// ✅ Setup DataChannel properly
	const setupDataChannel = (peerId, channel) => {
		channel.binaryType = "arraybuffer"; // 🔥 IMPORTANT

		channel.onopen = () => {
			console.log(`📡 Channel open with ${peerId}`);
		};

		channel.onmessage = (event) => {
			if (onDataChannel) {
				onDataChannel(peerId, event.data);
			}
		};

		channel.onerror = (err) => {
			console.error(`❌ Channel error ${peerId}`, err);
		};

		channel.onclose = () => {
			console.log(`🔌 Channel closed ${peerId}`);
		};

		setDataChannels(prev => ({
			...prev,
			[peerId]: channel
		}));
	};
	

	// ✅ Connect to peer (Offerer)
	const connectToPeer = useCallback(async (peerId) => {
		const pc = createPeerConnection(peerId);

		const channel = pc.createDataChannel('file');
		setupDataChannel(peerId, channel);

		const offer = await pc.createOffer();
		await pc.setLocalDescription(offer);

		socket.emit('signal-offer', {
			to: peerId,
			offer,
			roomId
		});
	}, [createPeerConnection, socket, roomId]);

	// ✅ Handle signaling
	useEffect(() => {
		if (!socket) return;

		// OFFER
		socket.on('signal-offer', async ({ from, offer }) => {
			const pc = createPeerConnection(from);

			await pc.setRemoteDescription(new RTCSessionDescription(offer));

			const answer = await pc.createAnswer();
			await pc.setLocalDescription(answer);

			socket.emit('signal-answer', {
				to: from,
				answer,
				roomId
			});
		});

		// ANSWER
		socket.on('signal-answer', async ({ from, answer }) => {
			const pc = peersRef.current[from];
			if (!pc) return;

			await pc.setRemoteDescription(new RTCSessionDescription(answer));
		});

		// ICE
		socket.on('signal-ice', async ({ from, candidate }) => {
			const pc = peersRef.current[from];

			if (pc) {
				await pc.addIceCandidate(new RTCIceCandidate(candidate));
			} else {
				// store for later
				if (!pendingICE.current[from]) {
					pendingICE.current[from] = [];
				}
				pendingICE.current[from].push(candidate);
			}
		});

		return () => {
			socket.off('signal-offer');
			socket.off('signal-answer');
			socket.off('signal-ice');
		};
	}, [socket, roomId, createPeerConnection]);

	// ✅ Cleanup
	const cleanupPeer = (peerId) => {
		const pc = peersRef.current[peerId];
		if (pc) {
			pc.close();
			delete peersRef.current[peerId];
		}

		setDataChannels(prev => {
			const updated = { ...prev };
			delete updated[peerId];
			return updated;
		});
	};

	// ✅ Send data
	const sendToPeer = (peerId, data) => {
		const channel = dataChannels[peerId];
		if (channel?.readyState === 'open') {
			channel.send(data);
		}
	};

	// ✅ Cleanup on unmount
	useEffect(() => {
		return () => {
			Object.keys(peersRef.current).forEach(cleanupPeer);
		};
	}, []);

	return {
		peers: peersRef.current,
		dataChannels,
		connectToPeer,
		sendToPeer,
	};
}