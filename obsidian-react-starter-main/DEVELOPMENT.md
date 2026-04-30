# Obsidian Grid Layout Plugin 开发文档

## 目标

在 `obsidian-react-starter-main` 上开发一个基于 Grid Layout 的 Obsidian 插件主页。它先作为可拖拽、可缩放、可持久化的布局底座，后续承载快捷入口、最近文件、今日笔记、任务、AI 面板等功能模块。

当前实现状态：

- 已进入代码实现，starter 示例已替换为 Grid Home 插件骨架。
- 已升级到 React 18，使用 `createRoot()` 和 `root.unmount()`。
- 已通过本地 `react-grid-layout-master` 打包出的 `react-grid-layout-2.2.3.tgz` 接入 v2 API。
- 已实现主区域 Tab View、Ribbon、命令、设置页、模块注册表、默认模块、布局持久化和基础样式。
- 已通过 `npm run build` 验证。

## 开发前决策

以下决策必须先固定，否则后续实现会反复返工。

| 问题 | 决策 |
| --- | --- |
| Grid Layout 版本 | 使用本地 `react-grid-layout-master` 的 v2.2.3 TypeScript API，不使用 npm 老 v1 API。 |
| API 风格 | 使用 v2 新 API：显式 `layout` prop、`GridLayout`/`ResponsiveGridLayout`、`useContainerWidth` 等 hooks。暂不走 Legacy API。 |
| React 版本 | 将插件模板升级到 React 18，使用 `createRoot()` 和 `root.unmount()`。不继续使用 React 17 的 `ReactDOM.render()`。 |
| CSS 方案 | 第一阶段手动把 `react-grid-layout-master/css/styles.css` 合并进插件 `styles.css`，避免 Rollup 先被 CSS import 卡住。后续再评估 `rollup-plugin-postcss`。 |
| View 位置 | 主页默认打开在 Obsidian 主编辑区新 Tab：`workspace.getLeaf("tab")`。不默认放右侧栏。 |
| 构建工具 | 短期继续使用 Rollup，但先修正插件顺序。后续如果 Rollup 处理本地 v2 依赖成本过高，再迁移 esbuild。 |

## 三个目录的分工

### `obsidian-react-starter-main`

实际插件开发目录。后续主要改动都发生在这里：

- `src/index.ts`：插件入口，注册 View、命令、Ribbon、设置页。
- `src/`：React 主页、Grid 组件、模块系统、状态管理。
- `styles.css`：插件样式和 Grid Layout 必需样式。
- `manifest.json`：插件 ID、名称、版本等元信息。
- `rollup.config.js`：短期继续承担插件打包。

### `react-grid-layout-master`

Grid Layout 能力来源。本地版本是 v2.2.3 TypeScript 重写版，和 npm 老 v1 API 不是同一套产品。

重点参考：

- `src/react/components/GridLayout.tsx`
- `src/react/components/ResponsiveGridLayout.tsx`
- `src/react/hooks/useContainerWidth.ts`
- `src/core/types.ts`
- `src/core/layout.ts`
- `src/core/compactors.ts`
- `css/styles.css`

短期不直接修改该目录。第一步先通过 Spike 验证它能否在 Obsidian 插件环境内正常构建和拖拽。

### `obsidian-developer-docs-main`

本地 Obsidian 开发文档。开发时优先参考：

- `en/Plugins/User interface/Views.md`
- `en/Plugins/Getting started/Use React in your plugin.md`
- `en/Plugins/User interface/HTML elements.md`
- `en/Plugins/User interface/Settings.md`
- `en/Plugins/Getting started/Build a plugin.md`
- `en/Reference/Manifest.md`

## 架构设计

### 插件层

插件仍使用 Obsidian 标准的 `Plugin` + `ItemView`：

- `onload()` 注册自定义 View。
- `onload()` 注册 Ribbon 图标和命令面板命令。
- `onload()` 注册 SettingTab。
- 打开主页时优先复用已有 Grid Home View。
- 如果没有已存在的 View，则使用 `workspace.getLeaf("tab")` 在主编辑区新建 Tab。
- `onOpen()` 挂载 React 18 root。
- `onClose()` 调用 `root.unmount()`。

