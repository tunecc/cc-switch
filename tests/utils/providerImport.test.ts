import { describe, expect, it } from "vitest";
import type { AppId } from "@/lib/api/types";
import type { Provider } from "@/types";
import { extractCodexModelName } from "@/utils/codexConfigUtils";
import {
  buildImportedSettingsConfig,
  isProviderImportSupported,
  patchImportedSettingsConfig,
  readImportableProviderFields,
  type ProviderImportSupportedAppId,
} from "@/utils/providerImport";
import * as providerImport from "@/utils/providerImport";

const provider = (
  settingsConfig: Record<string, unknown>,
  extra: Partial<Provider> = {},
): Provider => ({
  id: "p1",
  name: "  Relay One  ",
  settingsConfig,
  notes: "  主力通道  ",
  websiteUrl: "  https://relay.example.com  ",
  websiteUrl2: "  https://docs.example.com  ",
  ...extra,
});

const importable = {
  baseUrl: "https://relay.example.com/api",
  apiKey: "sk-test-import-key",
};

const allTargetApps: ProviderImportSupportedAppId[] = [
  "claude",
  "claude-desktop",
  "codex",
  "grokbuild",
  "gemini",
  "agy",
  "opencode",
  "mcode",
  "openclaw",
  "hermes",
  "pi",
  "omp",
  "zcode",
];

