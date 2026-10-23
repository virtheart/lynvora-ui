"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { UserRound } from "lucide-react";
import {
  RESUME_SECTION_KEYS,
  defaultTemplateConfig,
  sectionTitle,
  type ResumeData,
  type ResumePresentation,
  type ResumeSectionKey,
  type ResumeTemplateConfig,
  type ResumeTemplateSnapshot,
} from "@/lib/types/resume";

/**
 * 全站唯一的 A4 简历渲染器。编辑器预览、模板卡缩略、后台预览与打印页都走这里，
 * 保证四处的排版与主题完全一致。只读展示，不做交互；数据由调用方清洗。
 */

const FONT_STACK: Record<ResumeTemplateConfig["theme"]["font"], string> = {
  sans: 'ui-sans-serif, -apple-system, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif',
  serif: 'ui-serif, "Songti SC", "Noto Serif CJK SC", "SimSun", Georgia, serif',
};

const DENSITY: Record<ResumeTemplateConfig["theme"]["density"], { section: number; item: number }> = {
  compact: { section: 9, item: 6 },
  standard: { section: 13, item: 9 },
  relaxed: { section: 18, item: 13 },
};

export type ResumePaperProps = {
  data: ResumeData;
  presentation: ResumePresentation;
  snapshot: ResumeTemplateSnapshot;
  /** 后端按文件 ID 现签的展示地址；data.photo 仍是文件 ID */
  photoUrl?: string | null;
  /** 模板预览没有真实照片时画一个占位框，真实简历保持空白 */
  placeholderPhoto?: boolean;
  className?: string;
};

export default function ResumePaper({
  data,
  presentation,
  snapshot,
  photoUrl,
  placeholderPhoto = false,
  className = "",
}: ResumePaperProps) {
  const config = withDefaults(snapshot.config);
  const { theme, page, layout } = config;
  const gaps = DENSITY[theme.density];
  const fontFamily = FONT_STACK[theme.font];
  // data.photo 是「有没有照片」的唯一真相：删掉照片后不能再用上一次的签名 URL
  const photo = data.photo ? photoUrl || (/^https?:/.test(data.photo) ? data.photo : "") : "";

  const ordered = presentation.sections?.length
    ? presentation.sections
    : config.sections.map((section) => ({ key: section.key, visible: section.visible }));
  const visible = ordered
    .filter((section) => section.visible && RESUME_SECTION_KEYS.includes(section.key))
    .map((section) => section.key);

  const sidebarKeys = layout.startsWith("sidebar")
    ? config.layoutConfig.sidebarSections.filter((key) => visible.includes(key))
    : [];
  const mainKeys = sidebarKeys.length > 0
    ? visible.filter((key) => !sidebarKeys.includes(key))
    : visible;

  const paperStyle: CSSProperties = {
    width: "210mm",
    minHeight: "297mm",
    boxSizing: "border-box",
    backgroundColor: theme.background,
    color: theme.text,
    fontFamily,
    fontSize: `${theme.fontSize}px`,
    lineHeight: theme.lineHeight,
    padding: `${page.marginTop}mm ${page.marginRight}mm ${page.marginBottom}mm ${page.marginLeft}mm`,
  };

  const body: ReactNode = (
    <div style={{ display: "flex", flexDirection: "column", gap: `${gaps.section}px` }}>
      {mainKeys.map((key) => renderSection(key, data, config, gaps.item, layout))}
    </div>
  );

  return (
    <article className={`resume-paper ${className}`} style={paperStyle} aria-label={data.name ? `${data.name}的简历` : "简历纸面"}>
      <Header
        data={data}
        config={config}
        photo={photo}
        placeholderPhoto={placeholderPhoto}
        band={layout === "header-band"}
      />

      {sidebarKeys.length > 0 ? (
        <div
          style={{
            display: "flex",
            flexDirection: layout === "sidebar-right" ? "row-reverse" : "row",
            alignItems: "flex-start",
            gap: "7mm",
          }}
        >
          <aside
            style={{
              width: `${config.layoutConfig.sidebarWidth ?? 32}%`,
              flexShrink: 0,
              backgroundColor: theme.panel,
              borderRadius: "2mm",
              padding: "5mm 4mm",
              display: "flex",
              flexDirection: "column",
              gap: `${gaps.section}px`,
            }}
          >
            {sidebarKeys.map((key) => renderSection(key, data, config, gaps.item, layout, true))}
          </aside>
          <div style={{ flex: 1, minWidth: 0 }}>{body}</div>
        </div>
      ) : (
        body
      )}
    </article>
  );
}

