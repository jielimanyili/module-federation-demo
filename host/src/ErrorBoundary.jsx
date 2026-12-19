import React from 'react';

// A downed remote (remoteEntry.js 500s, network failure) must degrade the one
// region instead of crashing the host — this is the runtime blast-radius guard.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('[host] remote failed:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || <div>Remote failed to load.</div>;
    }
    return this.props.children;
  }
}