describe("readImportableProviderFields", () => {
  it("reads exactly the six importable fields and never reads model or apiFormat", () => {
    const fields = readImportableProviderFields(
      "claude",
      provider(
        {
          env: {
            ANTHROPIC_BASE_URL: "https://relay.example.com/api",
            ANTHROPIC_AUTH_TOKEN: "sk-test-import-key",
            ANTHROPIC_MODEL: "claude-sonnet-4-5",
          },
        },
        { meta: { apiFormat: "anthropic" } },
      ),
    );

    expect(fields).toEqual({
      name: "Relay One",
      notes: "主力通道",
      websiteUrl: "https://relay.example.com",
      websiteUrl2: "https://docs.example.com",
      baseUrl: "https://relay.example.com/api",
      apiKey: "sk-test-import-key",
    });
    expect(Object.keys(fields).sort()).toEqual(
      [
        "apiKey",
        "baseUrl",
        "name",
        "notes",
        "websiteUrl",
        "websiteUrl2",
      ].sort(),
    );
    expect(fields).not.toHaveProperty("defaultModel");
    expect(fields).not.toHaveProperty("apiFormat");
  });

  it("falls back to ANTHROPIC_API_KEY for claude and claude-desktop", () => {
    for (const appId of ["claude", "claude-desktop"] as const) {
      const fields = readImportableProviderFields(
        appId,
        provider({ env: { ANTHROPIC_API_KEY: "sk-plain" } }),
      );
      expect(fields.apiKey).toBe("sk-plain");
    }
  });

  it("reads codex credentials without reading the default model", () => {
    const fields = readImportableProviderFields(
      "codex",
      provider({
        auth: { OPENAI_API_KEY: "sk-codex" },
        config: [
          'model_provider = "custom"',
          'model = "gpt-5.6-sol"',
          "",
          "[model_providers.custom]",
          'base_url = "https://relay.example.com/v1"',
          'wire_api = "responses"',
        ].join("\n"),
      }),
    );

    expect(fields.baseUrl).toBe("https://relay.example.com/v1");
    expect(fields.apiKey).toBe("sk-codex");
    expect(fields).not.toHaveProperty("defaultModel");
  });

  it("falls back to experimental_bearer_token for codex keys", () => {
    const fields = readImportableProviderFields(
      "codex",
      provider({
        auth: {},
        config: [
          'experimental_bearer_token = "sk-bearer"',
          "",
          "[model_providers.custom]",
          'base_url = "https://relay.example.com/v1"',
        ].join("\n"),
      }),
    );

    expect(fields.apiKey).toBe("sk-bearer");
  });

  it("reads gemini and agy credentials without GEMINI_MODEL", () => {
    for (const appId of ["gemini", "agy"] as const) {
      const fields = readImportableProviderFields(
        appId,
        provider({
          env: {
            GOOGLE_GEMINI_BASE_URL: "https://relay.example.com",
            GEMINI_API_KEY: "sk-gem",
            GEMINI_MODEL: "gemini-3.6-flash",
          },
        }),
      );

      expect(fields.baseUrl).toBe("https://relay.example.com");
      expect(fields.apiKey).toBe("sk-gem");
      expect(fields).not.toHaveProperty("defaultModel");
    }
  });

  it("reads grokbuild credentials from its model table without its upstream model", () => {
    const fields = readImportableProviderFields(
      "grokbuild",
      provider({
        config: [
          "[models]",
          'default = "grok-4-5"',
          "",
          "[model.grok-4-5]",
          'model = "grok-4-5-reasoning"',
          'base_url = "https://grok.example.com/v1"',
          'api_key = "sk-grok"',
        ].join("\n"),
      }),
    );

    expect(fields.baseUrl).toBe("https://grok.example.com/v1");
    expect(fields.apiKey).toBe("sk-grok");
    expect(fields).not.toHaveProperty("defaultModel");
  });

  it("reads the other source shapes from their existing credential keys", () => {
    const cases: Array<{
      appId: AppId;
      settingsConfig: Record<string, unknown>;
      expected: { baseUrl: string; apiKey: string };
    }> = [
      {
        appId: "opencode",
        settingsConfig: {
          options: { baseURL: "https://oc.example.com/v1", apiKey: "sk-oc" },
        },
        expected: {
          baseUrl: "https://oc.example.com/v1",
          apiKey: "sk-oc",
        },
      },
      {
        appId: "mcode",
        settingsConfig: {
          options: { baseURL: "https://mc.example.com/v1", apiKey: "sk-mc" },
        },
        expected: {
          baseUrl: "https://mc.example.com/v1",
          apiKey: "sk-mc",
        },
      },
      {
        appId: "zcode",
        settingsConfig: {
          name: "Relay One",
          kind: "openai-compatible",
          enabled: true,
          source: "custom",
          options: { baseURL: "https://zc.example.com", apiKey: "sk-zc" },
          models: { "kept-model": { name: "kept" } },
        },
        expected: {
          baseUrl: "https://zc.example.com",
          apiKey: "sk-zc",
        },
      },
      {
        appId: "openclaw",
        settingsConfig: {
          baseUrl: "https://claw.example.com",
          apiKey: "sk-claw",
        },
        expected: {
          baseUrl: "https://claw.example.com",
          apiKey: "sk-claw",
        },
      },
      {
        appId: "hermes",
        settingsConfig: {
          base_url: "https://h.example.com",
          api_key: "sk-hermes",
        },
        expected: {
          baseUrl: "https://h.example.com",
          apiKey: "sk-hermes",
        },
      },
      {
        appId: "pi",
        settingsConfig: {
          baseUrl: "https://pi.example.com",
          apiKey: "sk-pi",
        },
        expected: {
          baseUrl: "https://pi.example.com",
          apiKey: "sk-pi",
        },
      },
      {
        appId: "omp",
        settingsConfig: {
          baseUrl: "https://omp.example.com",
          apiKey: "sk-omp",
        },
        expected: {
          baseUrl: "https://omp.example.com",
          apiKey: "sk-omp",
        },
      },
      {
        appId: "kimi",
        settingsConfig: {
          provider: {
            base_url: "https://kimi.example.com",
            api_key: "sk-kimi",
          },
        },
        expected: {
          baseUrl: "https://kimi.example.com",
          apiKey: "sk-kimi",
        },
      },
    ];

    for (const { appId, settingsConfig, expected } of cases) {
      const fields = readImportableProviderFields(
        appId,
        provider(settingsConfig),
      );
      expect(fields).toMatchObject(expected);
      expect(fields).not.toHaveProperty("defaultModel");
      expect(fields).not.toHaveProperty("apiFormat");
    }
  });

  it("returns empty strings for all six fields when the source has no values", () => {
    const fields = readImportableProviderFields("claude", provider({}));
    expect(fields).toEqual({
      name: "Relay One",
      notes: "主力通道",
      websiteUrl: "https://relay.example.com",
      websiteUrl2: "https://docs.example.com",
      baseUrl: "",
      apiKey: "",
    });
  });

  it("ignores malformed settingsConfig instead of throwing", () => {
    const fields = readImportableProviderFields(
      "codex",
      provider({ config: "not [ valid toml" }),
    );
    expect(fields.baseUrl).toBe("");
    expect(fields.apiKey).toBe("");
    expect(fields).not.toHaveProperty("defaultModel");
  });
});

