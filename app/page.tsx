"use client";

import { useRef, useState, useEffect } from "react";
import ButtonModal from "@/app/components/ButtonModal";
import Pagination from "@/app/components/Pagination";
import MusicPlayer, { MusicPlayerHandle } from "@/app/components/Musicplayer";
import StartScreen from "@/app/components/StartScreen";
import { supabase } from "@/lib/supabase";

const pages = [
  { id: 1, content: null },
  { id: 2, content: null },
  { id: 3, content: null },
];

export default function Home() {
  const [currentPage, setCurrentPage] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const musicRef = useRef<MusicPlayerHandle>(null);

  useEffect(() => {
    const initSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        await supabase.auth.signInAnonymously();
      }
    };
    initSession();
  }, []);

  const handleStart = () => {
    musicRef.current?.play();
    setIsClosing(true);
    setTimeout(() => setHasStarted(true), 350);
  };

  return (
    <main className="relative h-dvh w-full overflow-hidden text-white">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/bg.svg')" }}
      />
      <div className="absolute inset-0 bg-black/20" />

      {hasStarted && (
        <>
          <div className="relative h-full w-full">
            {pages[currentPage].content}
          </div>
          <Pagination
            currentPage={currentPage}
            totalPages={pages.length}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      <div className="absolute bottom-6 right-6 z-10 flex flex-col items-end gap-3">
        <MusicPlayer ref={musicRef} src="/sound.mp3" />
        {hasStarted && <ButtonModal currentPage={currentPage} startTour={hasStarted} />}
      </div>

      {!hasStarted && (
        <StartScreen isClosing={isClosing} onStart={handleStart} />
      )}
    </main>
  );
}