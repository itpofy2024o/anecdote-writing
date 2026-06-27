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
        if (process.env.NODE_ENV !== "production") {
            console.log("verified token")
        }
        return true;
    } catch (err) {
        reply.status(401).send({ error: "Unauthorized: Invalid token" });
        return false;
    }
}

export const lastViewFiction = async (req, reply) => {
    if (!verifyAuth(req, reply)) return;
    try {
        const { noteId } = req.params;
        const { userId } = req.body;
        if (!userId) {
            return reply.status(401).send({ error: "unauthed status" })
        }
        const parsedNoteId = Number(noteId);
        const parsedUserId = Number(userId);

        if (isNaN(parsedNoteId) || isNaN(parsedUserId)) {
            return reply.status(400).send({ error: "invalid note or user id" })
        }

        const note = await prisma.writing.findUnique({
            where: { id: parsedNoteId },
            select: {
                id: true
            }
        })

        if (!note) {
            return reply.status(404).send({ error: "No such note found" })
        }

        const user = await prisma.user.findUnique({
            where: { id: parsedUserId },
            select: { lastViewFiction: true }
        })

        if (!user) {
            return reply.status(404).send({ error: "No such user" })
        }

        let noteIds = [];
        if (user.lastViewFiction) {
            noteIds = user.lastViewFiction
                .split(",")
                .map(id => Number(id.trim()))
                .filter(id => !isNaN(id));
        }

        noteIds = noteIds.filter(id => id !== parsedNoteId);
        noteIds.push(parsedNoteId)

        if (noteIds.length > 100) {
            noteIds.shift();
        }

        const updateNewVersion = noteIds.join(",");
        await prisma.user.update({
            where: { id: parsedUserId },
            data: { lastViewFiction: updateNewVersion }
        })
        reply.status(200).send({ message: "recorded", lastViewFiction: updateNewVersion })
    } catch (err) {
        if (process.env.NODE_ENV === "production") {
            console.error("Error recording last view fiction:", err);
        }
        reply.status(500).send({ error: "Error recording last view fiction" });
    }
}