describe("buildImportedSettingsConfig", () => {
  it("writes only the address and key for claude and claude-desktop", () => {
    for (const appId of ["claude", "claude-desktop"] as const) {
      expect(buildImportedSettingsConfig(appId, importable)).toEqual({
        env: {
          ANTHROPIC_BASE_URL: "https://relay.example.com/api",
          ANTHROPIC_AUTH_TOKEN: "sk-test-import-key",
        },
      });
    }
  });

  it("writes codex auth and config without a model or modelCatalog", () => {
    const config = buildImportedSettingsConfig("codex", importable);
    expect(config.auth).toEqual({ OPENAI_API_KEY: "sk-test-import-key" });
    expect(config).not.toHaveProperty("modelCatalog");
    const toml = String(config.config);
    expect(toml).toContain('base_url = "https://relay.example.com/api"');
    expect(toml).toContain('model_provider = "custom"');
    expect(toml).toContain('wire_api = "responses"');
    expect(toml).not.toContain('model = "gpt-5.6-sol"');
    expect(extractCodexModelName(toml)).toBeUndefined();
  });

  it("writes gemini and agy env without GEMINI_MODEL", () => {
    for (const appId of ["gemini", "agy"] as const) {
      expect(buildImportedSettingsConfig(appId, importable)).toEqual({
        env: {
          GOOGLE_GEMINI_BASE_URL: "https://relay.example.com/api",
          GEMINI_API_KEY: "sk-test-import-key",
        },
      });
    }
  });

  it("keeps only the target Grok Build minimal model skeleton", () => {
    const config = buildImportedSettingsConfig("grokbuild", importable);
    const toml = String(config.config);
    expect(toml).toContain("[models]");
    expect(toml).toContain('default = "grok-4.7"');
    expect(toml).toContain('model = "grok-4.7"');
    expect(toml).toContain('base_url = "https://relay.example.com/api"');
    expect(toml).toContain('api_key = "sk-test-import-key"');
    expect(toml).not.toContain("claude-sonnet-4-5");
  });

  it("writes the ZCode custom template shape with address and key", () => {
    expect(buildImportedSettingsConfig("zcode", importable)).toEqual({
      name: "",
      kind: "anthropic",
      enabled: true,
      source: "custom",
      options: {
        baseURL: "https://relay.example.com/api",
        apiKey: "sk-test-import-key",
      },
      models: {},
    });
  });

  it("returns null for apps without an explicit import mapping", () => {
    expect(buildImportedSettingsConfig("dsh" as AppId, importable)).toBeNull();
    expect(buildImportedSettingsConfig("kimi" as AppId, importable)).toBeNull();
    expect(
      patchImportedSettingsConfig("dsh" as AppId, { foo: 1 }, importable),
    ).toBeNull();
    expect(
      patchImportedSettingsConfig(
        "kimi" as AppId,
        { provider: {} },
        importable,
      ),
    ).toBeNull();
    expect(isProviderImportSupported("zcode")).toBe(true);
    expect(isProviderImportSupported("dsh")).toBe(false);
    expect(isProviderImportSupported("kimi")).toBe(false);
  });

  it("maps every app routed to ProviderFormFull and rejects the rest", () => {
    // 与 ProviderForm 的 dispatch 保持一致：未走自己表单的应用都落到 ProviderFormFull。
    const providerFormFullApps: AppId[] = [
      "claude",
      "codex",
      "gemini",
      "agy",
      "opencode",
      "openclaw",
      "hermes",
      "zcode",
    ];
    for (const appId of providerFormFullApps) {
      expect(isProviderImportSupported(appId)).toBe(true);
      expect(buildImportedSettingsConfig(appId, importable)).not.toBeNull();
      expect(patchImportedSettingsConfig(appId, {}, importable)).not.toBeNull();
    }

    const unsupportedApps: AppId[] = [
      "kimi",
      "dsh",
      "qoder",
      "copilot",
      "workbuddy",
      "codebuddy",
    ];
    for (const appId of unsupportedApps) {
      expect(isProviderImportSupported(appId)).toBe(false);
      expect(buildImportedSettingsConfig(appId, importable)).toBeNull();
      expect(
        patchImportedSettingsConfig(appId, { foo: 1 }, importable),
      ).toBeNull();
    }
  });

  it("does not create model containers for opencode, mcode, openclaw, hermes, pi or omp", () => {
    const expectations: Array<[AppId, Record<string, unknown>]> = [
      [
        "opencode",
        {
          npm: "@ai-sdk/openai-compatible",
          options: {
            baseURL: "https://relay.example.com/api",
            apiKey: "sk-test-import-key",
          },
        },
      ],
      [
        "mcode",
        {
          kind: "custom",
          enabled: true,
          api: "anthropic-messages",
          options: {
            baseURL: "https://relay.example.com/api",
            apiKey: "sk-test-import-key",
          },
        },
      ],
      [
        "openclaw",
        {
          baseUrl: "https://relay.example.com/api",
          apiKey: "sk-test-import-key",
          api: "openai-completions",
        },
      ],
      [
        "hermes",
        {
          name: "",
          base_url: "https://relay.example.com/api",
          api_key: "sk-test-import-key",
        },
      ],
      [
        "pi",
        {
          baseUrl: "https://relay.example.com/api",
          api: "openai-completions",
          apiKey: "sk-test-import-key",
        },
      ],
      [
        "omp",
        {
          baseUrl: "https://relay.example.com/api",
          api: "openai-completions",
          apiKey: "sk-test-import-key",
        },
      ],
    ];

    for (const [appId, expected] of expectations) {
      const built = buildImportedSettingsConfig(appId, importable);
      expect(built).toEqual(expected);
      expect(built).not.toHaveProperty("models");
    }
  });

  it("ignores legacy defaultModel and apiFormat inputs for every target", () => {
    const legacyFields = {
      ...importable,
      defaultModel: "source-only-model",
      apiFormat: "gemini_native",
    };

    for (const appId of allTargetApps) {
      const built = buildImportedSettingsConfig(appId, legacyFields);
      const serialized = JSON.stringify(built);
      expect(serialized).not.toContain("source-only-model");
      expect(serialized).not.toContain("gemini_native");
      expect(serialized).not.toContain('"apiFormat"');
    }
  });
});

