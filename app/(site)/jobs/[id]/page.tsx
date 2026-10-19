"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Button, Skeleton } from "antd";
import { ArrowLeft, Lock } from "lucide-react";
import AntdDark from "@/components/antd-dark";
import { ApiError } from "@/lib/http";
import { fetchJob } from "@/lib/services/jobs";
import type { Job } from "@/lib/types/jobs";
import { useJobEntitlement } from "../hooks/use-job-entitlement";
import JobDetail from "./components/job-detail";

type State =
  | { status: "loading" }
  | { status: "ready"; job: Job }
  | { status: "missing"; message: string }
  | { status: "locked"; message: string }
  | { status: "error"; message: string };

/**
 * 职位详情。
 *
 * <p>取数放客户端：会员态在 localStorage 里，服务端渲染时拿不到 token，
 * 由服务端去取只会永远拿到匿名视图（连会员也看不到公告与投递链接）。
 *
 * <p>页面本身不判断权限：可见范围由接口按会员身份裁剪，
 * 403 就是「这条在免费范围之外」，其他错误照实显示。
 */
export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    if (!id) return;
    let alive = true;
    void (async () => {
      setState({ status: "loading" });
      try {
        const job = await fetchJob(id);
        if (alive) setState({ status: "ready", job });
      } catch (cause: unknown) {
        if (!alive) return;
        const message = cause instanceof Error ? cause.message : "岗位加载失败";
        const code = cause instanceof ApiError ? cause.code : undefined;
        setState({ status: code === 403 ? "locked" : code === 404 ? "missing" : "error", message });
      }
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  return (
    <AntdDark>
      <div className="h-full overflow-y-auto rounded-2xl">
        <div className="flex flex-col gap-4 p-4 lg:p-6">
          <BackLink />
          {state.status === "loading" && <Loading />}
          {state.status === "ready" && <JobDetail job={state.job} />}
          {state.status === "missing" && <Centered title="职位不存在" hint={state.message} />}
          {state.status === "error" && <Centered title="岗位加载失败" hint={state.message} />}
          {state.status === "locked" && <Locked message={state.message} />}
        </div>
      </div>
    </AntdDark>
  );
}

function BackLink() {
  return (
    <Link
      href="/jobs"
      className="flex w-fit items-center gap-1.5 text-xs text-zinc-500 transition-colors hover:text-white"
    >
      <ArrowLeft size={14} />
      返回岗位库
    </Link>
  );
}

function Loading() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton active title={{ width: "40%" }} paragraph={{ rows: 2 }} />
      <Skeleton active title={{ width: "25%" }} paragraph={{ rows: 5 }} />
    </div>
  );
}

function Centered({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-24 text-center">
      <p className="text-sm font-medium text-zinc-200">{title}</p>
      <p className="text-xs text-zinc-500">{hint}</p>
      <Link href="/jobs" className="mt-2 text-xs text-accent hover:opacity-80">
        去岗位库看看
      </Link>
    </div>
  );
}

/** 免费集之外的岗位：这不是「没找到」，而是一道权益门 */
function Locked({ message }: { message: string }) {
  const { loggedIn, lockReason } = useJobEntitlement();
  const router = useRouter();
  const to = lockReason === "membership" ? "/benefits" : "/login";

  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-16 text-center">
      <Lock size={18} className="text-zinc-500" />
      <p className="text-sm font-medium text-zinc-200">{message}</p>
      <p className="max-w-md text-xs leading-5 text-zinc-500">
        免费范围是库内最新 20 条岗位，搜索也只在这个范围内进行；全量职位库与公告、投递地址属于会员权益。
      </p>
      <Button type="primary" size="small" onClick={() => router.push(to)}>
        {loggedIn ? "开通会员" : "登录查看"}
      </Button>
    </div>
  );
}
