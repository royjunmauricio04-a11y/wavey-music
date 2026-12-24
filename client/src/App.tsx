import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppShell } from "@/components/wavey/AppShell";
import NotFound from "@/pages/NotFound";
import { lazy, Suspense, useEffect } from "react";
import { toast } from "sonner";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { loginErrorMessage } from "./const";
import { LibraryProvider } from "./contexts/LibraryContext";
import { PlayerProvider } from "./contexts/PlayerContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { PageLoading } from "./components/wavey/PageHeader";
import Home from "./pages/Home";

const Search = lazy(() => import("./pages/Search"));
const ArtistPage = lazy(() => import("./pages/Artist"));
const PlaylistPage = lazy(() => import("./pages/Playlist").then(m => ({ default: m.PlaylistPage })));
const GenrePage = lazy(() => import("./pages/Playlist").then(m => ({ default: m.GenrePage })));
const LibraryPage = lazy(() => import("./pages/Library").then(m => ({ default: m.LibraryPage })));
const LikedSongsPage = lazy(() => import("./pages/Library").then(m => ({ default: m.LikedSongsPage })));
const MyPlaylistPage = lazy(() => import("./pages/Library").then(m => ({ default: m.MyPlaylistPage })));
const DownloadsPage = lazy(() => import("./pages/Library").then(m => ({ default: m.DownloadsPage })));

function Router() {
  return (
    <AppShell>
      <Suspense fallback={<PageLoading />}>
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/search" component={Search} />
          <Route path="/genre/:name" component={GenrePage} />
          <Route path="/artist/:id" component={ArtistPage} />
          <Route path="/playlist/:id" component={PlaylistPage} />
          <Route path="/library" component={LibraryPage} />
          <Route path="/library/liked" component={LikedSongsPage} />
          <Route path="/library/playlist/:id" component={MyPlaylistPage} />
          <Route path="/downloads" component={DownloadsPage} />
          <Route path="/404" component={NotFound} />
          <Route component={NotFound} />
        </Switch>
      </Suspense>
    </AppShell>
  );
}

function App() {
  useEffect(() => {
    const message = loginErrorMessage();
    if (message) toast.error(message);
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster position="top-center" theme="dark" />
          <PlayerProvider>
            <LibraryProvider>
              <Router />
            </LibraryProvider>
          </PlayerProvider>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
