import React, { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '40px 20px', textAlign: 'center', fontFamily: 'var(--font-sans)', color: 'var(--color-navy)' }}>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 24, marginBottom: 12 }}>Something went wrong.</h1>
          <p style={{ color: 'var(--color-subtle)', marginBottom: 24 }}>We're sorry, but an unexpected error occurred.</p>
          <button 
            onClick={() => window.location.reload()}
            style={{
              background: 'var(--color-accent)', color: '#fff', border: 'none',
              padding: '10px 20px', borderRadius: 8, cursor: 'pointer', fontWeight: 600
            }}
          >
            Refresh Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
