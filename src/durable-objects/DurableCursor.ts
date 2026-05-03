import { DurableObject } from "cloudflare:workers";

export interface Env {
  DURABLE_CURSOR: DurableObjectNamespace<DurableCursor>;
}

export interface CursorMessage {
  userId: string;
  x: number;
  y: number;
}

/**
 * DurableCursor - A stateful Durable Object for real-time cursor coordination via WebSocket
 */
export class DurableCursor extends DurableObject<Env> {
  private clients: Set<WebSocket> = new Set();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("upgrade") !== "websocket") {
      return new Response("Expected websocket", { status: 400 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    server.accept();
    this.clients.add(server);

    server.addEventListener("message", (event) => {
      const data = JSON.parse(event.data as string) as CursorMessage;
      this.broadcast(data);
    });

    server.addEventListener("close", () => {
      this.clients.delete(server);
    });

    return new Response(null, { status: 101, webSocket: client });
  }

  private broadcast(message: CursorMessage): void {
    const payload = JSON.stringify(message);
    for (const client of this.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }
}
