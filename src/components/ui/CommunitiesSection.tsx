"use client";

import { PinnedBoard } from "@/components/ui/board/PinnedBoard";

/** "My work-life balance": a heading in the text column and a wider pinboard of the things I love (see PinnedBoard). */
export default function CommunitiesSection() {
  return (
    <div>
      <h2 className="text-xl font-serif font-medium text-text-primary mb-2">
        My work-life balance 😎
      </h2>
      <p className="text-base font-sans text-text-muted mb-5 md:mb-8">Here are things I love</p>

      {/* The board breaks out of the 680px text column, up to 1040px wide, staying centred on the page. It is pulled
          wide with margins rather than a transform, so the board's fixed-position hover labels still place correctly. */}
      <div className="mx-[calc((100%-var(--bw))/2)] w-[var(--bw)] [--bw:max(100%,min(1040px,calc(100vw-2rem)))] md:[--bw:max(100%,min(1040px,calc(100vw-8rem)))]">
        <PinnedBoard />
      </div>
    </div>
  );
}
