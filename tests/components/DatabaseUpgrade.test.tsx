import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DatabaseUpgrade } from "@/components/DatabaseUpgrade";

const invokeMock = vi.hoisted(() => vi.fn());

vi.mock("@tauri-apps/api/core", () => ({ invoke: invokeMock }));
vi.mock("@tauri-apps/plugin-process", () => ({ exit: vi.fn() }));

describe("DatabaseUpgrade", () => {
  beforeEach(() => {
    invokeMock.mockReset();
    invokeMock.mockImplementation((command: string) => {
      if (command === "check_app_update_available") {
        return Promise.resolve("4.0.62-1");
      }
      return Promise.resolve(true);
    });
  });

  it("uses manual release guidance without a fake version and stays upgradable after opening releases", async () => {
    render(
      <DatabaseUpgrade payload={{ db_version: 40, supported_version: 31 }} />,
    );

    const upgradeButton = await screen.findByRole("button", {
      name: "升级应用",
    });
    expect(upgradeButton).toBeVisible();
    expect(
      screen.getByText("请前往发布页下载最新版本，安装后重新启动。"),
    ).toBeVisible();
    expect(screen.queryByText(/发现新版本 v/)).toBeNull();

    fireEvent.click(upgradeButton);

    await waitFor(() => {
      expect(invokeMock).toHaveBeenCalledWith("open_external", {
        url: "https://github.com/tunecc/cc-switch/releases",
      });
    });
    expect(screen.queryByText("升级也无法解决")).toBeNull();
    expect(
      screen.getByText("请前往发布页下载最新版本，安装后重新启动。"),
    ).toBeVisible();
  });
});
