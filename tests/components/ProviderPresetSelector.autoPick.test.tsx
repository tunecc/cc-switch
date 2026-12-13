/**
 * 左键直达自定义（fork）：预设选择器对 `PresetStepState.autoPick` 这张登记的约定。
 * 登记由 AddProviderDialog 按表单会话持有，选择器只做三件事：
 * - 还没应用过时照点选「自定义配置」处理一次，并把登记标成已应用；
 * - 到过表单之前不画选择页（刚打开那一步还是 pick），到过之后照常画；
 * - 同一个会话里选择器重挂（表单切到官方登录分支）不再应用一遍。
 *
 * 这里的外壳照 AddProviderDialog 的做法：打开时把 step 设成 form，step 是 form 时把登记的
 * reachedForm 置位。
 */
import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  ProviderPresetSelector,
  type PresetEntry,
} from "@/components/providers/forms/ProviderPresetSelector";
import {
  PresetStepContext,
  type PresetAutoPick,
  type PresetStepState,
} from "@/components/providers/forms/presetStep";

const SEARCH_LABEL = "providerPreset.searchAriaLabel";

const ENTRIES: PresetEntry[] = [
  {
    id: "0",
    preset: {
      name: "DeepSeek",
      websiteUrl: "https://deepseek.com",
      settingsConfig: {},
      category: "third_party",
    },
  },
  {
    id: "1",
    preset: {
      name: "Ollama",
      websiteUrl: "https://ollama.com",
      settingsConfig: {},
      category: "local",
    },
  },
];

function Harness({
  record,
  selectorKey = 0,
  onPresetChange,
}: {
  record?: PresetAutoPick;
  /** 换一个值等于让选择器重挂（表单切到官方登录分支时就会这样） */
  selectorKey?: number;
  onPresetChange: (id: string) => void;
}) {
  const [step, setStep] = useState<"pick" | "form">("pick");
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [selected, setSelected] = useState<string | null>("custom");
  if (record && step === "form") record.reachedForm = true;
  const state: PresetStepState = {
    appId: "claude",
    step,
    setStep,
    host,
    registerSelector: () => () => undefined,
    autoPick: record,
  };
  return (
    <PresetStepContext.Provider value={state}>
      <span data-testid="step">{step}</span>
      {step === "pick" && <div data-testid="host" ref={setHost} />}
      <form>
        <ProviderPresetSelector
          key={selectorKey}
          selectedPresetId={selected}
          presetEntries={ENTRIES}
          onPresetChange={(id) => {
            setSelected(id);
            onPresetChange(id);
          }}
        />
      </form>
    </PresetStepContext.Provider>
  );
}

describe("左键直达自定义：选择器与登记的约定", () => {
  it("登记还没应用：点选「自定义配置」并进第 2 步，把登记标成已应用，之后不再应用", async () => {
    const record: PresetAutoPick = { applied: false, reachedForm: false };
    const onPresetChange = vi.fn();
    const { rerender } = render(
      <Harness record={record} onPresetChange={onPresetChange} />,
    );

    await waitFor(() =>
      expect(screen.getByTestId("step")).toHaveTextContent("form"),
    );
    expect(onPresetChange).toHaveBeenCalledTimes(1);
    expect(onPresetChange).toHaveBeenCalledWith("custom");
    expect(record).toEqual({ applied: true, reachedForm: true });
    expect(screen.queryByLabelText(SEARCH_LABEL)).not.toBeInTheDocument();

    rerender(<Harness record={record} onPresetChange={onPresetChange} />);
    expect(onPresetChange).toHaveBeenCalledTimes(1);
  });

  it("同一个会话里选择器重挂：不再应用一遍", async () => {
    const record: PresetAutoPick = { applied: false, reachedForm: false };
    const onPresetChange = vi.fn();
    const { rerender } = render(
      <Harness record={record} onPresetChange={onPresetChange} />,
    );
    await waitFor(() => expect(onPresetChange).toHaveBeenCalledTimes(1));

    rerender(
      <Harness
        record={record}
        selectorKey={1}
        onPresetChange={onPresetChange}
      />,
    );
    expect(onPresetChange).toHaveBeenCalledTimes(1);
    rerender(
      <Harness
        record={record}
        selectorKey={2}
        onPresetChange={onPresetChange}
      />,
    );
    expect(onPresetChange).toHaveBeenCalledTimes(1);
  });

  it("到过表单之前不画选择页，到过之后照常画", async () => {
    const onPresetChange = vi.fn();
    const { rerender } = render(
      <Harness
        record={{ applied: true, reachedForm: false }}
        onPresetChange={onPresetChange}
      />,
    );
    // 这一步是 pick、画布也在，但还没到过表单：不画
    await waitFor(() => expect(screen.getByTestId("host")).toBeInTheDocument());
    expect(screen.queryByLabelText(SEARCH_LABEL)).not.toBeInTheDocument();
    expect(onPresetChange).not.toHaveBeenCalled();

    rerender(
      <Harness
        record={{ applied: true, reachedForm: true }}
        onPresetChange={onPresetChange}
      />,
    );
    expect(await screen.findByLabelText(SEARCH_LABEL)).toBeInTheDocument();
  });

  it("没有登记（右键进入）：不自动点选，选择页照常画", async () => {
    const onPresetChange = vi.fn();
    render(<Harness onPresetChange={onPresetChange} />);

    expect(await screen.findByLabelText(SEARCH_LABEL)).toBeInTheDocument();
    expect(screen.getByTestId("step")).toHaveTextContent("pick");
    expect(onPresetChange).not.toHaveBeenCalled();
  });

  it("自动点选之后，用户回到选择页点别的预设照常生效，不会被改回「自定义配置」", async () => {
    const record: PresetAutoPick = { applied: false, reachedForm: false };
    const onPresetChange = vi.fn();
    render(<Harness record={record} onPresetChange={onPresetChange} />);
    await waitFor(() =>
      expect(screen.getByTestId("step")).toHaveTextContent("form"),
    );

    // 「更换」回到选择页：登记的 reachedForm 已经是 true，选择页画得出来
    fireEvent.click(
      screen.getByRole("button", { name: "providerPreset.change" }),
    );
    expect(await screen.findByLabelText(SEARCH_LABEL)).toBeInTheDocument();
    expect(screen.getByTestId("step")).toHaveTextContent("pick");

    fireEvent.click(screen.getByRole("button", { name: "DeepSeek" }));
    expect(onPresetChange).toHaveBeenLastCalledWith("0");
    expect(screen.getByTestId("step")).toHaveTextContent("form");
    expect(
      onPresetChange.mock.calls.filter(([id]) => id === "custom"),
    ).toHaveLength(1);
  });
});
