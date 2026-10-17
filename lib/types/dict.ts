// 字典与行政区划的形状契约与组树助手。与后端 vo/DictVO、vo/RegionVO 对齐。
//
// 后端一律扁平返回，树在前端组：少一层递归查询，下拉里也能直接搜到任意层级。

export type DictNode = {
  id: string;
  type: string;
  /** "0" 表示顶级 */
  parentId: string;
  code: string;
  name: string;
  level: number;
  sort: number;
  status: number;
};

export type RegionNode = {
  id: string;
  parentId: string;
  /** 国标 6 位行政区划代码，业务表存它 */
  adcode: string;
  name: string;
  shortName: string | null;
  /** 1 省级 2 市级 */
  level: number;
  sort: number;
  status: number;
};

export type TreeNode<T> = T & { children: TreeNode<T>[] };

/** 按 parentId 组树；指向不存在父级的节点当根处理，不丢数据 */
export function buildTree<T extends { id: string; parentId: string }>(nodes: T[]): TreeNode<T>[] {
  const byId = new Map<string, TreeNode<T>>();
  for (const node of nodes) {
    byId.set(node.id, { ...node, children: [] });
  }
  const roots: TreeNode<T>[] = [];
  for (const node of byId.values()) {
    const parent = node.parentId === "0" ? undefined : byId.get(node.parentId);
    if (parent) parent.children.push(node);
    else roots.push(node);
  }
  return roots;
}

/**
 * 行业下拉：门类直出名称，大类带上门类前缀，避免「制造业 / 汽车制造业」这种同名歧义。
 *
 * <p>顺序按「门类在前、它的大类紧随其后」重排——后端是 level 排序返回的，
 * 直接用会出现「20 个门类一堆、97 个大类一堆」，翻起来找不到彼此的从属关系。
 */
export function industryOptions(nodes: DictNode[]): { value: string; label: string }[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const childrenOf = new Map<string, DictNode[]>();
  const roots: DictNode[] = [];
  for (const node of nodes) {
    if (node.parentId === "0") {
      roots.push(node);
      continue;
    }
    const list = childrenOf.get(node.parentId) ?? [];
    list.push(node);
    childrenOf.set(node.parentId, list);
  }

  const ordered: DictNode[] = [];
  for (const root of roots) {
    ordered.push(root, ...(childrenOf.get(root.id) ?? []));
  }
  // 父节点不在结果里的孤立节点也要出现，否则选项会凭空消失
  const seen = new Set(ordered.map((node) => node.id));
  for (const node of nodes) {
    if (!seen.has(node.id)) ordered.push(node);
  }

  return ordered.map((node) => {
    const parent = byId.get(node.parentId);
    return {
      value: node.code,
      label: parent ? `${parent.name} / ${node.name}` : node.name,
    };
  });
}

/**
 * 城市下拉：二级节点；直辖市的省级行本身充当城市（它没有真正的市级节点）。
 *
 * <p>值统一是 adcode，后端按它查名称。
 */
export function cityOptions(nodes: RegionNode[]): { value: string; label: string }[] {
  const provinces = nodes.filter((node) => node.level === 1);
  const citiesByParent = new Map<string, RegionNode[]>();
  for (const node of nodes) {
    if (node.level !== 2) continue;
    const list = citiesByParent.get(node.parentId) ?? [];
    list.push(node);
    citiesByParent.set(node.parentId, list);
  }
  const options: { value: string; label: string }[] = [];
  for (const province of provinces) {
    const cities = citiesByParent.get(province.id) ?? [];
    if (cities.length === 0) {
      options.push({ value: province.adcode, label: province.name });
      continue;
    }
    for (const city of cities) {
      options.push({ value: city.adcode, label: `${province.name} / ${city.name}` });
    }
  }
  return options;
}

/* ===== 下拉选择：分组选项 ===== */

/** 字典类型码，与后端 vh_dict.type 同源 */
export const DICT_INDUSTRY = "industry";