不要在插件类里长期保存 View 实例。需要访问 View 时，通过 `workspace.getLeavesOfType()` 查询。

### React 层目录建议

```text
src/
  index.ts
  constants.ts
  view/
    GridHomeView.ts
  ui/
    GridHomeApp.tsx
    error/
      ModuleErrorBoundary.tsx
    grid/
      GridLayoutCanvas.tsx
      GridLayoutItem.tsx
      GridToolbar.tsx
      moduleRegistry.tsx
      types.ts
  state/
    dashboardReducer.ts
    dashboardContext.tsx
    pluginData.ts
  settings/
    GridHomeSettingTab.ts
    settingsTypes.ts
  obsidian/
    appContext.tsx
```

职责：

- `GridHomeView.ts`：只处理 Obsidian View 生命周期和 React 挂载。
- `GridHomeApp.tsx`：主页入口，组合 toolbar、grid、设置上下文。
- `GridLayoutCanvas.tsx`：封装 `react-grid-layout` v2 组件。
- `GridLayoutItem.tsx`：模块外壳，包含标题、拖拽手柄、操作按钮。
- `ModuleErrorBoundary.tsx`：隔离单个模块渲染错误。
- `moduleRegistry.tsx`：模块类型到 React 组件的映射。
- `dashboardReducer.ts`：集中处理布局增删改、模块设置更新、重置布局。
- `dashboardContext.tsx`：向组件树提供 dashboard state 和 dispatch。
- `pluginData.ts`：封装 `loadData()`、`saveData()`、数据迁移和默认值。
- `GridHomeSettingTab.ts`：Obsidian 设置页。
- `appContext.tsx`：向 React 组件提供 `App` 和插件实例。

## 状态管理方案

第一版不用第三方状态库，采用 `useReducer + useContext`。

理由：

- 状态结构还不复杂，不值得引入 Zustand 等额外依赖。
- reducer 可以清晰表达布局操作：添加、删除、移动、缩放、重置、更新模块设置。
- Context 足够覆盖当前主页组件树。
- 后续如果模块系统明显变复杂，再迁移到外部 store。

核心状态：

```ts
interface DashboardState {
  layoutId: "home";
  items: DashboardLayoutItem[];
  dirty: boolean;
}
```

核心 action：

```ts
type DashboardAction =
  | { type: "layoutChanged"; items: DashboardLayoutItem[] }
  | { type: "moduleAdded"; item: DashboardLayoutItem }
  | { type: "moduleRemoved"; id: string }
  | { type: "moduleSettingsChanged"; id: string; settings: Record<string, unknown> }
  | { type: "layoutReset"; items: DashboardLayoutItem[] };
```

## Grid Layout 数据模型

由于计划使用本地 v2 API，业务布局项应直接扩展 `react-grid-layout` 的 `LayoutItem`，避免 `id` 和 `i` 双字段转换。

```ts
import type { LayoutItem } from "react-grid-layout";

export interface DashboardLayoutItem extends LayoutItem {
  moduleType: string;
  title: string;
  settings?: Record<string, unknown>;
}
```

保存的数据结构从第一版开始带 `schemaVersion`：

```ts
interface PluginData {
  schemaVersion: number;
  settings: GridHomeSettings;
  layouts: {
    home: DashboardLayoutItem[];
  };
}
```

默认数据：

```ts
const DEFAULT_PLUGIN_DATA: PluginData = {
  schemaVersion: 1,
  settings: {
    openOnStartup: false,
    cols: 12,
    rowHeight: 72
  },
  layouts: {
    home: []
  }
};
```

## 布局持久化

使用 Obsidian 插件的 `loadData()` 和 `saveData()`。

保存策略统一为：

- React state 在拖拽过程中实时更新。
- 持久化只挂到一个统一入口：`onLayoutChange` 触发后 debounced 保存。
- 添加模块、删除模块、重置布局也走同一个 `layoutChanged` 或对应 action，再由统一保存逻辑处理。
- 不同时在 `onDragStop`、`onResizeStop`、`onLayoutChange` 多处保存，避免重复 `saveData()`。

