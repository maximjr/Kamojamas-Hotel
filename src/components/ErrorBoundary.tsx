/// <reference types="vite/client" />
import React, { Component, ErrorInfo, ReactNode } from "react";
import { motion } from "motion/react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });
    console.error("Uncaught error:", error, errorInfo);
    console.error('[ErrorBoundary] Caught:', error.message, errorInfo.componentStack);
  }

  public render() {
    if (this.state.hasError) {
      const isDev = import.meta.env.DEV;
      
      return (
        <div className="min-h-[100dvh] flex items-center justify-center bg-oxblood text-white p-6 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl w-full bg-white/5 border border-white/10 p-8 rounded-xl backdrop-blur-sm"
          >
            <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="text-red-400 w-8 h-8" />
            </div>
            
            <h2 className="text-2xl font-serif text-center mb-2">Application failed to initialize</h2>
            <p className="text-white/60 text-sm text-center mb-8">
              We encountered an unexpected error. This may be a temporary issue or a configuration problem.
            </p>
            
            <div className="bg-black/30 rounded-lg p-4 mb-8">
              <h3 className="text-red-300 font-bold mb-2 text-sm">Error Summary</h3>
              <p className="font-mono text-xs text-red-200 break-words">
                {this.state.error?.message || "Unknown error"}
              </p>
            </div>
            
            {isDev && this.state.errorInfo && (
              <div className="bg-black/40 rounded-lg p-4 mb-8 overflow-x-auto">
                <h3 className="text-gold font-bold mb-2 text-sm">Diagnostic Information (Development Only)</h3>
                <pre className="font-mono text-[10px] text-white/70 whitespace-pre-wrap">
                  {this.state.error?.stack}
                  {"\n\nComponent Stack:\n"}
                  {this.state.errorInfo.componentStack}
                </pre>
              </div>
            )}
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center mt-6 pt-6 border-t border-white/10">
              <button
                onClick={() => window.location.reload()}
                className="flex items-center justify-center gap-2 bg-gold text-oxblood px-6 py-3 rounded text-xs uppercase tracking-widest font-bold hover:bg-white transition-colors"
              >
                <RefreshCw size={14} />
                Retry
              </button>
              <button
                onClick={() => window.location.href = "/"}
                className="flex items-center justify-center gap-2 border border-white/20 text-white px-6 py-3 rounded text-xs uppercase tracking-widest font-medium hover:bg-white/10 transition-colors"
              >
                <Home size={14} />
                Return Home
              </button>
            </div>
          </motion.div>
        </div>
      );
    }

    return this.props.children as React.ReactNode;
  }
}

export default ErrorBoundary;
