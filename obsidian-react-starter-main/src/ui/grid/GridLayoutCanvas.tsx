import * as React from "react";
import { GridLayout, type Layout } from "react-grid-layout";

import { ModuleErrorBoundary } from "../error/ModuleErrorBoundary";
import type { GridHomeSettings } from "../../settings/settingsTypes";
import { useDashboard } from "../../state/dashboardContext";
import { GridLayoutItem } from "./GridLayoutItem";
import { getModuleDefinition } from "./moduleRegistry";
import type { DashboardLayoutItem } from "./types";
import type { GridHomePluginApi } from "../pluginApi";

interface GridLayoutCanvasProps {
  plugin: GridHomePluginApi;
  settings: GridHomeSettings;
}

export function GridLayoutCanvas({
  plugin,
  settings,
}: GridLayoutCanvasProps): JSX.Element {
  const { state, dispatch } = useDashboard();
  const [container, setContainer] = React.useState<HTMLDivElement | null>(null);
  const width = useElementWidth(container);

  const handleLayoutChange = React.useCallback(
    (layout: Layout) => {
      dispatch({ type: "layoutChanged", layout });
    },
    [dispatch]
  );

  if (!state.items.length) {
    return (
      <div className="grid-home-empty">
        <strong>还没有模块</strong>
        <span>从上方模块库添加一个模块开始搭建仪表盘。</span>
      </div>
    );
  }

  return (
    <div className="grid-home-canvas-wrap" ref={setContainer}>
      {width > 0 ? (
        <GridLayout
          width={width}
          layout={state.items}
          gridConfig={{
            cols: settings.cols,
            rowHeight: settings.rowHeight,
            margin: [12, 12],
            containerPadding: [0, 0],
          }}
          dragConfig={{
            enabled: true,
            handle: ".grid-home-module__handle",
            cancel: ".grid-home-module__action, textarea, button",
            bounded: true,
          }}
          resizeConfig={{
            enabled: true,
            handles: ["se"],
          }}
          className="grid-home-canvas"
          onLayoutChange={handleLayoutChange}
        >
          {state.items.map((item) => (
            <div key={item.i}>
              <DashboardModule
                item={item}
                plugin={plugin}
                onRemove={(id) => dispatch({ type: "moduleRemoved", id })}
                onSettingsChange={(id, nextSettings) =>
                  dispatch({
                    type: "moduleSettingsChanged",
                    id,
                    settings: nextSettings,
                  })
                }
              />
            </div>
          ))}
        </GridLayout>
      ) : null}
    </div>
  );
}

interface DashboardModuleProps {
  item: DashboardLayoutItem;
  plugin: GridHomePluginApi;
  onRemove: (id: string) => void;
  onSettingsChange: (id: string, settings: Record<string, unknown>) => void;
}

function DashboardModule({
  item,
  plugin,
  onRemove,
  onSettingsChange,
}: DashboardModuleProps): JSX.Element {
  const definition = getModuleDefinition(item.moduleType);
  const ModuleComponent = definition?.component;

  return (
    <GridLayoutItem item={item} onRemove={onRemove}>
      {ModuleComponent ? (
        <ModuleErrorBoundary moduleId={item.i} moduleType={item.moduleType}>
          <ModuleComponent
            app={plugin.app}
            item={item}
            onSettingsChange={(settings) => onSettingsChange(item.i, settings)}
          />
        </ModuleErrorBoundary>
      ) : (
        <div className="grid-home-module-error">
          <strong>未知模块</strong>
          <span>{item.moduleType}</span>
        </div>
      )}
    </GridLayoutItem>
  );
}

function useElementWidth(element: HTMLElement | null): number {
  const [width, setWidth] = React.useState(0);

  React.useEffect(() => {
    if (!element) {
      return;
    }

    const updateWidth = () => setWidth(element.clientWidth);
    updateWidth();

    const observer = new ResizeObserver(updateWidth);
    observer.observe(element);

    return () => observer.disconnect();
  }, [element]);

  return width;
}
