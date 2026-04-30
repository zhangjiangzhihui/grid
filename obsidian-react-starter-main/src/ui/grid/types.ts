import type { App } from "obsidian";
import type { LayoutItem } from "react-grid-layout";

export interface DashboardLayoutItem extends LayoutItem {
  moduleType: string;
  title: string;
  settings?: Record<string, unknown>;
}

export interface DashboardModuleProps {
  app: App;
  item: DashboardLayoutItem;
  onSettingsChange: (settings: Record<string, unknown>) => void;
}

export interface DashboardModuleDefinition {
  type: string;
  title: string;
  description: string;
  defaultLayout: Pick<LayoutItem, "w" | "h" | "minW" | "minH">;
  createDefaultSettings?: () => Record<string, unknown>;
  component: (props: DashboardModuleProps) => JSX.Element;
}
