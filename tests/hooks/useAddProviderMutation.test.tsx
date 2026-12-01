import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAddProviderMutation } from "@/lib/query/mutations";
import { GROKBUILD_OFFICIAL_PROVIDER_ID } from "@/utils/providerCapabilities";
import type { Provider } from "@/types";
import { server } from "../msw/server";

const apiMocks = vi.hoisted(() => ({
  add: vi.fn(),
  ensureClaudeDesktopOfficialProvider: vi.fn(),
  ensureGrokBuildOfficialProvider: vi.fn(),
  getAll: vi.fn(),
  updateTrayMenu: vi.fn(),
  updateSortOrder: vi.fn(),
}));

const uuidMocks = vi.hoisted(() => ({
  generateUUID: vi.fn(),
}));

const toastMocks = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
}));

vi.mock("@/lib/api", () => ({
  providersApi: {
    add: (...args: unknown[]) => apiMocks.add(...args),
    ensureClaudeDesktopOfficialProvider: (...args: unknown[]) =>
      apiMocks.ensureClaudeDesktopOfficialProvider(...args),
    ensureGrokBuildOfficialProvider: (...args: unknown[]) =>
      apiMocks.ensureGrokBuildOfficialProvider(...args),
    getAll: (...args: unknown[]) => apiMocks.getAll(...args),
    updateTrayMenu: (...args: unknown[]) => apiMocks.updateTrayMenu(...args),
    updateSortOrder: (...args: unknown[]) => apiMocks.updateSortOrder(...args),
  },
  sessionsApi: {},
  settingsApi: {},
}));

vi.mock("@/utils/uuid", () => ({
  generateUUID: () => uuidMocks.generateUUID(),
}));

