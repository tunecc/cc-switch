// Grok Build（Grok CLI）config.toml 的模型读写：fork 模型徽章与快捷切换专用。
//
// Grok Build 用两段选模型：`[models] default = "<别名>"` 指向一张 `[model."<别名>"]`
// 表，表内的 `model` 才是发给上游的真实模型。上游表单（grokBuildConfig.ts）与后端
// grok_config::validate_config_toml 都按这个结构处理，上游自 v4.0.0 起如此。
//
// 这里只读写这个结构，不碰 TOML 顶层的 `model`：那是 Codex 的键，写进 Grok Build
// 配置会与 `[model."…"]` 表冲突，让整个文件变成非法 TOML。

import { parse as parseToml, stringify as stringifyToml } from "smol-toml";

interface GrokBuildModelSelection {
  /** `[models] default` 的值，即所选表的键（客户端可见的别名）。 */
  profile: string;
  /** 所选表里的 `model`，即发给上游的真实模型；表内为空时回退为别名。 */
  model: string;
}

type Table = Record<string, unknown>;

const hasOwn = (table: Table, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(table, key);

const asRecord = (value: unknown): Table | undefined =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Table)
    : undefined;

const trimmedString = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

/** 解析 Grok Build 的 config.toml；非字符串、空白或不可解析一律 null。 */
const parseRoot = (configToml: unknown): Table | null => {
  if (typeof configToml !== "string" || !configToml.trim()) return null;
  try {
    return asRecord(parseToml(configToml)) ?? null;
  } catch {
    return null;
  }
};

/** 文档顺序的全部 `[model."<键>"]` 表；顶层 `model` 不是表时视为没有表。 */
const listModelTables = (root: Table): [string, Table][] => {
  const tables = asRecord(root.model);
  if (!tables) return [];
  return Object.keys(tables)
    .map((key) => [key, asRecord(tables[key])] as const)
    .filter((entry): entry is [string, Table] => entry[1] !== undefined);
};

/**
 * 读取当前模型。取 `[models] default` 所指表的 `model`；没有 `default`、所指表
 * 不存在或 config 不可用时返回 null，不编造默认模型。
 */
export function readGrokBuildModel(
  configToml: unknown,
): GrokBuildModelSelection | null {
  const root = parseRoot(configToml);
  if (!root) return null;
  const profile = trimmedString(asRecord(root.models)?.default);
  if (!profile) return null;
  const selected = asRecord(asRecord(root.model)?.[profile]);
  if (!selected) return null;
  return { profile, model: trimmedString(selected.model) || profile };
}

/** 取一张空闲的表键：优先用模型名本身，被占用时依次加 -2、-3… */
const freeTableKey = (tables: Table, model: string): string => {
  if (!hasOwn(tables, model)) return model;
  for (let n = 2; ; n += 1) {
    const candidate = `${model}-${n}`;
    if (!hasOwn(tables, candidate)) return candidate;
  }
};

/**
 * 把所选模型写回 Grok Build 的 config.toml，返回新的 TOML 文本。
 *
 * - 已有表的 `model` 就是所选模型：只把 `[models] default` 指过去（多张候选时优先
 *   当前所选表，否则文档顺序第一张），表内容不动。
 * - 没有：以当前所选表（否则文档顺序第一张，再否则空表）为模板复制全部字段，
 *   `model` 设为所选模型，新建一张表并让 `default` 指过去。新表的 `name` 在模板中
 *   为空、等于模板的旧 `model` 或等于模板的键名时写为所选模型，其余保留。
 * - 其他表、`[models]` 下的其他键和根下的其他键原样保留，不删除任何表。
 *
 * config 为空白、不可解析或模型名为空时原样返回；写不出合法 TOML 时同样原样返回。
 */
export function applyGrokBuildModel(configToml: string, model: string): string {
  const root = parseRoot(configToml);
  const targetModel = trimmedString(model);
  if (!root || !targetModel) return configToml;

  const tables = asRecord(root.model) ?? {};
  const entries = listModelTables(root);
  const currentKey = trimmedString(asRecord(root.models)?.default);

  const setDefault = (key: string) => {
    root.models = { ...asRecord(root.models), default: key };
  };

  const candidates = entries.filter(
    ([, table]) => trimmedString(table.model) === targetModel,
  );
  if (candidates.length > 0) {
    const target =
      candidates.find(([key]) => key === currentKey) ?? candidates[0];
    setDefault(target[0]);
  } else {
    const templateEntry =
      entries.find(([key]) => key === currentKey) ?? entries[0];
    const template = templateEntry?.[1] ?? {};
    const key = freeTableKey(tables, targetModel);
    // 复制模板后只改 model；name 跟随模型还是保留，按模板原值判断
    const nextTable: Table = { ...template, model: targetModel };
    const templateName = trimmedString(template.name);
    if (
      !templateName ||
      templateName === trimmedString(template.model) ||
      templateName === templateEntry?.[0]
    ) {
      nextTable.name = targetModel;
    }
    // 用 defineProperty 赋值，模型名恰为 __proto__ 之类时也不会改到原型
    const nextTables: Table = { ...tables };
    Object.defineProperty(nextTables, key, {
      value: nextTable,
      enumerable: true,
      writable: true,
      configurable: true,
    });
    root.model = nextTables;
    setDefault(key);
  }

  try {
    return `${stringifyToml(root).trim()}\n`;
  } catch {
    return configToml;
  }
}
