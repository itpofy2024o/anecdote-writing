import { getAllCollections, getCollection, createCollection, updateCollection, deleteCollection, recordCollectionEmotion } from "../controllers/collections.js";
import { getAllNotes } from "../controllers/notes.js";
import { getCollectionsByAuthor } from "../controllers/collections.js";

export default async function (fastify, opts) {
    fastify.get("/", getAllCollections);
    fastify.get("/:id", getCollection);
    fastify.get("/:collectionId/notes",getAllNotes);
    fastify.post("/", createCollection);
    fastify.put("/:id", updateCollection);
    fastify.delete("/:id", deleteCollection);
    fastify.get("/author/:username",getCollectionsByAuthor);
    fastify.post("/:id",recordCollectionEmotion)
}
