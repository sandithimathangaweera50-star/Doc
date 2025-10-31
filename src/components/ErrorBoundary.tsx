/**
 * React Error Boundary components for error handling
 */

import React from 'react';
import { ErrorHandler, ErrorSeverity } from '../lib/errors';

// Error boundary state interface
interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorId?: string;
}

// Error boundary props interface
interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ComponentType<{ error: Error; resetError: () => void; errorId?: string }>;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

// Main Error Boundary component
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    const errorHandler = ErrorHandler.getInstance();
    const report = errorHandler.handleError(error, errorInfo, ErrorSeverity.HIGH);
    
    this.setState({ errorId: report.id });
    
    // Call custom error handler if provided
    this.props.onError?.(error, errorInfo);
  }

  resetError = () => {
    this.setState({ hasError: false, error: undefined, errorId: undefined });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) {
        const FallbackComponent = this.props.fallback;
        return (
          <FallbackComponent 
            error={this.state.error} 
            resetError={this.resetError}
            errorId={this.state.errorId}
          />
        );
      }

      return <DefaultErrorFallback error={this.state.error} resetError={this.resetError} />;
    }

    return this.props.children;
  }
}

// Default error fallback component
interface ErrorFallbackProps {
  error: Error;
  resetError: () => void;
  errorId?: string;
}

export const DefaultErrorFallback: React.FC<ErrorFallbackProps> = ({ error, resetError, errorId }) => {
  const errorHandler = ErrorHandler.getInstance();
  const userFriendlyMessage = errorHandler.getUserFriendlyMessage(error);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-6">
        <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full">
          <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <div className="mt-4 text-center">
          <h3 className="text-lg font-medium text-gray-900">Something went wrong</h3>
          <p className="mt-2 text-sm text-gray-500">
            {userFriendlyMessage}
          </p>
          {errorId && (
            <p className="mt-1 text-xs text-gray-400">
              Error ID: {errorId}
            </p>
          )}
          <div className="mt-6 space-y-3">
            <button
              onClick={resetError}
              className="w-full inline-flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Try again
            </button>
            <button
              onClick={() => window.location.reload()}
              className="w-full inline-flex justify-center items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Refresh page
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Compact error fallback for smaller components
export const CompactErrorFallback: React.FC<ErrorFallbackProps> = ({ error, resetError }) => {
  const errorHandler = ErrorHandler.getInstance();
  const userFriendlyMessage = errorHandler.getUserFriendlyMessage(error);

  return (
    <div className="flex items-center justify-center p-4 bg-red-50 border border-red-200 rounded-md">
      <div className="text-center">
        <div className="flex items-center justify-center w-8 h-8 mx-auto mb-2 bg-red-100 rounded-full">
          <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        <p className="text-sm text-red-800 mb-3">{userFriendlyMessage}</p>
        <button
          onClick={resetError}
          className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
        >
          Retry
        </button>
      </div>
    </div>
  );
};

// HOC for wrapping components with error boundary
export const withErrorBoundary = <T extends object>(
  WrappedComponent: React.ComponentType<T>,
  fallbackComponent?: React.ComponentType<ErrorFallbackProps>
) => {
  const ComponentWithErrorBoundary = (props: T) => (
    <ErrorBoundary fallback={fallbackComponent}>
      <WrappedComponent {...props} />
    </ErrorBoundary>
  );

  ComponentWithErrorBoundary.displayName = `withErrorBoundary(${WrappedComponent.displayName || WrappedComponent.name})`;
  
  return ComponentWithErrorBoundary;
};

// Hook for error handling in functional components
export const useErrorHandler = () => {
  const errorHandler = ErrorHandler.getInstance();

  const handleError = React.useCallback((error: Error, context?: any, severity?: ErrorSeverity) => {
    return errorHandler.handleError(error, context, severity);
  }, [errorHandler]);

  const getUserFriendlyMessage = React.useCallback((error: Error) => {
    return errorHandler.getUserFriendlyMessage(error);
  }, [errorHandler]);

  const getErrorMessage = React.useCallback((error: Error) => {
    return errorHandler.getErrorMessage(error);
  }, [errorHandler]);

  return {
    handleError,
    getUserFriendlyMessage,
    getErrorMessage
  };
};

// Hook for async error handling
export const useAsyncError = () => {
  const [, setError] = React.useState();
  
  return React.useCallback((error: Error) => {
    setError(() => {
      throw error;
    });
  }, [setError]);
};

// Error boundary for forms
export const FormErrorBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <ErrorBoundary fallback={CompactErrorFallback}>
      {children}
    </ErrorBoundary>
  );
};

// Error boundary for routes
export const RouteErrorBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <ErrorBoundary fallback={DefaultErrorFallback}>
      {children}
    </ErrorBoundary>
  );
};