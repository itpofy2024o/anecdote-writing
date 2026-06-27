import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
const prisma = new PrismaClient();

const RS_PUB = process.env.ARS256_JWT_VISIBLE_KATE?.replace(/\\n/g, '\n') || 'jwt rs256 pub';

function verifyAuth(req, reply) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      reply.status(401).send({ error: "Unauthorized: Missing Bearer token" });
      return false;
    }
    jwt.verify(authHeader.substring(7), RS_PUB);
    if (process.env.NODE_ENV!=="production") {
        console.log("verified token for collection")
    }
    return true;
  } catch (err) {
    reply.status(401).send({ error: "Unauthorized: Invalid token" });
    return false;
  }
}

export const getAllCollections = async (req, reply) => {
    try {
        const { page = 1, pageSize = 10, title, author, genre, labels, twLim, love } = req.query;
        const pageNum = Number(page);
        const size = Number(pageSize);
        const minTwLim = Number(twLim);
        const minLove = Number(love);

        if (isNaN(pageNum) || pageNum < 1 || isNaN(size) || size < 1) {
            return reply.status(400).send({ error: "Invalid page or pageSize" });
        }

        const where = {};
        if (title) {
            where.title = { contains: title };
        }
        if (author) {
            where.author = { display: { contains: author } };
        }
        if (genre) {
            where.genre = { equals: genre };
        }
        if (labels) {
            const labelArray = labels.split(",").map((l) => l.trim()).filter((l) => l);
            where.labels = { some: { name: { in: labelArray } } };
        }

        const collections = await prisma.story.findMany({
            where,
            include: {
                author: { select: { display: true } },
                labels: { select: { name: true } },
                chapters: {
                    select: {
                        wordCount: true,
                    },
                },
                story_emotion: { select: { like: true } },
            },
            orderBy: { updatedAt: "desc" },
            skip: (pageNum - 1) * size,
            take: size,
        });

        const enrichedCollections = collections.map((collection) => {
            const totalWordCount = collection.chapters.reduce((sum, chapter) => sum + (chapter.wordCount || 0), 0);
            const totalLikes = collection.story_emotion.filter((e) => e.like).length;
            const meetsTwLim = isNaN(minTwLim) || totalWordCount >= minTwLim;
            const meetsLove = isNaN(minLove) || totalLikes >= minLove;
            return {
                ...collection,
                totalWordCount,
                totalNoteCount:collection.chapters.length,
                totalLikes,
                meetsFilters: meetsTwLim && meetsLove,
            };
        });

        const filteredCollections = enrichedCollections.filter((c) => c.meetsFilters);

        reply.send({
            collections: filteredCollections.map(({ meetsFilters, ...rest }) => rest),
            pagination: {
                page: pageNum,
                pageSize: size,
                total: filteredCollections.length,
                totalPages: Math.ceil(filteredCollections.length / size),
            },
        });
    } catch (err) {
        console.error("Error fetching all collections:", {
            message: err.message,
            stack: err.stack,
            code: err.code,
        });
        reply.status(500).send({ error: `Error fetching collections: ${err.message}` });
    }
};

export const getCollection = async (req, reply) => {
    try {
        const { id } = req.params;
        const collection = await prisma.story.findUnique({
            where: { id: Number(id) },
            include: {
                author: { select: { display: true } },
                chapters: { select: { id: true,wordCount:true ,title:true,createdAt:true,updatedAt:true,storyId:true,live:true,free:true} },
                labels: { select: { name: true } },
                story_emotion: { select: { like: true, indifferent: true } },
            },
        });
        if (!collection) return reply.status(404).send({ error: "Collection not found" });
        const likeCount = collection.story_emotion.filter((e) => e.like).length;
        const indifferentCount = collection.story_emotion.filter((e) => e.indifferent).length;
        reply.send({ ...collection, likeCount, indifferentCount });
    } catch (err) {
        console.error("Error fetching collection:", {
            message: err.message,
            stack: err.stack,
            code: err.code
        });
        reply.status(500).send({ error: `Error fetching collection: ${err.message}` });
    }
};

