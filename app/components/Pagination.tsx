"use client";

type PaginationProps = {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
};

export default function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) {
  const goPrev = () => onPageChange(Math.max(0, currentPage - 1));
  const goNext = () => onPageChange(Math.min(totalPages - 1, currentPage + 1));

  return (
    <div
      className="
        fixed z-30
        bottom-4 left-1/2 -translate-x-1/2
        sm:bottom-6
        flex items-center gap-2 sm:gap-3
        rounded-full
        border-2 border-[#3d2712]
        px-3 py-2 sm:px-4 sm:py-2.5
        shadow-[0_5px_0_#2a1a0c,0_10px_16px_rgba(0,0,0,0.45)]
      "
      style={{
        backgroundImage:
          "linear-gradient(180deg, #8a6339 0%, #6b4a26 45%, #4c3319 100%)",
      }}
    >
      {/* prev arrow */}
      <button
        type="button"
        onClick={goPrev}
        disabled={currentPage === 0}
        aria-label="Halaman sebelumnya"
        className=" cursor-pointer
          flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center
          rounded-full
          border border-[#2a1a0c]
          shadow-[0_2px_0_#2a1a0c]
          active:translate-y-1px active:shadow-none
          disabled:opacity-35 disabled:pointer-events-none
          transition-all
        "
        style={{
          backgroundImage:
            "linear-gradient(180deg, #c99a5f 0%, #a87641 60%, #7a5128 100%)",
        }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <path
            d="M15 5l-7 7 7 7"
            stroke="#f6e6c4"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {/* page dots */}
      <div className="flex items-center gap-1.5 sm:gap-2 px-1">
        {Array.from({ length: totalPages }).map((_, i) => {
          const active = i === currentPage;
          return (
            <button
              key={i}
              type="button"
              onClick={() => onPageChange(i)}
              aria-label={`Ke halaman ${i + 1}`}
              aria-current={active}
              className={`cursor-pointer
                rounded-full transition-all duration-200
                ${active ? "h-2.5 w-6 sm:h-3 sm:w-7" : "h-2.5 w-2.5 sm:h-3 sm:w-3"}
              `}
              style={{
                backgroundImage: active
                  ? "linear-gradient(180deg, #8fc857 0%, #5f9c34 50%, #325417 100%)"
                  : "linear-gradient(180deg, #b99a6c 0%, #8a6339 100%)",
                boxShadow: active
                  ? "0 0 0 1px #1f3a17, 0 2px 4px rgba(0,0,0,0.4)"
                  : "0 0 0 1px #3d2712, 0 1px 2px rgba(0,0,0,0.4)",
              }}
            />
          );
        })}
      </div>

      {/* next arrow */}
      <button
        type="button"
        onClick={goNext}
        disabled={currentPage === totalPages - 1}
        aria-label="Halaman berikutnya"
        className=" cursor-pointer
          flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center
          rounded-full
          border border-[#2a1a0c]
          shadow-[0_2px_0_#2a1a0c]
          active:translate-y-px active:shadow-none
          disabled:opacity-35 disabled:pointer-events-none
          transition-all
        "
        style={{
          backgroundImage:
            "linear-gradient(180deg, #c99a5f 0%, #a87641 60%, #7a5128 100%)",
        }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <path
            d="M9 5l7 7-7 7"
            stroke="#f6e6c4"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}