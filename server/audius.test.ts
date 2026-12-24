import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";

function caller() {
  return appRouter.createCaller({ user: null, req: {} as never, res: {} as never, reqId: "test" } as never);
}

describe("music router (live Audius API)", () => {
  it("returns full-length, streamable trending tracks", async () => {
    const tracks = await caller().music.trending({ time: "week" });
    expect(tracks.length).toBeGreaterThan(0);
    const t = tracks[0];
    expect(t.id).toBeTruthy();
    expect(t.title).toBeTruthy();
    expect(t.artist.name).toBeTruthy();
    expect(t.streamable).toBe(true);
    // Trending tracks are full songs, not 30s previews
    expect(tracks.filter(x => x.duration > 60).length).toBeGreaterThan(tracks.length / 2);
  }, 30_000);

  it("searches tracks, artists and playlists", async () => {
    const res = await caller().music.search({ query: "lofi" });
    expect(res.tracks.length).toBeGreaterThan(0);
    expect(res.artists.length).toBeGreaterThan(0);
  }, 30_000);

  it("returns empty results for an empty query", async () => {
    const res = await caller().music.search({ query: "   " });
    expect(res.tracks).toEqual([]);
  });

  it("loads a playlist with its tracks", async () => {
    const lists = await caller().music.trendingPlaylists();
    expect(lists.length).toBeGreaterThan(0);
    const detail = await caller().music.playlist({ id: lists[0].id });
    expect(detail.playlist.name).toBeTruthy();
    expect(detail.tracks.length).toBeGreaterThan(0);
  }, 30_000);
});
