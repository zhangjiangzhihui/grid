import { PluginSettingTab, Setting } from "obsidian";

import {
  DEFAULT_GRID_COLS,
  DEFAULT_ROW_HEIGHT,
} from "../constants";
import type { GridHomePluginApi } from "../ui/pluginApi";

export class GridHomeSettingTab extends PluginSettingTab {
  constructor(private readonly gridHomePlugin: GridHomePluginApi) {
    super(gridHomePlugin.app, gridHomePlugin);
  }

  display(): void {
    const { containerEl } = this;
    const settings = this.gridHomePlugin.getSettings();

    containerEl.empty();
    containerEl.createEl("h2", { text: "Grid Home" });

    new Setting(containerEl)
      .setName("启动时打开仪表盘")
      .setDesc("Obsidian 布局就绪后自动打开 Grid Home。")
      .addToggle((toggle) =>
        toggle
          .setValue(settings.openOnStartup)
          .onChange((value) =>
            this.gridHomePlugin.updateSettings({ openOnStartup: value })
          )
      );

    new Setting(containerEl)
      .setName("默认列数")
      .setDesc("影响仪表盘网格密度。")
      .addText((text) =>
        text
          .setPlaceholder(String(DEFAULT_GRID_COLS))
          .setValue(String(settings.cols))
          .onChange((value) =>
            this.gridHomePlugin.updateSettings({
              cols: normalizeNumber(value, DEFAULT_GRID_COLS, 2, 24),
            })
          )
      );

    new Setting(containerEl)
      .setName("行高")
      .setDesc("每一行网格的像素高度。")
      .addText((text) =>
        text
          .setPlaceholder(String(DEFAULT_ROW_HEIGHT))
          .setValue(String(settings.rowHeight))
          .onChange((value) =>
            this.gridHomePlugin.updateSettings({
              rowHeight: normalizeNumber(value, DEFAULT_ROW_HEIGHT, 32, 180),
            })
          )
      );

    new Setting(containerEl)
      .setName("新建 Grid 文件")
      .setDesc("在仓库根目录创建一个新的 .grid 仪表盘文件。")
      .addButton((button) =>
        button
          .setButtonText("新建")
          .onClick(async () => {
            const file = await this.gridHomePlugin.createGridFile();
            await this.gridHomePlugin.openGridFile(file);
          })
      );
  }
}

function normalizeNumber(
  value: string,
  fallback: number,
  min: number,
  max: number
): number {
  const parsed = Number.parseInt(value, 10);

  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, parsed));
}
