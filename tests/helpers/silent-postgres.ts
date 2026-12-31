import { createServer, type AddressInfo, type Socket } from "node:net";

type SilentFrom = "the start" | "after login" | "after a slow login";

const slowLoginMs = 2000;

const authenticationOk = Buffer.from([0x52, 0, 0, 0, 8, 0, 0, 0, 0]);
const readyForQuery = Buffer.from([0x5a, 0, 0, 0, 5, 0x49]);

export async function startSilentPostgres(silentFrom: SilentFrom) {
  const openSockets = new Set<Socket>();
  let accepted = 0;

  const server = createServer((socket) => {
    accepted += 1;
    openSockets.add(socket);
    socket.on("close", () => openSockets.delete(socket));
    socket.on("error", () => socket.destroy());
    socket.once("data", () => {
      const logIn = () => socket.write(Buffer.concat([authenticationOk, readyForQuery]));
      if (silentFrom === "after login") logIn();
      if (silentFrom === "after a slow login") setTimeout(logIn, slowLoginMs);
      socket.resume();
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));

  return {
    port: (server.address() as AddressInfo).port,
    openConnections: () => openSockets.size,
    acceptedConnections: () => accepted,
    stop: () => {
      for (const socket of openSockets) socket.destroy();
      server.close();
    },
  };
}
