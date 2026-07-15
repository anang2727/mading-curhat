"use client";

import { useEffect, useRef, useState } from "react";
import { Caveat, IM_Fell_English_SC } from "next/font/google";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import { supabase } from "@/lib/supabase";

// Handwriting font for the letter body - feels like ink from a quill.
const handwriting = Caveat({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

// Old-fashioned display face for the letter's title.
const oldTitle = IM_Fell_English_SC({
  subsets: ["latin"],
  weight: "400",
});

type StickyNote = {
  id: string;
  text: string;
  color: string;
  x: number;
  y: number;
  rotate: number;
  page: number;
  user_id: string;
};

// Note size scales down on small screens so it never overwhelms a phone
// viewport, and scales back up on larger screens.
function getNoteSize() {
  if (typeof window === "undefined") return 64;
  const w = window.innerWidth;
  if (w < 380) return 48;
  if (w < 640) return 56;
  return 64;
}

const NOTE_GAP = 8; // minimum breathing room between notes, in px
const DEFAULT_COLORS = [
  "#f6d888", // parchment yellow (matches the reference note)
  "#bbf7d0", // leaf green
  "#fecdd3", // dusty rose
  "#bfdbfe", // sky blue
  "#e9d5ff", // lilac
];

// Shape of a row in the `sticky_notes` table (see SQL below).
type StickyNoteRow = {
  id: string;
  user_id: string;
  content: string;
  color: string | null;
  rotation: number | null;
  x: number | null;
  y: number | null;
  page: number | null;
  created_at: string | null;
};

function rowToNote(row: StickyNoteRow): StickyNote {
  return {
    id: row.id,
    text: row.content,
    color: row.color ?? DEFAULT_COLORS[0],
    x: row.x ?? 0,
    y: row.y ?? 0,
    rotate: row.rotation ?? 0,
    page: row.page ?? 0,
    user_id: row.user_id,
  };
}

function rectsOverlap(
  a: { x: number; y: number },
  b: { x: number; y: number },
  size: number
) {
  return (
    a.x < b.x + size + NOTE_GAP &&
    a.x + size + NOTE_GAP > b.x &&
    a.y < b.y + size + NOTE_GAP &&
    a.y + size + NOTE_GAP > b.y
  );
}

function getArtboardMargin() {
  if (typeof window === "undefined") return 20;
  return window.innerWidth < 640 ? 16 : 24;
}

function getArtboardBounds(size: number) {
  if (typeof window === "undefined") {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  }

  const margin = getArtboardMargin();
  const maxX = Math.max(0, window.innerWidth - size - margin);
  const maxY = Math.max(0, window.innerHeight - size - margin);
  return {
    minX: Math.min(margin, maxX),
    minY: Math.min(margin, maxY),
    maxX,
    maxY,
  };
}

function clampNotePosition(x: number, y: number, size: number) {
  const { minX, minY, maxX, maxY } = getArtboardBounds(size);
  return {
    x: Math.min(Math.max(minX, x), maxX),
    y: Math.min(Math.max(minY, y), maxY),
  };
}

// A blank sticky note: plain colored square, thick hand-drawn outline,
// and a torn strip of tape stuck across the top corner. Message content is
// intentionally never rendered here - the note only shows color + tape.
function NoteCard({ color }: { color: string }) {
  return (
    <div className="relative h-full w-full">
      {/* torn tape strip, poking out above the note */}
      <span
        aria-hidden
        className="absolute left-1/2 -top-[9px] -translate-x-1/2 z-10"
        style={{
          width: "34%",
          height: "38%",
          backgroundColor: "#f4f1e6",
          border: "1.5px solid #1a1a1a",
          clipPath:
            "polygon(0% 10%, 20% 2%, 40% 9%, 60% 1%, 80% 8%, 100% 0%, 100% 90%, 80% 98%, 60% 91%, 40% 99%, 20% 92%, 0% 100%)",
          transform: "rotate(-4deg)",
        }}
      />
      {/* note body */}
      <div
        className="relative h-full w-full rounded-[3px]"
        style={{
          backgroundColor: color,
          border: "2px solid #1a1a1a",
          boxShadow: "3px 4px 0 rgba(0,0,0,0.12), 5px 7px 10px rgba(0,0,0,0.28)",
        }}
      />
    </div>
  );
}

export default function ButtonModal({
  currentPage = 0,
  startTour = false,
}: {
  currentPage?: number;
  startTour?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [letter, setLetter] = useState("");

  const [placedNotes, setPlacedNotes] = useState<StickyNote[]>([]);
  const [pendingNote, setPendingNote] = useState<StickyNote | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragOffset = useRef({ dx: 0, dy: 0 });

  // the signed-in (anonymous) user's id, used to scope notes in Supabase
  const [userId, setUserId] = useState<string | null>(null);

  // note footprint, recalculated on resize so layout stays responsive
  const [noteSize, setNoteSize] = useState(64);

  // a placed note that's "tapped" - shows its Baca/Hapus actions
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  // a placed note currently open in the read-only viewer
  const [readingNote, setReadingNote] = useState<StickyNote | null>(null);

  const triggerButtonRef = useRef<HTMLButtonElement | null>(null);
  const driverRef = useRef<any>(null);

  useEffect(() => {
    if (!startTour || driverRef.current) return;

    const introDriver = driver({
      showProgress: false,
      allowClose: true,
      overlayClickBehavior: "close",
      steps: [
        {
          element: triggerButtonRef.current ?? undefined,
          popover: {
            title: "Buat surat",
            description: "Klik tombol ini untuk membuka kertas surat baru.",
            side: "top",
            // No Next/Previous/Done buttons - this step only advances
            // when the user actually clicks the highlighted button.
            showButtons: [],
          },
        },
      ],
      onDestroyed: () => {
        driverRef.current = null;
      },
    });

    driverRef.current = introDriver;
    introDriver.drive();

    return () => {
      introDriver.destroy();
      driverRef.current = null;
    };
  }, [startTour]);



  // ---- load sticky notes from Supabase for the current (anonymous) user ----
  useEffect(() => {
    setNoteSize(getNoteSize());

    const loadNotes = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user?.id ?? null;
      setUserId(uid);

      const { data, error } = await supabase
        .from("sticky_notes")
        .select("*")
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Gagal memuat sticky notes:", error.message);
        return;
      }

      const size = getNoteSize();
      // keep everything on-screen even if the window shrank since last visit
      const clamped = (data as StickyNoteRow[]).map((row) => {
        const note = rowToNote(row);
        const { x, y } = clampNotePosition(note.x, note.y, size);
        return { ...note, x, y };
      });
      setPlacedNotes(clamped);
    };

    loadNotes();
  }, []);

  // ---- keep notes on-screen and correctly sized as the viewport changes ----
  useEffect(() => {
    let resizeTimer: ReturnType<typeof setTimeout>;
    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const size = getNoteSize();
        setNoteSize(size);
        setPlacedNotes((prev) =>
          prev.map((n) => {
            const { x, y } = clampNotePosition(n.x, n.y, size);
            return { ...n, x, y };
          })
        );
      }, 150);
    };
    window.addEventListener("resize", handleResize);
    return () => {
      clearTimeout(resizeTimer);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // Lock page scroll while the letter modal (write or read) is open, and allow Esc to close it.
  useEffect(() => {
    if (!isOpen && !readingNote) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        setReadingNote(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, readingNote]);

  // ---- seal the letter -> spawn a draggable sticky note on THIS page only ----
  const handleSeal = () => {
    if (!letter.trim()) return;
    const start = clampNotePosition(
      window.innerWidth / 2 - noteSize / 2,
      window.innerHeight / 2 - noteSize / 2,
      noteSize
    );
    setPendingNote({
      id: `${Date.now()}`,
      text: letter,
      color: DEFAULT_COLORS[Math.floor(Math.random() * DEFAULT_COLORS.length)],
      x: start.x,
      y: start.y,
      rotate: Math.random() * 8 - 4,
      page: currentPage,
      user_id: userId ?? "",
    });
    setIsOpen(false);
  };

  // ---- dragging the pending note ----
  const onPointerDown = (e: React.PointerEvent) => {
    if (!pendingNote) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragOffset.current = {
      dx: e.clientX - pendingNote.x,
      dy: e.clientY - pendingNote.y,
    };
    setIsDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !pendingNote) return;
    const next = clampNotePosition(
      e.clientX - dragOffset.current.dx,
      e.clientY - dragOffset.current.dy,
      noteSize
    );
    setPendingNote({ ...pendingNote, x: next.x, y: next.y });
  };

  const onPointerUp = () => setIsDragging(false);

  const isBlocked =
    !!pendingNote &&
    placedNotes
      .filter((n) => n.page === pendingNote.page)
      .some((n) => rectsOverlap(pendingNote, n, noteSize));

  const handlePlace = async () => {
    if (!pendingNote || isBlocked || !userId) return;

    // optimistic UI: show the note immediately, replace its id once saved
    const optimistic = pendingNote;
    setPlacedNotes((prev) => [...prev, optimistic]);
    setPendingNote(null);
    setLetter("");

    const { data, error } = await supabase
      .from("sticky_notes")
      .insert({
        user_id: userId,
        content: optimistic.text,
        color: optimistic.color,
        rotation: Math.round(optimistic.rotate),
        x: optimistic.x,
        y: optimistic.y,
        page: optimistic.page,
      })
      .select()
      .single();

    if (error || !data) {
      console.error("Gagal menyimpan sticky note:", error?.message);
      // roll back the optimistic note if the save failed
      setPlacedNotes((prev) => prev.filter((n) => n.id !== optimistic.id));
      return;
    }

    // swap the temporary client-side id for the real database id
    setPlacedNotes((prev) =>
      prev.map((n) => (n.id === optimistic.id ? rowToNote(data as StickyNoteRow) : n))
    );
  };

  const handleCancelPlacement = () => {
    setPendingNote(null);
    setLetter("");
  };

  const handleDeleteNote = async (id: string) => {
    // optimistic UI: remove immediately, restore if the delete fails
    const previous = placedNotes;
    setPlacedNotes((prev) => prev.filter((n) => n.id !== id));
    setSelectedNoteId((cur) => (cur === id ? null : cur));
    setReadingNote((cur) => (cur?.id === id ? null : cur));

    const { error } = await supabase.from("sticky_notes").delete().eq("id", id);
    if (error) {
      console.error("Gagal menghapus sticky note:", error.message);
      setPlacedNotes(previous);
    }
  };

  const notesOnThisPage = placedNotes.filter((n) => n.page === currentPage);

  return (
    <>
      {/* ---------- Leafy green trigger button (bottom-right) ---------- */}
      <button
        ref={triggerButtonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => {
          if (driverRef.current) {
            driverRef.current.destroy();
            driverRef.current = null;
          }
          setIsOpen(true);
        }}
        className=" cursor-pointer
          group relative z-40
          flex items-center gap-2
          rounded-2xl
          border-2 border-[#1f3a17]
          px-4 py-3 sm:px-5 sm:py-3.5
          shadow-[0_5px_0_#16290f,0_10px_18px_rgba(0,0,0,0.5)]
          active:shadow-[0_2px_0_#16290f,0_4px_8px_rgba(0,0,0,0.5)]
          active:translate-y-0.75
          transition-all duration-150
          hover:brightness-110
          focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bfe38a]
        "
        style={{
          backgroundImage:
            "linear-gradient(180deg, #8fc857 0%, #5f9c34 45%, #47792a 55%, #325417 100%)",
        }}
      >
        {/* glossy top highlight */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-1 top-1 h-1/2 rounded-xl opacity-40"
          style={{
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.85), rgba(255,255,255,0))",
          }}
        />
        {/* subtle leaf-vein texture */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-2xl opacity-25"
          style={{
            backgroundImage:
              "repeating-linear-gradient(115deg, rgba(255,255,255,0.15) 0px, rgba(255,255,255,0.15) 1px, transparent 1px, transparent 10px)",
          }}
        />
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          className="relative drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]"
        >
          <path
            d="M20 4c-8 0-14 5-14 13 0 1 .1 2 .3 3M20 4c0 8-5 14-13 14-1 0-2-.1-3-.3M20 4L6 18"
            stroke="#eefbdd"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="relative hidden sm:inline text-[#eefbdd] font-semibold tracking-wide drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]">
          Tulis Surat
        </span>
      </button>

      {/* ---------- Letter-writing modal ---------- */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Surat tua"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          style={{ animation: "letterFadeIn 180ms ease-out" }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOpen(false);
          }}
        >
          {/* backdrop */}
          <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" />

          {/* outer wrapper: carries rotation + houses decorations that must
              NOT be clipped by the paper's jagged edge (close button, burn marks) */}
          <div
            className="relative w-full max-w-md sm:max-w-lg -rotate-1"
            style={{ animation: "letterPopIn 220ms cubic-bezier(.2,.8,.3,1.2)" }}
          >
            {/* burnt / torn corner accents */}
            <span
              aria-hidden
              className="pointer-events-none absolute -top-2 -left-2 h-10 w-10 sm:h-14 sm:w-14 rounded-full z-10"
              style={{
                background:
                  "radial-gradient(circle, rgba(60,35,10,0.55), transparent 70%)",
              }}
            />
            <span
              aria-hidden
              className="pointer-events-none absolute -bottom-3 -right-3 h-14 w-14 sm:h-20 sm:w-20 rounded-full z-10"
              style={{
                background:
                  "radial-gradient(circle, rgba(60,35,10,0.5), transparent 70%)",
              }}
            />

            {/* wax seal close button - sits outside the paper's clip-path so it never gets cropped */}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Tutup surat"
              className=" cursor-pointer
                absolute -top-3 -right-3 sm:-top-4 sm:-right-4
                h-11 w-11 sm:h-12 sm:w-12
                rounded-full
                border border-[#3a0d10]
                flex items-center justify-center
                shadow-[0_3px_0_#3a0d10,0_6px_10px_rgba(0,0,0,0.5)]
                active:shadow-[0_1px_0_#3a0d10,0_2px_4px_rgba(0,0,0,0.5)]
                active:translate-y-0.5
                transition-all
                z-20
              "
              style={{
                backgroundImage:
                  "radial-gradient(circle at 35% 30%, #b5424a, #7a2027 60%, #5c151b 100%)",
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                className="text-[#f0d9b0]"
              >
                <path
                  d="M5 5l14 14M19 5L5 19"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            {/* the paper itself: fixed max-height, single internal scroll area (textarea) */}
            <div
              className="relative flex flex-col"
              style={{
                height: "min(82vh, 640px)",
                padding: "clamp(20px, 5vw, 40px)",
                backgroundColor: "#e6d6ab",
                backgroundImage: `
                  radial-gradient(ellipse 180px 120px at 88% 8%, rgba(120,80,30,0.35), transparent 60%),
                  radial-gradient(ellipse 140px 100px at 6% 92%, rgba(90,60,20,0.30), transparent 65%),
                  radial-gradient(ellipse 90px 70px at 20% 15%, rgba(120,80,30,0.18), transparent 70%),
                  radial-gradient(circle at 50% 50%, rgba(255,250,230,0.5), rgba(200,175,120,0.15) 70%),
                  repeating-linear-gradient(0deg, rgba(90,60,20,0.05) 0px, rgba(90,60,20,0.05) 1px, transparent 1px, transparent 3px)
                `,
                boxShadow:
                  "0 25px 50px -12px rgba(0,0,0,0.6), inset 0 0 60px rgba(80,50,10,0.25), inset 0 0 3px rgba(0,0,0,0.4)",
                clipPath:
                  "polygon(1% 3%, 8% 0%, 20% 1%, 34% 0%, 48% 1.5%, 61% 0%, 76% 1%, 90% 0%, 99% 2%, 100% 12%, 99% 26%, 100% 41%, 99% 55%, 100% 69%, 99% 83%, 100% 92%, 96% 98%, 84% 100%, 70% 99%, 55% 100%, 41% 99%, 27% 100%, 13% 99%, 3% 100%, 0% 90%, 1% 76%, 0% 62%, 1% 47%, 0% 33%, 1% 19%, 0% 9%)",
              }}
            >
              <h2
                className={`${oldTitle.className} shrink-0 text-center text-2xl sm:text-3xl text-[#3a2717] tracking-wide mb-1`}
                style={{ textShadow: "0 1px 0 rgba(255,255,255,0.3)" }}
              >
                Sepucuk Surat Tua
              </h2>
              <p className="shrink-0 text-center text-[#5c4a30] text-xs sm:text-sm italic mb-4 sm:mb-6">
                kertasnya lapuk, tintanya nyaris pudar&hellip;
              </p>

              <textarea
                id="letter-textarea"
                value={letter}
                onChange={(e) => setLetter(e.target.value)}
                placeholder="Tulis pesanmu di sini, seperti bisikan dari masa lalu..."
                className={`
                  no-scrollbar
                  ${handwriting.className}
                  flex-1 min-h-35
                  w-full resize-none
                  bg-transparent outline-none
                  text-[#2c1e10]
                  placeholder:text-[#7a6644]
                  text-xl sm:text-2xl leading-8 sm:leading-9
                `}
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(transparent, transparent 34px, rgba(90,60,20,0.35) 35px)",
                  lineHeight: "35px",
                  paddingTop: "2px",
                }}
              />

              <div className="shrink-0 mt-3 sm:mt-5 flex items-center justify-between gap-3">
                <span className={`${handwriting.className} text-[#6b5636] text-sm sm:text-base`}>
                  {letter.length} huruf tertulis
                </span>
                <button
                  type="button"
                  onClick={handleSeal}
                  disabled={!letter.trim()}
                  className={`
                    ${oldTitle.className} cursor-pointer
                    rounded-sm px-4 py-2 sm:px-5 sm:py-2.5
                    text-sm sm:text-base tracking-wide
                    border border-[#3d2712]
                    shadow-[0_4px_0_#2a1a0c,0_7px_10px_rgba(0,0,0,0.4)]
                    active:shadow-[0_1px_0_#2a1a0c,0_2px_4px_rgba(0,0,0,0.4)]
                    active:translate-y-0.75
                    text-[#f6e6c4]
                    transition-all
                    disabled:opacity-40 disabled:pointer-events-none
                  `}
                  style={{
                    backgroundImage:
                      "linear-gradient(180deg, #c99a5f 0%, #a87641 45%, #7a5128 55%, #5c3a1a 100%)",
                  }}
                >
                  Segel &amp; Simpan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------- Read-only letter viewer (opened via the "Baca" button) ---------- */}
      {readingNote && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Membaca surat"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          style={{ animation: "letterFadeIn 180ms ease-out" }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setReadingNote(null);
          }}
        >
          {/* backdrop */}
          <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" />

          <div
            className="relative w-full max-w-md sm:max-w-lg rotate-1"
            style={{ animation: "letterPopIn 220ms cubic-bezier(.2,.8,.3,1.2)" }}
          >
            {/* burnt / torn corner accents */}
            <span
              aria-hidden
              className="pointer-events-none absolute -top-2 -left-2 h-10 w-10 sm:h-14 sm:w-14 rounded-full z-10"
              style={{
                background:
                  "radial-gradient(circle, rgba(60,35,10,0.55), transparent 70%)",
              }}
            />
            <span
              aria-hidden
              className="pointer-events-none absolute -bottom-3 -right-3 h-14 w-14 sm:h-20 sm:w-20 rounded-full z-10"
              style={{
                background:
                  "radial-gradient(circle, rgba(60,35,10,0.5), transparent 70%)",
              }}
            />

            {/* wax seal close button - the ONLY control in this view, it's read-only */}
            <button
              type="button"
              onClick={() => setReadingNote(null)}
              aria-label="Tutup surat"
              className=" cursor-pointer
                absolute -top-3 -right-3 sm:-top-4 sm:-right-4
                h-11 w-11 sm:h-12 sm:w-12
                rounded-full
                border border-[#3a0d10]
                flex items-center justify-center
                shadow-[0_3px_0_#3a0d10,0_6px_10px_rgba(0,0,0,0.5)]
                active:shadow-[0_1px_0_#3a0d10,0_2px_4px_rgba(0,0,0,0.5)]
                active:translate-y-0.5
                transition-all
                z-20
              "
              style={{
                backgroundImage:
                  "radial-gradient(circle at 35% 30%, #b5424a, #7a2027 60%, #5c151b 100%)",
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                className="text-[#f0d9b0]"
              >
                <path
                  d="M5 5l14 14M19 5L5 19"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            {/* the paper itself - same worn-parchment look as the writing modal */}
            <div
              className="relative flex flex-col"
              style={{
                height: "min(82vh, 640px)",
                padding: "clamp(20px, 5vw, 40px)",
                backgroundColor: "#e6d6ab",
                backgroundImage: `
                  radial-gradient(ellipse 180px 120px at 88% 8%, rgba(120,80,30,0.35), transparent 60%),
                  radial-gradient(ellipse 140px 100px at 6% 92%, rgba(90,60,20,0.30), transparent 65%),
                  radial-gradient(ellipse 90px 70px at 20% 15%, rgba(120,80,30,0.18), transparent 70%),
                  radial-gradient(circle at 50% 50%, rgba(255,250,230,0.5), rgba(200,175,120,0.15) 70%),
                  repeating-linear-gradient(0deg, rgba(90,60,20,0.05) 0px, rgba(90,60,20,0.05) 1px, transparent 1px, transparent 3px)
                `,
                boxShadow:
                  "0 25px 50px -12px rgba(0,0,0,0.6), inset 0 0 60px rgba(80,50,10,0.25), inset 0 0 3px rgba(0,0,0,0.4)",
                clipPath:
                  "polygon(1% 3%, 8% 0%, 20% 1%, 34% 0%, 48% 1.5%, 61% 0%, 76% 1%, 90% 0%, 99% 2%, 100% 12%, 99% 26%, 100% 41%, 99% 55%, 100% 69%, 99% 83%, 100% 92%, 96% 98%, 84% 100%, 70% 99%, 55% 100%, 41% 99%, 27% 100%, 13% 99%, 3% 100%, 0% 90%, 1% 76%, 0% 62%, 1% 47%, 0% 33%, 1% 19%, 0% 9%)",
              }}
            >
              <h2
                className={`${oldTitle.className} shrink-0 text-center text-2xl sm:text-3xl text-[#3a2717] tracking-wide mb-1`}
                style={{ textShadow: "0 1px 0 rgba(255,255,255,0.3)" }}
              >
                Sepucuk Surat Lama
              </h2>
              <p className="shrink-0 text-center text-[#5c4a30] text-xs sm:text-sm italic mb-4 sm:mb-6">
                dibaca kembali, kenangannya masih hangat&hellip;
              </p>

              {/* read-only body - same lined-paper look, no textarea, nothing editable */}
              <div
                className={`
                  no-scrollbar
                  ${handwriting.className}
                  flex-1 min-h-35
                  w-full overflow-y-auto
                  text-[#2c1e10]
                  text-xl sm:text-2xl leading-8 sm:leading-9
                  whitespace-pre-wrap break-words
                `}
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(transparent, transparent 34px, rgba(90,60,20,0.35) 35px)",
                  lineHeight: "35px",
                  paddingTop: "2px",
                }}
              >
                {readingNote.text}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* invisible backdrop: tapping anywhere outside a selected note closes its action buttons */}
      {selectedNoteId && (
        <div
          className="fixed inset-0 z-20"
          onClick={() => setSelectedNoteId(null)}
          aria-hidden
        />
      )}

      {/* ---------- Placed sticky notes (only the ones on this page) ---------- */}
      {notesOnThisPage.map((note) => {
        const isSelected = selectedNoteId === note.id;
        return (
          <div
            key={note.id}
            className={`fixed ${isSelected ? "z-[60]" : "z-30"}`}
            style={{
              left: note.x,
              top: note.y,
              width: noteSize,
              height: noteSize,
            }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedNoteId((cur) => (cur === note.id ? null : note.id));
              }}
              aria-label="Buka surat ini"
              aria-expanded={isSelected}
              className="block h-full w-full cursor-pointer"
              style={{ transform: `rotate(${note.rotate}deg)` }}
            >
              <NoteCard color={note.color} />
            </button>

            {/* action buttons revealed on tap - game-style pill icons, no hover needed (touch friendly) */}
            {isSelected && (
              <div
                className="absolute top-0 z-[61] flex flex-col gap-1.5"
                style={{ left: `calc(100% + 6px)` }}
              >
                {/* Baca (read) - warm parchment/leather themed, matches the letter modal */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setReadingNote(note);
                    setSelectedNoteId(null);
                  }}
                  aria-label="Baca surat ini"
                  title="Baca"
                  className="
                    cursor-pointer h-7 w-7 sm:h-8 sm:w-8 rounded-full
                    flex items-center justify-center
                    border border-[#3d2712]
                    shadow-[0_3px_0_#2a1a0c,0_5px_8px_rgba(0,0,0,0.4)]
                    active:translate-y-0.5 active:shadow-none
                    transition-all
                  "
                  style={{
                    backgroundImage:
                      "linear-gradient(180deg, #c99a5f 0%, #a87641 45%, #7a5128 55%, #5c3a1a 100%)",
                  }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M4 5.5c2-1 5-1 8 .5 3-1.5 6-1.5 8-.5v13c-2-1-5-1-8 .5-3-1.5-6-1.5-8-.5v-13Z"
                      stroke="#f6e6c4"
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M12 6v13"
                      stroke="#f6e6c4"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>

                {/* Hapus (delete) - hanya tampil untuk pemilik note */}
                {note.user_id === userId && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteNote(note.id);
                    }}
                    aria-label="Hapus surat ini"
                    title="Hapus"
                    className="
                    cursor-pointer h-7 w-7 sm:h-8 sm:w-8 rounded-full
                    flex items-center justify-center
                    border border-[#5c151b]
                    shadow-[0_3px_0_#5c151b,0_5px_8px_rgba(0,0,0,0.4)]
                    active:translate-y-0.5 active:shadow-none
                    transition-all
                  "
                    style={{
                      backgroundImage:
                        "radial-gradient(circle at 35% 30%, #b5424a, #7a2027 60%, #5c151b 100%)",
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M5 5l14 14M19 5L5 19"
                        stroke="#f0d9b0"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* ---------- Note currently being placed, with its controls right beside it ---------- */}
      {pendingNote && (
        <div
          className="fixed z-[60] flex items-center gap-2"
          style={{ left: pendingNote.x, top: pendingNote.y }}
        >
          <div
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            className="cursor-grab active:cursor-grabbing select-none"
            style={{
              width: noteSize,
              height: noteSize,
              transform: `rotate(${pendingNote.rotate}deg)`,
              touchAction: "none",
            }}
          >
            <div
              className="h-full w-full rounded-md"
              style={{
                outline: isBlocked ? "3px solid #dc2626" : "3px solid #4ade80",
                outlineOffset: "2px",
                borderRadius: "6px",
              }}
            >
              <NoteCard color={pendingNote.color} />
            </div>
          </div>

          {/* controls stacked beside the note - color options / check / cancel */}
          <div className="flex flex-col items-center gap-1.5">
            {/* a few preset color swatches, instead of a free color picker */}
            <div
              className="flex flex-col gap-1 rounded-full border border-black/10 bg-white/70 p-1 shadow-[0_2px_5px_rgba(0,0,0,0.35)] backdrop-blur-sm"
              role="radiogroup"
              aria-label="Pilih warna sticky note"
            >
              {DEFAULT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={pendingNote.color === c}
                  title="Pilih warna"
                  onClick={() => setPendingNote({ ...pendingNote, color: c })}
                  className="cursor-pointer h-5 w-5 rounded-full transition-transform hover:scale-110"
                  style={{
                    backgroundColor: c,
                    border:
                      pendingNote.color === c
                        ? "2px solid #1a1a1a"
                        : "1.5px solid rgba(0,0,0,0.25)",
                    boxShadow:
                      pendingNote.color === c
                        ? "0 0 0 2px rgba(255,255,255,0.9)"
                        : "none",
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handlePlace}
              disabled={isBlocked || !userId}
              aria-label="Letakkan surat"
              title={isBlocked ? "Tidak bisa ditumpuk, geser dulu" : "Letakkan"}
              className="
                cursor-pointer h-8 w-8 rounded-full
                flex items-center justify-center
                border border-[#14532d]
                shadow-[0_3px_0_#14532d]
                active:translate-y-0.5 active:shadow-none
                transition-all
                disabled:opacity-40 disabled:pointer-events-none
              "
              style={{
                backgroundImage:
                  "linear-gradient(180deg, #8fc857 0%, #5f9c34 60%, #325417 100%)",
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 12l5 5L20 6"
                  stroke="#eefbdd"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <button
              type="button"
              onClick={handleCancelPlacement}
              aria-label="Batalkan"
              title="Batal"
              className="
                cursor-pointer h-8 w-8 rounded-full
                flex items-center justify-center
                border border-[#5c151b]
                shadow-[0_3px_0_#5c151b]
                active:translate-y-0.5 active:shadow-none
                transition-all
              "
              style={{
                backgroundImage:
                  "radial-gradient(circle at 35% 30%, #b5424a, #7a2027 60%, #5c151b 100%)",
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path
                  d="M5 5l14 14M19 5L5 19"
                  stroke="#f0d9b0"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          {isBlocked && (
            <span className="absolute -top-8 left-0 whitespace-nowrap text-xs font-medium text-red-100 bg-red-700/90 px-2.5 py-1 rounded-full shadow">
              Tidak bisa ditumpuk, geser dulu
            </span>
          )}
        </div>
      )}

      <style>{`
        @keyframes letterFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes letterPopIn {
          from { opacity: 0; transform: scale(0.9) rotate(-1deg) translateY(12px); }
          to { opacity: 1; transform: scale(1) rotate(-1deg) translateY(0); }
        }
        .no-scrollbar {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
          width: 0;
          height: 0;
        }
      `}</style>
    </>
  );
}