export type SelectOption = { value: string; label: string };
/** antd Select 的分组形状：label 是组标题（不可选），options 才是可选项 */
export type SelectGroup = { label: string; options: SelectOption[] };

/**
 * 首屏快捷城市。名字不写死，按 adcode 从行政区划里取——否则行政区划一改名，
 * 这里就成了第二份要同步的名单。
 */
export const HOT_CITY_ADCODES = [
  "110000", // 北京
  "310000", // 上海
  "440100", // 广州
  "440300", // 深圳
  "330100", // 杭州
  "510100", // 成都
  "320100", // 南京
  "420100", // 武汉
] as const;

/**
 * 行业下拉：门类作分组标题，每条下面第一项是「整类」。
 *
 * <p>117 个行业平铺没人翻得动，按门类分组后每组只有 1–31 项；
 * 再加一条「制造业（全部）」，筛整类不用勾 31 个子类。
 */
export function industryGroups(nodes: DictNode[]): SelectGroup[] {
  const childrenOf = new Map<string, DictNode[]>();
  const roots: DictNode[] = [];
  for (const node of nodes) {
    if (node.parentId === "0") {
      roots.push(node);
      continue;
    }
    const list = childrenOf.get(node.parentId) ?? [];
    list.push(node);
    childrenOf.set(node.parentId, list);
  }

  const groups: SelectGroup[] = roots.map((root) => {
    const children = childrenOf.get(root.id) ?? [];
    return {
      label: root.name,
      options:
        children.length > 0
          ? [
              { value: root.code, label: `${root.name}（全部）` },
              ...children.map((child) => ({ value: child.code, label: child.name })),
            ]
          : [{ value: root.code, label: root.name }],
    };
  });

  // 父级没下发的孤立节点（数据修坏的兜底）不能凭空空掉，归到「其他」
  const covered = new Set(roots.map((root) => root.id));
  for (const children of childrenOf.values()) {
    for (const child of children) covered.add(child.id);
  }
  const orphans = nodes.filter((node) => !covered.has(node.id));
  if (orphans.length > 0) {
    groups.push({ label: "其他", options: orphans.map((node) => ({ value: node.code, label: node.name })) });
  }
  return groups;
}

/**
 * 城市下拉：省作分组标题，市可多选。
 *
 * <p>直辖市与港澳台没有下级行政单位，它们自己就是城市，单独归到第一组，
 * 免得出现「北京市」组里只有一个「北京市」的怪结构。
 */
export function cityGroups(nodes: RegionNode[]): SelectGroup[] {
  const childrenOf = new Map<string, RegionNode[]>();
  const provinces: RegionNode[] = [];
  for (const node of nodes) {
    if (node.level === 1) {
      provinces.push(node);
      continue;
    }
    const list = childrenOf.get(node.parentId) ?? [];
    list.push(node);
    childrenOf.set(node.parentId, list);
  }

  const groups: SelectGroup[] = [];
  const standalone: SelectOption[] = [];
  for (const province of provinces) {
    const cities = childrenOf.get(province.id) ?? [];
    if (cities.length === 0) {
      standalone.push({ value: province.adcode, label: province.name });
      continue;
    }
    groups.push({
      label: province.name,
      options: cities.map((city) => ({ value: city.adcode, label: city.name })),
    });
  }
  if (standalone.length > 0) {
    groups.unshift({ label: "直辖市 / 港澳台", options: standalone });
  }
  return groups;
}

/** 热门城市快捷项：按 HOT_CITY_ADCODES 的顺序出，查不到的跳过（行政区划调整时不至于渲染空值） */
export function hotCityOptions(nodes: RegionNode[]): SelectOption[] {
  const byCode = new Map(nodes.map((node) => [node.adcode, node]));
  return HOT_CITY_ADCODES.flatMap((code) => {
    const node = byCode.get(code);
    return node ? [{ value: node.adcode, label: node.name }] : [];
  });
}
