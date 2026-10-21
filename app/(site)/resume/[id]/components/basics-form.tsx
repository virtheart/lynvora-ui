"use client";

import { useRef, useState } from "react";
import { Button, Input } from "antd";
import { ImagePlus, Trash2 } from "lucide-react";
import { uploadResumeFile } from "@/lib/services/resume";
import type { ResumeData } from "@/lib/types/resume";
import FormField from "./form-field";

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

/** 页头基本信息：不参与章节排序；照片走私有存储，只保存文件 ID。 */
export default function BasicsForm({
  data,
  photoUrl,
  disabled,
  onChange,
}: {
  data: ResumeData;
  photoUrl: string | null;
  disabled: boolean;
  onChange: (patch: Partial<ResumeData>) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("照片只支持 jpg、png、webp。");
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setError("照片不能超过 2MB。");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const uploaded = await uploadResumeFile(file, "resume_photo");
      onChange({ photo: uploaded.id });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "照片上传失败。");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <section
      id="resume-section-basic"
      className="scroll-mt-24 rounded-xl border border-white/10 bg-white/[0.03] p-4"
    >
      <h2 className="text-sm font-medium text-white">基本信息</h2>
      <p className="mt-0.5 text-[10.5px] text-zinc-600">
        固定在页头，不参与章节排序；AI 不会改写电话、邮箱与照片。
      </p>

      <div className="mt-3 flex gap-4">
        <div className="flex w-24 shrink-0 flex-col items-center gap-2">
          <div className="flex h-28 w-24 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-white/[0.03]">
            {photoUrl && data.photo ? (
              // eslint-disable-next-line @next/next/no-img-element -- 签名 URL 域名由部署环境决定
              <img src={photoUrl} alt="简历照片" className="h-full w-full object-cover" />
            ) : (
              <ImagePlus size={20} className="text-zinc-600" />
            )}
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => void pick(event.target.files?.[0])}
          />
          <div className="flex gap-1">
            <Button
              size="small"
              disabled={disabled || uploading}
              loading={uploading}
              onClick={() => inputRef.current?.click()}
            >
              上传照片
            </Button>
            {data.photo && (
              <Button
                size="small"
                type="text"
                danger
                disabled={disabled || uploading}
                aria-label="删除照片"
                icon={<Trash2 size={13} />}
                onClick={() => onChange({ photo: "" })}
              />
            )}
          </div>
        </div>

        <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="姓名">
            <Input
              value={data.name}
              maxLength={40}
              disabled={disabled}
              onChange={(event) => onChange({ name: event.target.value })}
              placeholder="张三"
            />
          </FormField>
          <FormField label="所在城市">
            <Input
              value={data.city}
              maxLength={40}
              disabled={disabled}
              onChange={(event) => onChange({ city: event.target.value })}
              placeholder="杭州"
            />
          </FormField>
          <FormField label="电话">
            <Input
              value={data.phone}
              maxLength={30}
              disabled={disabled}
              onChange={(event) => onChange({ phone: event.target.value })}
              placeholder="138 0000 0000"
            />
          </FormField>
          <FormField label="邮箱">
            <Input
              value={data.email}
              maxLength={80}
              disabled={disabled}
              onChange={(event) => onChange({ email: event.target.value })}
              placeholder="name@example.com"
            />
          </FormField>
        </div>
      </div>
      {error && <p className="mt-2 text-[11px] text-rose-300">{error}</p>}
    </section>
  );
}
