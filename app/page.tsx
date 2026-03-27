"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import AutoHideOverlay from "@/components/AutoHideOverlay";
import Player from "@/components/Player";
import Sidebar from "@/components/Sidebar";
import StartupSplash from "@/components/StartupSplash";
import type { Channel } from "@/lib/parseM3U";

type PlaylistResponse = {
  channels?: Channel[];
  error?: string;
};

function findNextIndex(channels: Channel[], currentIndex: number, direction: 1 | -1) {
  if (!channels.length) {
    return 0;
  }

  return (currentIndex + direction + channels.length) % channels.length;
}

function findRecoveryIndex(channels: Channel[], currentIndex: number, failedUrls: Set<string>) {
  if (!channels.length) {
    return -1;
  }

  for (let step = 1; step <= channels.length; step += 1) {
    const candidateIndex = (currentIndex + step) % channels.length;

    if (!failedUrls.has(channels[candidateIndex].url)) {
      return candidateIndex;
    }
  }

  return -1;
}

export default function HomePage() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showSidebar, setShowSidebar] = useState(false);
  const [sidebarIndex, setSidebarIndex] = useState(0);
  const [showStartupSplash, setShowStartupSplash] = useState(true);
  const [isStartupComplete, setIsStartupComplete] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [activationTick, setActivationTick] = useState(0);

  const fullscreenRequestedRef = useRef(false);
  const failedUrlsRef = useRef<Set<string>>(new Set());

  const activeChannel = channels[currentIndex] ?? null;
  const canRenderPlayer = Boolean(activeChannel) && isStartupComplete;
  const overlayKey = activeChannel?.url ?? "hud";
  const channelCountLabel = useMemo(() => {
    if (!channels.length) {
      return "00 / 00";
    }

    return `${String(currentIndex + 1).padStart(2, "0")} / ${String(channels.length).padStart(2, "0")}`;
  }, [channels.length, currentIndex]);

  const selectChannel = useCallback((index: number) => {
    if (!channels.length) {
      return;
    }

    const safeIndex = ((index % channels.length) + channels.length) % channels.length;
    const channel = channels[safeIndex];

    if (!channel) {
      return;
    }

    failedUrlsRef.current.delete(channel.url);
    setCurrentIndex(safeIndex);
    setSidebarIndex(safeIndex);
    setShowSidebar(false);
    setStatusMessage(null);
  }, [channels]);

  const openSidebar = useCallback(() => {
    setSidebarIndex(currentIndex);
    setShowSidebar(true);
  }, [currentIndex]);

  const closeSidebar = useCallback(() => {
    setShowSidebar(false);
  }, []);

  const moveSidebarSelection = useCallback((direction: 1 | -1) => {
    if (!channels.length) {
      return;
    }

    setSidebarIndex((previous) => findNextIndex(channels, previous, direction));
  }, [channels]);

  const handlePlaybackError = (failedUrl: string, reason: string) => {
    if (!channels.length) {
      return;
    }

    failedUrlsRef.current.add(failedUrl);

    const nextIndex = findRecoveryIndex(channels, currentIndex, failedUrlsRef.current);

    if (nextIndex === -1) {
      setStatusMessage("Playback failed on every available stream.");
      return;
    }

    setStatusMessage(`Skipping unavailable stream: ${reason}`);
    setCurrentIndex(nextIndex);
  };

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setShowStartupSplash(false);
    }, 2000);

    const completeTimer = window.setTimeout(() => {
      setIsStartupComplete(true);
    }, 2600);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(completeTimer);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadChannels() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const response = await fetch("/api/playlist", {
          cache: "no-store",
        });

        const data = (await response.json()) as PlaylistResponse;

        if (!response.ok) {
          throw new Error(data.error || "Unable to load channels.");
        }

        const nextChannels = data.channels ?? [];

        if (!nextChannels.length) {
          throw new Error("No playable channels were returned.");
        }

        if (!cancelled) {
          failedUrlsRef.current.clear();
          setChannels(nextChannels);
          setCurrentIndex(0);
          setSidebarIndex(0);
          setStatusMessage(null);
        }
      } catch (error) {
        if (!cancelled) {
          const message = error instanceof Error ? error.message : "Unable to load channels.";
          setErrorMessage(message);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadChannels();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const requestFullscreen = async () => {
      if (fullscreenRequestedRef.current || document.fullscreenElement) {
        return;
      }

      fullscreenRequestedRef.current = true;

      try {
        await document.documentElement.requestFullscreen();
      } catch (error) {
        console.warn("Fullscreen request was rejected:", error);
      }
    };

    const registerInteraction = () => {
      void requestFullscreen();
      setActivationTick((previous) => previous + 1);
    };

    const goToNextChannel = () => {
      if (!channels.length) {
        return;
      }

      selectChannel(findNextIndex(channels, currentIndex, 1));
    };

    const goToPreviousChannel = () => {
      if (!channels.length) {
        return;
      }

      selectChannel(findNextIndex(channels, currentIndex, -1));
    };

    const handlePointerDown = () => {
      registerInteraction();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      registerInteraction();

      if (!isStartupComplete) {
        return;
      }

      if (!channels.length) {
        return;
      }

      if (showSidebar) {
        if (event.key === "ArrowUp") {
          event.preventDefault();
          moveSidebarSelection(-1);
          return;
        }

        if (event.key === "ArrowDown") {
          event.preventDefault();
          moveSidebarSelection(1);
          return;
        }

        if (event.key === "ArrowLeft" || event.key === "Escape") {
          event.preventDefault();
          closeSidebar();
          return;
        }

        if (event.key === "ArrowRight" || event.key === "Enter") {
          event.preventDefault();
          selectChannel(sidebarIndex);
          return;
        }
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        goToNextChannel();
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goToPreviousChannel();
        return;
      }

      if (event.key === "Enter") {
        event.preventDefault();
        openSidebar();
        return;
      }

      if (event.key === "Escape") {
        closeSidebar();
      }
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    channels,
    closeSidebar,
    currentIndex,
    isStartupComplete,
    moveSidebarSelection,
    openSidebar,
    selectChannel,
    showSidebar,
    sidebarIndex,
  ]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-black text-white">
      {canRenderPlayer && activeChannel ? (
        <Player
          key={activeChannel.url}
          activationTick={activationTick}
          channelName={activeChannel.name}
          onPlaybackError={handlePlaybackError}
          streamUrl={activeChannel.url}
        />
      ) : isStartupComplete ? (
        <div className="flex h-full items-center justify-center bg-black">
          <div className="rounded-3xl border border-white/10 bg-white/5 px-8 py-7 text-center backdrop-blur-xl">
            <p className="text-[0.7rem] uppercase tracking-[0.35em] text-cyan-200/70">
              Dev TV
            </p>
            <h1 className="mt-3 text-2xl font-semibold tracking-[0.08em] text-white">
              {isLoading ? "Loading channels..." : "No video available"}
            </h1>
            <p className="mt-3 max-w-sm text-sm text-white/60">
              {errorMessage || "The player is waiting for a valid live stream playlist."}
            </p>
          </div>
        </div>
      ) : (
        <div className="h-full w-full bg-black" />
      )}

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(34,211,238,0.14),transparent_28%),radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.16),transparent_24%)]" />

      {isStartupComplete ? (
        <>
          <AutoHideOverlay
            key={`${overlayKey}-header`}
            className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-5 sm:p-8"
            hiddenClassName="-translate-y-4 opacity-0"
          >
            <div className="rounded-2xl border border-white/10 bg-black/35 px-4 py-3 backdrop-blur-md">
              <p className="text-[0.65rem] uppercase tracking-[0.35em] text-cyan-200/70">
                Dev TV
              </p>
              <p className="mt-1 text-sm tracking-[0.12em] text-white/75">
                Malayalam IPTV
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-right backdrop-blur-md">
              <p className="text-[0.65rem] uppercase tracking-[0.35em] text-cyan-200/70">
                Channel
              </p>
              <p className="mt-1 text-sm tracking-[0.18em] text-white/80">{channelCountLabel}</p>
            </div>
          </AutoHideOverlay>

          <div className="pointer-events-none absolute right-5 top-24 z-20 max-w-sm space-y-3 sm:right-8 sm:top-28">
            {statusMessage ? (
              <div className="rounded-2xl border border-amber-300/25 bg-black/45 px-4 py-3 text-sm text-amber-100/80 backdrop-blur-md">
                {statusMessage}
              </div>
            ) : null}

            <AutoHideOverlay
              key={`${overlayKey}-help`}
              className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white/65 backdrop-blur-md"
              hiddenClassName="translate-x-4 opacity-0"
            >
              <p>Enter: open menu / select</p>
              <p>Up / Down: browse menu</p>
              <p>Left / Right: close or surf</p>
            </AutoHideOverlay>
          </div>

          <Sidebar
            channels={channels}
            currentIndex={currentIndex}
            highlightedIndex={sidebarIndex}
            onChannelSelect={selectChannel}
            onClose={closeSidebar}
            showSidebar={showSidebar}
          />
        </>
      ) : null}

      {!isStartupComplete ? <StartupSplash isVisible={showStartupSplash} /> : null}
    </main>
  );
}
