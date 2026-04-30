import * as React from "react";

interface ModuleErrorBoundaryProps {
  children: React.ReactNode;
  moduleId: string;
  moduleType: string;
}

interface ModuleErrorBoundaryState {
  hasError: boolean;
}

export class ModuleErrorBoundary extends React.Component<
  ModuleErrorBoundaryProps,
  ModuleErrorBoundaryState
> {
  state: ModuleErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): ModuleErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error(
      `Grid Home module failed: ${this.props.moduleType}/${this.props.moduleId}`,
      error
    );
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="grid-home-module-error">
          <strong>模块渲染失败</strong>
          <span>{this.props.moduleType}</span>
        </div>
      );
    }

    return this.props.children;
  }
}
