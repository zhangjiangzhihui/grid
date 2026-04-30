import * as React from "react";

import type {
  DashboardModuleDefinition,
  DashboardModuleProps,
} from "./types";

export const moduleRegistry: DashboardModuleDefinition[] = [
  {
    type: "quick-links",
    title: "快捷入口",
    description: "常用动作和位置入口。",
    defaultLayout: { w: 3, h: 3, minW: 2, minH: 2 },
    component: QuickLinksModule,
  },
  {
    type: "recent-files",
    title: "最近文件",
    description: "显示最近打开过的文件。",
    defaultLayout: { w: 4, h: 4, minW: 3, minH: 2 },
    createDefaultSettings: () => ({ limit: 8 }),
    component: RecentFilesModule,
  },
  {
    type: "today",
    title: "今日",
    description: "打开或创建今天的日记文件。",
    defaultLayout: { w: 3, h: 3, minW: 2, minH: 2 },
    component: TodayModule,
  },
  {
    type: "scratchpad",
    title: "便签",
    description: "保存一段简单文本。",
    defaultLayout: { w: 3, h: 4, minW: 2, minH: 2 },
    createDefaultSettings: () => ({ text: "" }),
    component: ScratchpadModule,
  },
];

export function getModuleDefinition(
  moduleType: string
): DashboardModuleDefinition | undefined {
  return moduleRegistry.find((definition) => definition.type === moduleType);
}

function QuickLinksModule({ app }: DashboardModuleProps): JSX.Element {
  const commandApp = app as unknown as {
    commands?: { executeCommandById: (commandId: string) => boolean };
  };

  return (
    <div className="grid-home-module-stack">
      <button
        type="button"
        className="grid-home-command-button"
        onClick={() => app.workspace.openLinkText("Untitled", "", true)}
      >
        新建笔记
      </button>
      <button
        type="button"
        className="grid-home-command-button"
        onClick={() =>
          commandApp.commands?.executeCommandById("command-palette:open")
        }
      >
        命令面板
      </button>
    </div>
  );
}

function RecentFilesModule({ app, item }: DashboardModuleProps): JSX.Element {
  const limit = readNumberSetting(item.settings?.limit, 8);
  const getLastOpenFiles = (app.workspace as unknown as {
    getLastOpenFiles?: () => string[];
  }).getLastOpenFiles;
  const paths: string[] = getLastOpenFiles
    ? getLastOpenFiles.call(app.workspace)
    : [];
  const visiblePaths: string[] = paths.slice(0, limit);

  if (!visiblePaths.length) {
    return <p className="grid-home-muted">暂无最近文件。</p>;
  }

  return (
    <div className="grid-home-file-list">
      {visiblePaths.map((path) => (
        <button
          type="button"
          className="grid-home-file-link"
          key={path}
          onClick={() => app.workspace.openLinkText(path, "", false)}
        >
          {path}
        </button>
      ))}
    </div>
  );
}

function TodayModule({ app }: DashboardModuleProps): JSX.Element {
  const todayPath = `${formatDate(new Date())}.md`;

  async function openToday(): Promise<void> {
    const existing = app.vault.getAbstractFileByPath(todayPath);

    if (!existing) {
      await app.vault.create(todayPath, "");
    }

    await app.workspace.openLinkText(todayPath, "", false);
  }

  return (
    <div className="grid-home-module-stack">
      <div>
        <div className="grid-home-large-number">{formatDate(new Date())}</div>
        <p className="grid-home-muted">今天的工作入口。</p>
      </div>
      <button
        type="button"
        className="grid-home-command-button"
        onClick={() => void openToday()}
      >
        打开今日笔记
      </button>
    </div>
  );
}

function ScratchpadModule({
  item,
  onSettingsChange,
}: DashboardModuleProps): JSX.Element {
  const text = readStringSetting(item.settings?.text);

  return (
    <textarea
      className="grid-home-scratchpad"
      value={text}
      placeholder="写点临时内容..."
      onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) =>
        onSettingsChange({ text: event.target.value })
      }
    />
  );
}

function readNumberSetting(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function readStringSetting(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
