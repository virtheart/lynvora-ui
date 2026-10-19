"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Modal } from "antd";
import { useAuthReady } from "@/lib/services/auth";
import { createApplication, fetchApplicationBrief } from "@/lib/services/progress";

/**
 * 详情页的「记录投递」。
 *
 * <p>三态：没登录 → 去登录；记过了 → 去求职进展；没记过 → 一键记一条（首条事件是「已投递」）。
 * 记过与否问后端而不是本地猜：换设备、清缓存之后本地什么都没有。
 */
export default function RecordApplicationButton({ positionId }: { positionId: string }) {
  const { ready, auth } = useAuthReady();
  const router = useRouter();
  const [recorded, setRecorded] = useState(false);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      if (!ready || !auth) {
        setRecorded(false);
        return;
      }
      setChecking(true);
      try {
        const brief = await fetchApplicationBrief(positionId);
        if (alive) setRecorded(brief != null);
      } catch {
        // 查不到就当没记过：真正的拦截在提交时，重复记录会返回 409
      } finally {
        if (alive) setChecking(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [ready, auth, positionId]);

  if (!ready || checking) return null;

  if (!auth) {
    return (
      <Button size="small" onClick={() => router.push("/login")}>
        登录后记录投递
      </Button>
    );
  }

  if (recorded) {
    return (
      <Link
        href="/progress"
        className="rounded-md border border-accent/40 bg-accent/15 px-2.5 py-1 text-xs whitespace-nowrap text-white transition-colors hover:bg-accent/25"
      >
        已记录 · 查看进展
      </Link>
    );
  }

  const record = async () => {
    setBusy(true);
    try {
      await createApplication(positionId);
      setRecorded(true);
      Modal.success({
        title: "已记入求职进展",
        content: "去「求职进展」可以补面经、排下一轮面试。",
        okText: "知道了",
      });
    } catch (cause) {
      Modal.error({
        title: "记录失败",
        content: cause instanceof Error ? cause.message : "请稍后重试",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button size="small" type="primary" loading={busy} onClick={record}>
      记录投递
    </Button>
  );
}
