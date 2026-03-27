"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import Hls from "hls.js";

type PlayerProps = {
  channelName: string;
  streamUrl: string;
  activationTick: number;
  onPlaybackError?: (url: string, reason: string) => void;
};

export default function Player({
  channelName,
  streamUrl,
  activationTick,
  onPlaybackError,
}: PlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [showChannelDetails, setShowChannelDetails] = useState(true);

  const destroyPlayer = useEffectEvent(() => {
    hlsRef.current?.destroy();
    hlsRef.current = null;

    const video = videoRef.current;
    if (!video) {
      return;
    }

    video.pause();
    video.removeAttribute("src");
    video.load();
  });

  const reportPlaybackError = useEffectEvent((reason: string) => {
    console.error(`Playback error for ${streamUrl}: ${reason}`);
    onPlaybackError?.(streamUrl, reason);
  });

  const attemptPlayback = useEffectEvent(async () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    video.volume = 1;

    try {
      await video.play();
    } catch (error) {
      console.warn("Autoplay is waiting for user activation:", error);
    }
  });

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    let isUnmounted = false;

    destroyPlayer();

    const handleVideoError = () => {
      if (!isUnmounted) {
        reportPlaybackError("The browser could not play this stream.");
      }
    };

    const handleLoadedMetadata = () => {
      video.volume = 1;
    };

    video.addEventListener("error", handleVideoError);
    video.addEventListener("loadedmetadata", handleLoadedMetadata);

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = streamUrl;
      video.load();
      void attemptPlayback();
    } else if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
      });

      hlsRef.current = hls;
      hls.attachMedia(video);

      hls.on(Hls.Events.MEDIA_ATTACHED, () => {
        hls.loadSource(streamUrl);
      });

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        void attemptPlayback();
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        console.error("hls.js error:", data);

        if (!data.fatal) {
          return;
        }

        const reason = data.details || data.type || "Unknown HLS error";
        reportPlaybackError(reason);
        destroyPlayer();
      });
    } else {
      reportPlaybackError("HLS playback is not supported in this browser.");
    }

    return () => {
      isUnmounted = true;
      video.removeEventListener("error", handleVideoError);
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      destroyPlayer();
    };
  }, [streamUrl]);

  useEffect(() => {
    void attemptPlayback();
  }, [activationTick]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setShowChannelDetails(false);
    }, 3000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, []);

  return (
    <div className="relative h-full w-full bg-black">
      <video
        ref={videoRef}
        autoPlay
        className="h-full w-full object-cover"
        controls={false}
        playsInline
        preload="auto"
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black via-black/35 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black via-black/35 to-transparent" />

      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between p-5 transition-all duration-700 sm:p-8 ${
          showChannelDetails ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}
      >
        <div className="rounded-2xl border border-white/10 bg-black/40 px-4 py-3 backdrop-blur-md">
          <p className="text-[0.65rem] uppercase tracking-[0.35em] text-cyan-200/75">
            Live
          </p>
          <h1 className="mt-1 max-w-[18rem] text-lg font-semibold tracking-[0.08em] text-white sm:max-w-md sm:text-2xl">
            {channelName}
          </h1>
        </div>
      </div>
    </div>
  );
}
