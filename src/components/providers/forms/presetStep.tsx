import { createContext, useContext } from "react";
import type { AppId, AuthCenterTarget } from "@/lib/api";

/**
 * 添加供应商分两步（v7）：先选预设，再填写。表单一直挂着（预设列表和填写状态都在表单里），
 * 选预设那一步由预设选择器画进 `host`，表单本身先藏起来。
 */
export interface PresetStepState {
  appId: AppId;
  step: "pick" | "form";
  setStep: (step: "pick" | "form") => void;
  /** 第 1 步的画布（添加页的内容区） */
  host: HTMLElement | null;
  /** 预设选择器挂上时登记；表单里没有选择器时外壳直接进第 2 步 */
  registerSelector: () => () => void;
  /** 点击官方登录预设时直接跳转到授权中心对应分区 */
  openAuthCenter?: (target: AuthCenterTarget) => void;
  /**
   * 左键直达自定义（页头「添加供应商」左键，fork）：打开后由预设选择器照点选「自定义配置」
   * 处理一次，等于用户在选择页点了一下。`applied` 由选择器处理时置位，`reachedForm` 由对话框
   * 进到第 2 步时置位。每个表单会话一张、由对话框持有：选择器在同一会话里重挂（表单切到
   * 官方登录分支）也不会把「自定义配置」再应用一遍；到过表单之前选择页不画出来
   */
  autoPick?: PresetAutoPick;
}

export interface PresetAutoPick {
  applied: boolean;
  reachedForm: boolean;
}

export const PresetStepContext = createContext<PresetStepState | null>(null);

export const usePresetStep = () => useContext(PresetStepContext);
