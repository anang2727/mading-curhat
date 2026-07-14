"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

/**
 * Mini music player, styled to match the wood/game UI (same family as the
 * bottom pagination pill). No prev/next — just a play/pause toggle.
 *
 * Usage:
 *   <MusicPlayer src="/music/theme.mp3" />
 *
 * Can also be controlled from a parent (e.g. a "Start Now" gate) via ref:
 *   const musicRef = useRef<MusicPlayerHandle>(null);
 *   <MusicPlayer ref={musicRef} src="/sound.mp3" />
 *   ...
 *   musicRef.current?.play();
 */

export type MusicPlayerHandle = {
  play: () => void;
  pause: () => void;
};

type MusicPlayerProps = {
  /** Path to the audio file, e.g. "/music/theme.mp3" */
  src: string;
  /** Autoplay on mount (browsers may block this until user interacts) */
  autoPlay?: boolean;
  /** Loop the track */
  loop?: boolean;
  /** Initial volume 0–1 */
  defaultVolume?: number;
  /** Extra classes for positioning from the parent */
  className?: string;
};

const MusicPlayer = forwardRef<MusicPlayerHandle, MusicPlayerProps>(
  function MusicPlayer(
    { src, autoPlay = false, loop = true, defaultVolume = 0.6, className = "" },
    ref
  ) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const play = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  };

  const pause = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    setIsPlaying(false);
  };

  // expose play()/pause() so a parent (e.g. the "Start Now" gate) can
  // trigger playback from its own click handler
  useImperativeHandle(ref, () => ({ play, pause }));

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = defaultVolume;

    if (autoPlay) play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay, defaultVolume]);

  const togglePlay = () => {
    if (isPlaying) pause();
    else play();
  };

  return (
  <>
      {/* Audio tag ditaruh di luar button agar lebih stabil */}
      <audio ref={audioRef} src={src} loop={loop} preload="auto" />
      
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? "Pause music" : "Play music"}
        className={`cursor-pointer flex h-11 w-11 items-center justify-center rounded-full shadow-[0_4px_10px_rgba(0,0,0,0.45)] transition-transform active:scale-90 ${className}`}
        style={{
          background: "linear-gradient(180deg, #e8b968 0%, #c9862f 55%, #a8691f 100%)",
          border: "2px solid #7a4c1c",
        }}
      >
        {/* Ubah fill menjadi white agar ikon muncul jelas */}
        {isPlaying ? (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="#ffffff">
            <rect x="6" y="5" width="4" height="14" rx="1" />
            <rect x="14" y="5" width="4" height="14" rx="1" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="#ffffff">
            <path d="M7 5.5v13l12-6.5-12-6.5z" />
          </svg>
        )}
      </button>
    </>
  );
  }
);

export default MusicPlayer;