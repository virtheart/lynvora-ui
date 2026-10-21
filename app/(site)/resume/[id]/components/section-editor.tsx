"use client";

import {
  RESUME_SECTION_LABELS,
  type ResumeAward,
  type ResumeCertificate,
  type ResumeData,
  type ResumeEducation,
  type ResumeExperience,
  type ResumePresentation,
  type ResumeProject,
  type ResumeSectionKey,
  type ResumeSkill,
} from "@/lib/types/resume";
import DatedEntryForm from "./dated-entry-form";
import EducationForm from "./education-form";
import ExperienceForm from "./experience-form";
import IntentForm from "./intent-form";
import ProjectForm from "./project-form";
import SectionCard from "./section-card";
import SkillForm from "./skill-form";
import SummaryForm from "./summary-form";

const HINTS: Record<ResumeSectionKey, string> = {
  intent: "让招聘方一眼看到你想做什么、在哪儿做、期望多少。",
  summary: "一段话概括你的年限、方向与代表成果。",
  educations: "学校、专业、学历与时间；GPA 与补充说明可选。",
  experiences: "写清职责与结果，每条要点尽量带数字。",
  projects: "选 2–3 个最能证明能力的项目，说明你的角色与产出。",
  skills: "只列真正会用的；熟练度会显示在纸面上。",
  awards: "竞赛、奖学金、荣誉称号等。",
  certificates: "语言、职业资格、技能认证等。",
};

const ADD_LABEL: Partial<Record<ResumeSectionKey, string>> = {
  educations: "添加教育经历",
  experiences: "添加经历",
  projects: "添加项目",
  skills: "添加技能",
  awards: "添加奖项",
  certificates: "添加证书",
};

const LIMITS: Partial<Record<ResumeSectionKey, number>> = {
  educations: 6,
  experiences: 12,
  projects: 8,
  skills: 30,
  awards: 10,
  certificates: 10,
};

type ListKey = "educations" | "experiences" | "projects" | "skills" | "awards" | "certificates";

const LIST_KEYS: ListKey[] = [
  "educations",
  "experiences",
  "projects",
  "skills",
  "awards",
  "certificates",
];

/**
 * 八个章节的统一编排：顺序与显隐来自 presentation，字段编辑写回 ResumeData。
 * 章节被隐藏时表单仍可编辑，只是提示内容不会出现在纸面上。
 */
