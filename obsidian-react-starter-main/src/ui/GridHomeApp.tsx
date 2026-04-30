import * as React from "react";

import { SAVE_DEBOUNCE_MS } from "../constants";
import { DashboardProvider, useDashboard } from "../state/dashboardContext";
import { cloneLayout } from "../state/pluginData";
import type { GridHomeSettings } from "../settings/settingsTypes";
import { GridLayoutCanvas } from "./grid/GridLayoutCanvas";
import { moduleRegistry } from "./grid/moduleRegistry";
import type { DashboardLayoutItem } from "./grid/types";
import type { GridHomeDocumentApi, GridHomePluginApi } from "./pluginApi";

interface GridHomeAppProps {
  plugin: GridHomePluginApi;
  document: GridHomeDocumentApi;
}

export function GridHomeApp({
  plugin,
  document,
}: GridHomeAppProps): JSX.Element {
  const [items, setItems] = React.useState<DashboardLayoutItem[]>(() =>
    document.getItems()
  );
  const [settings, setSettings] = React.useState<GridHomeSettings>(() =>
    plugin.getSettings()
  );

  React.useEffect(() => {
    return document.onDocumentChanged(() => setItems(document.getItems()));
  }, [document]);

  React.useEffect(() => {
    return plugin.onSettingsChanged(() => setSettings(plugin.getSettings()));
  }, [plugin]);

  return (
    <DashboardProvider initialItems={cloneLayout(items)}>
      <GridHomeDashboard
        plugin={plugin}
        document={document}
        title={document.getTitle()}
        settings={settings}
        items={items}
      />
    </DashboardProvider>
  );
}

interface GridHomeDashboardProps {
  plugin: GridHomePluginApi;
  document: GridHomeDocumentApi;
  title: string;
  settings: GridHomeSettings;
  items: DashboardLayoutItem[];
}

function GridHomeDashboard({
  plugin,
  document,
  title,
  settings,
  items,
}: GridHomeDashboardProps): JSX.Element {
  const { state, dispatch } = useDashboard();

  React.useEffect(() => {
    dispatch({
      type: "layoutReset",
      items: cloneLayout(items),
    });
  }, [dispatch, items]);

  React.useEffect(() => {
    if (!state.dirty) {
      return;
    }

    const timeout = window.setTimeout(() => {
      void document.updateItems(state.items).then(() => {
        dispatch({ type: "markSaved" });
      });
    }, SAVE_DEBOUNCE_MS);

    return () => window.clearTimeout(timeout);
  }, [dispatch, document, state.dirty, state.items]);

  return (
    <main className="grid-home-root">
      <GridToolbar
        title={title}
        onAddModule={(moduleType) =>
          dispatch({
            type: "moduleAdded",
            item: createModuleInstance(moduleType, state.items),
          })
        }
        onReset={() => void document.resetItems()}
      />
      <GridLayoutCanvas plugin={plugin} settings={settings} />
    </main>
  );
}

interface GridToolbarProps {
  title: string;
  onAddModule: (moduleType: string) => void;
  onReset: () => void;
}

function GridToolbar({
  title,
  onAddModule,
  onReset,
}: GridToolbarProps): JSX.Element {
  return (
    <div className="grid-home-toolbar">
      <div className="grid-home-toolbar__title">
        <h2>{title}</h2>
        <span>自由搭建你的 Obsidian 仪表盘</span>
      </div>
      <div className="grid-home-toolbar__actions">
        {moduleRegistry.map((definition) => (
          <button
            type="button"
            key={definition.type}
            className="grid-home-toolbar-button"
            title={definition.description}
            onClick={() => onAddModule(definition.type)}
          >
            + {definition.title}
          </button>
        ))}
        <button
          type="button"
          className="grid-home-toolbar-button grid-home-toolbar-button--muted"
          onClick={onReset}
        >
          重置
        </button>
      </div>
    </div>
  );
}

function createModuleInstance(
  moduleType: string,
  currentItems: DashboardLayoutItem[]
): DashboardLayoutItem {
  const definition = moduleRegistry.find((module) => module.type === moduleType);

  if (!definition) {
    throw new Error(`Unknown dashboard module: ${moduleType}`);
  }

  const y = currentItems.reduce(
    (maxY, item) => Math.max(maxY, item.y + item.h),
    0
  );
  const id = `${moduleType}-${Date.now().toString(36)}`;

  return {
    i: id,
    x: 0,
    y,
    ...definition.defaultLayout,
    moduleType: definition.type,
    title: definition.title,
    settings: definition.createDefaultSettings?.(),
  };
}
