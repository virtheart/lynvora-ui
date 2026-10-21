"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "antd";
import { ArrowLeft, Sparkles } from "lucide-react";
import AntdDark from "@/components/antd-dark";
import FadeContent from "@/components/FadeContent";
import PageHeader from "../../../components/page-header";
import { fetchRegions } from "@/lib/services/dict";
import { fetchProfile, type UserProfile } from "@/lib/services/profile";
import { profileToResumeData } from "@/lib/resume-profile";
import type { ResumeData, ResumeTemplateCard } from "@/lib/types/resume";
import { useResumeLibrary } from "../hooks/use-resume-library";
import CreateResumeDialog from "../../components/create-resume-dialog";
import TemplateCard from "./template-card";
import TemplateFilters from "./template-filters";
import TemplatePreviewDialog from "./template-preview-dialog";

/**
 * 模板库：筛选浏览、预览示例/我的信息、选模板后直接进新建弹窗。
 * 新简历创建成功后跳到编辑器，不在这里维护另一套草稿状态。
 */
export default function TemplateLibraryView() {
  const router = useRouter();
  const {
    visible,
    categories,
    category,
    setCategory,
    tier,
    setTier,
    recommendedOnly,
    setRecommendedOnly,
    loading,
    error,
  } = useResumeLibrary();
  const [preview, setPreview] = useState<ResumeTemplateCard | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [cityName, setCityName] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [presetTemplateId, setPresetTemplateId] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    if (profile || profileLoading) return;
    setProfileLoading(true);
    try {
      const [userProfile, regions] = await Promise.all([
        fetchProfile(),
        fetchRegions().catch(() => []),
      ]);
      setProfile(userProfile);
      const region = regions.find((item) => item.adcode === userProfile.cityCode);
      setCityName(region?.name ?? "");
    } catch {
      setProfile(null);
    } finally {
      setProfileLoading(false);
    }
  }, [profile, profileLoading]);

  const profileData: ResumeData | null = profile ? profileToResumeData(profile, cityName) : null;

  const openPreview = (template: ResumeTemplateCard) => {
    setPreview(template);
    void (async () => {
      await loadProfile();
    })();
  };

  const openCreateWithTemplate = (template: ResumeTemplateCard) => {
    if (!template.usable) {
      router.push("/benefits");
      return;
    }
    setPresetTemplateId(template.id);
    setPreview(null);
    setCreateOpen(true);
  };

  return (
    <FadeContent blur duration={800} className="h-full">
      <AntdDark>
        <div className="h-full overflow-y-auto rounded-2xl">
          <div className="flex flex-col gap-5 p-4 lg:p-6">
            <PageHeader
              eyebrow="TEMPLATE LIBRARY"
              title="简历模板"
              description="先选版式，再填内容。所有模板都能随时更换，已写的内容不会丢。"
              aside={
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={{
                      pathname: "/chat",
                      query: {
                        page: "templates",
                        prompt: "我想新建一份简历：先看我的个人信息和这些模板，帮我挑一套最合适的并生成内容。",
                      },
                    }}
                  >
                    <Button icon={<Sparkles size={14} />}>AI 帮我选</Button>
                  </Link>
                  <Link href="/resume">
                    <Button icon={<ArrowLeft size={14} />}>返回我的简历</Button>
                  </Link>
                </div>
              }
            />

            <TemplateFilters
              categories={categories}
              category={category}
              onCategory={setCategory}
              tier={tier}
              onTier={setTier}
              recommendedOnly={recommendedOnly}
              onRecommendedOnly={setRecommendedOnly}
              total={visible.length}
            />

            {error && <p className="text-xs text-rose-300">{error}</p>}
            {loading && <p className="text-xs text-zinc-500">读取中…</p>}

            {!loading && visible.length === 0 && !error && (
              <p className="py-12 text-center text-xs text-zinc-500">当前筛选下没有模板。</p>
            )}

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {visible.map((template) => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  onPreview={() => openPreview(template)}
                  onUse={() => openCreateWithTemplate(template)}
                />
              ))}
            </div>
          </div>
        </div>

        {preview && (
          <TemplatePreviewDialog
            template={preview}
            open
            onClose={() => setPreview(null)}
            onUse={() => openCreateWithTemplate(preview)}
            profileData={profileData}
            profileLoading={profileLoading}
          />
        )}

        {createOpen && (
          <CreateResumeDialog
            open
            presetTemplateId={presetTemplateId}
            onClose={() => setCreateOpen(false)}
            onCreated={(resume) => {
              setCreateOpen(false);
              router.push(`/resume/${resume.id}`);
            }}
          />
        )}
      </AntdDark>
    </FadeContent>
  );
}
