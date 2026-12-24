import { COOKIE_NAME } from "@shared/const";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as audius from "./audius";
import * as jamendo from "./jamendo";
import { getLibrary, librarySchema, saveLibrary } from "./library";

const GENRES = ["Electronic", "Hip-Hop/Rap", "Lo-Fi", "House", "Techno", "R&B/Soul", "Pop", "Rock", "Ambient"] as const;

function mergeTracks(...groups: audius.Track[][]): audius.Track[] {
  const seen = new Set<string>();
  return groups
    .flat()
    .filter(track => {
      if (seen.has(track.id)) return false;
      seen.add(track.id);
      return true;
    })
    .sort((a, b) => (Date.parse(b.releaseDate ?? "") || 0) - (Date.parse(a.releaseDate ?? "") || 0));
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  library: router({
    get: protectedProcedure.query(async ({ ctx }) => getLibrary(ctx.user.id)),
    save: protectedProcedure
      .input(librarySchema)
      .mutation(async ({ ctx, input }) => {
        const revision = await saveLibrary(ctx.user.id, input);
        return { revision, savedAt: Date.now() };
      }),
  }),

  music: router({
    genres: publicProcedure.query(() => GENRES),

    trending: publicProcedure
      .input(z.object({ time: z.enum(["week", "month", "year"]).default("week") }).optional())
      .query(({ input }) => audius.trendingTracks({ time: input?.time ?? "week", limit: 40 })),

    latest: publicProcedure.query(async () => {
      const [audiusTracks, jamendoTracks] = await Promise.all([
        audius.latestTracks({ limit: 28 }),
        jamendo.isConfigured() ? jamendo.latestTracks(24) : Promise.resolve([]),
      ]);
      return mergeTracks(audiusTracks, jamendoTracks).slice(0, 40);
    }),

    underground: publicProcedure.query(() => audius.undergroundTracks(24)),

    trendingPlaylists: publicProcedure.query(() => audius.trendingPlaylists(12)),

    genre: publicProcedure
      .input(z.object({ genre: z.string().min(1).max(60) }))
      .query(({ input }) => audius.trendingTracks({ genre: input.genre, time: "month", limit: 60 })),

    search: publicProcedure
      .input(z.object({ query: z.string().trim().max(120) }))
      .query(async ({ input }) => {
        if (!input.query) return { tracks: [], artists: [], playlists: [] };
        const [audiusResults, jamendoTracks] = await Promise.all([
          audius.searchAll(input.query),
          jamendo.isConfigured() ? jamendo.searchTracks(input.query) : Promise.resolve([]),
        ]);
        return {
          ...audiusResults,
          tracks: mergeTracks(audiusResults.tracks, jamendoTracks),
        };
      }),

    track: publicProcedure
      .input(z.object({ id: z.string().min(1).max(64) }))
      .query(({ input }) => (jamendo.isJamendoId(input.id) ? jamendo.getTrack(input.id) : audius.getTrack(input.id))),

    artist: publicProcedure
      .input(z.object({ id: z.string().min(1).max(64) }))
      .query(async ({ input }) => {
        const [artist, tracks, playlists] = await Promise.all([
          audius.getArtist(input.id),
          audius.artistTracks(input.id),
          audius.artistPlaylists(input.id),
        ]);
        return { artist, tracks, playlists };
      }),

    playlist: publicProcedure
      .input(z.object({ id: z.string().min(1).max(64) }))
      .query(async ({ input }) => {
        const [playlist, tracks] = await Promise.all([
          audius.getPlaylist(input.id),
          audius.playlistTracks(input.id),
        ]);
        return { playlist, tracks };
      }),
  }),
});

export type AppRouter = typeof appRouter;
