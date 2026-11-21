declare module 'ws' {
  import { EventEmitter } from 'events';
  import http from 'http';

  export class WebSocket extends EventEmitter {
    static readonly OPEN: number;
    static readonly CLOSED: number;
    readyState: number;
    send(data: any, cb?: (err?: Error) => void): void;
    close(code?: number, reason?: string): void;
    terminate(): void;
    ping(data?: any): void;
    pong(data?: any): void;
  }

  export interface VerifyClientInfo {
    origin: string;
    secure: boolean;
    req: http.IncomingMessage;
  }

  export class WebSocketServer extends EventEmitter {
    constructor(options?: {
      server?: http.Server;
      port?: number;
      path?: string;
      verifyClient?: (
        info: VerifyClientInfo,
        callback: (res: boolean, code?: number, message?: string) => void
      ) => void;
      noServer?: boolean;
    });
    clients: Set<WebSocket>;
    close(cb?: (err?: Error) => void): void;
  }
}

