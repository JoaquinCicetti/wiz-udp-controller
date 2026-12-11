import { createSocket } from 'node:dgram';
import type { RemoteInfo, Socket } from 'node:dgram';
import { findLocalNetwork } from './network.js';
import { BULB_PORT, HEARTBEAT_PORT, decode, encode, registration } from './protocol.js';
import type { BulbReport, Message, Pilot } from './protocol.js';

export interface Bulb extends BulbReport {
  address: string;
}

export interface ClientOptions {
  broadcast?: string;
  port?: number;
  heartbeatPort?: number;
  timeoutMs?: number;
}

interface Reply {
  message: Message;
  from: RemoteInfo;
}

const DEFAULT_TIMEOUT_MS = 1500;
const REGISTER_EVERY_MS = 20_000;

function openSocket(port = 0): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket = createSocket({ type: 'udp4', reuseAddr: true });
    socket.once('error', reject);
    socket.bind(port, () => {
      socket.setBroadcast(true);
      resolve(socket);
    });
  });
}

function bulbFrom(reply: Reply): Bulb {
  const report = reply.message.result as unknown as BulbReport;
  return { ...report, address: reply.from.address };
}

function uniqueByAddress(bulbs: Bulb[]): Bulb[] {
  const byAddress = new Map(bulbs.map((bulb) => [bulb.address, bulb]));
  return [...byAddress.values()];
}

export class WizClient {
  private readonly broadcast?: string;
  private readonly port: number;
  private readonly heartbeatPort: number;
  private readonly timeoutMs: number;

  constructor(options: ClientOptions = {}) {
    this.broadcast = options.broadcast;
    this.port = options.port ?? BULB_PORT;
    this.heartbeatPort = options.heartbeatPort ?? HEARTBEAT_PORT;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  async discover(): Promise<Bulb[]> {
    const replies = await this.collect(this.broadcastAddress(), 'getPilot', {}, false);
    return uniqueByAddress(replies.map(bulbFrom));
  }

  async state(address: string): Promise<Bulb> {
    const [reply] = await this.collect(address, 'getPilot', {}, true);
    return bulbFrom(reply);
  }

  async set(address: string, pilot: Pilot): Promise<void> {
    await this.collect(address, 'setPilot', pilot, true);
  }

  async watch(onReport: (bulb: Bulb) => void): Promise<() => void> {
    const local = findLocalNetwork();
    const heartbeats = await openSocket(this.heartbeatPort);
    const sender = await openSocket();

    heartbeats.on('message', (packet, from) => {
      const message = decode(packet);
      if (message?.method !== 'syncPilot') {
        return;
      }
      const report = message.params as unknown as BulbReport;
      onReport({ ...report, address: from.address });
    });

    const register = () => {
      const packet = registration(local.address, local.mac);
      sender.send(packet, this.port, this.broadcastAddress());
    };
    register();
    const timer = setInterval(register, REGISTER_EVERY_MS);

    return () => {
      clearInterval(timer);
      heartbeats.close();
      sender.close();
    };
  }

  private broadcastAddress(): string {
    return this.broadcast ?? findLocalNetwork().broadcast;
  }

  private async collect(target: string, method: string, params: object, firstOnly: boolean): Promise<Reply[]> {
    const socket = await openSocket();
    const replies: Reply[] = [];

    return new Promise((resolve, reject) => {
      let done = false;

      const finish = (error?: Error) => {
        if (done) {
          return;
        }
        done = true;
        clearTimeout(timer);
        socket.close();
        if (error) {
          reject(error);
          return;
        }
        resolve(replies);
      };

      const timer = setTimeout(() => {
        const noAnswer = firstOnly && replies.length === 0;
        finish(noAnswer ? new Error(`No answer from ${target}`) : undefined);
      }, this.timeoutMs);

      socket.on('message', (packet, from) => {
        const message = decode(packet);
        if (message?.method !== method) {
          return;
        }
        if (message.error) {
          finish(new Error(`${from.address} refused: ${message.error.message}`));
          return;
        }
        replies.push({ message, from });
        if (firstOnly) {
          finish();
        }
      });

      const packet = encode(method, params);
      socket.send(packet, this.port, target, (error) => {
        if (error) {
          finish(error);
        }
      });
    });
  }
}