const calculateWordCount = (text) => {
    if (!text) return 0;
    const cleanText = text
        .replace(/#{1,6}\s*/g, '') // Remove headers
        .replace(/[-*+]\s/g, '') // Remove unordered list markers
        .replace(/\d+\.\s/g, '') // Remove ordered list markers
        .replace(/```.*?\n/g, '') // Remove code block opening fence
        .replace(/```/g, '') // Remove closing fence
        .replace(/>/g, '') // Remove quote markers
        .replace(/\/\/\s*/g, ' ') // Remove // comment marker, keep content
        .replace(/`([^`]+)`/g, '$1') // Keep inline code content
        .replace(/[*_~]{1,2}([^*_~]+)[*_~]{1,2}/g, '$1 ') // Keep bold, italic, strikethrough content
        .replace(/#{1,6}/g, '') // Remove standalone headers
        .replace(/[-*+]+/g, '') // Remove standalone list markers
        .replace(/---+/g, '') // Remove horizontal rules
        .replace(/[.,;:!?"'()]+/g, ' ') // Replace punctuation with space
        .replace(/\s+/g, ' ') // Normalize spaces
        .trim();
    const words = cleanText.split(/\s+/).filter(word => word.length > 0);
    // console.log('Words:', words);
    return words.length;
};

export const getAllNotesAcrossCollections = async (req, reply) => {
    try {
        const {
            page = 1,
            pageSize = 10,
            title,
            author,
            genre,
            labels,
            twLim,
            love,
            sortBy = "updatedAt",
            sortOrder = "desc",
        } = req.query;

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
            where.story = {
                ...where.story,
                author: { display: { contains: author } },
            };
        }
        if (genre) {
            where.story = {
                ...where.story,
                genre: { equals: genre },
            };
        }
        if (labels) {
            const labelArray = labels.split(",").map((l) => l.trim()).filter((l) => l);
            where.labels = { some: { name: { in: labelArray } } };
        }
        if (!isNaN(minTwLim)) {
            where.wordCount = { gte: minTwLim };
        }
        if (!isNaN(minLove)) {
            where.story = {
                ...where.story,
                story_emotion: { some: { like: { not: null } } },
            };
        }

        const orderBy = {};
        if (sortBy === "title") {
            orderBy.title = sortOrder;
        } else if (sortBy === "createdAt" || sortBy === "updatedAt") {
            orderBy[sortBy] = sortOrder;
        }

        const totalCount = await prisma.writing.count({ where });

        const notes = await prisma.writing.findMany({
            where,
            select: {
                id: true,
                title: true,
                createdAt: true,
                updatedAt: true,
                storyId: true,
                live: true,
                wordCount: true,
                free: true,
                story: {
                    include: {
                        author: { select: { display: true } },
                        story_emotion: { select: { like: true } },
                        labels: { select: { name: true } },
                    },
                },
                writing_view: true,
                labels: { select: { name: true } },
            },
            orderBy: sortBy === "popularity" ? {} : orderBy,
            skip: (pageNum - 1) * size,
            take: size,
        });

        const enrichedNotes = notes.map((note) => {
            const likeCount = note.story?.story_emotion?.filter((e) => e.like).length || 0;
            const viewCount = note.writing_view
                ? [...new Set(note.writing_view.flatMap((v) => v.finger.split(",").map(Number)))].length
                : 0;
            const meetsLoveFilter = isNaN(minLove) || likeCount >= minLove;
            return { ...note, likeCount, viewCount, meetsLoveFilter };
        });

        const filteredNotes = enrichedNotes.filter((note) => note.meetsLoveFilter);

        if (sortBy === "popularity") {
            filteredNotes.sort((a, b) =>
                sortOrder === "desc" ? b.viewCount - a.viewCount : a.viewCount - b.viewCount
            );
        }

        reply.send({
            notes: filteredNotes.map(({ meetsLoveFilter, ...rest }) => rest),
            pagination: {
                page: pageNum,
                pageSize: size,
                total: totalCount,
                totalPages: Math.ceil(totalCount / size),
            },
        });
    } catch (err) {
        if (process.env.NODE_ENV !== "production") {
            console.error("Error fetching notes:", {
                message: err.message,
                stack: err.stack,
                code: err.code,
                meta: err.meta,
            });
        }
        reply.status(500).send({ error: "Error fetching notes" });
    }
};

export const getAllNotes = async (req, reply) => {
    try {
        const { collectionId } = req.params;
        const {
            page = 1,
            pageSize = 10,
            title,
            labels,
            twLim,
            sortBy = "updatedAt",
            sortOrder = "desc",
        } = req.query;

        const pageNum = Number(page);
        const size = Number(pageSize);
        const minTwLim = Number(twLim);
        const collectionIdNum = Number(collectionId);

        if (isNaN(pageNum) || pageNum < 1 || isNaN(size) || size < 1 || isNaN(collectionIdNum)) {
            return reply.status(400).send({ error: "Invalid page, pageSize, or collectionId" });
        }

        const collection = await prisma.story.findUnique({
            where: { id: collectionIdNum },
        });
        if (!collection) {
            return reply.status(404).send({ error: "Collection not found" });
        }

        const where = { storyId: collectionIdNum };
        if (title && title.trim()) {
            where.title = { contains: title };
        }
        if (labels) {
            const labelArray = labels.split(",").map((l) => l.trim()).filter((l) => l);
            where.labels = { some: { name: { in: labelArray } } };
        }
        if (!isNaN(minTwLim)) {
            where.wordCount = { gte: minTwLim };
        }

        const orderBy = {};
        if (sortBy === "title") {
            orderBy.title = sortOrder;
        } else if (sortBy === "createdAt" || sortBy === "updatedAt") {
            orderBy[sortBy] = sortOrder;
        }

        const notes = await prisma.writing.findMany({
            where,
            select: {
                id: true,
                title: true,
                createdAt: true,
                updatedAt: true,
                storyId: true,
                live: true,
                wordCount: true,
                free: true,
                story: {
                    include: {
                        author: { select: { display: true } },
                    },
                },
                writing_view: true,
                labels: { select: { name: true } },
            },
            orderBy: sortBy === "popularity" ? {} : orderBy,
            skip: (pageNum - 1) * size,
            take: size,
        });

        const totalNotes = await prisma.writing.count({ where });

        const enrichedNotes = notes.map((note) => {
            const viewCount = note.writing_view
                ? [...new Set(note.writing_view.flatMap((v) => v.finger.split(",").map(Number)))].length
                : 0;
            return { ...note, viewCount };
        });

        if (sortBy === "popularity") {
            enrichedNotes.sort((a, b) =>
                sortOrder === "desc" ? b.viewCount - a.viewCount : a.viewCount - b.viewCount
            );
        }

        reply.send({
            notes: enrichedNotes,
            pagination: {
                page: pageNum,
                pageSize: size,
                total: totalNotes,
                totalPages: Math.ceil(totalNotes / size),
            },
        });
    } catch (err) {
        if (process.env.NODE_ENV !== "production") {
            console.error("Error fetching notes:", err);
        }
        reply.status(500).send({ error: "Error fetching notes" });
    }
};

export const getAllNotesFromOne = async (req, reply) => {
    try {
        const { display } = req.params;
        const {
            page = 1,
            pageSize = 10,
            title,
            genre,
            labels,
            twLim,
            sortBy = "updatedAt",
            sortOrder = "desc",
        } = req.query;

        const pageNum = Number(page);
        const size = Number(pageSize);
        const minTwLim = Number(twLim);

        if (isNaN(pageNum) || pageNum < 1 || isNaN(size) || size < 1) {
            return reply.status(400).send({ error: "Invalid page or pageSize" });
        }

        const user = await prisma.user.findUnique({
            where: { display },
            select: { id: true },
        });
        if (!user) {
            return reply.status(404).send({ error: `User with display '${display}' not found` });
        }

        const where = {
            story: {
                userId: user.id,
            },
        };
        if (title) {
            where.title = { contains: title };
        }
        if (genre) {
            where.story = {
                ...where.story,
                genre: { equals: genre },
            };
        }
        if (labels) {
            const labelArray = labels.split(",").map((l) => l.trim()).filter((l) => l);
            where.labels = { some: { name: { in: labelArray } } };
        }
        if (!isNaN(minTwLim)) {
            where.wordCount = { gte: minTwLim };
        }

        const orderBy = {};
        if (sortBy === "title") {
            orderBy.title = sortOrder;
        } else if (sortBy === "createdAt" || sortBy === "updatedAt") {
            orderBy[sortBy] = sortOrder;
        }

        const notes = await prisma.writing.findMany({
            where,
            select: {
                id: true,
                title: true,
                createdAt: true,
                updatedAt: true,
                storyId: true,
                live: true,
                wordCount: true,
                free: true,
                story: {
                    include: {
                        author: { select: { display: true } },
                    },
                },
                writing_view: true,
                labels: { select: { name: true } },
            },
            orderBy: sortBy === "popularity" ? {} : orderBy,
            skip: (pageNum - 1) * size,
            take: size,
        });

        const totalNotes = await prisma.writing.count({ where });

        const enrichedNotes = notes.map((note) => {
            const viewCount = note.writing_view
                ? [...new Set(note.writing_view.flatMap((v) => v.finger.split(",").map(Number)))].length
                : 0;
            return { ...note, viewCount };
        });

        if (sortBy === "popularity") {
            enrichedNotes.sort((a, b) =>
                sortOrder === "desc" ? b.viewCount - a.viewCount : a.viewCount - b.viewCount
            );
        }

        reply.send({
            notes: enrichedNotes,
            pagination: {
                page: pageNum,
                pageSize: size,
                total: totalNotes,
                totalPages: Math.ceil(totalNotes / size),
            },
        });
    } catch (err) {
        if (process.env.NODE_ENV !== "production") {
            console.error("Error fetching notes from one author:", {
                message: err.message,
                stack: err.stack,
                code: err.code,
                meta: err.meta,
            });
        }
        reply.status(500).send({ error: `Error fetching notes: ${err.message}` });
    }
};

export const getNote = async (req, reply) => {
    try {
        const { noteId } = req.params;
        const parsedNoteId = Number(noteId);
        if (isNaN(parsedNoteId)) {
            return reply.status(400).send({ error: "Invalid note ID" });
        }

        const freenote = await prisma.writing.findUnique({
            where: { id: parsedNoteId },
            select: {
                id: true,
                title: true,
                createdAt: true,
                updatedAt: true,
                wordCount: true,
                live: true,
                free: true,
            },
        });

        if (!freenote || freenote.free!==true) {
            if (!verifyAuth(req, reply)) return;
        }

        const note = await prisma.writing.findUnique({
            where: { id: parsedNoteId },
            select: {
                id: true,
                title: true,
                text: true,
                createdAt: true,
                updatedAt: true,
                wordCount: true,
                live: true,
                storyId: true,
                story: {
                    include: {
                        author: { select: { display: true } },
                        story_emotion: { select: { like: true } },
                    },
                },
                labels: { select: { name: true } },
                writing_view: true,
            },
        });

        if (!note) {
            if (process.env.NODE_ENV !== "production") {
                console.warn(`Note with ID ${parsedNoteId} not found`);
            }
            return reply.status(404).send({ error: "Note not found" });
        }

        const finalWordCount = calculateWordCount(note.text);
        if (finalWordCount !== note.wordCount) {
            await prisma.writing.update({
                where: { id: parsedNoteId },
                data: { wordCount: finalWordCount },
            });
        }

        const likeCount = note.story?.story_emotion?.filter((e) => e.like)?.length || 0;
        const viewCount = note.writing_view
            ? [...new Set(note.writing_view.flatMap((v) => v.finger.split(",").map(Number)))].length
            : 0;
        const response = { ...note, wordCount: finalWordCount, likeCount, viewCount };
        reply.send(response);
    } catch (err) {
        if (process.env.NODE_ENV !== "production") {
            console.error("Error fetching note:", err);
        }
        reply.status(500).send({ error: "Error fetching note" });
    }
};

export const createNote = async (req, reply) => {
    if (!verifyAuth(req, reply)) return;
    try {
        const { collectionId } = req.params;
        const { title, text, userId, labels } = req.body;
        if (!title || !userId) {
            return reply.status(400).send({ error: "Title and userId are required" });
        }
        const collectionIdNum = Number(collectionId);
        if (isNaN(collectionIdNum)) {
            return reply.status(400).send({ error: "Invalid collectionId" });
        }
        const collection = await prisma.story.findUnique({
            where: { id: collectionIdNum },
        });
        if (!collection) {
            return reply.status(404).send({ error: "Collection not found" });
        }
        if (collection.userId !== Number(userId)) {
            return reply.status(403).send({ error: "Forbidden: You are not the collection's author" });
        }
        const user = await prisma.user.findUnique({
            where: { id: Number(userId) },
        });
        if (!user) {
            return reply.status(401).send({ error: "Unauthorized: User not found" });
        }
        const wordCount = text ? calculateWordCount(text) : 0;

        // Process labels if provided
        let labelData = [];
        if (labels) {
            const labelArray = labels.split(",").map(l => l.trim()).filter(l => l);
            if (labelArray.length > 10) {
                return reply.status(400).send({ error: "Maximum 10 labels allowed" });
            }
            for (const label of labelArray) {
                if (!label || label.length > 80) {
                    return reply.status(400).send({ error: "Each label must be non-empty and up to 80 characters" });
                }
            }
            labelData = await Promise.all(
                labelArray.map(async (labelName) => {
                    const label = await prisma.label.upsert({
                        where: { name: labelName },
                        update: {},
                        create: { name: labelName },
                    });
                    return { id: label.id };
                })
            );
        }

        const newNote = await prisma.writing.create({
            data: {
                title,
                text: text || "",
                storyId: collectionIdNum,
                wordCount,
                live: false,
                labels: {
                    connect: labelData, // Connect the labels to the note
                },
            },
            include: {
                story: {
                    include: {
                        author: { select: { display: true } },
                        story_emotion: { select: { like: true } },
                    },
                },
                labels: { select: { name: true } },
            },
        });

        await prisma.story.update({
            where: { id: collectionIdNum },
            data: { numFree: { increment: 1 } },
        });

        // Broadcast note creation via WebSocket
        const fastify = req.server;
        if (fastify.websocket && fastify.websocket.clients) {
            fastify.websocket.clients.forEach(client => {
                if (client.readyState === 1) {
                    client.send(JSON.stringify({
                        type: "noteCreated",
                        noteId: newNote.id,
                        storyId: newNote.storyId,
                    }));
                }
            });
        } else {
            if (process.env.NODE_ENV !== "production") {
                console.warn("WebSocket not initialized or no clients available; skipping broadcast");
            }
        }
        reply.status(201).send({
            ...newNote,
            likeCount: newNote.story?.story_emotion?.filter(e => e.like)?.length || 0,
        });
    } catch (err) {
        if (process.env.NODE_ENV !== "production") {
            console.error("Error creating note:", err);
        }
        reply.status(500).send({ error: "Error creating note" });
    }
};

export const recordNoteView = async (req, reply) => {
    if (!verifyAuth(req, reply)) return;
    try {
        const { noteId } = req.params;
        const { userId } = req.body;

        if (!userId) {
            return reply.status(401).send({ error: "Unauthorized: User not authenticated" });
        }

        const parsedNoteId = Number(noteId);
        const parsedUserId = Number(userId);
        if (isNaN(parsedNoteId) || isNaN(parsedUserId)) {
            return reply.status(400).send({ error: "Invalid noteId or userId: Must be numbers" });
        }

        const note = await prisma.writing.findUnique({
            where: { id: parsedNoteId },
            select: { story: { select: { userId: true } } },
        });

        if (!note) {
            return reply.status(404).send({ error: "Note not found" });
        }

        const existingView = await prisma.writing_view.findFirst({
            where: { writingId: parsedNoteId },
        });

        // If no writing_view exists, create a new one with the current userId
        if (!existingView) {
            await prisma.writing_view.create({
                data: {
                    writingId: parsedNoteId,
                    finger: parsedUserId.toString(), // First reader's userId
                    updated: new Date(),
                    focused: 0,
                },
            });
        } else {
            // If writing_view exists, check if userId is already in finger
            const fingerArray = existingView.finger
                ? existingView.finger.split(",").map((id) => parseInt(id)).filter((id) => !isNaN(id))
                : [];

            if (!fingerArray.includes(parsedUserId)) {
                fingerArray.push(parsedUserId);
                const newFinger = fingerArray.join(",");

                await prisma.writing_view.update({
                    where: { writingId: parsedNoteId, id: existingView.id },
                    data: {
                        finger: newFinger,
                        updated: new Date(),
                    },
                });
            }
        }

        // Count unique viewers, excluding author if author exists
        const views = await prisma.writing_view.findMany({ where: { writingId: parsedNoteId } });
        const fingerIds = views
            .map((v) => (v.finger ? v.finger.split(",").map(Number).filter((id) => !isNaN(id)) : []))
            .flat();
        // console.log("fingerIds:", fingerIds);
        const viewCount = fingerIds.length;
        // console.log("Calculated viewCount:", viewCount);

        reply.status(200).send({ message: "View recorded", viewCount });
    } catch (err) {
        if (process.env.NODE_ENV === "production") {
            console.error("Error recording view:", err);
        }
        reply.status(500).send({ error: `Error recording view: ${err.message}` });
    }
};

export const getNoteWatchingCount = async (req, reply) => { //current
    try {
        const { noteId } = req.params;
        const parsedNoteId = Number(noteId);
        if (isNaN(parsedNoteId)) {
            return reply.status(400).send({ error: "Invalid noteId: Must be a number" });
        }

        const note = await prisma.writing.findUnique({
            where: { id: parsedNoteId },
            select: { id: true },
        });
        if (!note) {
            return reply.status(404).send({ error: "Note not found" });
        }

        const fastify = req.server;
        let watchingCount = 0;
        if (fastify.websocketServer && fastify.websocketServer.clients) {
            fastify.websocketServer.clients.forEach((client) => {
                if (client.readyState === 1 && client.noteId === parsedNoteId) {
                    watchingCount++;
                }
            });
        }
        // console.log("getNoteWatchingCount: noteId =", parsedNoteId, "watchingCount =", watchingCount);

        reply.send({ watchingCount });
    } catch (err) {
        // console.error("Error fetching watching count:", err);
        reply.status(500).send({ error: `Error fetching watching count: ${err.message}` });
    }
};

export const updateNote = async (req, reply) => {
    if (!verifyAuth(req, reply)) return;
    try {
        const { noteId } = req.params;
        const { title, text, userId } = req.body;
        if (!userId) {
            return reply.status(401).send({ error: "Unauthorized: User not authenticated" });
        }
        if (!title && !text) {
            return reply.status(400).send({ error: "At least one field (title or text) is required" });
        }
        const parsedUserId = Number(userId);
        if (isNaN(parsedUserId)) {
            return reply.status(400).send({ error: "Invalid userId: Must be a number" });
        }
        const note = await prisma.writing.findUnique({
            where: { id: Number(noteId) },
            select: { story: { select: { userId: true } } },
        });
        if (!note) {
            return reply.status(404).send({ error: "Note not found" });
        }
        if (note.story.userId !== userId) {
            return reply.status(403).send({ error: "Forbidden: You are not the collection's author" });
        }
        const wordCount = text ? calculateWordCount(text) : undefined;
        const updatedNote = await prisma.writing.update({
            where: { id: Number(noteId) },
            data: {
                title: title || undefined,
                text: text || undefined,
                wordCount: wordCount || undefined,
                updatedAt: new Date(),
            },
            include: {
                story: {
                    include: {
                        author: { select: { display: true } },
                        story_emotion: { select: { like: true } },
                    },
                },
            },
        });
        const fastify = req.server;
        if (fastify.websocket && fastify.websocket.clients) {
            fastify.websocket.clients.forEach(client => {
                if (client.readyState === 1) {
                    client.send(JSON.stringify({
                        type: "noteUpdated",
                        noteId: Number(noteId),
                        storyId: updatedNote.storyId,
                    }));
                }
            });
        } else {
            if (process.env.NODE_ENV !== "production") {
                console.warn("WebSocket not initialized or no clients available; skipping broadcast");
            }
        }
        reply.send({
            ...updatedNote,
            likeCount: updatedNote.story?.story_emotion?.filter(e => e.like)?.length || 0,
        });
    } catch (err) {
        console.error("Error updating note:", err);
        reply.status(500).send({ error: "Error updating note" });
    }
};

export const autoSaveNote = async (req, reply) => {
    if (!verifyAuth(req, reply)) return;
    try {
        const { noteId, collectionId } = req.params;
        const { text, title, labels } = req.body;
        if (!text && !title && !labels) {
            return reply.status(400).send({ error: "Text field is required for auto-save" });
        }
        const wordCount = text ? calculateWordCount(text) : undefined;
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
        const updatedNote = await prisma.writing.update({
            where: { id: Number(noteId), story: { id: Number(collectionId) } },
            data: {
                title: title || undefined,
                text: text || undefined,
                wordCount: wordCount || undefined,
                updatedAt: new Date(),
                labels: {
                    set: [],
                    connectOrCreate: labelArray.map((name) => ({
                        where: { name },
                        create: { name },
                    })),
                },
            },
        });
        const fastify = req.server;
        if (fastify.websocket && fastify.websocket.clients) {
            fastify.websocket.clients.forEach(client => {
                if (client.readyState === 1) {
                    client.send(JSON.stringify({
                        type: "noteUpdated",
                        noteId: Number(noteId),
                        storyId: updatedNote.storyId,
                    }));
                }
            });
        } else {
            if (process.env.NODE_ENV !== "production") {
                console.warn("WebSocket not initialized or no clients available; skipping broadcast");
            }
        }
        reply.send(updatedNote);
    } catch (err) {
        console.error("Error auto-saving note:", err);
        reply.status(500).send({ error: "Error auto-saving note" });
    }
};

export const deleteNote = async (req, reply) => {
    if (!verifyAuth(req, reply)) return;
    try {
        const { noteId, collectionId } = req.params;
        const { userId } = req.body; // Destructure userId from req.body
        if (!userId) {
            return reply.status(401).send({ error: "Unauthorized: User not authenticated" });
        }
        const parsedUserId = Number(userId);
        if (isNaN(parsedUserId)) {
            return reply.status(400).send({ error: "Invalid userId: Must be a number" });
        }
        const note = await prisma.writing.findUnique({
            where: { id: Number(noteId) },
            select: { story: { select: { userId: true, id: true } } },
        });
        if (!note) {
            return reply.status(404).send({ error: "Note not found" });
        }
        if (note.story.userId !== parsedUserId) {
            return reply.status(403).send({ error: "Forbidden: You are not the author" });
        }
        if (note.story.id !== Number(collectionId)) {
            return reply.status(400).send({ error: "Note does not belong to this collection" });
        }
        await prisma.writing.delete({ where: { id: Number(noteId) } });
        const fastify = req.server;
        if (fastify.websocket && fastify.websocket.clients) {
            fastify.websocket.clients.forEach(client => {
                if (client.readyState === 1) {
                    client.send(JSON.stringify({
                        type: "noteDeleted",
                        noteId: Number(noteId),
                        storyId: Number(collectionId),
                    }));
                }
            });
        } else {
            if (process.env.NODE_ENV !== "production") {
                console.warn("WebSocket not initialized or no clients available; skipping broadcast");
            }
        }
        reply.send({ message: "Note deleted successfully" });
    } catch (err) {
        console.error("Error deleting note:", err);
        reply.status(500).send({ error: "Error deleting note" });
    }
};