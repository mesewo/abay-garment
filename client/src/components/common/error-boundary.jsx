import { Component } from "react";

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("UI crashed:", error, info?.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="mx-auto max-w-xl p-8 text-center">
        <h1 className="text-2xl font-bold text-destructive">Something went wrong</h1>
        <p className="mt-3 text-muted-foreground">
          This page hit an error. You can go back or reload and try again.
        </p>
        {import.meta.env.DEV && (
          <pre className="mt-4 overflow-auto rounded-md bg-muted p-3 text-left text-xs">
            {String(error?.stack || error)}
          </pre>
        )}
        <div className="mt-6 flex justify-center gap-3">
          <button
            className="rounded-md bg-primary px-4 py-2 text-primary-foreground"
            onClick={() => window.location.reload()}
          >
            Reload
          </button>
          <button
            className="rounded-md border px-4 py-2"
            onClick={() => {
              this.setState({ error: null });
              window.history.back();
            }}
          >
            Go back
          </button>
        </div>
      </div>
    );
  }
}
