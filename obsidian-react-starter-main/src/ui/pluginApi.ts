import type { Plugin, TFile } from "obsidian";

import type { GridHomeSettings } from "../settings/settingsTypes";
import type { DashboardLayoutItem } from "./grid/types";

export interface GridHomePluginApi extends Plugin {
  getSettings(): GridHomeSettings;
  updateSettings(settings: Partial<GridHomeSettings>): Promise<void>;
  onSettingsChanged(listener: () => void): () => void;
  createGridFile(folderPath?: string): Promise<TFile>;
  openGridFile(file: TFile): Promise<void>;
}

export interface GridHomeDocumentApi {
  getTitle(): string;
  getItems(): DashboardLayoutItem[];
  updateItems(items: DashboardLayoutItem[]): Promise<void>;
  resetItems(): Promise<void>;
  onDocumentChanged(listener: () => void): () => void;
}
