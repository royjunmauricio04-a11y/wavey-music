import { describe, expect, it } from "vitest";
import { mergeLibraries } from "@shared/library";
import { librarySchema } from "./library";
import type { Track } from "../client/src/lib/music";

function track(id: string, title = id): Track {
  return {
    id,
    title,
    duration: 180,
    genre: "Lo-Fi",
    mood: null,
    plays: 0,
    favorites: 0,
    releaseDate: null,
    downloadable: false,
    streamable: true,
    artwork: null,
    artworkLarge: null,
    description: null,
    url: `https://audius.co/t/${id}`,
    artist: { id: "a1", name: "Artist", handle: "artist", avatar: null },
  };
}

describe("mergeLibraries", () => {
  it("unions liked songs, keeps the remote copy on conflict", () => {
    const merged = mergeLibraries(
      { liked: { a: track("a", "local-a") }, playlists: [], recent: [] },
      { liked: { a: track("a", "remote-a"), b: track("b") }, playlists: [], recent: [] },
    );
    expect(Object.keys(merged.liked).sort()).toEqual(["a", "b"]);
    expect(merged.liked.a.title).toBe("remote-a");
  });

  it("unions playlists by id and puts recently played newest first without duplicates", () => {
    const p1 = { id: "p1", name: "Local", trackIds: ["a"], tracks: { a: track("a") }, createdAt: 1 };
    const p2 = { id: "p2", name: "Remote", trackIds: ["b"], tracks: { b: track("b") }, createdAt: 2 };
    const merged = mergeLibraries(
      { liked: {}, playlists: [p1], recent: [track("x"), track("y")] },
      { liked: {}, playlists: [p2], recent: [track("y"), track("z")] },
    );
    expect(merged.playlists.map(p => p.id)).toEqual(["p2", "p1"]);
    expect(merged.recent.map(t => t.id)).toEqual(["y", "z", "x"]);
  });
});

describe("librarySchema", () => {
  it("accepts a valid library", () => {
    const res = librarySchema.safeParse({ liked: { a: track("a") }, playlists: [], recent: [] });
    expect(res.success).toBe(true);
  });
  it("rejects malformed tracks", () => {
    const res = librarySchema.safeParse({ liked: { a: { id: "a" } }, playlists: [], recent: [] });
    expect(res.success).toBe(false);
  });
});
