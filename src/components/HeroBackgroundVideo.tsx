"use client";

import { useEffect, useRef, useState } from "react";

interface HeroBackgroundVideoProps {
  desktopVideoSrc?: string;
  mobileVideoSrc?: string;
  desktopPosterSrc?: string;
  mobilePosterSrc?: string;
}

export function HeroBackgroundVideo({
  desktopVideoSrc = "/videos/hero-desktop.mp4",
  mobileVideoSrc = "/videos/hero-mobile.mp4",
  desktopPosterSrc = "/images/hero-desktop-cover.webp",
  mobilePosterSrc = "/images/hero-mobile-cover.webp",
}: HeroBackgroundVideoProps) {
  const [isDesktop, setIsDesktop] = useState<boolean | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => {
      setIsDesktop(mq.matches);
      setIsPlaying(false);
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || isDesktop === null) return;

    video.muted = true;
    video.defaultMuted = true;

    if (video.readyState >= 3 && !video.paused) {
      setIsPlaying(true);
      return;
    }

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Keep cover image visible if autoplay is blocked by browser/power saver
      });
    }
  }, [isDesktop]);

  const activeVideoSrc = isDesktop ? desktopVideoSrc : mobileVideoSrc;
  const activePosterSrc = isDesktop ? desktopPosterSrc : mobilePosterSrc;

  return (
    <div
      className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* Cover photo shown while video is loading; removed once autoplay starts */}
      {!isPlaying && (
        <>
          <img
            src={mobilePosterSrc}
            alt=""
            width={720}
            height={1280}
            loading="eager"
            fetchPriority="high"
            decoding="sync"
            className="block md:hidden absolute inset-0 w-full h-full object-cover object-center"
          />
          <img
            src={desktopPosterSrc}
            alt=""
            width={1280}
            height={720}
            loading="eager"
            fetchPriority="high"
            decoding="sync"
            className="hidden md:block absolute inset-0 w-full h-full object-cover object-center"
          />
        </>
      )}

      {/* Active breakpoint looping muted autoplay video */}
      {isDesktop !== null && (
        <video
          key={activeVideoSrc}
          ref={videoRef}
          src={activeVideoSrc}
          poster={activePosterSrc}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          onPlaying={() => setIsPlaying(true)}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-300 ${
            isPlaying ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
    </div>
  );
}
