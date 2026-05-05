import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-ink flex flex-col items-center justify-center text-center px-4">
          <p className="font-serif text-8xl font-light text-gold/10 mb-4 select-none">!</p>
          <h1 className="font-serif text-3xl font-light text-cream mb-3">Something went wrong</h1>
          <p className="text-warm/40 mb-8">An unexpected error occurred. Please refresh the page.</p>
          <button
            onClick={() => { this.setState({ hasError: false }); window.location.href = '/'; }}
            className="btn-gold px-8 py-3"
          >
            Return Home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
