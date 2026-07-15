"use client";

interface StartScreenProps {
  isClosing: boolean;
  onStart: () => void;
}

export default function StartScreen({ isClosing, onStart }: StartScreenProps) {
  return (
    <div
      className={`absolute inset-0 z-20 flex flex-col items-center justify-center gap-8 bg-black/50 px-4 transition-opacity duration-300 ${isClosing ? "opacity-0" : "opacity-100"
        }`}
    >
      {/* ---------- Judul Game ---------- */}
      <div className="flex flex-col items-center gap-2 animate-title-in">
        <h1
          className="
            font-[family-name:var(--font-baloo)]
            text-center font-extrabold
            text-4xl sm:text-5xl md:text-6xl
            leading-tight tracking-wide
            select-none
          "
          style={{
            color: "#ffd66b",
            WebkitTextStroke: "3px #6b3a1a",
            paintOrder: "stroke fill",
            textShadow: `
              0 3px 0 #a85a2a,
              0 6px 0 #8a441c,
              0 9px 0 #6b3a1a,
              0 12px 10px rgba(0,0,0,0.45)
            `,
          }}
        >
          Mading Curhat
        </h1>
      </div>

      {/* ---------- Tombol Start ---------- */}
      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={onStart}
          disabled={isClosing}
          className="
            cursor-pointer
            rounded-2xl border-2 border-[#1f3a17]
            px-8 py-4 sm:px-10 sm:py-5
            text-lg sm:text-xl font-semibold tracking-wide
            text-[#eefbdd]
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
          Start Now
        </button>
        <p className="text-center text-xs sm:text-sm text-white/60 max-w-xs">
          💻 Gunakan Laptop atau Mode Desktop untuk pengalaman yang lebih baik
        </p>
      </div>
    </div>
  );
}