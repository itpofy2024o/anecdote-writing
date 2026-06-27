import fastifyPlugin from "fastify-plugin";

async function websocketPlugin(fastify, opts) {
    try {
        await fastify.register(import("@fastify/websocket"));
        fastify.get("/ws", { websocket: true }, (connection, req) => {
            if (process.env.NODE_ENV !== "production") {
                console.log("WebSocket client connected:", req.ip);
            }
            connection.noteId = null;

            connection.on("message", (message) => {
                if (process.env.NODE_ENV !== "production") {
                    console.log("Received WebSocket message:", message.toString());
                }

                try {
                    const data = JSON.parse(message);
                    if (data.type === "register" && data.noteId) {
                        connection.noteId = Number(data.noteId);
                        if (process.env.NODE_ENV !== "production") {
                            console.log(`Client registered for noteId: ${data.noteId}`);
                        }
                        broadcastWatchingCount(fastify, data.noteId);
                    } else if (data.type === "unregister" && data.noteId) {
                        if (process.env.NODE_ENV !== "production") {
                            console.log(`Client unregistered for noteId: ${data.noteId}`);
                        }
                        connection.noteId = null;
                        broadcastWatchingCount(fastify, data.noteId);
                    }
                } catch (e) {
                    if (process.env.NODE_ENV !== "production") {
                        console.error("Error parsing WebSocket message:", e);
                    }
                }
            });

            connection.on("error", (err) => {
                if (process.env.NODE_ENV !== "production") {
                    console.error("WebSocket client error:", err);
                }
            });

            connection.on("close", () => {
                if (process.env.NODE_ENV !== "production") {
                    console.log("WebSocket client disconnected:", req.ip);
                }
                if (connection.noteId) {
                    broadcastWatchingCount(fastify, connection.noteId);
                }
            });
        });
    } catch (err) {
        if (process.env.NODE_ENV !== "production") {
            console.error("Error registering WebSocket plugin:", err);
        }
        throw err;
    }
}

function broadcastWatchingCount(fastify, noteId) {
    let watchingCount = 0;
    if (fastify.websocketServer && fastify.websocketServer.clients) {
        fastify.websocketServer.clients.forEach((client) => {
            if (client.readyState === 1 && client.noteId === noteId) {
                watchingCount++;
            }
        });
        if (process.env.NODE_ENV !== "production") {
            console.log(`Broadcasting watchingCount: ${watchingCount} for noteId: ${noteId}`);
        }
        fastify.websocketServer.clients.forEach((client) => {
            if (client.readyState === 1 && client.noteId === noteId) {
                client.send(JSON.stringify({ type: "watchingCountUpdated", noteId, watchingCount }));
            }
        });
    }
}

export default fastifyPlugin(websocketPlugin);