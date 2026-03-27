"use client";

import { useEffect, useRef } from "react";

import type { Channel } from "@/lib/parseM3U";

type SidebarProps = {
  channels: Channel[];
  currentIndex: number;
  highlightedIndex: number;
  showSidebar: boolean;
  onChannelSelect: (index: number) => void;
  onClose: () => void;
};

export default function Sidebar({
  channels,
  currentIndex,
  highlightedIndex,
  showSidebar,
  onChannelSelect,
  onClose,
}: SidebarProps) {
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showSidebar) {
      return;
    }

    const highlightedButton = listRef.current?.querySelector<HTMLButtonElement>(
      `[data-highlighted="true"]`,
    );

    highlightedButton?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }, [highlightedIndex, showSidebar]);

  return (
    <div
      className={`fixed inset-0 z-30 transition duration-300 ${
        showSidebar ? "pointer-events-auto bg-black/35" : "pointer-events-none bg-transparent"
      }`}
    >
      <button
        aria-label="Close channel list"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        tabIndex={showSidebar ? 0 : -1}
        type="button"
      />

      <aside
        className={`absolute left-0 top-0 h-full w-[min(24rem,86vw)] border-r border-white/10 bg-black/60 shadow-2xl backdrop-blur-2xl transition duration-300 ${
          showSidebar ? "translate-x-0 opacity-100" : "-translate-x-full opacity-0"
        }`}
      >
        <div className="flex h-full flex-col">
          <div className="border-b border-white/10 px-5 py-5 sm:px-6">
            <p className="text-[0.65rem] uppercase tracking-[0.35em] text-cyan-200/70">
              Dev TV
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-[0.08em] text-white">
              Malayalam Channels
            </h2>
            <p className="mt-2 text-sm text-white/55">
              Use the arrow keys to surf live streams instantly.
            </p>
          </div>

          <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-3 py-3 sm:px-4">
            <ul className="space-y-2">
              {channels.map((channel, index) => {
                const isActive = index === currentIndex;
                const isHighlighted = index === highlightedIndex;

                return (
                  <li key={channel.url}>
                    <button
                      className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition duration-200 ${
                        isHighlighted
                          ? "border-cyan-200/70 bg-cyan-300/18 text-white shadow-[0_0_30px_rgba(34,211,238,0.18)]"
                          : isActive
                            ? "border-cyan-300/45 bg-cyan-300/12 text-white shadow-[0_0_30px_rgba(34,211,238,0.12)]"
                            : "border-white/5 bg-white/4 text-white/72 hover:border-white/15 hover:bg-white/8 hover:text-white"
                      }`}
                      data-highlighted={isHighlighted}
                      onClick={() => onChannelSelect(index)}
                      type="button"
                    >
                      <span className="line-clamp-2 pr-4 text-sm font-medium tracking-[0.04em]">
                        {channel.name}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-1 text-[0.65rem] uppercase tracking-[0.25em] ${
                          isHighlighted
                            ? "bg-cyan-100/18 text-cyan-50"
                            : isActive
                              ? "bg-cyan-300/16 text-cyan-100"
                              : "bg-white/8 text-white/45"
                        }`}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </aside>
    </div>
  );
}
