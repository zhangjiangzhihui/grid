import * as React from "react";

import {
  createDashboardState,
  dashboardReducer,
  type DashboardAction,
  type DashboardState,
} from "./dashboardReducer";
import type { DashboardLayoutItem } from "../ui/grid/types";

interface DashboardContextValue {
  state: DashboardState;
  dispatch: React.Dispatch<DashboardAction>;
}

const DashboardContext = React.createContext<DashboardContextValue | null>(null);

interface DashboardProviderProps {
  children: React.ReactNode;
  initialItems: DashboardLayoutItem[];
}

export function DashboardProvider({
  children,
  initialItems,
}: DashboardProviderProps): JSX.Element {
  const [state, dispatch] = React.useReducer(
    dashboardReducer,
    initialItems,
    createDashboardState
  );

  return (
    <DashboardContext.Provider value={{ state, dispatch }}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard(): DashboardContextValue {
  const context = React.useContext(DashboardContext);

  if (!context) {
    throw new Error("useDashboard must be used inside DashboardProvider");
  }

  return context;
}
