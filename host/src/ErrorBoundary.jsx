import React from 'react';

// A downed remote (remoteEntry.js 500s, network failure) must degrade the one
// region instead of crashing the host — this is the runtime blast-radius guard.
// The fallback may be a function `(error) => node`, so callers can show the right
// message for the specific error (load failure vs. render error).
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[host] remote failed:', error, info);
  }

  render() {
    if (this.state.error) {
      const { fallback } = this.props;
      if (typeof fallback === 'function') {
        return fallback(this.state.error);
      }
      return fallback || <div>Remote failed to load.</div>;
    }
    return this.props.children;
  }
}