第一版可以使用 300-500ms debounce。后续如果要更精确，可以区分即时保存和批量保存。

## CSS 策略

Obsidian 插件最终加载的是插件根目录的 `styles.css`。第一阶段不在 React 代码里写：

```ts
import "react-grid-layout/css/styles.css";
```

而是手动把以下文件内容合并到插件 `styles.css`：

```text
../react-grid-layout-master/css/styles.css
```

然后在同一个 `styles.css` 里追加插件自己的样式，并优先使用 Obsidian CSS 变量：

```css
color: var(--text-normal);
background: var(--background-primary);
border-color: var(--background-modifier-border);
```

后续如果希望保留第三方 CSS import，再引入 `rollup-plugin-postcss` 并配置 CSS 提取，而不是把 CSS 打进 `main.js`。

## Rollup 策略

短期继续使用 Rollup，但第 1 阶段必须先修正插件顺序：

```ts
plugins: [
  resolve({ browser: true }),
  commonjs(),
  replace({
    "process.env.NODE_ENV": JSON.stringify(env.NODE_ENV),
    preventAssignment: true
  }),
  typescript(),
  babel({
    presets: ["@babel/preset-react", "@babel/preset-typescript"]
  })
]
```

同时升级 React 18、ReactDOM 18、对应类型、TypeScript 和必要 Babel/Rollup 插件版本。

暂不立即迁移 esbuild，原因是当前模板已有 Rollup 构建，先做最小改动验证 Grid Layout 能跑起来。若本地 v2 依赖、TS 输出或 CJS/ESM 解析在 Rollup 中持续出问题，再把 esbuild 迁移列为单独阶段。

## View 打开位置

主页是仪表盘，不适合默认放右侧栏。第一版默认打开在主编辑区：

```ts
const leaf = workspace.getLeaf("tab");
await leaf.setViewState({ type: VIEW_TYPE_GRID_HOME, active: true });
workspace.revealLeaf(leaf);
```

后续可以支持命令：

- 在当前 Tab 打开主页。
- 在新 Tab 打开主页。
- 在右侧栏打开主页。

但默认路径必须是主区域 Tab，便于 Grid Layout 使用合理宽度。

## Obsidian 响应式断点

不使用浏览器网站默认断点。第一版按 Obsidian 工作区宽度设计：

```ts
const OBSIDIAN_BREAKPOINTS = {
  wide: 1400,
  desktop: 1000,
  tablet: 700,
  narrow: 480,
  tiny: 0
};

const OBSIDIAN_COLS = {
  wide: 12,
  desktop: 10,
  tablet: 8,
  narrow: 4,
  tiny: 2
};
```

第一版设置项里允许用户调整默认列数和行高。断点值先写死，等真实使用反馈后再暴露高级配置。

## 设置页

第一版需要 `SettingTab`，至少包含：

- 启动时自动打开主页：`openOnStartup`。
- 默认列数：`cols`。
- 行高：`rowHeight`。
- 重置布局按钮。

设置变更后保存到 `PluginData.settings`。影响布局的设置变更应通知 React 主页重新渲染。

## Error Boundary

每个模块组件必须被 `ModuleErrorBoundary` 包裹：

```tsx
<GridLayoutItem item={item}>
  <ModuleErrorBoundary moduleId={item.i} moduleType={item.moduleType}>
    <ModuleComponent item={item} />
  </ModuleErrorBoundary>
</GridLayoutItem>
```

模块渲染失败时只显示该模块的错误占位符，不让错误冒泡导致整个主页空白。

## 技术验证 Spike

在正式整理骨架前，插入一个最小技术验证阶段。

目标：

- React 18 在 Obsidian 插件模板中可构建。
- 本地 `react-grid-layout-master` v2 可以被插件引用或复制最小依赖后构建。
- Grid 能在 Obsidian `contentEl` 中渲染。
- 模块可以拖拽。
- 模块可以缩放。
- Obsidian 的事件系统不阻断 `react-draggable` 的鼠标事件。
- CSS transform 定位在 Obsidian DOM 中显示正常。