/** 缩略图/固定比例预览：按给定倍率缩放到外框，纸面本身始终保持 210×297mm */
export function ScaledResumePaper({
  scale,
  className = "",
  ...props
}: ResumePaperProps & { scale: number; className?: string }) {
  return (
    <div
      className={`overflow-hidden ${className}`}
      style={{ width: `${210 * scale}mm`, height: `${297 * scale}mm` }}
    >
      <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: "210mm" }}>
        <ResumePaper {...props} />
      </div>
    </div>
  );
}

const PAPER_WIDTH_PX = (210 * 96) / 25.4;

/**
 * 窄屏适配：按容器宽度把 210mm 纸面等比缩到可见范围内，纸面排版本身不变。
 * 只作用于屏幕；打印时由 globals.css 去掉缩放、恢复真实 A4。
 */
export function FitPaperFrame({
  maxScale = 1,
  className = "w-full",
  boxClassName = "",
  children,
}: {
  maxScale?: number;
  className?: string;
  boxClassName?: string;
  children: ReactNode;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ scale: number; height: number } | null>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const content = contentRef.current;
    if (!frame || !content) return;
    const update = () => {
      const scale = Math.min(maxScale, frame.clientWidth / PAPER_WIDTH_PX);
      const height = Math.ceil(content.scrollHeight * scale);
      setFit((prev) =>
        prev && Math.abs(prev.scale - scale) < 0.001 && Math.abs(prev.height - height) <= 1
          ? prev
          : { scale, height },
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    observer.observe(content);
    void document.fonts?.ready.then(update).catch(() => {});
    return () => observer.disconnect();
  }, [maxScale]);

  return (
    <div ref={frameRef} className={className}>
      <div
        className={`resume-fit-box mx-auto overflow-hidden ${boxClassName}`}
        style={{
          width: fit ? `${210 * fit.scale}mm` : 0,
          height: fit ? `${fit.height}px` : 0,
        }}
      >
        <div
          ref={contentRef}
          style={{
            width: "210mm",
            transform: `scale(${fit?.scale ?? 0})`,
            transformOrigin: "top left",
            visibility: fit ? "visible" : "hidden",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

function Header({
  data,
  config,
  photo,
  placeholderPhoto,
  band,
}: {
  data: ResumeData;
  config: ResumeTemplateConfig;
  photo: string;
  placeholderPhoto: boolean;
  band: boolean;
}) {
  const { theme, page } = config;
  const contacts = [data.phone, data.email, data.city].filter(Boolean);
  const subtitle = data.targetRole;
  const photoSide = config.header.photo;
  const muted = band ? "rgba(255,255,255,0.8)" : theme.muted;
  const strong = band ? "#FFFFFF" : theme.text;
  const accentText = band ? "rgba(255,255,255,0.92)" : theme.accent;

  const style: CSSProperties = band
    ? {
        margin: `-${page.marginTop}mm -${page.marginRight}mm ${DENSITY[theme.density].section}px -${page.marginLeft}mm`,
        padding: `${Math.max(page.marginTop, 10)}mm ${page.marginRight}mm 7mm ${page.marginLeft}mm`,
        backgroundColor: theme.accent,
      }
    : {
        paddingBottom: "4mm",
        borderBottom: `1px solid ${theme.divider}`,
        marginBottom: `${DENSITY[theme.density].section}px`,
      };

  const photoBox = (
    <Photo
      src={photo}
      placeholder={placeholderPhoto}
      shape={config.header.photoShape}
      band={band}
      panel={band ? "rgba(255,255,255,0.14)" : theme.panel}
      mutedColor={muted}
    />
  );

  return (
    <header style={{ ...style, display: "flex", alignItems: "center", gap: "6mm" }}>
      {photoSide === "left" && photoBox}
      <div style={{ flex: 1, minWidth: 0 }}>
        <h1
          style={{
            margin: 0,
            fontSize: `${Math.max(theme.fontSize * 1.75, 21)}px`,
            lineHeight: 1.2,
            fontWeight: 700,
            letterSpacing: "0.02em",
            color: strong,
          }}
        >
          {data.name || "姓名"}
        </h1>
        {subtitle && (
          <div style={{ marginTop: 4, fontSize: `${theme.fontSize}px`, color: accentText }}>
            {subtitle}
          </div>
        )}
        <div
          style={{
            marginTop: 6,
            display: "flex",
            flexWrap: "wrap",
            flexDirection: config.header.contactLayout === "stacked" ? "column" : "row",
            alignItems: config.header.contactLayout === "stacked" ? "flex-start" : "center",
            gap: config.header.contactLayout === "stacked" ? 2 : "4mm",
            fontSize: `${Math.max(theme.fontSize - 1, 10)}px`,
            color: muted,
          }}
        >
          {contacts.map((item) => (
            <span key={item}>{item}</span>
          ))}
          {data.jobStatus && <span>{data.jobStatus}</span>}
          {data.graduationYear && <span>{data.graduationYear} 届</span>}
        </div>
      </div>
      {photoSide === "right" && photoBox}
    </header>
  );
}

function Photo({
  src,
  placeholder,
  shape,
  band,
  panel,
  mutedColor,
}: {
  src: string;
  placeholder: boolean;
  shape: ResumeTemplateConfig["header"]["photoShape"];
  band: boolean;
  panel: string;
  mutedColor: string;
}) {
  if (!src && !placeholder) return null;
  const circle = shape === "circle";
  const size = circle
    ? { width: "30mm", height: "30mm" }
    : { width: "26mm", height: "34mm" };
  const radius = circle ? "50%" : shape === "rounded" ? "2.5mm" : "0";

  return (
    <div
      style={{
        ...size,
        flexShrink: 0,
        borderRadius: radius,
        overflow: "hidden",
        backgroundColor: panel,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- 签名 URL 的域名是部署变量，见 user-avatar 的说明
        <img src={src} alt={placeholder ? "" : "照片"} className="img-outline-light" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      ) : (
        <UserRound size={circle ? 30 : 34} style={{ color: band ? "rgba(255,255,255,0.75)" : mutedColor }} />
      )}
    </div>
  );
}

function renderSection(
  key: ResumeSectionKey,
  data: ResumeData,
  config: ResumeTemplateConfig,
  itemGap: number,
  layout: ResumeTemplateConfig["layout"],
  compact = false,
) {
  if (!hasContent(key, data)) return null;
  const timeline = layout === "timeline" && (key === "educations" || key === "experiences" || key === "projects");

  return (
    <section key={key} className="resume-block" style={{ minWidth: 0 }}>
      <SectionTitle config={config} text={sectionTitle(config, key)} compact={compact} />
      <div style={{ display: "flex", flexDirection: "column", gap: `${itemGap}px` }}>
        {renderContent(key, data, config, timeline)}
      </div>
    </section>
  );
}

function SectionTitle({
  config,
  text,
  compact,
}: {
  config: ResumeTemplateConfig;
  text: string;
  compact: boolean;
}) {
  const { theme } = config;
  const base: CSSProperties = {
    fontSize: `${Math.max(theme.fontSize * 0.98, 11.5)}px`,
    fontWeight: 700,
    color: theme.accent,
    lineHeight: 1.4,
    marginBottom: 6,
  };
  const style = theme.sectionTitle;
  const title = <span style={base}>{text}</span>;

  if (style === "bar") {
    return (
      <div
        className="resume-section-title"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 7,
          backgroundColor: theme.panel,
          borderLeft: `3px solid ${theme.accent}`,
          padding: compact ? "3px 7px" : "4px 9px",
          marginBottom: 8,
        }}
      >
        {title}
      </div>
    );
  }
  if (style === "underline") {
    return (
      <div
        className="resume-section-title"
        style={{ borderBottom: `1.5px solid ${theme.accent}`, paddingBottom: 3, marginBottom: 8 }}
      >
        {title}
      </div>
    );
  }
  if (style === "pill") {
    return (
      <div className="resume-section-title" style={{ marginBottom: 8 }}>
        <span
          style={{
            ...base,
            display: "inline-block",
            backgroundColor: theme.panel,
            borderRadius: 999,
            padding: "2px 11px",
            marginBottom: 0,
          }}
        >
          {text}
        </span>
      </div>
    );
  }
  return (
    <div className="resume-section-title" style={{ marginBottom: 6 }}>
      {title}
    </div>
  );
}

function renderContent(
  key: ResumeSectionKey,
  data: ResumeData,
  config: ResumeTemplateConfig,
  timeline: boolean,
): ReactNode {
  const muted = { color: config.theme.muted };
  const entry = (node: ReactNode, index: number) =>
    timeline ? (
      <div
        key={index}
        className="resume-block"
        style={{
          position: "relative",
          borderLeft: `1.5px solid ${config.theme.divider}`,
          paddingLeft: 11,
          paddingBottom: 2,
        }}
      >
        <span
          aria-hidden
          style={{
            position: "absolute",
            left: -4,
            top: 5,
            width: 6.5,
            height: 6.5,
            borderRadius: "50%",
            backgroundColor: config.theme.accent,
          }}
        />
        {node}
      </div>
    ) : (
      <div key={index} className="resume-block">
        {node}
      </div>
    );

  switch (key) {
    case "intent": {
      const rows = [
        ["目标岗位", data.targetRole],
        ["目标城市", data.targetCity],
        ["期望薪资", data.expectedSalary],
        ["求职状态", data.jobStatus],
        ["毕业年份", data.graduationYear],
      ].filter(([, value]) => Boolean(value));
      return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 10mm" }}>
          {rows.map(([label, value]) => (
            <span key={label} style={{ minWidth: "32mm" }}>
              <span style={muted}>{label}：</span>
              {value}
            </span>
          ))}
        </div>
      );
    }
    case "summary":
      return <p style={{ margin: 0, whiteSpace: "pre-wrap", textAlign: "justify" }}>{data.summary}</p>;
    case "educations":
      return data.educations.map((row, index) =>
        entry(
          <>
            <Line
              left={
                <>
                  <strong>{row.school}</strong>
                  {(row.major || row.degree) && (
                    <span style={muted}>　{[row.major, row.degree].filter(Boolean).join(" · ")}</span>
                  )}
                </>
              }
              right={dateRange(row.start, row.end)}
              mutedColor={config.theme.muted}
            />
            {row.gpa && <div style={{ ...muted, fontSize: "0.95em" }}>GPA {row.gpa}</div>}
            {row.detail && <p style={{ margin: "2px 0 0" }}>{row.detail}</p>}
          </>,
          index,
        ),
      );
    case "experiences":
      return data.experiences.map((row, index) =>
        entry(
          <>
            <Line
              left={
                <>
                  <strong>{row.company}</strong>
                  {row.role && <span style={muted}>　{row.role}</span>}
                </>
              }
              right={dateRange(row.start, row.end)}
              mutedColor={config.theme.muted}
            />
            {(row.type || row.city) && (
              <div style={{ ...muted, fontSize: "0.95em" }}>{[row.type, row.city].filter(Boolean).join(" · ")}</div>
            )}
            <Bullets items={row.highlights} />
          </>,
          index,
        ),
      );
    case "projects":
      return data.projects.map((row, index) =>
        entry(
          <>
            <Line
              left={
                <>
                  <strong>{row.name}</strong>
                  {row.role && <span style={muted}>　{row.role}</span>}
                </>
              }
              right={dateRange(row.start, row.end)}
              mutedColor={config.theme.muted}
            />
            <Bullets items={row.highlights} />
          </>,
          index,
        ),
      );
    case "skills":
      return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 7px" }}>
          {data.skills.map((row) => (
            <span
              key={row.name}
              style={{
                border: `1px solid ${config.theme.divider}`,
                backgroundColor: config.theme.panel,
                borderRadius: 4,
                padding: "2px 8px",
              }}
            >
              {row.name}
              {row.level && <span style={{ ...muted, fontSize: "0.9em" }}>　{row.level}</span>}
            </span>
          ))}
        </div>
      );
    case "awards":
      return data.awards.map((row, index) =>
        entry(
          <>
            <Line
              left={<strong>{row.name}</strong>}
              right={row.date}
              mutedColor={config.theme.muted}
            />
            {row.detail && <p style={{ margin: "1px 0 0", ...muted }}>{row.detail}</p>}
          </>,
          index,
        ),
      );
    case "certificates":
      return data.certificates.map((row, index) =>
        entry(
          <>
            <Line
              left={<strong>{row.name}</strong>}
              right={row.date}
              mutedColor={config.theme.muted}
            />
            {row.detail && <p style={{ margin: "1px 0 0", ...muted }}>{row.detail}</p>}
          </>,
          index,
        ),
      );
    default:
      return null;
  }
}