vi.mock("sonner", () => ({
  toast: toastMocks,
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return { wrapper, queryClient };
}

beforeEach(() => {
  apiMocks.add.mockReset().mockResolvedValue(true);
  apiMocks.ensureClaudeDesktopOfficialProvider
    .mockReset()
    .mockResolvedValue(true);
  apiMocks.ensureGrokBuildOfficialProvider.mockReset().mockResolvedValue(true);
  apiMocks.getAll.mockReset().mockResolvedValue({});
  apiMocks.updateTrayMenu.mockReset().mockResolvedValue(true);
  apiMocks.updateSortOrder.mockReset().mockResolvedValue(true);
  uuidMocks.generateUUID.mockReset().mockReturnValue("generated-uuid");
  toastMocks.success.mockReset();
  toastMocks.error.mockReset();
  toastMocks.warning.mockReset();
  toastMocks.info.mockReset();
});

describe("useAddProviderMutation", () => {
  it("adds an agy profile without silently activating it", async () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useAddProviderMutation("agy"), {
      wrapper,
    });
    await act(async () =>
      result.current.mutateAsync({
        name: "Relay",
        settingsConfig: { env: { GEMINI_API_KEY: "fixture" } },
        addToLive: false,
      }),
    );
    expect(apiMocks.add).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Relay" }),
      "agy",
      false,
      undefined,
    );
  });

  it("duplicates Claude Desktop official providers with a fresh id", async () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(
      () => useAddProviderMutation("claude-desktop"),
      { wrapper },
    );

    const added = await act(async () =>
      result.current.mutateAsync({
        name: "Claude Desktop Official copy",
        settingsConfig: { env: {} },
        category: "official",
      }),
    );

    expect(apiMocks.ensureClaudeDesktopOfficialProvider).not.toHaveBeenCalled();
    expect(apiMocks.add).toHaveBeenCalledTimes(1);
    expect(apiMocks.add).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "generated-uuid",
        name: "Claude Desktop Official copy",
        category: "official",
      }),
      "claude-desktop",
      undefined,
      undefined,
    );
    expect(added.provider.id).toBe("generated-uuid");
    expect(added.provider.id).not.toBe("claude-desktop-official");
    expect(added.alreadyExisted).toBe(false);
    expect(toastMocks.success).toHaveBeenCalledTimes(1);
    expect(toastMocks.info).not.toHaveBeenCalled();
  });

  it("returns the persisted seed row for the Claude Desktop official preset", async () => {
    const seedProvider: Provider = {
      id: "claude-desktop-official",
      name: "Claude Desktop Official",
      settingsConfig: { env: {} },
      websiteUrl: "https://claude.com/download",
      category: "official",
      icon: "anthropic",
      iconColor: "#D4915D",
      createdAt: 123,
    };
    apiMocks.getAll.mockResolvedValueOnce({
      "claude-desktop-official": seedProvider,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(
      () => useAddProviderMutation("claude-desktop"),
      { wrapper },
    );

    const added = await act(async () =>
      result.current.mutateAsync({
        name: "Renamed by form",
        settingsConfig: { env: { ignored: true } },
        websiteUrl: "https://example.invalid",
        category: "official",
        icon: "custom-icon",
        ensureClaudeDesktopOfficialSeed: true,
      }),
    );

    expect(apiMocks.ensureClaudeDesktopOfficialProvider).toHaveBeenCalledTimes(
      1,
    );
    expect(apiMocks.getAll).toHaveBeenCalledWith("claude-desktop");
    expect(apiMocks.add).not.toHaveBeenCalled();
    expect(added.provider).toEqual(seedProvider);
    expect(added.alreadyExisted).toBe(false);
    expect(toastMocks.success).toHaveBeenCalledTimes(1);
    expect(toastMocks.info).not.toHaveBeenCalled();
  });

  it("reports the existing Claude Desktop official provider instead of a false 'added'", async () => {
    // The official provider is seeded once per database, so ensure* returns
    // false (no new row inserted). Adding it again must NOT claim success.
    apiMocks.ensureClaudeDesktopOfficialProvider.mockResolvedValueOnce(false);
    const seedProvider: Provider = {
      id: "claude-desktop-official",
      name: "Claude Desktop Official",
      settingsConfig: { env: {} },
      category: "official",
    };
    apiMocks.getAll.mockResolvedValueOnce({
      "claude-desktop-official": seedProvider,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(
      () => useAddProviderMutation("claude-desktop"),
      { wrapper },
    );

    const added = await act(async () =>
      result.current.mutateAsync({
        name: "Claude Desktop Official",
        settingsConfig: { env: {} },
        category: "official",
        ensureClaudeDesktopOfficialSeed: true,
      }),
    );

    expect(apiMocks.add).not.toHaveBeenCalled();
    expect(added.provider).toEqual(seedProvider);
    expect(added.alreadyExisted).toBe(true);
    expect(toastMocks.success).not.toHaveBeenCalled();
    expect(toastMocks.info).toHaveBeenCalledTimes(1);
  });

  it("reports the existing Grok Build official provider instead of a false 'added'", async () => {
    apiMocks.ensureGrokBuildOfficialProvider.mockResolvedValueOnce(false);
    const seedProvider: Provider = {
      id: GROKBUILD_OFFICIAL_PROVIDER_ID,
      name: "Grok Build Official",
      settingsConfig: {},
      category: "official",
    };
    apiMocks.getAll.mockResolvedValueOnce({
      [GROKBUILD_OFFICIAL_PROVIDER_ID]: seedProvider,
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useAddProviderMutation("grokbuild"), {
      wrapper,
    });

    const added = await act(async () =>
      result.current.mutateAsync({
        name: "Grok Build Official",
        settingsConfig: {},
        category: "official",
        ensureGrokBuildOfficialSeed: true,
      }),
    );

    expect(apiMocks.ensureGrokBuildOfficialProvider).toHaveBeenCalledTimes(1);
    expect(apiMocks.add).not.toHaveBeenCalled();
    expect(added.provider).toEqual(seedProvider);
    expect(added.alreadyExisted).toBe(true);
    expect(toastMocks.success).not.toHaveBeenCalled();
    expect(toastMocks.info).toHaveBeenCalledTimes(1);
  });

  it("adds a managed Codex account as a separate official card", async () => {
    const { wrapper, queryClient } = createWrapper();
    // 预置已有供应商，使新增走"插入顶部第一位"的缓存路径而不触发 getAll 拉取。
    queryClient.setQueryData(["providers", "codex"], {
      providers: {
        "existing-codex": {
          id: "existing-codex",
          name: "Existing",
          settingsConfig: {},
          sortIndex: 0,
          createdAt: 1,
        },
      },
      currentProviderId: "existing-codex",
    });
    const { result } = renderHook(() => useAddProviderMutation("codex"), {
      wrapper,
    });

    const added = await act(async () =>
      result.current.mutateAsync({
        name: "OpenAI Official",
        settingsConfig: { auth: {}, config: "" },
        category: "official",
        meta: {
          providerType: "codex_oauth",
          authBinding: {
            source: "managed_account",
            authProvider: "codex_oauth",
            accountId: "acct-managed",
          },
        },
      }),
    );

    expect(apiMocks.getAll).not.toHaveBeenCalled();
    expect(apiMocks.add).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "generated-uuid",
        category: "official",
        sortIndex: 0,
        meta: {
          providerType: "codex_oauth",
          authBinding: {
            source: "managed_account",
            authProvider: "codex_oauth",
            accountId: "acct-managed",
          },
        },
      }),
      "codex",
      undefined,
      undefined,
    );
    expect(added.provider).toEqual(
      expect.objectContaining({
        id: "generated-uuid",
        meta: expect.objectContaining({
          authBinding: expect.objectContaining({
            accountId: "acct-managed",
          }),
        }),
      }),
    );
    expect(added.alreadyExisted).toBe(false);
  });

  it("adds every unbound Codex Official as an independent provider", async () => {
    uuidMocks.generateUUID
      .mockReset()
      .mockReturnValueOnce("unbound-official-1")
      .mockReturnValueOnce("unbound-official-2");
    const { wrapper, queryClient } = createWrapper();
    queryClient.setQueryData(["providers", "codex"], {
      providers: {
        "existing-codex": {
          id: "existing-codex",
          name: "Existing",
          settingsConfig: {},
          sortIndex: 0,
          createdAt: 1,
        },
      },
      currentProviderId: "existing-codex",
    });
    const { result } = renderHook(() => useAddProviderMutation("codex"), {
      wrapper,
    });

    const first = await act(async () =>
      result.current.mutateAsync({
        name: "OpenAI Official 1",
        settingsConfig: { auth: {}, config: "" },
        category: "official",
        meta: { providerType: "codex_oauth" },
      }),
    );
    const second = await act(async () =>
      result.current.mutateAsync({
        name: "OpenAI Official 2",
        settingsConfig: { auth: {}, config: "" },
        category: "official",
        meta: { providerType: "codex_oauth" },
      }),
    );

    expect(apiMocks.getAll).not.toHaveBeenCalled();
    expect(apiMocks.add).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        id: "unbound-official-1",
        meta: { providerType: "codex_oauth" },
      }),
      "codex",
      undefined,
      undefined,
    );
    expect(apiMocks.add).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        id: "unbound-official-2",
        meta: { providerType: "codex_oauth" },
      }),
      "codex",
      undefined,
      undefined,
    );
    expect(first.provider.id).toBe("unbound-official-1");
    expect(second.provider.id).toBe("unbound-official-2");
  });

  it("adds a Pi provider without a separate default-model command", async () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useAddProviderMutation("pi"), {
      wrapper,
    });

    const added = await act(async () =>
      result.current.mutateAsync({
        name: "Pi Provider",
        providerKey: "pi-provider",
        settingsConfig: {
          api: "openai-responses",
          baseUrl: "https://example.com/v1",
          apiKey: "secret",
          models: [{ id: "model-a" }],
        },
      }),
    );

    expect(apiMocks.add).toHaveBeenCalledWith(
      expect.objectContaining({ id: "pi-provider" }),
      "pi",
      undefined,
      undefined,
    );
    expect(added.provider.id).toBe("pi-provider");
  });

  it("reports a Pi provider add failure", async () => {
    apiMocks.add.mockRejectedValueOnce(new Error("provider add failed"));
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useAddProviderMutation("pi"), {
      wrapper,
    });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          name: "Pi Provider",
          providerKey: "pi-provider",
          settingsConfig: { models: [{ id: "model-a" }] },
        }),
      ).rejects.toThrow("provider add failed");
    });

    expect(apiMocks.add).toHaveBeenCalledWith(
      expect.objectContaining({ id: "pi-provider" }),
      "pi",
      undefined,
      undefined,
    );
    expect(toastMocks.error).toHaveBeenCalled();
    expect(toastMocks.warning).not.toHaveBeenCalled();
  });

  it("attaches desktop restart action and hint only when the backend changed the config of an app with a desktop client", async () => {
    server.use(
      http.post("http://tauri.local/get_desktop_app_status", () =>
        HttpResponse.json({
          supported: true,
          installed: true,
          running: false,
          displayName: "Codex",
        }),
      ),
    );

    apiMocks.add.mockResolvedValueOnce({ clientConfigChanged: true });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useAddProviderMutation("codex"), {
      wrapper,
    });

    await act(async () => {
      await result.current.mutateAsync({
        name: "Codex First",
        settingsConfig: {},
      });
    });

    await waitFor(() => expect(toastMocks.success).toHaveBeenCalledTimes(2));
    expect(toastMocks.success).toHaveBeenNthCalledWith(
      2,
      "供应商已添加",
      expect.objectContaining({
        description: "mode.toast.restartHint",
        action: expect.objectContaining({
          label: "appPage.desktopApp.restartApp",
        }),
      }),
    );

    toastMocks.success.mockClear();
    apiMocks.add.mockResolvedValueOnce({ clientConfigChanged: false });

    await act(async () => {
      await result.current.mutateAsync({
        name: "Codex Second",
        settingsConfig: {},
      });
    });

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(toastMocks.success).toHaveBeenCalledTimes(1);
    expect(toastMocks.success).toHaveBeenCalledWith("供应商已添加", {
      closeButton: true,
    });

    toastMocks.success.mockClear();
    apiMocks.add.mockResolvedValueOnce({ clientConfigChanged: true });
    const { result: geminiResult } = renderHook(
      () => useAddProviderMutation("gemini"),
      { wrapper },
    );

    await act(async () => {
      await geminiResult.current.mutateAsync({
        name: "Gemini First",
        settingsConfig: {},
      });
    });

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(toastMocks.success).toHaveBeenCalledTimes(1);
    expect(toastMocks.success).toHaveBeenCalledWith("供应商已添加", {
      closeButton: true,
    });
  });

  it("inserts a new provider at the top position and shifts existing items", async () => {
    const { wrapper, queryClient } = createWrapper();
    // 现有列表 [A, B, C]，sortIndex 分别 0/1/2
    queryClient.setQueryData(["providers", "claude"], {
      providers: {
        a: {
          id: "a",
          name: "A",
          settingsConfig: {},
          sortIndex: 0,
          createdAt: 1,
        },
        b: {
          id: "b",
          name: "B",
          settingsConfig: {},
          sortIndex: 1,
          createdAt: 2,
        },
        c: {
          id: "c",
          name: "C",
          settingsConfig: {},
          sortIndex: 2,
          createdAt: 3,
        },
      },
      currentProviderId: "a",
    });
    const { result } = renderHook(() => useAddProviderMutation("claude"), {
      wrapper,
    });

    const newProvider = await act(async () =>
      result.current.mutateAsync({
        name: "D",
        settingsConfig: {},
        category: "custom",
      }),
    );

    // 让位：所有现有项 +1；新项 sortIndex=0（插入顶部第一位）
    expect(apiMocks.updateSortOrder).toHaveBeenCalledTimes(1);
    expect(apiMocks.updateSortOrder).toHaveBeenCalledWith(
      [
        { id: "a", sortIndex: 1 },
        { id: "b", sortIndex: 2 },
        { id: "c", sortIndex: 3 },
      ],
      "claude",
    );
    expect(newProvider.provider.sortIndex).toBe(0);
    expect(apiMocks.add).toHaveBeenCalledWith(
      expect.objectContaining({ id: "generated-uuid", sortIndex: 0 }),
      "claude",
      undefined,
      undefined,
    );
  });

  it("does not shift items and leaves sortIndex unset when the list is empty", async () => {
    const { wrapper, queryClient } = createWrapper();
    queryClient.setQueryData(["providers", "claude"], {
      providers: {},
      currentProviderId: "",
    });
    const { result } = renderHook(() => useAddProviderMutation("claude"), {
      wrapper,
    });

    const newProvider = await act(async () =>
      result.current.mutateAsync({
        name: "X",
        settingsConfig: {},
        category: "custom",
      }),
    );

    expect(apiMocks.updateSortOrder).not.toHaveBeenCalled();
    expect(newProvider.provider.sortIndex).toBeUndefined();
    expect(apiMocks.add).toHaveBeenCalledWith(
      expect.not.objectContaining({ sortIndex: expect.anything() }),
      "claude",
      undefined,
      undefined,
    );
  });

  it("explicitly assigned sortIndex bypasses the insert-at-top logic", async () => {
    const { wrapper, queryClient } = createWrapper();
    queryClient.setQueryData(["providers", "claude"], {
      providers: {
        a: {
          id: "a",
          name: "A",
          settingsConfig: {},
          sortIndex: 0,
          createdAt: 1,
        },
      },
      currentProviderId: "a",
    });
    const { result } = renderHook(() => useAddProviderMutation("claude"), {
      wrapper,
    });

    const newProvider = await act(async () =>
      result.current.mutateAsync({
        name: "Dup",
        settingsConfig: {},
        sortIndex: 1,
      }),
    );

    expect(apiMocks.updateSortOrder).not.toHaveBeenCalled();
    expect(newProvider.provider.sortIndex).toBe(1);
  });

  it("falls back to getAll when the providers cache is empty for the app", async () => {
    apiMocks.getAll.mockResolvedValueOnce({
      a: { id: "a", name: "A", settingsConfig: {}, sortIndex: 0, createdAt: 1 },
    });
    const { wrapper, queryClient } = createWrapper();
    // 缓存中没有该 app 的 providers（length === 0）
    queryClient.setQueryData(["providers", "claude"], {
      providers: {},
      currentProviderId: "",
    });
    const { result } = renderHook(() => useAddProviderMutation("claude"), {
      wrapper,
    });

    await act(async () =>
      result.current.mutateAsync({
        name: "D",
        settingsConfig: {},
        category: "custom",
      }),
    );

    expect(apiMocks.getAll).toHaveBeenCalledWith("claude");
    expect(apiMocks.updateSortOrder).toHaveBeenCalledTimes(1);
    expect(apiMocks.updateSortOrder).toHaveBeenCalledWith(
      [{ id: "a", sortIndex: 1 }],
      "claude",
    );
  });

  it("materializes sortIndex for undefined-sortIndex items so the new item lands first", async () => {
    const { wrapper, queryClient } = createWrapper();
    // 所有现有项 sortIndex 未定义：经 useDragSort 排序后顺序为 A,B,C
    queryClient.setQueryData(["providers", "claude"], {
      providers: {
        a: { id: "a", name: "A", settingsConfig: {}, createdAt: 1 },
        b: { id: "b", name: "B", settingsConfig: {}, createdAt: 2 },
        c: { id: "c", name: "C", settingsConfig: {}, createdAt: 3 },
      },
      currentProviderId: "",
    });
    const { result } = renderHook(() => useAddProviderMutation("claude"), {
      wrapper,
    });

    const newProvider = await act(async () =>
      result.current.mutateAsync({
        name: "D",
        settingsConfig: {},
        category: "custom",
      }),
    );

    // 让位把所有现有项显式化并整体后移：A→1, B→2, C→3；新项 sortIndex=0
    expect(apiMocks.updateSortOrder).toHaveBeenCalledWith(
      [
        { id: "a", sortIndex: 1 },
        { id: "b", sortIndex: 2 },
        { id: "c", sortIndex: 3 },
      ],
      "claude",
    );
    expect(newProvider.provider.sortIndex).toBe(0);
  });
});
