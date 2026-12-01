# 目标

修复连通性测试「请求详情」弹窗尺寸过小的问题：弹窗打开后应占据与主连通性测试弹窗一致的大尺寸可用区域，正文为单一滚动区，滚动时可以连续查看多个字段；不再因为每个字段各自的小高度滚动区或 WebKit 下的 flex 收缩而只能看到很少内容。

# 范围

- 修改 `src/components/providers/ConnectivityDetailDialog.tsx`：
  - 将 `DialogContent` 从 `max-w-2xl` 的小弹窗改为与 `ConnectivityTestDialog` 一致的大尺寸布局：宽 `min(72rem, 100vw - 4rem)`、高 `min(85vh, 56rem)`，并保留 `zIndex="alert"`。
  - 正文容器使用明确可收缩的 flex 布局（`min-h-0 flex-1`），在 macOS WebKit 和 Windows WebView2 下都获得剩余高度，不发生正文被压扁。
  - 移除每个 `DetailSection` 内 `<pre>` 的 `max-h-48 overflow-auto` 嵌套滚动，改为随正文单一滚动区滚动；保留长文本换行、JSON 美化、2000 字符截断和全部五个字段。
- 更新 `tests/components/ConnectivityTestDialog.test.tsx`：覆盖详情弹窗使用大尺寸布局、正文只有一个主滚动区且不再有字段级 `max-h-48` 滚动区，并确认五个字段与关闭动作仍正常。

## 目录结构

### 修改

- `src/components/providers/ConnectivityDetailDialog.tsx`：请求详情弹窗尺寸与滚动结构。
- `tests/components/ConnectivityTestDialog.test.tsx`：详情弹窗布局回归测试。

### 明确不建

- 不修改连通性测试主弹窗的尺寸、测试参数、模型表格或测试执行逻辑。
- 不修改后端请求/响应采集、字段截断阈值或本地化文案。
- 不新增通用弹窗组件或全局样式。

# 非目标

- 不改变请求详情展示的字段集合、内容格式、2000 字符截断规则或响应体 256 KiB 预览限制。
- 不调整主连通性测试弹窗（`ConnectivityTestDialog`）的布局。
- 不重构 `src/components/ui/dialog.tsx` 的公共尺寸契约；继续遵循其 `h-fit` 下正文使用 `flex-auto` / 明确高度加 `min-h-0` 的约定。
- 不处理与本次弹窗尺寸无关的连通性测试问题。

# 验收示例

- A1: 打开任一模型的「请求详情」后，弹窗宽度为 `min(72rem, 100vw - 4rem)`、高度为 `min(85vh, 56rem)`（小屏下由 `100vw - 4rem` 与 `85vh` 限制），视觉上与主连通性测试弹窗一致，明显大于原 `max-w-2xl` 小窗。
- A2: 详情正文只有一个滚动区并占用弹窗剩余高度；五个字段纵向连续排列，滚动或键盘翻页可以一次查看多个字段，不再被每个字段各自的 `max-h-48` 滚动区截断。
- A3: 在 macOS WebKit 下正文不会被压扁到接近零高，在 Windows WebView2 下布局同样正常；长请求体会实际换行并随主滚动区滚动。
- A4: 请求 URL、请求头、请求体、响应头、响应体五个字段仍完整展示；JSON 美化与 2000 字符截断行为不变；关闭按钮可正常关闭弹窗。
- A5: `pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit` 通过，且新增/更新的详情弹窗回归测试通过。
