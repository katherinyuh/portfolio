import { notFound } from "next/navigation";
import Image from "next/image";

/** Hackathon and side projects: a grid of small tiles, each a picture with a title and a line under it, that opens
 * the project's own page (Devpost) in a new tab. */
const projects = [
  {
    title: "Aggie Street Smart",
    detail: "Best Hack for Social Good @ HackDavis 2026",
    href: "https://devpost.com/software/aggie-street-smart",
    linkLabel: "View on Devpost",
    image: "/images/fun/aggie-street-smart.png",
    alt: "Aggie Street Smart on three phones: route options colored by risk, and turn-by-turn directions",
    width: 1080,
    height: 720,
  },
];

// Hidden for now: /fun shows the "not found" page until this is false (and the Fun nav link is back in data.ts).
const FUN_HIDDEN = true;

export default function FunPage() {
  if (FUN_HIDDEN) notFound();
  return (
    <div className="bg-slate-50 px-6 pb-24 pt-32 lg:px-[7.5rem]">
      <h1 className="sr-only">Fun</h1>
      <ul className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {projects.map((p) => (
          <li key={p.href}>
            <a href={p.href} target="_blank" rel="noopener noreferrer" className="group block">
              <span className="relative block overflow-hidden bg-surface-200">
                <Image
                  src={p.image}
                  alt={p.alt}
                  width={p.width}
                  height={p.height}
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="block h-auto w-full transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                />
                {/* Hovered or focused, a small label says where the tile goes. */}
                <span className="absolute bottom-3 left-3 bg-white/90 px-2 py-1 text-xs text-text-primary opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                  {p.linkLabel} ↗
                </span>
              </span>
              <span className="mt-3 block text-sm text-text-primary">{p.title}</span>
              <span className="block text-balance text-sm text-text-muted">{p.detail}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
