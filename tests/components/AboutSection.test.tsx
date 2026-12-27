import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AboutSection } from "@/components/settings/AboutSection";

const api = vi.hoisted(() => ({
  openExternal: vi.fn(async () => {}),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { version?: string }) =>
      options?.version !== undefined ? `${key}:${options.version}` : key,
  }),
}));

vi.mock("@/lib/api", () => ({
  settingsApi: api,
}));

vi.mock("@/lib/toast", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/components/WhatsNewDialog", () => ({
  WhatsNewDialog: () => null,
}));

vi.mock("@tauri-apps/api/app", () => ({
  getVersion: vi.fn(async () => "4.0.59"),
}));

const FORK_RELEASES = "https://github.com/tunecc/cc-switch/releases";

async function renderAbout() {
  render(<AboutSection isPortable={false} />);
  await screen.findByText("common.version v4.0.59");
}

describe("AboutSection update button", () => {
  beforeEach(() => {
    api.openExternal.mockClear();
  });

  it("opens the fork releases page when checking for updates", async () => {
    await renderAbout();

    await userEvent.click(
      screen.getByRole("button", { name: "settings.checkForUpdates" }),
    );
    expect(api.openExternal).toHaveBeenCalledWith(FORK_RELEASES);
  });

  it("opens version release notes page", async () => {
    await renderAbout();

    await userEvent.click(
      screen.getByRole("button", { name: "settings.releaseNotes" }),
    );
    expect(api.openExternal).toHaveBeenCalledWith(
      `${FORK_RELEASES}/tag/v4.0.59`,
    );
  });
});
