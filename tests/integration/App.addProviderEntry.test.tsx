/**
 * 页头 / 空状态 / 托盘三处「添加供应商」入口怎么打开添加面板（fork）：
 * - 左键 → 自定义表单（`entry="custom"`）；
 * - 右键 → 完整的预设选择页（`entry="presets"`），并且不弹系统右键菜单；
 * - 托盘 → 直接进自定义表单。
 *
 * 面板本身换成替身，只记下拿到的 `entry`（两种进入方式各画出什么见
 * `AddProviderDialog.entry.test.tsx`）；供应商列表用真的，空状态里的按钮才是页面上的那个。
 */
import { Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { resetProviderState, setProviders, setSettings } from "../msw/state";
import { emitTauriEvent } from "../msw/tauriMocks";
import { server } from "../msw/server";

const windowMocks = vi.hoisted(() => ({
  isLinux: vi.fn(() => false),
  isMaximized: vi.fn(),
  isFullscreen: vi.fn(),
  isResizable: vi.fn(),
  scaleFactor: vi.fn(),
  setDecorations: vi.fn(async () => {}),
  resizeListeners: new Set<() => void>(),
  onResized: vi.fn(),
  onScaleChanged: vi.fn(),
}));

vi.mock("@/lib/platform", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/platform")>()),
  isLinux: windowMocks.isLinux,
}));

