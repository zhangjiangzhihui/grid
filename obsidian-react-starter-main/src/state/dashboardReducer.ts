import type { Layout, LayoutItem } from "react-grid-layout";

import type { DashboardLayoutItem } from "../ui/grid/types";

export interface DashboardState {
  items: DashboardLayoutItem[];
  dirty: boolean;
}

export type DashboardAction =
  | { type: "layoutChanged"; layout: Layout }
  | { type: "moduleAdded"; item: DashboardLayoutItem }
  | { type: "moduleRemoved"; id: string }
  | {
      type: "moduleSettingsChanged";
      id: string;
      settings: Record<string, unknown>;
    }
  | { type: "layoutReset"; items: DashboardLayoutItem[] }
  | { type: "markSaved" };

export function createDashboardState(
  items: DashboardLayoutItem[]
): DashboardState {
  return {
    items,
    dirty: false,
  };
}

export function dashboardReducer(
  state: DashboardState,
  action: DashboardAction
): DashboardState {
  switch (action.type) {
    case "layoutChanged":
      return {
        items: mergeLayout(state.items, action.layout),
        dirty: true,
      };
    case "moduleAdded":
      return {
        items: [...state.items, action.item],
        dirty: true,
      };
    case "moduleRemoved":
      return {
        items: state.items.filter((item) => item.i !== action.id),
        dirty: true,
      };
    case "moduleSettingsChanged":
      return {
        items: state.items.map((item) =>
          item.i === action.id
            ? { ...item, settings: { ...(item.settings ?? {}), ...action.settings } }
            : item
        ),
        dirty: true,
      };
    case "layoutReset":
      return {
        items: action.items,
        dirty: false,
      };
    case "markSaved":
      return {
        ...state,
        dirty: false,
      };
    default:
      return state;
  }
}

function mergeLayout(
  currentItems: DashboardLayoutItem[],
  nextLayout: Layout
): DashboardLayoutItem[] {
  return nextLayout
    .map((layoutItem) => mergeLayoutItem(currentItems, layoutItem))
    .filter((item): item is DashboardLayoutItem => Boolean(item));
}

function mergeLayoutItem(
  currentItems: DashboardLayoutItem[],
  layoutItem: LayoutItem
): DashboardLayoutItem | null {
  const current = currentItems.find((item) => item.i === layoutItem.i);

  if (!current) {
    return null;
  }

  return {
    ...current,
    ...layoutItem,
  };
}
