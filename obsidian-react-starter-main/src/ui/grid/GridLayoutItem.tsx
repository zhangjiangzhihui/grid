import * as React from "react";

import type { DashboardLayoutItem } from "./types";

interface GridLayoutItemProps {
  item: DashboardLayoutItem;
  children: React.ReactNode;
  onRemove: (id: string) => void;
}

export function GridLayoutItem({
  item,
  children,
  onRemove,
}: GridLayoutItemProps): JSX.Element {
  return (
    <section className="grid-home-module">
      <header className="grid-home-module__header">
        <span className="grid-home-module__handle" aria-label="拖拽模块">
          {item.title}
        </span>
        <button
          type="button"
          className="grid-home-module__action"
          aria-label={`删除 ${item.title}`}
          onClick={() => onRemove(item.i)}
        >
          ×
        </button>
      </header>
      <div className="grid-home-module__body">{children}</div>
    </section>
  );
}
