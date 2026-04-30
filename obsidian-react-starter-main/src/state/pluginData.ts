import type { Plugin } from "obsidian";

import {
  DEFAULT_GRID_COLS,
  DEFAULT_ROW_HEIGHT,
  HOME_DASHBOARD_ID,
  PLUGIN_SCHEMA_VERSION,
} from "../constants";
import type { GridHomeSettings } from "../settings/settingsTypes";
import type { DashboardLayoutItem } from "../ui/grid/types";

export interface PluginData {
  schemaVersion: number;
  settings: GridHomeSettings;
  layouts: Record<string, DashboardLayoutItem[]>;
}

export const DEFAULT_HOME_LAYOUT: DashboardLayoutItem[] = [
  {
    i: "quick-links",
    x: 0,
    y: 0,
    w: 3,
    h: 3,
    minW: 2,
    minH: 2,
    moduleType: "quick-links",
    title: "快捷入口",
  },
  {
    i: "recent-files",
    x: 3,
    y: 0,
    w: 4,
    h: 4,
    minW: 3,
    minH: 2,
    moduleType: "recent-files",
    title: "最近文件",
    settings: { limit: 8 },
  },
  {
    i: "today",
    x: 7,
    y: 0,
    w: 3,
    h: 3,
    minW: 2,
    minH: 2,
    moduleType: "today",
    title: "今日",
  },
  {
    i: "scratchpad",
    x: 10,
    y: 0,
    w: 2,
    h: 4,
    minW: 2,
    minH: 2,
    moduleType: "scratchpad",
    title: "便签",
    settings: { text: "" },
  },
];

const DEFAULT_PLUGIN_DATA: PluginData = {
  schemaVersion: PLUGIN_SCHEMA_VERSION,
  settings: {
    openOnStartup: false,
    cols: DEFAULT_GRID_COLS,
    rowHeight: DEFAULT_ROW_HEIGHT,
  },
  layouts: {
    [HOME_DASHBOARD_ID]: cloneLayout(DEFAULT_HOME_LAYOUT),
  },
};

export function cloneLayout(items: DashboardLayoutItem[]): DashboardLayoutItem[] {
  return items.map((item) => ({
    ...item,
    settings: item.settings ? { ...item.settings } : undefined,
  }));
}

export function getDefaultPluginData(): PluginData {
  return {
    schemaVersion: DEFAULT_PLUGIN_DATA.schemaVersion,
    settings: { ...DEFAULT_PLUGIN_DATA.settings },
    layouts: {
      [HOME_DASHBOARD_ID]: cloneLayout(DEFAULT_HOME_LAYOUT),
    },
  };
}

export async function loadPluginData(plugin: Plugin): Promise<PluginData> {
  const stored = (await plugin.loadData()) as Partial<PluginData> | null;
  return normalizePluginData(stored);
}

export async function savePluginData(
  plugin: Plugin,
  data: PluginData
): Promise<void> {
  await plugin.saveData(data);
}

function normalizePluginData(stored: Partial<PluginData> | null): PluginData {
  const defaults = getDefaultPluginData();

  if (!stored) {
    return defaults;
  }

  return {
    schemaVersion: PLUGIN_SCHEMA_VERSION,
    settings: {
      ...defaults.settings,
      ...(stored.settings ?? {}),
    },
    layouts: {
      ...defaults.layouts,
      ...(stored.layouts ?? {}),
    },
  };
}