export const createCollection = async (req, reply) => {
    if (!verifyAuth(req, reply)) return;
    try {
        const { title, userId, description, genre, labels } = req.body;

        // Validate inputs
        if (!title || !userId) {
            return reply.status(400).send({ error: "Title and userId are required" });
        }
        const parsedUserId = Number(userId);
        if (isNaN(parsedUserId)) {
            return reply.status(400).send({ error: "Invalid userId: Must be a number" });
        }

        // Validate genre
        const validGenres = [
            'romance', 'scifi', 'philosophy', 'political', 'mythical', 'poetry',
            'drama', 'utopian', 'dystopian', 'fable', 'tragedy', 'comedy',
            'thriller', 'non_fiction'
        ];
        if (genre && !validGenres.includes(genre)) {
            return reply.status(400).send({ error: "Invalid genre" });
        }

        // Validate labels
        let labelArray = [];
        if (labels && labels.length > 0) {
            labelArray = Array.isArray(labels) ? labels : labels.split(',').map(l => l.trim());
            if (labelArray.length > 10) {
                return reply.status(400).send({ error: "Maximum 10 labels allowed" });
            }
            for (const label of labelArray) {
                if (!label || label.length > 80) {
                    return reply.status(400).send({ error: "Each label must be non-empty and up to 80 characters" });
                }
            }
        }

        // Find user and get subscriptionId
        const user = await prisma.user.findUnique({
            where: { id: parsedUserId },
            select: { subscriptionId: true, display: true },
        });
        if (!user) {
            return reply.status(401).send({ error: "Unauthorized: User not found" });
        }

        let twLim = 0;
        if (user.subscriptionId) {
            const subscription = await prisma.subscription.findUnique({
                where: { id: user.subscriptionId },
                select: { planId: true },
            });
            if (subscription) {
                const plan = await prisma.plan.findUnique({
                    where: { id: subscription.planId },
                    select: { ownWdLim: true },
                });
                if (plan) {
                    twLim = plan.ownWdLim;
                }
            }
        }

        const labelData = labelArray.map(name => ({
            name,
        }));

        // Create collection with labels
        const newCollection = await prisma.story.create({
            data: {
                title,
                userId: parsedUserId,
                description: description || null,
                twLim,
                genre: genre || null,
                labels: {
                    connectOrCreate: labelData.map(label => ({
                        where: { name: label.name },
                        create: { name: label.name },
                    })),
                },
            },
            include: {
                labels: true,
                author: { select: { display: true } },
            },
        });

        // Broadcast collection creation via WebSocket
        const fastify = req.server;
        try {
            if (fastify.websocket && fastify.websocket.clients) {
                fastify.websocket.clients.forEach(client => {
                    if (client.readyState === 1) {
                        client.send(JSON.stringify({
                            type: "collectionCreated",
                            collectionId: newCollection.id,
                            genre: newCollection.genre,
                            labels: newCollection.labels.map(l => l.name),
                        }));
                    }
                });
            } else {
                if(process.env.NODE_ENV!=="production") {
                    console.warn("WebSocket not initialized or no clients available; skipping broadcast");
                }
            }
        } catch (wsErr) {
            if(process.env.NODE_ENV!=="production") {
                console.warn("WebSocket broadcast failed:", wsErr);        
            }
        }

        reply.status(201).send(newCollection);
    } catch (err) {
        console.error("Error creating collection:", {
            message: err.message,
            stack: err.stack,
            code: err.code
        });
        if (err.code === "P2002") {
            reply.status(400).send({ error: "A collection with this title already exists" });
        } else if (err.code === "P2003") {
            reply.status(400).send({ error: "Invalid userId: User does not exist" });
        } else {
            reply.status(500).send({ error: `Error creating collection: ${err.message}` });
        }
    }
};

