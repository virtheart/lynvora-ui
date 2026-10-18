export default function ContentCard({ children }: { children?: React.ReactNode }) {
  return (
    <div className="chat-glow relative h-full w-full overflow-hidden">
      <div className="chat-glow-halo" aria-hidden>
        <div className="chat-glow-sweep" />
      </div>

      {/* 滚动发生在卡片内部：卡片始终全高（圆角边框包住全部内容），
          页面内容超过一屏时在卡内滚动而不是溢出到玻璃背景外。
          光效层是 absolute 定位，不随内容滚动。 */}
      <div className="glass-surface glass-surface--card relative h-full w-full overflow-y-auto rounded-2xl">
        <div className="chat-glow-ring" aria-hidden>
          <div className="chat-glow-sweep" />
        </div>
        {children}
      </div>
    </div>
  );
}