function Line({
  left,
  right,
  mutedColor,
}: {
  left: ReactNode;
  right: string;
  mutedColor: string;
}) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
      <div style={{ minWidth: 0 }}>{left}</div>
      {right && (
        <span style={{ color: mutedColor, whiteSpace: "nowrap", fontSize: "0.95em", fontVariantNumeric: "tabular-nums" }}>
          {right}
        </span>
      )}
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <ul style={{ margin: "3px 0 0", paddingLeft: 16 }}>
      {items.map((item, index) => (
        <li key={index} style={{ margin: "1px 0" }}>
          {item}
        </li>
      ))}
    </ul>
  );
}

function dateRange(start: string, end: string) {
  if (start && end) return `${start} – ${end}`;
  return start || end;
}

function hasContent(key: ResumeSectionKey, data: ResumeData): boolean {
  switch (key) {
    case "intent":
      return Boolean(data.targetRole || data.targetCity || data.expectedSalary || data.jobStatus || data.graduationYear);
    case "summary":
      return Boolean(data.summary);
    case "educations":
      return data.educations.length > 0;
    case "experiences":
      return data.experiences.length > 0;
    case "projects":
      return data.projects.length > 0;
    case "skills":
      return data.skills.length > 0;
    case "awards":
      return data.awards.length > 0;
    case "certificates":
      return data.certificates.length > 0;
    default:
      return false;
  }
}

/** 旧快照可能缺字段：渲染前按当前默认值补齐，避免一处 undefined 把整页打空 */
function withDefaults(raw: ResumeTemplateConfig): ResumeTemplateConfig {
  const base = defaultTemplateConfig();
  return {
    ...base,
    ...raw,
    layout: raw?.layout ?? base.layout,
    layoutConfig: { ...base.layoutConfig, ...raw?.layoutConfig },
    page: { ...base.page, ...raw?.page },
    theme: { ...base.theme, ...raw?.theme },
    header: { ...base.header, ...raw?.header },
    sections: raw?.sections?.length ? raw.sections : base.sections,
  };
}