describe("patchImportedSettingsConfig", () => {
  it("claude: overwrites only base URL and key, keeping the existing model and env", () => {
    const patched = patchImportedSettingsConfig(
      "claude",
      {
        env: {
          ANTHROPIC_BASE_URL: "https://old.example.com",
          ANTHROPIC_AUTH_TOKEN: "sk-old",
          ANTHROPIC_MODEL: "claude-opus-4-1",
          ANTHROPIC_DEFAULT_HAIKU_MODEL: "claude-haiku-4-5",
          API_TIMEOUT_MS: "600000",
        },
      },
      importable,
    );
    expect(patched).toEqual({
      env: {
        ANTHROPIC_BASE_URL: "https://relay.example.com/api",
        ANTHROPIC_AUTH_TOKEN: "sk-test-import-key",
        ANTHROPIC_MODEL: "claude-opus-4-1",
        ANTHROPIC_DEFAULT_HAIKU_MODEL: "claude-haiku-4-5",
        API_TIMEOUT_MS: "600000",
      },
    });
  });

  it("claude: keeps an existing ANTHROPIC_API_KEY field name", () => {
    const patched = patchImportedSettingsConfig(
      "claude",
      { env: { ANTHROPIC_API_KEY: "sk-old", ANTHROPIC_MODEL: "m" } },
      importable,
    );
    const env = patched.env as Record<string, unknown>;
    expect(env.ANTHROPIC_API_KEY).toBe("sk-test-import-key");
    expect(env.ANTHROPIC_AUTH_TOKEN).toBeUndefined();
    expect(env.ANTHROPIC_MODEL).toBe("m");
  });

  it("claude: empty source values delete only the imported keys", () => {
    const patched = patchImportedSettingsConfig(
      "claude",
      {
        env: {
          ANTHROPIC_BASE_URL: "https://old.example.com",
          ANTHROPIC_AUTH_TOKEN: "sk-old",
          ANTHROPIC_MODEL: "old-model",
          ANTHROPIC_DEFAULT_OPUS_MODEL: "keep-me",
        },
      },
      { baseUrl: "", apiKey: "" },
    );
    const env = patched.env as Record<string, unknown>;
    expect(env.ANTHROPIC_BASE_URL).toBeUndefined();
    expect(env.ANTHROPIC_AUTH_TOKEN).toBeUndefined();
    expect(env.ANTHROPIC_MODEL).toBe("old-model");
    expect(env.ANTHROPIC_DEFAULT_OPUS_MODEL).toBe("keep-me");
  });

  it("codex: keeps the existing model, modelCatalog and other auth keys", () => {
    const existingConfig = [
      'model_provider = "custom"',
      'model = "gpt-5.6-sol"',
      'model_reasoning_effort = "high"',
      "",
      "[model_providers.custom]",
      'base_url = "https://old.example.com/v1"',
      'wire_api = "responses"',
    ].join("\n");
    const patched = patchImportedSettingsConfig(
      "codex",
      {
        auth: { OPENAI_API_KEY: "sk-old", auth_mode: "chatgpt" },
        config: existingConfig,
        modelCatalog: { models: [{ model: "gpt-5.6-sol" }] },
      },
      importable,
    );

    expect(patched.modelCatalog).toEqual({
      models: [{ model: "gpt-5.6-sol" }],
    });
    expect(patched.auth).toEqual({
      OPENAI_API_KEY: "sk-test-import-key",
      auth_mode: "chatgpt",
    });
    const toml = String(patched.config);
    expect(toml).toContain('base_url = "https://relay.example.com/api"');
    expect(toml).toContain('model = "gpt-5.6-sol"');
    expect(toml).toContain('model_reasoning_effort = "high"');
    expect(toml).toContain('wire_api = "responses"');
    expect(toml).not.toContain("claude-sonnet-4-5");
  });

  it("gemini and agy: keep GEMINI_MODEL, the top-level config and other env keys", () => {
    for (const appId of ["gemini", "agy"] as const) {
      const patched = patchImportedSettingsConfig(
        appId,
        {
          env: {
            GOOGLE_GEMINI_BASE_URL: "https://old.example.com",
            GEMINI_API_KEY: "sk-old",
            GEMINI_MODEL: "gemini-3.6-flash",
            GOOGLE_GEMINI_EXTRA: "keep",
          },
          config: { someExtension: true },
        },
        importable,
      );
      expect(patched.config).toEqual({ someExtension: true });
      expect(patched.env).toEqual({
        GOOGLE_GEMINI_BASE_URL: "https://relay.example.com/api",
        GEMINI_API_KEY: "sk-test-import-key",
        GEMINI_MODEL: "gemini-3.6-flash",
        GOOGLE_GEMINI_EXTRA: "keep",
      });
    }
  });

  it("opencode and mcode: preserve models and non-import options", () => {
    for (const appId of ["opencode", "mcode"] as const) {
      const patched = patchImportedSettingsConfig(
        appId,
        {
          npm: "@ai-sdk/anthropic",
          kind: "custom",
          options: {
            baseURL: "https://old.example.com",
            apiKey: "sk-old",
            headers: { "X-Custom": "1" },
            setCacheKey: true,
          },
          models: { "gpt-4o": { name: "GPT-4o" } },
        },
        importable,
      );
      expect(patched.models).toEqual({ "gpt-4o": { name: "GPT-4o" } });
      expect(patched.npm).toBe("@ai-sdk/anthropic");
      expect(patched.kind).toBe("custom");
      expect(patched.options).toEqual({
        baseURL: "https://relay.example.com/api",
        apiKey: "sk-test-import-key",
        headers: { "X-Custom": "1" },
        setCacheKey: true,
      });
    }
  });

  it("zcode: overwrites only address and key, preserving kind, models and extra options", () => {
    const existing = {
      name: "Old ZCode Relay",
      kind: "openai-compatible",
      enabled: false,
      source: "manual",
      options: {
        baseURL: "https://old.example.com",
        apiKey: "sk-old",
        extraOption: "keep-me",
      },
      models: { "glm-5.4": { name: "GLM-5.4", limit: { context: 128000 } } },
      extraTopLevel: { keep: true },
    };
    const patched = patchImportedSettingsConfig("zcode", existing, importable);

    expect(patched).toEqual({
      name: "Old ZCode Relay",
      kind: "openai-compatible",
      enabled: false,
      source: "manual",
      options: {
        baseURL: "https://relay.example.com/api",
        apiKey: "sk-test-import-key",
        extraOption: "keep-me",
      },
      models: { "glm-5.4": { name: "GLM-5.4", limit: { context: 128000 } } },
      extraTopLevel: { keep: true },
    });
    expect(existing.options.baseURL).toBe("https://old.example.com");
  });

  it("zcode: empty source values delete only the imported keys", () => {
    const patched = patchImportedSettingsConfig(
      "zcode",
      {
        kind: "anthropic",
        options: { baseURL: "https://old.example.com", apiKey: "sk-old" },
      },
      { baseUrl: "", apiKey: "" },
    );
    expect(patched.options).toEqual({});
  });

  it("openclaw, hermes, pi and omp: preserve non-credential configuration", () => {
    expect(
      patchImportedSettingsConfig(
        "openclaw",
        {
          baseUrl: "https://old.example.com",
          apiKey: "sk-old",
          api: "openai-completions",
          models: [{ id: "m1" }],
          headers: { "User-Agent": "x" },
        },
        importable,
      ),
    ).toEqual({
      baseUrl: "https://relay.example.com/api",
      apiKey: "sk-test-import-key",
      api: "openai-completions",
      models: [{ id: "m1" }],
      headers: { "User-Agent": "x" },
    });

    expect(
      patchImportedSettingsConfig(
        "hermes",
        {
          name: "My Hermes",
          base_url: "https://old.example.com",
          api_key: "sk-old",
          api_mode: "chat",
          models: [{ id: "m1" }],
        },
        importable,
      ),
    ).toEqual({
      name: "My Hermes",
      base_url: "https://relay.example.com/api",
      api_key: "sk-test-import-key",
      api_mode: "chat",
      models: [{ id: "m1" }],
    });

    for (const appId of ["pi", "omp"] as const) {
      expect(
        patchImportedSettingsConfig(
          appId,
          {
            name: "My Pi",
            baseUrl: "https://old.example.com",
            apiKey: "sk-old",
            api: "openai-completions",
            models: [{ id: "m1" }],
          },
          importable,
        ),
      ).toEqual({
        name: "My Pi",
        baseUrl: "https://relay.example.com/api",
        apiKey: "sk-test-import-key",
        api: "openai-completions",
        models: [{ id: "m1" }],
      });
    }
  });

  it("grokbuild: keeps profile, upstreamModel, env_key and other model tables", () => {
    const patched = patchImportedSettingsConfig(
      "grokbuild",
      {
        config: [
          "[models]",
          'default = "grok-4-5"',
          "",
          "[model.grok-4-5]",
          'model = "grok-4-5-reasoning"',
          'base_url = "https://old.example.com/v1"',
          'env_key = "GROK_KEY"',
          'api_backend = "responses"',
          "context_window = 500000",
          "",
          "[model.other]",
          'model = "other-model"',
        ].join("\n"),
      },
      importable,
    );
    const toml = String(patched.config);
    expect(toml).toContain('base_url = "https://relay.example.com/api"');
    expect(toml).toContain('env_key = "GROK_KEY"');
    expect(toml).toContain('model = "grok-4-5-reasoning"');
    expect(toml).toContain("context_window = 500000");
    expect(toml).toContain("[model.other]");
    expect(toml).toContain('model = "other-model"');
    expect(toml).not.toContain("claude-sonnet-4-5");
  });

  it("does not mutate the existing config object", () => {
    const existing = {
      env: {
        ANTHROPIC_BASE_URL: "https://old.example.com",
        ANTHROPIC_AUTH_TOKEN: "sk-old",
      },
    };
    const snapshot = JSON.stringify(existing);
    patchImportedSettingsConfig("claude", existing, importable);
    expect(JSON.stringify(existing)).toBe(snapshot);
  });
});

