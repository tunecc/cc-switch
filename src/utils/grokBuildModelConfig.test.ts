import { describe, expect, it } from "vitest";
import { parse as parseToml } from "smol-toml";
import {
  applyGrokBuildModel,
  readGrokBuildModel,
} from "./grokBuildModelConfig";

// 字段齐全的 Grok Build 供应商配置（表单 stringifyToml 生成的形态）
const FULL_CONFIG = [
  "[models]",
  'default = "grok-4.7"',
  "",
  '[model."grok-4.7"]',
  'model = "grok-4.7"',
  'name = "Relay"',
  'base_url = "https://relay.example/v1"',
  'api_key = "sk-relay"',
  'api_backend = "responses"',
  "context_window = 500000",
  "",
].join("\n");

// 后端 grok_config::validate_config_toml 对所选表的字段要求
const REQUIRED_FIELDS = [
  "model",
  "base_url",
  "name",
  "api_backend",
  "context_window",
];

function parseConfig(toml: string) {
  const root = parseToml(toml) as Record<string, any>;
  return {
    root,
    models: root.models as Record<string, unknown>,
    tables: root.model as Record<string, Record<string, unknown>>,
  };
}

const selectedTable = (toml: string) => {
  const { models, tables } = parseConfig(toml);
  return tables[models.default as string];
};

// 第一个表头之前的行，即写在 TOML 顶层的键
const rootScalarLines = (toml: string) => {
  const lines = toml.split("\n");
  const firstTable = lines.findIndex((line) => line.startsWith("["));
  return lines.slice(0, firstTable === -1 ? lines.length : firstTable);
};

describe("readGrokBuildModel", () => {
  it("reads the real model of the table selected by [models] default", () => {
    expect(readGrokBuildModel(FULL_CONFIG)).toEqual({
      profile: "grok-4.7",
      model: "grok-4.7",
    });
  });

  it("keeps the profile when it differs from the real model", () => {
    const config = [
      "[models]",
      'default = "fast"',
      "",
      '[model."fast"]',
      'model = "grok-4.7"',
      "",
    ].join("\n");
    expect(readGrokBuildModel(config)).toEqual({
      profile: "fast",
      model: "grok-4.7",
    });
  });

  it("falls back to the profile when the table has no usable model", () => {
    for (const line of ['model = ""', "model = '   '", "model = 7"]) {
      const config = [
        "[models]",
        'default = "fast"',
        "",
        '[model."fast"]',
        line,
        "",
      ].join("\n");
      expect(readGrokBuildModel(config), line).toEqual({
        profile: "fast",
        model: "fast",
      });
    }
  });

  it("returns null when no model table is selectable", () => {
    const unusable: unknown[] = [
      undefined,
      null,
      42,
      { config: FULL_CONFIG },
      "",
      "   ",
      "not = [valid",
      "[models]\n",
      '[models]\ndefault = "missing"\n',
      "[models]\ndefault = 7\n",
      '[models]\ndefault = "x"\nmodel = "y"\n',
      // 旧版 Codex 风格载体：只有顶层 model，不是 Grok Build 的结构
      'model = "gpt-5.2"\nmodel_provider = "custom"\n\n[model_providers.custom]\nname = "X"\n',
    ];
    for (const config of unusable) {
      expect(readGrokBuildModel(config), String(config)).toBeNull();
    }
  });
});

