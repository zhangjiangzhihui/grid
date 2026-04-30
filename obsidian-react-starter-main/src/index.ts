import {
  Notice,
  Plugin,
  TAbstractFile,
  TFile,
  TFolder,
  WorkspaceLeaf,
  normalizePath,
} from "obsidian";

import {
  GRID_FILE_EXTENSION,
  HOME_DASHBOARD_ID,
  VIEW_TYPE_GRID_HOME,
} from "./constants";
import { GridHomeSettingTab } from "./settings/GridHomeSettingTab";
import {
  getDefaultGridFileData,
  serializeGridFileData,
} from "./state/gridFileData";
import {
  cloneLayout,
  loadPluginData,
  savePluginData,
  type PluginData,
} from "./state/pluginData";
import type { GridHomePluginApi } from "./ui/pluginApi";
import { GridHomeView } from "./view/GridHomeView";
import type { GridHomeSettings } from "./settings/settingsTypes";

export default class GridHomePlugin
  extends Plugin
  implements GridHomePluginApi
{
  private data: PluginData;
  private readonly settingsListeners = new Set<() => void>();

  async onload(): Promise<void> {
    this.data = await loadPluginData(this);

    this.registerView(
      VIEW_TYPE_GRID_HOME,
      (leaf: WorkspaceLeaf) => new GridHomeView(leaf, this)
    );
    this.registerExtensions([GRID_FILE_EXTENSION], VIEW_TYPE_GRID_HOME);

    this.addRibbonIcon("layout-dashboard", "Open Grid Home", () => {
      void this.openDefaultGridFile();
    });

    this.addCommand({
      id: "open-grid-home",
      name: "Open Grid Home",
      callback: () => void this.openDefaultGridFile(),
    });

    this.addCommand({
      id: "create-grid-file",
      name: "Create Grid file",
      callback: () => void this.createAndOpenGridFile(),
    });

    this.addSettingTab(new GridHomeSettingTab(this));

    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, file) => {
        menu.addItem((item) =>
          item
            .setTitle("新建 Grid")
            .setIcon("layout-dashboard")
            .onClick(() => void this.createAndOpenGridFile(file))
        );
      })
    );

    this.app.workspace.onLayoutReady(() => {
      if (this.data.settings.openOnStartup) {
        void this.openDefaultGridFile();
      }
    });
  }

  onunload(): void {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_GRID_HOME);
  }

  getSettings(): GridHomeSettings {
    return { ...this.data.settings };
  }

  async updateSettings(settings: Partial<GridHomeSettings>): Promise<void> {
    this.data = {
      ...this.data,
      settings: {
        ...this.data.settings,
        ...settings,
      },
    };

    await this.persistAndNotify();
  }

  onSettingsChanged(listener: () => void): () => void {
    this.settingsListeners.add(listener);
    return () => this.settingsListeners.delete(listener);
  }

  async createGridFile(folderPath = ""): Promise<TFile> {
    const path = this.getAvailableGridPath(folderPath);
    return this.app.vault.create(
      path,
      serializeGridFileData(getDefaultGridFileData())
    );
  }

  async openGridFile(file: TFile): Promise<void> {
    const leaf = this.app.workspace.getLeaf("tab");
    await leaf.openFile(file, { active: true });
    this.app.workspace.revealLeaf(leaf);
  }

  private async createAndOpenGridFile(file?: TAbstractFile): Promise<void> {
    const gridFile = await this.createGridFile(this.getTargetFolderPath(file));
    await this.openGridFile(gridFile);
    new Notice(`Created ${gridFile.path}`);
  }

  private async openDefaultGridFile(): Promise<void> {
    const path = "Grid Home.grid";
    const existing = this.app.vault.getAbstractFileByPath(path);

    if (existing instanceof TFile) {
      await this.openGridFile(existing);
      return;
    }

    const file = await this.app.vault.create(
      path,
      serializeGridFileData({
        schemaVersion: this.data.schemaVersion,
        items: cloneLayout(this.data.layouts[HOME_DASHBOARD_ID]),
      })
    );
    await this.openGridFile(file);
  }

  private getTargetFolderPath(file?: TAbstractFile): string {
    if (file instanceof TFolder) {
      return file.isRoot() ? "" : file.path;
    }

    return file?.parent && !file.parent.isRoot() ? file.parent.path : "";
  }

  private getAvailableGridPath(folderPath: string): string {
    const normalizedFolder = normalizePath(folderPath);

    for (let index = 0; index < 1000; index += 1) {
      const name = index === 0 ? "未命名.grid" : `未命名 ${index + 1}.grid`;
      const path = normalizedFolder ? `${normalizedFolder}/${name}` : name;

      if (!this.app.vault.getAbstractFileByPath(path)) {
        return path;
      }
    }

    return normalizedFolder
      ? `${normalizedFolder}/未命名 ${Date.now()}.grid`
      : `未命名 ${Date.now()}.grid`;
  }

  private async persistAndNotify(): Promise<void> {
    await savePluginData(this, this.data);
    this.settingsListeners.forEach((listener) => listener());
  }
}
