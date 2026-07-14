"use client";

import Image from "next/image";
import { useState } from "react";
import ButtonModal from "@/app/components/ButtonModal";

const pages = [
  {
    title: "Halaman 1",
    body: "Selamat datang di ruang curhat ini. Di sini kamu bisa melihat isi utama halaman yang berganti sesuai tombol pagination.",
  },
  {
    title: "Halaman 2",
    body: "Halaman ini menampilkan bagian kedua dari alur utama. Kamu bisa lanjut ke halaman berikutnya dengan mudah.",
  },
  {
    title: "Halaman 3",
    body: "Bagian ketiga dibuat agar isi halaman terasa lebih hidup dan bisa dipakai untuk menampilkan konten yang berbeda.",
  },
  {
    title: "Halaman 4",
    body: "Halaman terakhir siap dipakai sebagai penutup. Pagination ini sudah bisa berpindah antar halaman dengan baik.",
  },
];

export default function MainPage() {
  const [currentPage, setCurrentPage] = useState(1);

  const goToPage = (page: number) => {
    setCurrentPage(Math.min(4, Math.max(1, page)));
  };

  const activePage = pages[currentPage - 1];

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-black text-white">
      <Image
        src="/background.webp"
        alt="Background wallpaper"
        fill
        priority
        className="absolute inset-0 -z-10 h-full w-full object-cover opacity-90"
      />

      <div className="absolute inset-0 flex items-center justify-center px-4 sm:px-6">
        <div className="w-full max-w-2xl rounded-[28px] border border-white/20 bg-black/45 p-5 shadow-2xl backdrop-blur-md sm:p-8">
          <p className="text-xs uppercase tracking-[0.35em] text-white/70">Halaman utama</p>
          <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">{activePage.title}</h1>
          <p className="mt-3 text-sm leading-7 text-white/85 sm:text-base">{activePage.body}</p>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-full border border-white/15 bg-white/10 px-3 py-2">
            <button
              type="button"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="h-9 w-9 cursor-pointer rounded-full border border-white/20 bg-white/15 text-lg font-semibold text-white transition-all disabled:cursor-not-allowed disabled:opacity-50"
            >
              ←
            </button>

            <div className="flex flex-1 items-center justify-center gap-2">
              {pages.map((_, index) => {
                const pageNumber = index + 1;
                const isActive = pageNumber === currentPage;

                return (
                  <button
                    key={pageNumber}
                    type="button"
                    onClick={() => goToPage(pageNumber)}
                    className={`h-9 min-w-9 cursor-pointer rounded-full border px-3 text-sm font-semibold transition-all ${
                      isActive
                        ? "border-[#f6e6c4] bg-[#f6e6c4] text-[#2a1e0f]"
                        : "border-white/20 bg-transparent text-white/80"
                    }`}
                  >
                    {pageNumber}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage === 4}
              className="h-9 w-9 cursor-pointer rounded-full border border-white/20 bg-white/15 text-lg font-semibold text-white transition-all disabled:cursor-not-allowed disabled:opacity-50"
            >
              →
            </button>
          </div>

          <p className="mt-4 text-sm text-white/65">Halaman {currentPage} dari 4</p>
        </div>
      </div>

      <ButtonModal />
    </main>
  );
}
