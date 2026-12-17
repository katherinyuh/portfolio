import Image from "next/image";
import type { Persona } from "@/lib/data";

/**
 * Persona cards side by side (stacked on phones). Each one is an avatar tile and a name tile on top,
 * with a tile under them for what gets in the persona's way and what they need.
 */
export default function PersonaCards({ items }: { items: Persona[] }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      {items.map((p) => (
        <div key={p.name} className="flex flex-col gap-2">
          <div className="flex gap-2">
            <div className="bg-surface-200 flex items-center justify-center p-4 shrink-0">
              <Image src={p.avatar} alt="" width={240} height={240} quality={95} className="w-14 h-14" />
            </div>
            <div className="bg-surface-200 flex-1 flex flex-col justify-center px-5 py-4">
              <h4 className="text-base font-medium text-text-primary">{p.name}</h4>
              <p className="text-base text-text-secondary">{p.role}</p>
            </div>
          </div>
          <div className="bg-surface-200 flex-1 px-5 py-4 space-y-3">
            <div>
              <p className="text-xs font-sans text-text-muted uppercase tracking-wider mb-1">Pain point</p>
              <p className="text-base text-text-secondary">{p.painPoint}</p>
            </div>
            <div>
              <p className="text-xs font-sans text-text-muted uppercase tracking-wider mb-1">Needs</p>
              <p className="text-base text-text-secondary">{p.need}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
