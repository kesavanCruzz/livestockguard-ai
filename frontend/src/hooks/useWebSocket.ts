import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLivestockStore } from '../store/livestockStore';

export const useWebSocket = () => {
  const { token, wsUrl } = useAuth();
  const socketRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const reconnectDelayRef = useRef(1000); // Start reconnect delay at 1s
  
  const addReading = useLivestockStore((state) => state.addReading);
  const addAlert = useLivestockStore((state) => state.addAlert);
  const setStats = useLivestockStore((state) => state.setStats);

  useEffect(() => {
    // Only connect if the user is authenticated
    if (!token) return;

    const connect = () => {
      console.log('Connecting to WebSocket...');
      // In FastAPI, standard WebSockets don't pass headers, so we can append token as query param
      // or send it as the first message. For now, since ws endpoints are open or authenticate
      // inside our routers, let's connect directly.
      const socket = new WebSocket(`${wsUrl}/ws/live`);
      socketRef.current = socket;

      socket.onopen = () => {
        console.log('WebSocket Connected');
        setConnected(true);
        reconnectDelayRef.current = 1000; // Reset reconnect delay on successful connection
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = null;
        }
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          const { type, data } = payload;

          if (type === 'reading') {
            addReading(data);
          } else if (type === 'alert') {
            addAlert(data);
            // Trigger visual or audio cue for new alerts
            playAlertSound();
          } else if (type === 'stats') {
            setStats(data);
          }
        } catch (err) {
          console.error('Error parsing WebSocket message:', err);
        }
      };

      socket.onclose = (event) => {
        console.log(`WebSocket closed: ${event.code}. Reconnecting...`);
        setConnected(false);
        scheduleReconnect();
      };

      socket.onerror = (err) => {
        console.error('WebSocket encountered an error:', err);
        socket.close();
      };
    };

    const scheduleReconnect = () => {
      if (reconnectTimeoutRef.current) return; // Reconnect already scheduled
      
      const delay = reconnectDelayRef.current;
      // Exponential backoff with a cap of 30 seconds
      reconnectDelayRef.current = Math.min(30000, delay * 2);

      console.log(`Scheduling reconnect in ${delay}ms`);
      reconnectTimeoutRef.current = window.setTimeout(() => {
        reconnectTimeoutRef.current = null;
        connect();
      }, delay);
    };

    connect();

    return () => {
      if (socketRef.current) {
        // Remove close listener so it doesn't trigger a reconnect when unmounting
        socketRef.current.onclose = null;
        socketRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [token, wsUrl, addReading, addAlert, setStats]);

  const playAlertSound = () => {
    try {
      // Create a very subtle beep sound programmatically to avoid requesting external files
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 note
      gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime); // Soft volume
      
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.15); // Short beep
    } catch (e) {
      // Browser might block audio context before user interaction
    }
  };

  return { connected };
};
