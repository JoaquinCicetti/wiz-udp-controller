import { createSocket } from 'node:dgram';
import type { Socket } from 'node:dgram';
import { decode } from '../src/protocol.js';
import type { Message, Pilot } from '../src/protocol.js';

export interface FakeBulb {
  port: number;
  pilot: Pilot;
  received: Message[];
  close: () => void;
}

const MAC = 'a8bb50aabbcc';

function reply(socket: Socket, message: object, port: number, address: string) {
  socket.send(Buffer.from(JSON.stringify(message)), port, address);
}

export function startFakeBulb(): Promise<FakeBulb> {
  const socket = createSocket('udp4');
  const bulb: FakeBulb = {
    port: 0,
    pilot: { state: false, dimming: 50, temp: 2700 },
    received: [],
    close: () => socket.close(),
  };

  socket.on('message', (packet, from) => {
    const message = decode(packet);
    if (!message) {
      return;
    }
    bulb.received.push(message);
    if (message.method === 'getPilot') {
      const result = { mac: MAC, rssi: -55, ...bulb.pilot };
      reply(socket, { method: 'getPilot', env: 'pro', result }, from.port, from.address);
    }
    if (message.method === 'setPilot') {
      Object.assign(bulb.pilot, message.params);
      reply(socket, { method: 'setPilot', env: 'pro', result: { success: true } }, from.port, from.address);
    }
  });

  return new Promise((resolve) => {
    socket.bind(0, '127.0.0.1', () => {
      bulb.port = socket.address().port;
      resolve(bulb);
    });
  });
}