describe("applyGrokBuildModel", () => {
  const TWO_TABLES = [
    "[models]",
    'default = "a"',
    'web_search = "grok-4.6"',
    "",
    '[model."a"]',
    'model = "grok-4.7"',
    'name = "A"',
    'base_url = "https://a.example/v1"',
    'api_key = "sk-a"',
    'api_backend = "responses"',
    "context_window = 500000",
    "",
    '[model."b"]',
    'model = "grok-4.5"',
    'name = "B"',
    'base_url = "https://b.example/v1"',
    'env_key = "B_KEY"',
    'api_backend = "responses"',
    "context_window = 256000",
    "",
  ].join("\n");

  it("only switches default when a table already has the model", () => {
    const next = applyGrokBuildModel(TWO_TABLES, "grok-4.5");

    const { models, tables } = parseConfig(next);
    expect(models.default).toBe("b");
    expect(models.web_search).toBe("grok-4.6");
    expect(tables).toEqual(parseConfig(TWO_TABLES).tables);
  });

  it("prefers the currently selected table among several with the same model", () => {
    const duplicated = `${TWO_TABLES}[model."c"]\nmodel = "grok-4.7"\nname = "C"\n`;
    expect(
      parseConfig(applyGrokBuildModel(duplicated, "grok-4.7")).models.default,
    ).toBe("a");

    const onB = applyGrokBuildModel(duplicated, "grok-4.5");
    const fromB = applyGrokBuildModel(onB, "grok-4.7");
    expect(parseConfig(fromB).models.default).toBe("a");
  });

  it("creates a new table from the current table and keeps everything else", () => {
    const config = [
      "[models]",
      'default = "grok-4.7"',
      'web_search = "grok-4.6"',
      "",
      '[model."grok-4.7"]',
      'model = "grok-4.7"',
      'name = "Relay"',
      'base_url = "https://relay.example/v1"',
      'api_key = "sk-relay"',
      'api_backend = "responses"',
      "context_window = 500000",
      'custom_key = "keep-me"',
      "",
      "[mcp_servers.fs]",
      'command = "npx"',
      "",
    ].join("\n");
    const next = applyGrokBuildModel(config, "grok-4.7-fast");

    const { root, models, tables } = parseConfig(next);
    const before = parseConfig(config);
    expect(models.default).toBe("grok-4.7-fast");
    expect(models.web_search).toBe("grok-4.6");
    expect(tables["grok-4.7"]).toEqual(before.tables["grok-4.7"]);
    expect(tables["grok-4.7-fast"]).toEqual({
      ...before.tables["grok-4.7"],
      model: "grok-4.7-fast",
    });
    expect(root.mcp_servers).toEqual(before.root.mcp_servers);
  });

  it("copies the template's credential kind as it is", () => {
    const next = applyGrokBuildModel(TWO_TABLES, "grok-4.7-fast");

    const template = parseConfig(TWO_TABLES).tables.a;
    expect(selectedTable(next)).toEqual({
      ...template,
      model: "grok-4.7-fast",
    });
    expect(selectedTable(next)).not.toHaveProperty("env_key");

    const viaB = applyGrokBuildModel(
      applyGrokBuildModel(TWO_TABLES, "grok-4.5"),
      "grok-4.5-fast",
    );
    const templateB = parseConfig(TWO_TABLES).tables.b;
    expect(selectedTable(viaB)).toEqual({
      ...templateB,
      model: "grok-4.5-fast",
    });
    expect(selectedTable(viaB)).not.toHaveProperty("api_key");
  });

  it("uses a numeric suffix when the table key is taken", () => {
    const config = [
      "[models]",
      'default = "m"',
      "",
      '[model."m"]',
      'model = "other"',
      'name = "M"',
      'base_url = "https://m.example/v1"',
      'api_key = "sk-m"',
      "",
      '[model."m-2"]',
      'model = "other-2"',
      'name = "M2"',
      "",
    ].join("\n");
    const next = applyGrokBuildModel(config, "m");

    const { models, tables } = parseConfig(next);
    expect(models.default).toBe("m-3");
    expect(tables.m).toEqual(parseConfig(config).tables.m);
    expect(tables["m-2"]).toEqual(parseConfig(config).tables["m-2"]);
    expect(tables["m-3"].model).toBe("m");
  });

  it("lets the new table name follow the model or keep a custom name", () => {
    // 第 4 个参数是可选的 name 行；不传即模板没有 name
    const withName = (nameLine?: string) =>
      [
        "[models]",
        'default = "relay"',
        "",
        '[model."relay"]',
        ...(nameLine ? [nameLine] : []),
        'model = "grok-4.7"',
        'base_url = "https://relay.example/v1"',
        'api_key = "sk"',
        "",
      ].join("\n");

    for (const nameLine of [
      'name = "grok-4.7"',
      'name = "relay"',
      'name = ""',
    ]) {
      expect(
        selectedTable(applyGrokBuildModel(withName(nameLine), "m")).name,
        nameLine,
      ).toBe("m");
    }
    expect(selectedTable(applyGrokBuildModel(withName(), "m")).name).toBe("m");
    expect(
      selectedTable(applyGrokBuildModel(withName('name = "我的中转"'), "m"))
        .name,
    ).toBe("我的中转");
  });

  it("creates a bare table when there is no table to copy from", () => {
    const config = '[mcp_servers.fs]\ncommand = "npx"\n';
    const next = applyGrokBuildModel(config, "m");

    const { root, models, tables } = parseConfig(next);
    expect(models.default).toBe("m");
    expect(tables.m).toEqual({ model: "m", name: "m" });
    expect(root.mcp_servers).toEqual({ fs: { command: "npx" } });
  });

  it("replaces a legacy top-level model with a model table", () => {
    const legacy =
      'model = "gpt-5.2"\nmodel_provider = "custom"\n\n[model_providers.custom]\nname = "X"\n';
    const next = applyGrokBuildModel(legacy, "grok-4.7");

    const { root, models } = parseConfig(next);
    expect(root.model).toEqual({
      "grok-4.7": { model: "grok-4.7", name: "grok-4.7" },
    });
    expect(models.default).toBe("grok-4.7");
    expect(root.model_providers).toEqual({ custom: { name: "X" } });
  });

  it("writes valid TOML without a top-level model scalar and round-trips", () => {
    for (const model of [
      "grok-4.7-fast",
      "model with space",
      'quote"model',
      "x-ai/grok-4.7",
      "__proto__",
    ]) {
      const next = applyGrokBuildModel(FULL_CONFIG, model);
      expect(
        rootScalarLines(next).some((line) => /^model\s*=/.test(line)),
        model,
      ).toBe(false);
      expect(readGrokBuildModel(next), model).toEqual({
        profile: model,
        model,
      });
    }
  });

  it("keeps every field the backend requires", () => {
    for (const config of [FULL_CONFIG, TWO_TABLES]) {
      const table = selectedTable(applyGrokBuildModel(config, "grok-4.7-next"));
      for (const field of REQUIRED_FIELDS) {
        expect(table[field], `${field}`).toBeTruthy();
      }
      expect(
        typeof table.api_key === "string" || typeof table.env_key === "string",
      ).toBe(true);
    }
  });

  it("returns the input unchanged when it cannot be applied", () => {
    for (const config of ["", "   ", "not = [valid"]) {
      expect(applyGrokBuildModel(config, "m")).toBe(config);
    }
    expect(applyGrokBuildModel(FULL_CONFIG, "")).toBe(FULL_CONFIG);
    expect(applyGrokBuildModel(FULL_CONFIG, "   ")).toBe(FULL_CONFIG);
  });
});