vi.mock("@tauri-apps/api/window", () => ({
  getCurrentWindow: () => windowMocks,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

/** 添加面板的替身：打开时把 `entry` 写出来 */
vi.mock("@/components/providers/AddProviderDialog", () => ({
  AddProviderDialog: ({
    open,
    onOpenChange,
    appId,
    entry,
  }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    appId: string;
    entry?: string;
  }) =>
    open ? (
      <div
        data-testid="add-provider-dialog"
        data-app={appId}
        data-entry={entry ?? "presets"}
      >
        <button onClick={() => onOpenChange(false)}>close-add</button>
      </div>
    ) : null,
}));

vi.mock("@/components/providers/EditProviderDialog", async () => {
  const { useUnsavedChangesTracker } = await vi.importActual<
    typeof import("@/lib/unsavedChanges")
  >("@/lib/unsavedChanges");
  const Body = ({ provider, onSubmit, onOpenChange }: any) => (
    <div data-testid="edit-provider-dialog" {...useUnsavedChangesTracker()}>
      <button onClick={() => onSubmit({ provider, originalId: provider.id })}>
        confirm-edit
      </button>
      <button onClick={() => onOpenChange(false)}>close-edit</button>
    </div>
  );
  return {
    EditProviderDialog: (props: any) =>
      props.open ? <Body {...props} /> : null,
  };
});

vi.mock("@/components/UsageScriptModal", () => ({
  default: ({ isOpen, onClose }: any) =>
    isOpen ? (
      <div data-testid="usage-modal">
        <button onClick={() => onClose()}>close-usage</button>
      </div>
    ) : null,
}));

vi.mock("@/components/ConfirmDialog", () => ({
  ConfirmDialog: ({ isOpen, onConfirm, onCancel }: any) =>
    isOpen ? (
      <div data-testid="confirm-dialog">
        <button onClick={() => onConfirm()}>confirm-delete</button>
        <button onClick={() => onCancel()}>cancel-delete</button>
      </div>
    ) : null,
}));

vi.mock("@/contexts/UpdateContext", () => ({
  useUpdate: () => ({ hasUpdate: false, updateInfo: null }),
}));

vi.mock("@/components/settings/SettingsPage", () => ({
  SettingsPage: () => <div data-testid="settings-page" />,
}));

vi.mock("@/components/skills/UnifiedSkillsPanel", () => ({
  default: () => <div data-testid="unified-skills-panel" />,
}));

vi.mock("@/components/mcp/McpPanel", () => ({
  default: ({ open, onOpenChange }: any) =>
    open ? (
      <div data-testid="mcp-panel">
        <button onClick={() => onOpenChange(false)}>close-mcp</button>
      </div>
    ) : null,
}));

vi.mock("@/components/mcp/UnifiedMcpPanel", async () => {
  const { useUnsavedChangesTracker } = await vi.importActual<
    typeof import("@/lib/unsavedChanges")
  >("@/lib/unsavedChanges");
  const Body = () => (
    <div data-testid="mcp-editor" {...useUnsavedChangesTracker()} />
  );
  return { default: Body };
});

/** 侧栏里的应用行 */
const sidebarApp = (name: string) =>
  within(document.querySelector("nav") as HTMLElement).getByRole("button", {
    name,
    hidden: true,
  });

const ADD_BUTTON_NAME = /^(添加供应商|provider.addProvider|Add provider)$/;

/** 页头的「添加供应商」 */
const headerAddButton = () =>
  within(
    document.querySelector("#content-area header") as HTMLElement,
  ).getByRole("button", { name: ADD_BUTTON_NAME, hidden: true });

/** 空状态里的「添加供应商」：没有 `data-tour`，页头那个有 */
const emptyStateAddButton = () => {
  const buttons = screen
    .getAllByRole("button", { name: ADD_BUTTON_NAME, hidden: true })
    .filter((button) => !button.hasAttribute("data-tour"));
  expect(buttons).toHaveLength(1);
  return buttons[0];
};

const dialog = () => screen.findByTestId("add-provider-dialog");
const entryOfDialog = async () => (await dialog()).getAttribute("data-entry");

async function renderApp() {
  const { default: App } = await import("@/App");
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <Suspense fallback={<div data-testid="loading">loading</div>}>
        <App />
      </Suspense>
    </QueryClientProvider>,
  );
  await screen.findByRole("button", { name: ADD_BUTTON_NAME, hidden: true });
}

describe("「添加供应商」的三处入口", () => {
  beforeEach(() => {
    resetProviderState();
    setSettings({
      firstRunNoticeConfirmed: true,
      onboardingTourSeen: true,
      newLayoutNoticeConfirmed: true,
    });
    windowMocks.isLinux.mockReturnValue(false);
    windowMocks.isMaximized.mockResolvedValue(false);
    windowMocks.isFullscreen.mockResolvedValue(false);
    windowMocks.isResizable.mockResolvedValue(true);
    windowMocks.scaleFactor.mockResolvedValue(1);
    windowMocks.resizeListeners.clear();
    const listen = async (handler: () => void) => {
      windowMocks.resizeListeners.add(handler);
      return () => windowMocks.resizeListeners.delete(handler);
    };
    windowMocks.onResized.mockImplementation(listen);
    windowMocks.onScaleChanged.mockImplementation(listen);
    localStorage.removeItem("cc-switch-last-view");
    localStorage.removeItem("cc-switch-last-app");
  });

  it("页头左键：直接进自定义表单", async () => {
    await renderApp();
    fireEvent.click(headerAddButton());
    expect(await entryOfDialog()).toBe("custom");
  });

  // [侧栏里的名字（启动就在的应用为 null）, 页头显示的名字]
  it.each([
    [null, "Claude Code"],
    ["Codex", "Codex"],
    ["Qoder CLI", "Qoder CLI"],
  ] as const)(
    "%s 页头右键：停在预设选择页，不弹系统右键菜单",
    async (sidebarName, headerName) => {
      await renderApp();
      if (sidebarName) {
        fireEvent.click(sidebarApp(sidebarName));
      }
      await waitFor(() =>
        expect(
          document.querySelector("#content-area header")?.textContent,
        ).toContain(headerName),
      );
      // dispatchEvent 返回 false：有人调了 preventDefault（系统右键菜单不弹）
      expect(fireEvent.contextMenu(headerAddButton())).toBe(false);
      expect(await entryOfDialog()).toBe("presets");

      // 关掉再左键，进的是自定义表单
      fireEvent.click(within(await dialog()).getByText("close-add"));
      fireEvent.click(headerAddButton());
      expect(await entryOfDialog()).toBe("custom");
    },
    15_000,
  );

  it("列表为空时的「添加供应商」：左键进自定义表单，右键进预设选择页", async () => {
    setProviders("claude", {});
    await renderApp();
    await screen.findByRole("heading", { name: "provider.noProviders" });
    // 空状态的按钮和页头的不是同一个
    expect(emptyStateAddButton()).not.toBe(headerAddButton());

    fireEvent.click(emptyStateAddButton());
    expect(await entryOfDialog()).toBe("custom");
    fireEvent.click(within(await dialog()).getByText("close-add"));

    expect(fireEvent.contextMenu(emptyStateAddButton())).toBe(false);
    expect(await entryOfDialog()).toBe("presets");
  });

  it("托盘菜单的「添加供应商」：切到对应应用，直接进自定义表单", async () => {
    await renderApp();
    server.use(
      http.post("http://tauri.local/take_tray_navigation", () =>
        HttpResponse.json({ app: "codex", intent: "add" }),
      ),
    );
    emitTauriEvent("tray-navigate", null);

    const opened = await dialog();
    expect(opened).toHaveAttribute("data-app", "codex");
    expect(opened).toHaveAttribute("data-entry", "custom");
    await waitFor(() =>
      expect(
        document.querySelector("#content-area header")?.textContent,
      ).toContain("Codex"),
    );
  });

  it("悬停页头「添加供应商」有左右键的提示", async () => {
    await renderApp();
    const button = headerAddButton();
    document.documentElement.dataset.keyboard = "";
    act(() => button.focus());
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "provider.addProviderTip",
    );
  });
});
