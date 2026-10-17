// 静态背景层：色板取自原着色器预设的 spec（#14141c / #1e1e2a / #4a4a5a / #6e6e7e），
// 竖向棱纹对应 fluted glass 的折射缝。一次绘制进合成缓存，不再有 WebGPU 上下文与每帧提交。
export default function GlassBackground({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`glass-backdrop ${className}`}>
      <span className="glass-backdrop-tint" />
      <span className="glass-backdrop-reeds" />
      <span className="glass-backdrop-grain" />
    </div>
  );
}
