"use client";

import { Button } from "antd";
import { Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useJobEntitlement } from "../../hooks/use-job-entitlement";

/**
 * 详情页的权益门：免费数据集（最新 20 条）之外的岗位，未登录与未开通会员都看不到正文。
 *
 * 免费数据集由数据层判定（接口就绪前没有任何岗位在免费集内，一律落门板）；
 * 真正的边界在后端 /jobs/:id 接口，接上后这里只是兜底。
 */
export default function JobAccessGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const { ready, member, lockReason } = useJobEntitlement();
  const router = useRouter();
  const locked = ready && !member;

  if (!locked) return <>{children}</>;

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-10 text-center">
      <Lock size={20} className="text-zinc-500" />
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-zinc-200">
          这条岗位在免费预览范围之外
        </p>
        <p className="text-xs leading-5 text-zinc-500">
          免费可见最新收录的 20 条岗位；更早的岗位与公告、投递地址属于会员权益。
        </p>
      </div>
      <Button
        type="primary"
        size="small"
        onClick={() =>
          router.push(lockReason === "membership" ? "/benefits" : "/login")
        }
      >
        {lockReason === "membership" ? "开通会员" : "登录查看"}
      </Button>
    </div>
  );
}
