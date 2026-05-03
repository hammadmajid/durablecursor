import { Hono } from "hono";
import { DurableCursor, type Env } from "./durable-objects/DurableCursor";

const app = new Hono<{ Bindings: Env & CloudflareBindings }>();

// Export Durable Object
export { DurableCursor };

// WebSocket endpoint for cursor coordination
app.get("/cursor/:roomId", async (c) => {
  const { roomId } = c.req.param();
  const cursor = c.env.DURABLE_CURSOR.getByName(roomId);
  return cursor.fetch(c.req.raw);
});

export default app;
