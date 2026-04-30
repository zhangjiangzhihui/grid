import { TextFileView, WorkspaceLeaf } from "obsidian";
import * as React from "react";
import { createRoot, type Root } from "react-dom/client";

import { VIEW_TYPE_GRID_HOME } from "../constants";
import {
  getDefaultGridFileData,
  parseGridFileData,
  serializeGridFileData,
  type GridFileData,
} from "../state/gridFileData";
import { cloneLayout } from "../state/pluginData";
import { GridHomeApp } from "../ui/GridHomeApp";
import type { DashboardLayoutItem } from "../ui/grid/types";
import type {
  GridHomeDocumentApi,
  GridHomePluginApi,
} from "../ui/pluginApi";

export class GridHomeView extends TextFileView implements GridHomeDocumentApi {
  private root: Root | null = null;
  private gridData: GridFileData = getDefaultGridFileData();
  private readonly documentListeners = new Set<() => void>();

  constructor(leaf: WorkspaceLeaf, private readonly plugin: GridHomePluginApi) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE_GRID_HOME;
  }

  getDisplayText(): string {
    return this.file?.basename ?? "Grid Home";
  }

  getIcon(): string {
    return "layout-dashboard";
  }

  async onOpen(): Promise<void> {
    this.contentEl.empty();
    this.contentEl.addClass("grid-home-view");
    this.root = createRoot(this.contentEl);
    this.renderApp();
  }

  async onClose(): Promise<void> {
    this.root?.unmount();
    this.root = null;
  }

  getViewData(): string {
    return serializeGridFileData(this.gridData);
  }

  setViewData(data: string, _clear: boolean): void {
    this.gridData = parseGridFileData(data);
    this.renderApp();
    this.emitDocumentChanged();
  }

  clear(): void {
    this.gridData = getDefaultGridFileData();
    this.renderApp();
    this.emitDocumentChanged();
  }

  getTitle(): string {
    return this.file?.basename ?? "Grid Home";
  }

  getItems(): DashboardLayoutItem[] {
    return cloneLayout(this.gridData.items);
  }

  async updateItems(items: DashboardLayoutItem[]): Promise<void> {
    this.gridData = {
      ...this.gridData,
      items: cloneLayout(items),
    };
    this.requestSave();
    this.emitDocumentChanged();
  }

  async resetItems(): Promise<void> {
    this.gridData = getDefaultGridFileData();
    this.requestSave();
    this.emitDocumentChanged();
  }

  onDocumentChanged(listener: () => void): () => void {
    this.documentListeners.add(listener);
    return () => this.documentListeners.delete(listener);
  }

  private renderApp(): void {
    if (!this.root) {
      return;
    }

    this.root.render(<GridHomeApp plugin={this.plugin} document={this} />);
  }

  private emitDocumentChanged(): void {
    this.documentListeners.forEach((listener) => listener());
  }
}
