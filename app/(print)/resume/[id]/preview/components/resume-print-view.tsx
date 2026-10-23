"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Button, Tag } from "antd";
import { ArrowLeft, Download, Printer } from "lucide-react";
import AntdDark from "@/components/antd-dark";
import ResumePaper, { FitPaperFrame } from "@/components/resume/resume-paper";
import { ApiError } from "@/lib/http";
import { fetchResume, fetchResumeVersion } from "@/lib/services/resume";
import type {
  ResumeData,
  ResumePresentation,
  ResumeTemplateSnapshot,
} from "@/lib/types/resume";

type Preview = {
  title: string;
  versionLabel: string;
  data: ResumeData;
  presentation: ResumePresentation;
  snapshot: ResumeTemplateSnapshot;
  photoUrl: string | null;
};

/** A4 高度（mm）；浏览器 CSS 的 1mm 固定为 96/25.4 px */
const PAGE_HEIGHT_PX = (297 * 96) / 25.4;

/**
 * 打印预览：当前草稿或指定历史版本，只读渲染同一套 ResumePaper。
 * 屏幕上标出 A4 分页线，打印时由 @media print 收掉工具栏与分页线。
 */
export default function ResumePrintView() {
  const params = useParams<{ id: string }>();
  const id = params.id ?? "";
  const search = useSearchParams();
  const versionParam = search.get("version");

  const [preview, setPreview] = useState<Preview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [needLogin, setNeedLogin] = useState(false);
  const [pages, setPages] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    void (async () => {
      setLoading(true);
      setError("");
      setNeedLogin(false);
      try {
        const versionNo = Number(versionParam);
        const useVersion = Boolean(versionParam) && Number.isInteger(versionNo) && versionNo > 0;
        if (useVersion) {
          const [resume, version] = await Promise.all([
            fetchResume(id),
            fetchResumeVersion(id, versionNo),
          ]);
          if (!alive) return;
          setPreview({
            title: resume.title,
            versionLabel: `v${version.versionNo}`,
            data: version.data,
            presentation: version.presentation,
            snapshot: version.templateSnapshot,
            photoUrl: version.photoUrl,
          });
        } else {
          const resume = await fetchResume(id);
          if (!alive) return;
          setPreview({
            title: resume.title,
            versionLabel: `当前 v${resume.versionCount}`,
            data: resume.data,
            presentation: resume.presentation,
            snapshot: resume.templateSnapshot,
            photoUrl: resume.photoUrl,
          });
        }
      } catch (cause) {
        if (!alive) return;
        setNeedLogin(cause instanceof ApiError && cause.status === 401);
        setError(cause instanceof Error ? cause.message : "读取简历失败。");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id, versionParam]);

  const measure = useCallback(() => {
    const element = boxRef.current;
    if (!element) return;
    setPages(Math.max(1, Math.ceil((element.scrollHeight - 1) / PAGE_HEIGHT_PX)));
  }, []);

  useEffect(() => {
    if (!preview) return;
    const frame = requestAnimationFrame(measure);
    // 字体加载完成后高度会变，再量一次
    void document.fonts?.ready.then(measure).catch(() => {});
    return () => cancelAnimationFrame(frame);
  }, [preview, measure]);

  /**
   * 直接生成 PDF：只截纸面本身，工具栏与分页线都是纸面外的兄弟节点。
   * 照片走 OSS 签名地址，必须开 useCORS；失败时退回浏览器打印，不把用户堵死。
   */
  const savePdf = useCallback(async () => {
    const paper = boxRef.current?.querySelector<HTMLElement>(".resume-paper");
    if (!paper || !preview) return;
    setExporting(true);
    setExportError("");
    try {
      const html2pdf = (await import("html2pdf.js")).default;
      const filename = `${preview.title.replace(/[\\/:*?"<>|]/g, "_").trim() || "简历"}.pdf`;
      await html2pdf()
        .set({
          margin: 0,
          filename,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: "#ffffff",
            logging: false,
          },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        })
        .from(paper)
        .save();
    } catch {
      setExportError("PDF 生成失败，请改用「打印」后在系统对话框里另存为 PDF。");
    } finally {
      setExporting(false);
    }
  }, [preview]);

  if (loading) {
    return (
      <p className="flex min-h-dvh items-center justify-center text-xs text-zinc-400">
        读取简历…
      </p>
    );
  }

  if (!preview) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm font-medium text-zinc-200">打不开这份简历</p>
        <p className="max-w-sm text-xs leading-5 text-zinc-400">{error}</p>
        <div className="mt-1 flex gap-2">
          <Link href="/resume">
            <Button>返回我的简历</Button>
          </Link>
          {needLogin && (
            <Link href="/login">
              <Button type="primary">去登录</Button>
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <AntdDark>
      <div className="resume-no-print sticky top-0 z-20 border-b border-white/10 bg-zinc-900/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-3 px-4 py-3">
          <Link
            href={`/resume/${id}`}
            className="flex items-center gap-1.5 text-xs text-zinc-400 transition-colors hover:text-white"
          >
            <ArrowLeft size={14} />
            返回编辑器
          </Link>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{preview.title}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-500">
              <Tag variant="filled" className="!m-0 !bg-white/[0.06] !px-1.5 !text-[10px] !text-zinc-400">
                {preview.versionLabel}
              </Tag>
              <span>{pages} 页</span>
            </p>
          </div>

          {pages > 1 && (
            <p className="text-[11px] text-amber-300">
              内容超过一页，打印会按 A4 自动分页。
            </p>
          )}

          <Button icon={<Printer size={14} />} onClick={() => window.print()}>
            打印
          </Button>
          <Button
            type="primary"
            icon={<Download size={14} />}
            loading={exporting}
            onClick={() => void savePdf()}
          >
            保存为 PDF
          </Button>

          {exportError && (
            <p className="w-full text-right text-[11px] text-rose-300">{exportError}</p>
          )}
        </div>
      </div>

      <main className="resume-print-page px-4 py-6 print:p-0">
        <FitPaperFrame
          className="resume-fit-frame mx-auto w-full max-w-[210mm]"
          boxClassName="shadow-[0_18px_60px_rgba(0,0,0,0.5)] print:shadow-none"
        >
          <div ref={boxRef} className="relative bg-white">
            <ResumePaper
              data={preview.data}
              presentation={preview.presentation}
              snapshot={preview.snapshot}
              photoUrl={preview.photoUrl}
            />
            {Array.from({ length: Math.max(pages - 1, 0) }).map((_, index) => (
              <div
                key={index}
                aria-hidden
                className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-rose-400/60"
                style={{ top: `${(index + 1) * 297}mm` }}
              >
                <span className="absolute right-2 -translate-y-1/2 bg-white px-1 text-[10px] text-rose-400">
                  第 {index + 2} 页
                </span>
              </div>
            ))}
          </div>
        </FitPaperFrame>
      </main>
    </AntdDark>
  );
}