export const updateCollection = async (req, reply) => {
    if (!verifyAuth(req, reply)) return;
    try {
        const { id } = req.params;
        const { title, description, userId, genre, labels } = req.body;
        if (!userId) {
            return reply.status(401).send({ error: "Unauthorized: User not authenticated" });
        }
        const parsedUserId = Number(userId);
        if (isNaN(parsedUserId)) {
            return reply.status(400).send({ error: "Invalid userId: Must be a number" });
        }

        const validGenres = [
            "romance",
            "scifi",
            "philosophy",
            "political",
            "mythical",
            "poetry",
            "drama",
            "utopian",
            "dystopian",
            "fable",
            "tragedy",
            "comedy",
            "thriller",
            "non_fiction",
        ];
        if (genre && !validGenres.includes(genre)) {
            return reply.status(400).send({ error: "Invalid genre" });
        }

        let labelArray = [];
        if (labels && labels.length > 0) {
            labelArray = Array.isArray(labels) ? labels : labels.split(",").map((l) => l.trim());
            if (labelArray.length > 10) {
                return reply.status(400).send({ error: "Maximum 10 labels allowed" });
            }
            for (const label of labelArray) {
                if (!label || label.length > 80) {
                    return reply.status(400).send({ error: "Each label must be non-empty and up to 80 characters" });
                }
            }
        }

        const collection = await prisma.story.findUnique({
            where: { id: Number(id) },
            select: { userId: true },
        });
        if (!collection) {
            return reply.status(404).send({ error: "Collection not found" });
        }
        if (collection.userId !== parsedUserId) {
            return reply.status(403).send({ error: "Forbidden: You are not the collection's author" });
        }

        const updatedCollection = await prisma.story.update({
            where: { id: Number(id) },
            data: {
                title: title || undefined,
                description: description || undefined,
                genre: genre || undefined,
                labels: {
                    set: [],
                    connectOrCreate: labelArray.map((name) => ({
                        where: { name },
                        create: { name },
                    })),
                },
                updatedAt: new Date(),
            },
            include: {
                labels: { select: { name: true } },
                author: { select: { display: true } },
            },
        });

        const fastify = req.server;
        try {
            if (fastify.websocket && fastify.websocket.clients) {
                fastify.websocket.clients.forEach((client) => {
                    if (client.readyState === 1) {
                        client.send(
                            JSON.stringify({
                                type: "collectionUpdated",
                                collectionId: Number(id),
                            })
                        );
                    }
                });
            } else {
                if(process.env.NODE_ENV!=="production") {
                    console.warn("WebSocket not initialized or no clients available; skipping broadcast");
                }
            }
        } catch (wsErr) {
            if(process.env.NODE_ENV!=="production") {
                console.warn("WebSocket broadcast failed:", wsErr);            
            }
            
        }
        reply.send(updatedCollection);
    } catch (err) {
        console.error("Error updating collection:", {
            message: err.message,
            stack: err.stack,
            code: err.code
        });
        reply.status(500).send({ error: `Error updating collection: ${err.message}` });
    }
};

export const deleteCollection = async (req, reply) => {
    if (!verifyAuth(req, reply)) return;
    try {
        const { id } = req.params;
        const { userId } = req.body; // Extract userId from object
        if (!userId) {
            return reply.status(401).send({ error: "Unauthorized: User not authenticated" });
        }
        const parsedUserId = Number(userId);
        if (isNaN(parsedUserId)) {
            return reply.status(400).send({ error: "Invalid userId: Must be a number" });
        }
        const collection = await prisma.story.findUnique({
            where: { id: Number(id) },
            select: { userId: true },
        });
        if (!collection) {
            return reply.status(404).send({ error: "Collection not found" });
        }
        if (collection.userId !== parsedUserId) {
            return reply.status(403).send({ error: "Forbidden: You are not the collection's author" });
        }
        await prisma.story.delete({ where: { id: Number(id) } });
        const fastify = req.server;
        try {
            if (fastify.websocket && fastify.websocket.clients) {
                fastify.websocket.clients.forEach(client => {
                    if (client.readyState === 1) {
                        client.send(JSON.stringify({
                            type: "collectionDeleted",
                            collectionId: Number(id),
                        }));
                    }
                });
            } else {
                if(process.env.NODE_ENV!=="production") {
                    console.warn("WebSocket not initialized or no clients available; skipping broadcast");
                }
            }
        } catch (wsErr) {
            if(process.env.NODE_ENV!=="production") {    
                console.warn("WebSocket broadcast failed:", wsErr);
            }
        }
        reply.send({ message: "Deleted successfully" });
    } catch (err) {
        console.error("Error deleting collection:", {
            message: err.message,
            stack: err.stack,
            code: err.code
        });
        reply.status(500).send({ error: `Error deleting collection: ${err.message}` });
    }
};

