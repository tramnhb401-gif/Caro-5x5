import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import {
  TOTAL_CELLS,
  checkGameResult,
  type CellValue,
  type GameStatus,
  type Player,
} from '@caro/shared';
import { AuthService } from '../../auth/application/auth.service';
import {
  computeAcceptKey,
  decodeWsFrame,
  encodeWsFrame,
  sendWsJson,
} from '../infrastructure/ws-codec';

interface ConnectedClient {
  userId: string;
  socket: Duplex;
  roomId: string | null;
}

interface PvPRoom {
  roomId: string;
  players: Partial<Record<Player, ConnectedClient>>;
  board: CellValue[];
  currentTurn: Player;
  status: GameStatus;
  winner: Player | null;
  winningLine: number[];
}

// shortcut: Zero-dependency RFC 6455 WebSocket gateway (single-instance in-memory rooms); nâng cấp sang @nestjs/platform-ws + Redis Pub/Sub khi scale nhiều node.
@Injectable()
export class RealtimeGateway implements OnModuleDestroy {
  private readonly logger = new Logger(RealtimeGateway.name);
  private readonly clients = new Set<ConnectedClient>();
  private readonly rooms = new Map<string, PvPRoom>();

  constructor(private readonly authService: AuthService) {}

  attach(server: Server): void {
    server.on('upgrade', (req: IncomingMessage, socket: Duplex) => {
      void this.handleUpgrade(req, socket);
    });
    this.logger.log('WebSocket Gateway attached on /ws');
  }

  onModuleDestroy(): void {
    for (const client of this.clients) {
      client.socket.destroy();
    }
    this.clients.clear();
    this.rooms.clear();
  }

  private async handleUpgrade(
    req: IncomingMessage,
    socket: Duplex,
  ): Promise<void> {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname !== '/ws') {
      socket.destroy();
      return;
    }

    const token = url.searchParams.get('token');
    const secKey = req.headers['sec-websocket-key'];
    if (!token || typeof secKey !== 'string') {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    const userId = await this.authService.getActiveUserId(token);
    if (!userId) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    const acceptKey = computeAcceptKey(secKey);
    socket.write(
      [
        'HTTP/1.1 101 Switching Protocols',
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Accept: ${acceptKey}`,
        '\r\n',
      ].join('\r\n'),
    );

    const client: ConnectedClient = { userId, socket, roomId: null };
    this.clients.add(client);
    sendWsJson(socket, 'connected', { userId });

    let buffer: Buffer = Buffer.alloc(0);
    socket.on('data', (chunk: Buffer) => {
      buffer = Buffer.concat([buffer, chunk]);
      while (buffer.length > 0) {
        const frame = decodeWsFrame(buffer);
        if (!frame) break;
        buffer = buffer.subarray(frame.bytesConsumed);

        if (frame.opcode === 0x8) {
          socket.end(encodeWsFrame(Buffer.alloc(0), 0x8));
          break;
        }
        if (frame.opcode === 0x9) {
          socket.write(encodeWsFrame(frame.payload, 0xa));
          continue;
        }
        if (frame.opcode === 0x1) {
          this.handleMessage(client, frame.payload.toString('utf8'));
        }
      }
    });

    const cleanup = () => {
      this.leaveCurrentRoom(client);
      this.clients.delete(client);
    };
    socket.on('close', cleanup);
    socket.on('error', cleanup);
  }

  private handleMessage(client: ConnectedClient, raw: string): void {
    let parsed: { event?: string; payload?: Record<string, unknown> };
    try {
      parsed = JSON.parse(raw) as {
        event?: string;
        payload?: Record<string, unknown>;
      };
    } catch {
      return;
    }

    if (parsed.event === 'ping') {
      sendWsJson(client.socket, 'pong', { ts: Date.now() });
      return;
    }

    if (parsed.event === 'room:join') {
      const roomId = String(parsed.payload?.roomId ?? '').trim();
      if (!roomId) return;
      this.joinRoom(client, roomId);
      return;
    }

    if (parsed.event === 'room:move') {
      const moveIndex = Number(parsed.payload?.moveIndex);
      this.handleRoomMove(client, moveIndex);
      return;
    }

    if (parsed.event === 'room:leave') {
      this.leaveCurrentRoom(client);
    }
  }

  private joinRoom(client: ConnectedClient, roomId: string): void {
    this.leaveCurrentRoom(client);
    let room = this.rooms.get(roomId);
    if (!room) {
      room = {
        roomId,
        players: {},
        board: Array<CellValue>(TOTAL_CELLS).fill(null),
        currentTurn: 'X',
        status: 'PLAYING',
        winner: null,
        winningLine: [],
      };
      this.rooms.set(roomId, room);
    }

    let role: Player | null = null;
    if (!room.players.X) {
      room.players.X = client;
      role = 'X';
    } else if (!room.players.O) {
      room.players.O = client;
      role = 'O';
    } else {
      sendWsJson(client.socket, 'room:error', { message: 'Phòng đã đủ 2 người.' });
      return;
    }

    client.roomId = roomId;
    sendWsJson(client.socket, 'room:joined', { roomId, role });
    this.broadcastRoomState(room);
  }

  private handleRoomMove(client: ConnectedClient, moveIndex: number): void {
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    if (!room || room.status !== 'PLAYING') return;

    const actor: Player | null =
      room.players.X === client ? 'X' : room.players.O === client ? 'O' : null;
    if (!actor || actor !== room.currentTurn) return;
    if (
      !Number.isInteger(moveIndex) ||
      moveIndex < 0 ||
      moveIndex >= TOTAL_CELLS ||
      room.board[moveIndex] !== null
    ) {
      return;
    }

    room.board[moveIndex] = actor;
    const res = checkGameResult(room.board);
    room.status = res.status;
    room.winner = res.winner;
    room.winningLine = res.winningLine;
    room.currentTurn = actor === 'X' ? 'O' : 'X';
    this.broadcastRoomState(room);
  }

  private leaveCurrentRoom(client: ConnectedClient): void {
    if (!client.roomId) return;
    const room = this.rooms.get(client.roomId);
    client.roomId = null;
    if (!room) return;

    if (room.players.X === client) delete room.players.X;
    if (room.players.O === client) delete room.players.O;

    if (!room.players.X && !room.players.O) {
      this.rooms.delete(room.roomId);
    } else {
      this.broadcastRoomState(room);
    }
  }

  private broadcastRoomState(room: PvPRoom): void {
    const payload = {
      roomId: room.roomId,
      players: {
        X: room.players.X?.userId ?? null,
        O: room.players.O?.userId ?? null,
      },
      board: room.board,
      currentTurn: room.currentTurn,
      status: room.status,
      winner: room.winner,
      winningLine: room.winningLine,
    };
    if (room.players.X) sendWsJson(room.players.X.socket, 'room:state', payload);
    if (room.players.O) sendWsJson(room.players.O.socket, 'room:state', payload);
  }
}
