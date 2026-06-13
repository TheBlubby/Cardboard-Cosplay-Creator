import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

console.log("Index.tsx is executing...");

interface ErrorBoundaryProps {
  children?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

// Robust Error Boundary with High Contrast Styles
class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("CRITICAL APP CRASH:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ 
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          zIndex: 99999,
          backgroundColor: '#ffffff', 
          color: '#000000', 
          padding: '2rem',
          fontFamily: 'monospace',
          overflow: 'auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          justifyContent: 'center'
        }}>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#dc2626', marginBottom: '16px' }}>Application Crashed</h1>
          <p style={{ marginBottom: '8px' }}>The application encountered a critical error and cannot display.</p>
          <div style={{ 
            backgroundColor: '#f3f4f6', 
            padding: '16px', 
            borderRadius: '8px', 
            width: '100%', 
            border: '1px solid #e5e7eb',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-all'
          }}>
            <strong>Error:</strong> {this.state.error?.message || 'Unknown Error'}
            <br/><br/>
            <small style={{ color: '#6b7280' }}>
               {this.state.error?.stack}
            </small>
          </div>
          <button 
            onClick={() => window.location.reload()}
            style={{
              marginTop: '24px',
              padding: '12px 24px',
              backgroundColor: '#2563eb',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            Reload Application
          </button>
        </div>
      );
    }

    // Fix: Cast 'this' to any to avoid TS error "Property 'props' does not exist on type 'ErrorBoundary'"
    return (this as any).props.children; 
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  document.body.innerHTML = '<div style="color:red; padding:20px;">CRITICAL: Root element not found!</div>';
  throw new Error("Could not find root element to mount to");
}

try {
  console.log("Attempting to create root...");
  const root = ReactDOM.createRoot(rootElement);
  console.log("Root created, rendering app...");
  root.render(
    <React.StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </React.StrictMode>
  );
  console.log("App mounted command sent.");
} catch (e: any) {
  console.error("Mounting Error:", e);
  // Fallback if ReactDOM crashes
  rootElement.innerHTML = `<div style="color:red; padding:20px;">Failed to mount React application.<br/>${e?.message}</div>`;
}