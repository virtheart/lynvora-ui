import type { MembershipTier } from "@/lib/types/entitlements";

const TONE: Record<MembershipTier, string> = {
  basic: "border-white/15 bg-white/[0.06] text-zinc-300",
  premium:
    "border-white/25 bg-gradient-to-r from-sky-400/25 to-violet-400/25 text-white",
};

export default function MembershipBadge({
  tier,
  label,
}: {
  tier: MembershipTier;
  label: string;
}) {
  return (
    <span
      className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] whitespace-nowrap ${TONE[tier]}`}
    >
      {label}
    </span>
  );
}