export default function SectionEditor({
  data,
  presentation,
  disabled,
  updateData,
  updatePresentation,
}: {
  data: ResumeData;
  presentation: ResumePresentation;
  disabled: boolean;
  updateData: (updater: (prev: ResumeData) => ResumeData) => void;
  updatePresentation: (updater: (prev: ResumePresentation) => ResumePresentation) => void;
}) {
  const patch = (value: Partial<ResumeData>) =>
    updateData((prev) => ({ ...prev, ...value }));

  const addRow = (key: ResumeSectionKey) => {
    if (key === "educations") {
      updateData((prev) => ({
        ...prev,
        educations: [...prev.educations, { school: "", major: "", degree: "", start: "", end: "", gpa: "", detail: "" }],
      }));
    } else if (key === "experiences") {
      updateData((prev) => ({
        ...prev,
        experiences: [
          ...prev.experiences,
          { company: "", role: "", type: "", city: "", start: "", end: "", highlights: [""] },
        ],
      }));
    } else if (key === "projects") {
      updateData((prev) => ({
        ...prev,
        projects: [...prev.projects, { name: "", role: "", start: "", end: "", highlights: [""] }],
      }));
    } else if (key === "skills") {
      updateData((prev) => ({ ...prev, skills: [...prev.skills, { name: "", level: "" }] }));
    } else if (key === "awards") {
      updateData((prev) => ({
        ...prev,
        awards: [...prev.awards, { name: "", date: "", detail: "" }],
      }));
    } else if (key === "certificates") {
      updateData((prev) => ({
        ...prev,
        certificates: [...prev.certificates, { name: "", date: "", detail: "" }],
      }));
    }
  };

  const moveRow = (key: ResumeSectionKey, index: number, direction: -1 | 1) => {
    const move = <T,>(rows: T[]): T[] => {
      const target = index + direction;
      if (target < 0 || target >= rows.length) return rows;
      const next = [...rows];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    };
    if (key === "educations") updateData((prev) => ({ ...prev, educations: move(prev.educations) }));
    if (key === "experiences") updateData((prev) => ({ ...prev, experiences: move(prev.experiences) }));
    if (key === "projects") updateData((prev) => ({ ...prev, projects: move(prev.projects) }));
    if (key === "skills") updateData((prev) => ({ ...prev, skills: move(prev.skills) }));
    if (key === "awards") updateData((prev) => ({ ...prev, awards: move(prev.awards) }));
    if (key === "certificates") updateData((prev) => ({ ...prev, certificates: move(prev.certificates) }));
  };

  const removeRow = (key: ResumeSectionKey, index: number) => {
    if (key === "educations") updateData((prev) => ({ ...prev, educations: prev.educations.filter((_, i) => i !== index) }));
    if (key === "experiences") updateData((prev) => ({ ...prev, experiences: prev.experiences.filter((_, i) => i !== index) }));
    if (key === "projects") updateData((prev) => ({ ...prev, projects: prev.projects.filter((_, i) => i !== index) }));
    if (key === "skills") updateData((prev) => ({ ...prev, skills: prev.skills.filter((_, i) => i !== index) }));
    if (key === "awards") updateData((prev) => ({ ...prev, awards: prev.awards.filter((_, i) => i !== index) }));
    if (key === "certificates") updateData((prev) => ({ ...prev, certificates: prev.certificates.filter((_, i) => i !== index) }));
  };

  const toggle = (key: ResumeSectionKey) =>
    updatePresentation((prev) => ({
      sections: prev.sections.map((section) =>
        section.key === key ? { ...section, visible: !section.visible } : section,
      ),
    }));

  return (
    <div className="flex flex-col gap-3">
      {presentation.sections.map((section) => {
        const key = section.key;
        const hidden = !section.visible;
        const isList = (LIST_KEYS as string[]).includes(key);
        const rows = isList ? data[key as ListKey] : [];
        const limit = LIMITS[key];
        const canAdd = isList && (!limit || rows.length < limit);

        return (
          <SectionCard
            key={key}
            sectionKey={key}
            title={RESUME_SECTION_LABELS[key]}
            hint={HINTS[key]}
            hidden={hidden}
            addLabel={ADD_LABEL[key]}
            onAdd={canAdd ? () => addRow(key) : undefined}
            disabled={disabled}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] text-zinc-600">
                {hidden ? "隐藏时内容仍保留，重新显示即可恢复。" : "在右侧预览中实时查看效果。"}
              </span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => toggle(key)}
                className="text-[11px] text-zinc-500 transition-colors hover:text-zinc-200 disabled:opacity-50"
              >
                {hidden ? "显示此章节" : "隐藏此章节"}
              </button>
            </div>

            {key === "intent" && <IntentForm data={data} disabled={disabled} onChange={patch} />}
            {key === "summary" && <SummaryForm data={data} disabled={disabled} onChange={patch} />}
            {key === "educations" && (
              <EducationForm
                rows={data.educations}
                disabled={disabled}
                onChange={(index, value: Partial<ResumeEducation>) =>
                  updateData((prev) => ({
                    ...prev,
                    educations: prev.educations.map((row, i) => (i === index ? { ...row, ...value } : row)),
                  }))
                }
                onMove={(index, direction) => moveRow(key, index, direction)}
                onRemove={(index) => removeRow(key, index)}
              />
            )}
            {key === "experiences" && (
              <ExperienceForm
                rows={data.experiences}
                disabled={disabled}
                onChange={(index, value: Partial<ResumeExperience>) =>
                  updateData((prev) => ({
                    ...prev,
                    experiences: prev.experiences.map((row, i) => (i === index ? { ...row, ...value } : row)),
                  }))
                }
                onMove={(index, direction) => moveRow(key, index, direction)}
                onRemove={(index) => removeRow(key, index)}
              />
            )}
            {key === "projects" && (
              <ProjectForm
                rows={data.projects}
                disabled={disabled}
                onChange={(index, value: Partial<ResumeProject>) =>
                  updateData((prev) => ({
                    ...prev,
                    projects: prev.projects.map((row, i) => (i === index ? { ...row, ...value } : row)),
                  }))
                }
                onMove={(index, direction) => moveRow(key, index, direction)}
                onRemove={(index) => removeRow(key, index)}
              />
            )}
            {key === "skills" && (
              <SkillForm
                rows={data.skills}
                disabled={disabled}
                onChange={(index, value: Partial<ResumeSkill>) =>
                  updateData((prev) => ({
                    ...prev,
                    skills: prev.skills.map((row, i) => (i === index ? { ...row, ...value } : row)),
                  }))
                }
                onMove={(index, direction) => moveRow(key, index, direction)}
                onRemove={(index) => removeRow(key, index)}
              />
            )}
            {key === "awards" && (
              <DatedEntryForm
                rows={data.awards}
                disabled={disabled}
                nameLabel="奖项名称"
                placeholder="国家奖学金"
                onChange={(index, value: Partial<ResumeAward>) =>
                  updateData((prev) => ({
                    ...prev,
                    awards: prev.awards.map((row, i) => (i === index ? { ...row, ...value } : row)),
                  }))
                }
                onMove={(index, direction) => moveRow(key, index, direction)}
                onRemove={(index) => removeRow(key, index)}
              />
            )}
            {key === "certificates" && (
              <DatedEntryForm
                rows={data.certificates}
                disabled={disabled}
                nameLabel="证书名称"
                placeholder="CET-6"
                onChange={(index, value: Partial<ResumeCertificate>) =>
                  updateData((prev) => ({
                    ...prev,
                    certificates: prev.certificates.map((row, i) =>
                      i === index ? { ...row, ...value } : row,
                    ),
                  }))
                }
                onMove={(index, direction) => moveRow(key, index, direction)}
                onRemove={(index) => removeRow(key, index)}
              />
            )}
          </SectionCard>
        );
      })}
    </div>
  );
}
