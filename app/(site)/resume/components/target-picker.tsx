"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Select } from "antd";
import { fetchApplications } from "@/lib/services/progress";
import { fetchJobs } from "@/lib/services/jobs";
import { DEFAULT_FILTERS } from "@/lib/types/jobs";
import type { Application } from "@/lib/types/progress";
import type { Job } from "@/lib/types/jobs";

/**
 * 目标岗位选择：投递记录与岗位库合并成一个搜索框。
 * 值带前缀区分来源——投递走 applicationId，创建时顺带把新简历绑到该投递。
 */
export default function TargetPicker({
  value,
  onChange,
  disabled = false,
}: {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  disabled?: boolean;
}) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [searching, setSearching] = useState(false);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (disabled || loadedRef.current) return;
    loadedRef.current = true;
    void (async () => {
      try {
        setApplications(await fetchApplications());
      } catch {
        setApplications([]);
      }
    })();
  }, [disabled]);

  const search = (keyword: string) => {
    const query = keyword.trim();
    if (!query) {
      setJobs([]);
      return;
    }
    setSearching(true);
    void (async () => {
      try {
        const result = await fetchJobs({ ...DEFAULT_FILTERS, keyword: query }, 1, 10);
        setJobs(result.items);
      } catch {
        setJobs([]);
      } finally {
        setSearching(false);
      }
    })();
  };

  const options = useMemo(() => {
    const groups: {
      label: string;
      options: { value: string; label: string }[];
    }[] = [];
    if (applications.length > 0) {
      groups.push({
        label: "我的投递",
        options: applications.map((app) => ({
          value: `application:${app.id}`,
          label: `${app.company} · ${app.role}`,
        })),
      });
    }
    if (jobs.length > 0) {
      groups.push({
        label: "岗位库",
        options: jobs.map((job) => ({
          value: `position:${job.id}`,
          label: `${job.company} · ${job.title}`,
        })),
      });
    }
    return groups;
  }, [applications, jobs]);

  return (
    <Select
      allowClear
      showSearch
      value={value}
      onChange={(next) => onChange(next || undefined)}
      onSearch={search}
      filterOption={false}
      disabled={disabled}
      loading={searching}
      options={options}
      placeholder="可选：搜索岗位，或从投递记录选择"
      notFoundContent={searching ? "搜索中…" : "输入关键词搜索岗位"}
      className="w-full"
    />
  );
}