describe("cross-app round trips", () => {
  const claudeSource = provider(
    {
      env: {
        ANTHROPIC_BASE_URL: "https://relay.example.com/api",
        ANTHROPIC_AUTH_TOKEN: "sk-test-import-key",
        ANTHROPIC_MODEL: "claude-sonnet-4-5",
      },
    },
    { meta: { apiFormat: "anthropic" } },
  );

  it("claude -> codex -> claude keeps address and key without a source model", () => {
    const fromClaude = readImportableProviderFields("claude", claudeSource);
    const codexConfig = buildImportedSettingsConfig("codex", fromClaude);
    const fromCodex = readImportableProviderFields(
      "codex",
      provider(codexConfig),
    );

    expect(fromCodex.baseUrl).toBe(fromClaude.baseUrl);
    expect(fromCodex.apiKey).toBe(fromClaude.apiKey);
    expect(fromCodex).not.toHaveProperty("defaultModel");
    expect(extractCodexModelName(String(codexConfig.config))).toBeUndefined();
  });

  it("claude -> gemini -> claude keeps address and key without GEMINI_MODEL", () => {
    const fromClaude = readImportableProviderFields("claude", claudeSource);
    const geminiConfig = buildImportedSettingsConfig("gemini", fromClaude);
    const fromGemini = readImportableProviderFields(
      "gemini",
      provider(geminiConfig),
    );

    expect(fromGemini.baseUrl).toBe(fromClaude.baseUrl);
    expect(fromGemini.apiKey).toBe(fromClaude.apiKey);
    expect(fromGemini).not.toHaveProperty("defaultModel");
    expect(
      (geminiConfig.env as Record<string, unknown>).GEMINI_MODEL,
    ).toBeUndefined();
  });

  it("opencode -> claude and hermes -> codex carry only address and key", () => {
    const fromOpencode = readImportableProviderFields(
      "opencode",
      provider({
        options: { baseURL: "https://relay.example.com/v1", apiKey: "sk-oc" },
      }),
    );
    expect(buildImportedSettingsConfig("claude", fromOpencode)).toEqual({
      env: {
        ANTHROPIC_BASE_URL: "https://relay.example.com/v1",
        ANTHROPIC_AUTH_TOKEN: "sk-oc",
      },
    });

    const fromHermes = readImportableProviderFields(
      "hermes",
      provider({
        base_url: "https://relay.example.com/v1",
        api_key: "sk-hermes",
      }),
    );
    const codexConfig = buildImportedSettingsConfig("codex", fromHermes);
    expect(codexConfig.auth).toEqual({ OPENAI_API_KEY: "sk-hermes" });
    expect(String(codexConfig.config)).toContain(
      'base_url = "https://relay.example.com/v1"',
    );
  });

  it("claude -> zcode -> claude keeps address and key", () => {
    const fromClaude = readImportableProviderFields("claude", claudeSource);
    const zcodeConfig = buildImportedSettingsConfig("zcode", fromClaude);
    const fromZcode = readImportableProviderFields(
      "zcode",
      provider(zcodeConfig),
    );

    expect(fromZcode.baseUrl).toBe(fromClaude.baseUrl);
    expect(fromZcode.apiKey).toBe(fromClaude.apiKey);
    expect(fromZcode).not.toHaveProperty("defaultModel");
    expect(zcodeConfig.kind).toBe("anthropic");
  });

  it("does not export the removed model and api-format helpers", () => {
    expect(providerImport).not.toHaveProperty("API_FORMAT_SUPPORT");
    expect(providerImport).not.toHaveProperty("targetSupportsApiFormat");
    expect(providerImport).not.toHaveProperty("DEFAULT_MODEL_SUPPORT");
    expect(providerImport).not.toHaveProperty("targetSupportsDefaultModel");
    expect(providerImport).not.toHaveProperty("resolveImportedApiFormat");
  });
});
