import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client/dist/sockjs';
import { tokenStorage } from '../../utils/tokenStorage';

/**
 * Resolve the STOMP/SockJS base URL.
 *
 * - If VITE_WS_URL is set, use it verbatim.
 * - If the API base is a relative path (e.g. "/api"), talk to the same origin so the Vite
 *   dev proxy / nginx forward `/ws` to the backend.
 * - Otherwise replace the API path with `/ws` on the same host as the API.
 */
export function resolveWsUrl() {
  const explicit = import.meta.env.VITE_WS_URL;
  if (explicit) return explicit;

  const apiBase = import.meta.env.VITE_API_BASE_URL || '/api';
  if (!/^https?:\/\//i.test(apiBase)) {
    return '/ws';
  }
  try {
    const url = new URL(apiBase);
    return `${url.origin}/ws`;
  } catch {
    return '/ws';
  }
}

/**
 * Live ride tracking over STOMP (with SockJS fallback).
 *
 * Mirrors the backend WebSocketConfig contract:
 *   - endpoint:      /ws        (SockJS enabled)
 *   - auth:          `Authorization: Bearer <jwt>` STOMP CONNECT header
 *   - subscribe:     /topic/ride/{rideId}   (broadcast by the server)
 *   - publish:       /app/ride/{rideId}/location
 *
 * Usage:
 *   const socket = new TrackingSocket(rideId);
 *   socket.onMessage = (payload) => { ... };
 *   socket.activate();
 *   ...
 *   socket.deactivate();
 */
export class TrackingSocket {
  /**
   * @param {string} rideId
   * @param {{ onMessage?: (msg: object) => void, onConnect?: () => void, onError?: (e: unknown) => void, onDisconnect?: () => void }} [handlers]
   */
  constructor(rideId, handlers = {}) {
    this.rideId = rideId;
    this.onMessage = handlers.onMessage;
    this.onConnect = handlers.onConnect;
    this.onError = handlers.onError;
    this.onDisconnect = handlers.onDisconnect;
    this.client = null;
    this.connected = false;
  }

  /** Open the connection and subscribe to the ride topic. */
  activate() {
    const token = tokenStorage.getToken();
    const client = new Client({
      webSocketFactory: () => new SockJS(resolveWsUrl()),
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      reconnectDelay: 4000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      debug: () => {},
    });

    client.onConnect = () => {
      this.connected = true;
      client.subscribe(`/topic/ride/${this.rideId}`, (frame) => {
        try {
          const payload = JSON.parse(frame.body);
          this.onMessage?.(payload);
        } catch {
          // ignore non-JSON frames
        }
      });
      this.onConnect?.();
    };

    client.onStompError = (frame) => {
      this.onError?.(new Error(frame?.headers?.message || 'Tracking socket error'));
    };
    client.onWebSocketError = (event) => {
      this.onError?.(event);
    };
    client.onWebSocketClose = () => {
      this.connected = false;
      this.onDisconnect?.();
    };

    this.client = client;
    client.activate();
  }

  /** Publish a driver GPS location (driver only; server also broadcasts to the topic). */
  publishLocation(lat, lng, recordedAt) {
    if (!this.client || !this.connected) return;
    this.client.publish({
      destination: `/app/ride/${this.rideId}/location`,
      body: JSON.stringify({ lat, lng, recordedAt: recordedAt || new Date().toISOString() }),
    });
  }

  /** Close the connection and stop reconnecting. */
  deactivate() {
    if (this.client) {
      this.client.deactivate();
      this.client = null;
    }
    this.connected = false;
  }
}

export default TrackingSocket;
