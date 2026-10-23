export default function Panel({
  className = "",
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-xl hairline bg-white/[0.03] ${className}`}
    >
      {children}
    </div>
  );
}
