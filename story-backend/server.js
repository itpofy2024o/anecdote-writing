import Fastify from "fastify";
import cors from "@fastify/cors";
import collectionsRoutes from "./routes/collections.js";
import notesRoutes from "./routes/notes.js";
import websocketPlugin from "./controllers/websocket.js";

const fastify = Fastify({ logger: true });

const isProduction = process.env.NODE_ENV === "production";
const allowedOrigin = isProduction
  ? ['https://nocative.com']
  : ['http://localhost:3000'];

fastify.register(cors, {
    origin: allowedOrigin, // Restrict to Next.js frontend
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
});
fastify.register(websocketPlugin);
fastify.register(collectionsRoutes, { prefix: "/api/collections" });
fastify.register(notesRoutes, { prefix: "/api/notes" });

const port = process.env.PORT || 3050;
fastify.listen({ port, host: "127.0.0.1" }, (err, address) => {
    if (err) {
        console.error(err);
        process.exit(1);
    }
});
