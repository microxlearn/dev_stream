"use client";

type StartupSplashProps = {
  isVisible: boolean;
};

export default function StartupSplash({ isVisible }: StartupSplashProps) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-black transition-all duration-700 ${
        isVisible ? "opacity-100" : "scale-[1.03] opacity-0"
      }`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.24),transparent_34%),radial-gradient(circle_at_bottom,rgba(59,130,246,0.2),transparent_28%)]" />

      <div className="relative px-6 text-center">
        <p className="text-xs uppercase tracking-[0.7em] text-cyan-200/70 sm:text-sm">
          Welcome
        </p>
        <h1 className="mt-4 text-5xl font-semibold uppercase tracking-[0.18em] text-white sm:text-7xl">
          Dev Stream TV
        </h1>
        <p className="mt-5 text-sm tracking-[0.35em] text-white/60 sm:text-base">
          Developed By Microx
        </p>
      </div>
    </div>
  );
}