Spike 代码只用于验证，可以在正式第 1 阶段清理或重构。

验收标准：

- 在 Obsidian 主区域 Tab 中看到 2-3 个 Grid item。
- 能拖动。
- 能缩放。
- 控制台没有阻断性错误。
- 构建命令通过。

## 分阶段计划

### 第 0 阶段：文档和决策确认

目标：

- 固定 v2 API、React 18、CSS、View 位置、状态管理、设置页方案。
- 明确 Spike 验证目标。

产出：

- 当前开发文档。

### 第 0.5 阶段：技术验证 Spike

目标：

- 升级 React 18 最小链路。
- 修正 Rollup 插件顺序。
- 手动合并 Grid Layout CSS。
- 用最小 Grid 示例验证拖拽和缩放。

验收标准：

- 插件能在 Obsidian 主区域 Tab 里渲染最小 Grid。
- 拖拽、缩放可用。
- 构建通过。

### 第 1 阶段：整理正式插件骨架

目标：

- 移除 Dice Roller 示例业务。
- 创建 `GridHomeView`。
- 创建 `GridHomeApp`。
- 创建 `dashboardReducer` 和 Context。
- 创建 `GridHomeSettingTab`。
- 调整 `manifest.json` 为正式插件信息。

验收标准：

- 插件可以通过 Ribbon 和命令打开主页。
- View 默认在主区域 Tab 打开。
- 关闭 View 时 React 正常卸载。
- 设置页可打开并保存基础设置。
- 构建通过。

### 第 2 阶段：接入正式 Grid Layout Canvas

目标：

- 封装 `GridLayoutCanvas`。
- 使用 `DashboardLayoutItem extends LayoutItem`。
- 应用 Obsidian 专用断点。
- 渲染默认布局。
- 支持拖拽和缩放。

验收标准：

- 模块可以移动和调整大小。
- 容器宽度变化时布局正常。
- 窄宽度下仍可用。

### 第 3 阶段：布局持久化

目标：

- 使用 `loadData()` 读取布局。
- 使用统一 `onLayoutChange` 保存布局。
- 增加默认布局。
- 增加重置布局。
- 增加 `schemaVersion` 迁移入口。

验收标准：

- 重启 Obsidian 后布局恢复。
- 删除插件数据后回到默认布局。
- 一次拖拽或缩放不会触发多次重复保存。

### 第 4 阶段：模块系统

目标：

- 建立 `moduleRegistry`。
- 支持多模块类型。
- 支持添加模块。
- 支持删除模块。
- 支持模块设置。
- 给每个模块加 `ModuleErrorBoundary`。

验收标准：

- 新增模块不需要改 Grid Layout 核心代码。
- 单个模块报错不会影响整个主页。

### 第 5 阶段：主页体验完善

目标：

- 增加工具栏。
- 增加空状态。
- 增加拖拽手柄。
- 增加模块操作菜单。
- 优化 Obsidian 主题适配。

验收标准：

- 插件像 Obsidian 原生工作区的一部分。
- 深色、浅色和常见主题下可读性正常。
- 主区域、分屏、窄窗口下都可用。

## 插件 ID 和命名

`manifest.json` 不能继续使用 `"id": "react-starter"`。

第 1 阶段开始前必须确定唯一插件 ID，并检查是否可能与社区插件冲突。候选：

- `grid-home`
- `modular-home`
- `workspace-grid`
- `obsidian-dashboard-grid`

临时内部常量：

```ts
export const VIEW_TYPE_GRID_HOME = "grid-home-view";
```

## 第一版范围

第一版只做布局底座：

- 主区域 Tab 自定义 View。
- React 18 挂载和卸载。
- 4 个默认模块。
- 拖拽。
- 缩放。
- 统一保存布局。
- 重置布局。
- 基础设置页。
- 模块级 Error Boundary。
- Obsidian 主题变量适配。

暂不做复杂业务模块，先把底层能力跑稳。

## 下一步

评估通过后，先进入第 0.5 阶段技术验证 Spike。只有 Spike 验证通过后，再整理正式插件骨架。
