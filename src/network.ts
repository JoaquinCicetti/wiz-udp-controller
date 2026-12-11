import { networkInterfaces } from 'node:os';

export interface LocalNetwork {
  address: string;
  mac: string;
  broadcast: string;
}

export function findLocalNetwork(): LocalNetwork {
  const interfaces = Object.values(networkInterfaces()).flat();
  const lan = interfaces.find((info) => info?.family === 'IPv4' && !info.internal);
  if (!lan) {
    throw new Error('No IPv4 network found. Is this machine on the same Wi-Fi as the bulbs?');
  }
  const broadcast = broadcastOf(lan.address, lan.netmask);
  return { address: lan.address, mac: lan.mac, broadcast };
}

export function broadcastOf(address: string, netmask: string): string {
  const octets = address.split('.').map(Number);
  const mask = netmask.split('.').map(Number);
  const hostBits = mask.map((octet) => ~octet & 255);
  return octets.map((octet, index) => octet | hostBits[index]).join('.');
}
