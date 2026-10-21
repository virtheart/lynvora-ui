"use client";

import Link from "next/link";
import { Button } from "antd";
import { Plus, Sparkles } from "lucide-react";
import PageHeader from "../../components/page-header";
import { quotaLabel, versionLimitLabel } from "@/lib/resume-format";
import type { ResumeQuota } from "@/lib/types/resume";

/** 我的简历页头：额度、模板库与新建入口都在这一屏，不把额度藏进二级页。 */
export default function ResumeListHeader({
  quota,
  onCreate,
}: {
  quota: ResumeQuota | null;
  onCreate: () => void;
}) {
  const exhausted = quota ? quota.resumeUsed >= quota.resumeLimit : false;

  return (
    <PageHeader
      eyebrow="RESUMES"
      title="我的简历"
      description="一份内容，多个版本；按岗位调整，随时回退。"
      aside={
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/resume/templates">
              <Button>模板库</Button>
            </Link>
            <Link
              href={{
                pathname: "/chat",
                query: {
                  page: "resume-list",
                  prompt: "我想新建一份简历：先看我的个人信息和可用模板，帮我选一套合适的模板并生成内容。",
                },
              }}
            >
              <Button icon={<Sparkles size={14} />} disabled={exhausted}>
                AI 新建
              </Button>
            </Link>
            <Button type="primary" icon={<Plus size={15} />} disabled={exhausted} onClick={onCreate}>
              新建简历
            </Button>
          </div>
          {quota && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-zinc-500">
              <span className={exhausted ? "text-amber-300" : undefined}>
                {quotaLabel(quota)}
              </span>
              <span aria-hidden className="text-zinc-700">
                ·
              </span>
              <span>{versionLimitLabel(quota)}</span>
              {!quota.member && (
                <Link
                  href="/benefits"
                  className="inline-flex items-center gap-1 text-accent hover:brightness-125"
                >
                  <Sparkles size={11} />
                  升级会员可建 20 份
                </Link>
              )}
            </div>
          )}
          {exhausted && (
            <p className="text-[11px] text-amber-300/90">
              名额已用完，删除不再需要的简历后可再新建。
            </p>
          )}
        </div>
      }
    />
  );
}
