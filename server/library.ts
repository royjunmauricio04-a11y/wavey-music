import { eq } from "drizzle-orm";
import { z } from "zod";
import { userLibraries } from "../drizzle/schema";
import { getDb } from "./db";

export const trackSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().max(300),
  duration: z.number().nonnegative(),
  genre: z.string().max(80).nullable(),
  mood: z.string().max(80).nullable(),
  plays: z.number(),
  favorites: z.number(),
  releaseDate: z.string().max(40).nullable(),
  downloadable: z.boolean(),
  streamable: z.boolean(),
  artwork: z.string().max(600).nullable(),
  artworkLarge: z.string().max(600).nullable(),
  description: z.string().max(5000).nullable(),
  url: z.string().max(600),
  artist: z.object({
    id: z.string().max(64),
    name: z.string().max(200),
    handle: z.string().max(200),
    avatar: z.string().max(600).nullable(),
  }),
});

export const playlistSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  trackIds: z.array(z.string().max(64)).max(2000),
  tracks: z.record(z.string().max(64), trackSchema),
  createdAt: z.number(),
});

export const librarySchema = z.object({
  liked: z.record(z.string().max(64), trackSchema).default({}),
  playlists: z.array(playlistSchema).max(500).default([]),
  recent: z.array(trackSchema).max(60).default([]),
});

export type LibraryData = z.infer<typeof librarySchema>;

export async function getLibrary(userId: number): Promise<{ data: LibraryData; revision: number } | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(userLibraries).where(eq(userLibraries.userId, userId)).limit(1);
  const row = rows[0];
  if (!row) return null;
  const parsed = librarySchema.safeParse(row.data);
  return { data: parsed.success ? parsed.data : { liked: {}, playlists: [], recent: [] }, revision: row.revision };
}

export async function saveLibrary(userId: number, data: LibraryData): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db
    .insert(userLibraries)
    .values({ userId, data, revision: 1 })
    .onDuplicateKeyUpdate({ set: { data, revision: sqlIncrement } });
  const current = await db.select({ revision: userLibraries.revision }).from(userLibraries).where(eq(userLibraries.userId, userId));
  return current[0]?.revision ?? 1;
}

/** Drizzle value for `revision = revision + 1` inside onDuplicateKeyUpdate. */
import { sql } from "drizzle-orm";
const sqlIncrement = sql`revision + 1`;

export { mergeLibraries } from "@shared/library";
