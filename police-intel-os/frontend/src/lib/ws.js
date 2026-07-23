const WS_URL = import.meta.env.VITE_WS_URL || 'ws://127.0.0.1:8000/ws';

export class RealtimeStreamClient {
  constructor(url = WS_URL) {
    this.url = url;
    this.socket = null;
    this.listeners = new Set();
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectInterval = 3000;
  }

  connect() {
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    try {
      this.socket = new WebSocket(this.url);

      this.socket.onopen = () => {
        console.log('[WS] Connected to Police Intel Stream:', this.url);
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.notifyListeners({ event: 'status_change', isConnected: true });
      };

      this.socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.notifyListeners(data);
        } catch (err) {
          console.warn('[WS] Non-JSON payload received:', event.data);
          this.notifyListeners({ event: 'raw', data: event.data });
        }
      };

      this.socket.onclose = () => {
        this.isConnected = false;
        this.notifyListeners({ event: 'status_change', isConnected: false });
        this.attemptReconnect();
      };

      this.socket.onerror = (error) => {
        console.error('[WS] Connection Error:', error);
      };
    } catch (err) {
      console.error('[WS] Failed to initialize WebSocket:', err);
      this.attemptReconnect();
    }
  }

  attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`[WS] Reconnecting in ${this.reconnectInterval / 1000}s (Attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
      setTimeout(() => this.connect(), this.reconnectInterval);
    }
  }

  send(data) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(typeof data === 'string' ? data : JSON.stringify(data));
    } else {
      console.warn('[WS] Cannot send payload, socket is not OPEN');
    }
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notifyListeners(data) {
    this.listeners.forEach((callback) => {
      try {
        callback(data);
      } catch (err) {
        console.error('[WS] Listener execution error:', err);
      }
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }
}

export const wsClient = new RealtimeStreamClient();
export default wsClient;
