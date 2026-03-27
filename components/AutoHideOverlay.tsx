"use client";

import { useEffect, useState } from "react";

type AutoHideOverlayProps = {
  children: React.ReactNode;
  className?: string;
  durationMs?: number;
  hiddenClassName?: string;
  visibleClassName?: string;
};

export default function AutoHideOverlay({
  children,
  className = "",
  durationMs = 3000,
  hiddenClassName = "opacity-0",
  visibleClassName = "opacity-100",
}: AutoHideOverlayProps) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setIsVisible(false);
    }, durationMs);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [durationMs]);

  return (
    <div
      className={`${className} transition-all duration-700 ${
        isVisible ? visibleClassName : hiddenClassName
      }`}
    >
      {children}
    </div>
  );
}
