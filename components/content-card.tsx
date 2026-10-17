export default function ContentCard({ children }: { children?: React.ReactNode }) {
  return (
    <div className="chat-glow relative h-full w-full">
      <div className="chat-glow-halo" aria-hidden>
        <div className="chat-glow-sweep" />
      </div>

      <div className="glass-surface glass-surface--card relative h-full w-full rounded-2xl">
        <div className="chat-glow-ring" aria-hidden>
          <div className="chat-glow-sweep" />
        </div>
        {children}
      </div>
    </div>
  );
}
