import { Select } from "antd";
import { useMemo } from "react";
import { EDUCATION_FLOORS } from "@/lib/types/jobs-fields";
import {
  BATCH_SEASONS,
  BATCH_YEARS,
  OWNERSHIPS,
  type JobFilters,
} from "@/lib/types/jobs";
import { hotCityOptions } from "@/lib/types/dict";
import { useDictionaries } from "@/lib/services/dict-store";
import { CitySelect, IndustrySelect } from "@/components/dict-select";
import { Chip } from "./filter-chip-group";
import Panel from "@/components/panel";

/**
 * 岗位库筛选面板。
 *
 * <p>维度只留表里真有的：行业、城市、届、招聘季、学历、企业性质。
 * 面向对象、用工类型、专业、技能这些 vh_position 里没有列，摆出来也筛不了。
 *
 * <p>行业与城市来自字典 / 行政区划（117 / 388 条），所以不用芯片墙：
 * 分组下拉 + 输入即搜；城市另给一排热门快捷项，覆盖大多数人的一次点击。
 */
export default function JobsFilterPanel({
  filters,
  onPatch,
}: {
  filters: JobFilters;
  onPatch: (next: Partial<JobFilters>) => void;
}) {
  const { regions } = useDictionaries();
  const hotCities = useMemo(() => hotCityOptions(regions), [regions]);

  const toggleHotCity = (code: string) =>
    onPatch({
      city: filters.city.includes(code)
        ? filters.city.filter((item) => item !== code)
        : [...filters.city, code],
    });

  return (
    <Panel className="flex flex-col gap-3 p-4">
      <div className="flex items-start gap-3">
        <span className="w-8 shrink-0 pt-1 text-xs text-zinc-500">行业</span>
        <IndustrySelect
          className="min-w-0 flex-1"
          value={filters.industry}
          onChange={(industry) => onPatch({ industry })}
        />
      </div>

      <div className="flex items-start gap-3">
        <span className="w-8 shrink-0 pt-1 text-xs text-zinc-500">城市</span>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <CitySelect
            className="w-64 max-w-full"
            value={filters.city}
            onChange={(city) => onPatch({ city })}
          />
          <span className="text-[11px] text-zinc-600">热门</span>
          {hotCities.map((city) => (
            <Chip
              key={city.value}
              active={filters.city.includes(city.value)}
              onClick={() => toggleHotCity(city.value)}
            >
              {city.label}
            </Chip>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 pt-1 sm:flex sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-2">
        <label className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
          <span className="text-xs whitespace-nowrap text-zinc-500">届</span>
          <Select
            className="w-full sm:w-28"
            size="small"
            variant="filled"
            allowClear
            placeholder="不限"
            value={filters.batchYear || undefined}
            options={BATCH_YEARS.map((year) => ({ value: String(year), label: `${year} 届` }))}
            onChange={(batchYear) => onPatch({ batchYear: batchYear ?? "" })}
          />
        </label>

        <label className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
          <span className="text-xs whitespace-nowrap text-zinc-500">招聘季</span>
          <Select
            className="w-full sm:w-28"
            size="small"
            variant="filled"
            allowClear
            placeholder="不限"
            value={filters.batchSeason || undefined}
            options={BATCH_SEASONS.map((season) => ({ value: season, label: season }))}
            onChange={(batchSeason) => onPatch({ batchSeason: batchSeason ?? "" })}
          />
        </label>

        <label className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
          <span className="text-xs whitespace-nowrap text-zinc-500">学历</span>
          <Select
            className="w-full sm:w-44"
            size="small"
            mode="multiple"
            variant="filled"
            allowClear
            maxTagCount="responsive"
            placeholder="不限"
            value={filters.education}
            options={EDUCATION_FLOORS.map((value) => ({ value, label: value }))}
            onChange={(education) => onPatch({ education })}
          />
        </label>

        <label className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
          <span className="text-xs whitespace-nowrap text-zinc-500">性质</span>
          <Select
            className="w-full sm:w-44"
            size="small"
            mode="multiple"
            variant="filled"
            allowClear
            maxTagCount="responsive"
            placeholder="不限"
            value={filters.ownership}
            options={OWNERSHIPS.map((value) => ({ value, label: value }))}
            onChange={(ownership) => onPatch({ ownership })}
          />
        </label>
      </div>
    </Panel>
  );
}
