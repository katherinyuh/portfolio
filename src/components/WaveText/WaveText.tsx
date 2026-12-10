/** Text whose letters hop up one after another, like a wave running through it, each time its nearest `group`
 * ancestor is hovered or focused. Screen readers get the plain text; reduced motion keeps it still. */
export function WaveText({ text }: { text: string }) {
  return (
    <span className="inline-flex whitespace-pre">
      <span className="sr-only">{text}</span>
      {[...text].map((ch, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-block motion-safe:group-hover:animate-[letter-hop_520ms_cubic-bezier(.3,.7,.4,1)_both] motion-safe:group-focus-visible:animate-[letter-hop_520ms_cubic-bezier(.3,.7,.4,1)_both]"
          style={{ animationDelay: `${i * 35}ms` }}
        >
          {ch}
        </span>
      ))}
    </span>
  );
}
