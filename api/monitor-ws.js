import { createServer } from 'node:http';
import WebSocket, { WebSocketServer } from 'ws';

const upstreamURL = 'wss://geoplay.duckdns.org/ws/monitor';
const server = createServer((_request, response) => {
  response.writeHead(426, { Upgrade: 'websocket', 'Cache-Control': 'no-store' });
  response.end('GeoPlay Monitor: WebSocket required');
});
const clients = new WebSocketServer({ noServer: true, maxPayload: 64 });

server.on('upgrade', (request, socket, head) => {
  // El backend valida el Origin original antes de enviar el primer snapshot.
  const origin = request.headers.origin;
  if (!origin) {
    socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    return;
  }
  const upstream = new WebSocket(upstreamURL, { origin, handshakeTimeout: 8000 });
  let client;
  const disconnect = () => upstream.terminate();
  socket.once('close', disconnect);
  socket.once('error', disconnect);
  upstream.on('error', () => {
    if (!client && !socket.destroyed) socket.end('HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n');
  });
  upstream.on('close', () => {
    if (client?.readyState === WebSocket.OPEN) client.close(1011, 'Conexion con el aula cerrada');
  });
  upstream.once('open', () => {
    if (socket.destroyed) return disconnect();
    clients.handleUpgrade(request, socket, head, downstream => {
      client = downstream;
      client.on('error', disconnect);
      client.once('close', disconnect);
      client.on('message', (data, binary) => {
        if (!binary && data.toString() === 'ping' && upstream.readyState === WebSocket.OPEN) upstream.send('ping');
      });
      upstream.on('message', (data, binary) => {
        if (client.readyState !== WebSocket.OPEN) return;
        if (client.bufferedAmount > 1024 * 1024) return client.close(1013, 'Cliente lento');
        client.send(data, { binary });
      });
    });
  });
});

export default server;
