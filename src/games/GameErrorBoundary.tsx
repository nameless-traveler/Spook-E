import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  gameTitle: string;
  onExit: () => void;
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** Keeps a crashing game from taking the rest of the app down with it. */
export class GameErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[Spook-E] ${this.props.gameTitle} crashed`, error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <section className="panel narrow stack center" role="alert">
        <h2 className="title-sm">Something broke in the dark</h2>
        <p>
          <strong>{this.props.gameTitle}</strong> was dragged under. The rest of the house is still
          standing.
        </p>
        <p className="muted small">{this.state.error.message}</p>
        <div className="row">
          <button type="button" className="btn" onClick={() => this.setState({ error: null })}>
            Try again
          </button>
          <button type="button" className="btn blood" onClick={this.props.onExit}>
            Back to the menu
          </button>
        </div>
      </section>
    );
  }
}
