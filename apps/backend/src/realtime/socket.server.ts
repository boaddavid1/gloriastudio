import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AccountStatus, UserRole } from '@elearning/shared';
import { isAllowedFrontendOrigin } from '../services/google-oauth.service';
import { isTokenOrUserRevoked } from '../middlewares/auth.middleware';

interface AuthenticatedSocket extends WebSocket {
  userId: number;
  email: string;
  role: UserRole;
  isAlive: boolean;
}

interface SocketMessage {
  type: string;
  data: any;
  timestamp: string;
}

export class RealtimeServer {
  private static instance: RealtimeServer | null = null;
  private wss: WebSocketServer | null = null;
  private userSockets: Map<number, Set<AuthenticatedSocket>> = new Map();
  private pingInterval: NodeJS.Timeout | null = null;

  public static getInstance(): RealtimeServer {
    if (!RealtimeServer.instance) {
      RealtimeServer.instance = new RealtimeServer();
    }
    return RealtimeServer.instance;
  }

  public init(server: http.Server): void {
    if (this.wss) {
      return;
    }

    this.wss = new WebSocketServer({
      server,
      path: '/ws',
      verifyClient: (info: any, callback: any) => {
        try {
          const origin = info.origin as string | undefined;
          if (origin && !isAllowedFrontendOrigin(origin)) {
            callback(false, 403, 'Forbidden: Origin not allowed');
            return;
          }

          let token: string | undefined;

          // Authorization header
          if (info.req.headers.authorization) {
            const parts = info.req.headers.authorization.split(' ');
            if (parts.length === 2 && parts[0] === 'Bearer') {
              token = parts[1];
            }
          }

          // HttpOnly accessToken cookie
          if (!token && info.req.headers.cookie) {
            const cookies = Object.fromEntries(
              info.req.headers.cookie.split(';').map((c: string) => {
                const [k, ...v] = c.trim().split('=');
                return [k, decodeURIComponent(v.join('='))];
              })
            );
            token = cookies['accessToken'];
          }

          if (!token) {
            callback(false, 401, 'Unauthorized: Missing authentication token');
            return;
          }

          const decoded = jwt.verify(token, env.JWT_SECRET) as {
            userId?: number;
            id?: number;
            sub?: number;
            email: string;
            role: UserRole;
            accountStatus?: AccountStatus;
            iat?: number;
          };

          const resolvedUserId = decoded.userId || decoded.id || decoded.sub;
          if (!resolvedUserId) {
            callback(false, 401, 'Unauthorized: Invalid token payload');
            return;
          }

          if (isTokenOrUserRevoked(token, Number(resolvedUserId), decoded.iat)) {
            callback(false, 401, 'Unauthorized: Session has been revoked');
            return;
          }

          if (decoded.accountStatus && decoded.accountStatus !== 'active') {
            callback(false, 403, 'Forbidden: Account is disabled or suspended');
            return;
          }

          // Store verified user info on request object for connection handler
          (info.req as any).user = {
            userId: Number(resolvedUserId),
            email: decoded.email,
            role: decoded.role,
          };

          callback(true);
        } catch {
          callback(false, 401, 'Unauthorized: Token verification failed');
        }
      },
    });

    this.wss.on('connection', (ws: any, req: http.IncomingMessage) => {
      const authWs = ws as AuthenticatedSocket;
      const user = (req as any).user;

      authWs.userId = user.userId;
      authWs.email = user.email;
      authWs.role = user.role;
      authWs.isAlive = true;

      // Register connection in user socket set
      if (!this.userSockets.has(authWs.userId)) {
        this.userSockets.set(authWs.userId, new Set());
      }
      this.userSockets.get(authWs.userId)!.add(authWs);

      // Heartbeat ping-pong
      authWs.on('pong', () => {
        authWs.isAlive = true;
      });

      // Handle client messages (e.g. client-side ping or acknowledgment)
      authWs.on('message', (data: any) => {
        try {
          const parsed = JSON.parse(data.toString());
          if (parsed.type === 'ping') {
            authWs.send(
              JSON.stringify({
                type: 'pong',
                timestamp: new Date().toISOString(),
              })
            );
          }
        } catch {
          // ignore non-json messages
        }
      });

      // Cleanup on disconnect
      authWs.on('close', () => {
        const userSet = this.userSockets.get(authWs.userId);
        if (userSet) {
          userSet.delete(authWs);
          if (userSet.size === 0) {
            this.userSockets.delete(authWs.userId);
          }
        }
      });

      authWs.on('error', () => {
        authWs.close();
      });

      // Send initial welcome message
      this.sendToSocket(authWs, 'connected', {
        userId: authWs.userId,
        status: 'authenticated',
        message: 'Connected to Vanguard Studio Realtime Node',
      });
    });

    // 30s heartbeat interval to prune stale connections
    this.pingInterval = setInterval(() => {
      if (!this.wss) return;
      this.wss.clients.forEach((client: any) => {
        const authWs = client as AuthenticatedSocket;
        if (!authWs.isAlive) {
          return authWs.terminate();
        }
        authWs.isAlive = false;
        authWs.ping();
      });
    }, 30000);
  }

  /**
   * Sends an event to a single authenticated socket.
   */
  private sendToSocket(socket: AuthenticatedSocket, event: string, payload: any): void {
    if (socket.readyState === WebSocket.OPEN) {
      const message: SocketMessage = {
        type: event,
        data: payload,
        timestamp: new Date().toISOString(),
      };
      socket.send(JSON.stringify(message));
    }
  }

  /**
   * Emits an event to all open connections belonging to a specific user.
   */
  public sendToUser(userId: number, event: string, payload: any): void {
    const userSet = this.userSockets.get(userId);
    if (!userSet || userSet.size === 0) return;

    for (const socket of userSet) {
      this.sendToSocket(socket, event, payload);
    }
  }

  /**
   * Emits an event to a list of users.
   */
  public sendToUsers(userIds: number[], event: string, payload: any): void {
    for (const uid of userIds) {
      this.sendToUser(uid, event, payload);
    }
  }

  /**
   * Broadcasts an event to all active users with a matching role.
   */
  public broadcastToRole(role: UserRole, event: string, payload: any): void {
    if (!this.wss) return;
    this.wss.clients.forEach((client: any) => {
      const authWs = client as AuthenticatedSocket;
      if (authWs.role === role) {
        this.sendToSocket(authWs, event, payload);
      }
    });
  }

  /**
   * Broadcasts an event to all currently connected users.
   */
  public broadcast(event: string, payload: any): void {
    if (!this.wss) return;
    this.wss.clients.forEach((client: any) => {
      this.sendToSocket(client as AuthenticatedSocket, event, payload);
    });
  }

  /**
   * Closes the WebSocket server cleanly during graceful shutdown.
   */
  public close(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    if (this.wss) {
      this.wss.close();
      this.wss = null;
    }
    this.userSockets.clear();
  }
}

export const realtimeServer = RealtimeServer.getInstance();
