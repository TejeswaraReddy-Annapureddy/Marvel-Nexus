import { Component, type ReactNode } from 'react';

export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto max-w-xl space-y-4 p-8" role="alert">
        <h1 className="font-display text-3xl font-bold">Something went wrong</h1>
        <p>Reload Marvel Nexus to try again. Your saved watch progress has not been intentionally cleared.</p>
        <button className="rounded bg-crimson px-4 py-2 text-white" onClick={() => window.location.reload()}>Reload Marvel Nexus</button>
      </main>
    );
  }
}
