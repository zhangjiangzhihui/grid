import { PLUGIN_SCHEMA_VERSION } from "../constants";
import type { DashboardLayoutItem } from "../ui/grid/types";
import { cloneLayout, DEFAULT_HOME_LAYOUT } from "./pluginData";

export interface GridFileData {
  schemaVersion: number;
  items: DashboardLayoutItem[];
}

export function getDefaultGridFileData(): GridFileData {
  return {
    schemaVersion: PLUGIN_SCHEMA_VERSION,
    items: cloneLayout(DEFAULT_HOME_LAYOUT),
  };
}

export function parseGridFileData(data: string): GridFileData {
  if (!data.trim()) {
    return getDefaultGridFileData();
  }

  try {
    const parsed = JSON.parse(data) as Partial<GridFileData>;
    return normalizeGridFileData(parsed);
  } catch (error) {
    console.error("Failed to parse .grid file data", error);
    return getDefaultGridFileData();
  }
}

export function serializeGridFileData(data: GridFileData): string {
  return `${JSON.stringify(normalizeGridFileData(data), null, 2)}\n`;
}

function normalizeGridFileData(data: Partial<GridFileData>): GridFileData {
  const defaults = getDefaultGridFileData();

  return {
    schemaVersion: PLUGIN_SCHEMA_VERSION,
    items: Array.isArray(data.items) ? cloneLayout(data.items) : defaults.items,
  };
}
