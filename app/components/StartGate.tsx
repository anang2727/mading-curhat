// @/app/components/StartGate.tsx
interface StartGateProps {
  onStart: () => void;
  isClosing: boolean;
}

export default function StartGate({ onStart, isClosing }: StartGateProps) {
  return (
    <div
      className={`absolute inset-0 z-20 flex items-center justify-center bg-black/50 transition-opacity duration-300 px-4 ${isClosing ? "opacity-0" : "opacity-100"
        }`}
    >
      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={onStart}
          disabled={isClosing}
          className="
            w-full max-w-xs cursor-pointer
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