export const getCollectionsByAuthor = async (req, reply) => {
    try {
        const { username } = req.params;
        const { page = 1, pageSize = 10 } = req.query;

        const parsedPage = Number(page);
        const parsedPageSize = Number(pageSize);

        if (isNaN(parsedPage) || parsedPage < 1) {
            console.error("Invalid page number:", page);
            return reply.status(400).send({ error: "Invalid page number" });
        }
        if (isNaN(parsedPageSize) || parsedPageSize < 1) {
            console.error("Invalid page size:", pageSize);
            return reply.status(400).send({ error: "Invalid page size" });
        }

        const user = await prisma.user.findUnique({
            where: { display: username },
            select: { id: true, display: true },
        });
        if (!user) {
            return reply.status(404).send({ error: `User with display '${username}' not found` });
        }

        const skip = (parsedPage - 1) * parsedPageSize;
        const take = parsedPageSize;

        const [collections, total] = await Promise.all([
            prisma.story.findMany({
                where: {
                    userId: user.id,
                },
                include: {
                    author: { select: { display: true } },
                    labels: { select: { name: true } },
                },
                orderBy: { updatedAt: "desc" },
                skip,
                take,
            }),
            prisma.story.count({
                where: {
                    userId: user.id,
                },
            }),
        ]);

        const totalPages = Math.ceil(total / parsedPageSize);

        reply.send({
            collections,
            pagination: {
                page: parsedPage,
                pageSize: parsedPageSize,
                total,
                totalPages,
            },
        });
    } catch (err) {
        console.error("Error fetching collections by author:", {
            message: err.message,
            stack: err.stack,
            code: err.code,
            meta: err.meta
        });
        reply.status(500).send({ error: `Error fetching collections: ${err.message}` });
    }
};

export const recordCollectionEmotion = async (req, reply) => {
    if (!verifyAuth(req, reply)) return;
    try {
        const { id } = req.params;
        const { userId, like, indifferent } = req.body;

        if (!userId) {
            return reply.status(401).send({ error: "Unauthorized: User not authenticated" });
        }
        const parsedUserId = Number(userId);
        if (isNaN(parsedUserId)) {
            return reply.status(400).send({ error: "Invalid userId: Must be a number" });
        }

        const collection = await prisma.story.findUnique({
            where: { id: Number(id) },
            select: { userId: true },
        });
        if (!collection) {
            return reply.status(404).send({ error: "Collection not found" });
        }

        const existingEmotion = await prisma.story_emotion.findFirst({
            where: { storyId: Number(id) },
        });

        if (existingEmotion) {
            await prisma.story_emotion.update({
                where: { id: existingEmotion.id },
                data: {
                    like: like !== undefined ? like : existingEmotion.like,
                    indifferent: indifferent !== undefined ? indifferent : existingEmotion.indifferent,
                },
            });
        } else {
            await prisma.story_emotion.create({
                data: {
                    storyId: Number(id),
                    like: like || null,
                    indifferent: indifferent || null,
                },
            });
        }

        const updatedEmotions = await prisma.story_emotion.findMany({
            where: { storyId: Number(id) },
            select: { like: true, indifferent: true },
        });
        const likeCount = updatedEmotions.filter((e) => e.like).length;
        const indifferentCount = updatedEmotions.filter((e) => e.indifferent).length;

        const fastify = req.server;
        try {
            if (fastify.websocket && fastify.websocket.clients) {
                fastify.websocket.clients.forEach((client) => {
                    if (client.readyState === 1) {
                        client.send(
                            JSON.stringify({
                                type: "collectionEmotionUpdated",
                                collectionId: Number(id),
                                likeCount,
                                indifferentCount,
                            })
                        );
                    }
                });
            }
        } catch (wsErr) {
            if(process.env.NODE_ENV!=="production") {
                console.warn("WebSocket broadcast failed:", wsErr);        
            }
        }

        reply.send({ message: "Emotion recorded", likeCount, indifferentCount });
    } catch (err) {
        console.error("Error recording collection emotion:", {
            message: err.message,
            stack: err.stack,
            code: err.code,
        });
        reply.status(500).send({ error: `Error recording emotion: ${err.message}` });
    }
};