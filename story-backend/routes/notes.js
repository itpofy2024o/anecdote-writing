import { getAllNotesAcrossCollections, getAllNotes, getNote, createNote, updateNote, deleteNote, autoSaveNote } from "../controllers/notes.js";
import { getAllNotesFromOne } from "../controllers/notes.js";
import { recordNoteView } from "../controllers/notes.js";
import { getNoteWatchingCount } from "../controllers/notes.js";
import { lastViewFiction } from "../controllers/notes.js";

export default async function (fastify, opts) {
    fastify.get("/", getAllNotesAcrossCollections);
    fastify.get("/:collectionId", getAllNotes);
    fastify.get("/one/:noteId", getNote);
    fastify.post("/one/:noteId/view", recordNoteView);
    fastify.post("/one/:noteId/watch", getNoteWatchingCount);
    fastify.post("/:collectionId", createNote);
    fastify.put("/one/:noteId", updateNote);
    fastify.get("/author/:display", getAllNotesFromOne);
    fastify.patch("/:collectionId/:noteId/autosave", autoSaveNote);
    fastify.delete("/:collectionId/:noteId", deleteNote);
    fastify.post("/one/:noteId/lastViewArray", lastViewFiction);
}