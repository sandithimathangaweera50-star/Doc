/**
 * Error tracking and analytics utility
 */

import { ErrorHandler, ErrorReport, ErrorSeverity } from './errors';

export interface ErrorAnalytics {
  totalErrors: number;
  errorsByType: Record<string, number>;
  errorsBySeverity: Record<string, number>;
  recentErrors: ErrorReport[];
  commonErrors: Array<{ message: string; count: number; lastOccurred: Date }>;
}

export class ErrorTracker {
  private static instance: ErrorTracker;
  private errorCounts: Map<string, number> = new Map();
  private errorMessages: Map<string, { count: number; lastOccurred: Date }> = new Map();

  public static getInstance(): ErrorTracker {
    if (!ErrorTracker.instance) {
      ErrorTracker.instance = new ErrorTracker();
    }
    return ErrorTracker.instance;
  }

  public trackError(error: Error, severity: ErrorSeverity = ErrorSeverity.MEDIUM): void {
    const errorType = error.constructor.name;
    const errorMessage = error.message;

    // Track by type
    this.errorCounts.set(errorType, (this.errorCounts.get(errorType) || 0) + 1);

    // Track by message
    this.errorMessages.set(errorMessage, {
      count: (this.errorMessages.get(errorMessage)?.count || 0) + 1,
      lastOccurred: new Date()
    });

    // Log to error handler
    const errorHandler = ErrorHandler.getInstance();
    errorHandler.handleError(error, { tracked: true }, severity);
  }

  public getAnalytics(): ErrorAnalytics {
    const errorHandler = ErrorHandler.getInstance();
    const recentErrors = errorHandler.getRecentErrors(10);

    // Count by type
    const errorsByType: Record<string, number> = {};
    this.errorCounts.forEach((count, type) => {
      errorsByType[type] = count;
    });

    // Count by severity from recent errors
    const errorsBySeverity: Record<string, number> = {};
    recentErrors.forEach(report => {
      const severity = report.severity;
      errorsBySeverity[severity] = (errorsBySeverity[severity] || 0) + 1;
    });

    // Get common errors
    const commonErrors = Array.from(this.errorMessages.entries())
      .map(([message, data]) => ({
        message,
        count: data.count,
        lastOccurred: data.lastOccurred
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalErrors: recentErrors.length,
      errorsByType,
      errorsBySeverity,
      recentErrors,
      commonErrors
    };
  }

  public clearTracking(): void {
    this.errorCounts.clear();
    this.errorMessages.clear();
  }

  public getErrorFrequency(errorMessage: string): number {
    return this.errorMessages.get(errorMessage)?.count || 0;
  }

  public isFrequentError(errorMessage: string, threshold: number = 5): boolean {
    return this.getErrorFrequency(errorMessage) >= threshold;
  }
}

// Utility functions for error analysis
export const analyzeError = (error: Error): {
  category: string;
  severity: ErrorSeverity;
  suggestions: string[];
} => {
  const message = error.message.toLowerCase();
  const name = error.name.toLowerCase();

  // Categorize errors
  let category = 'Unknown';
  let severity = ErrorSeverity.MEDIUM;
  const suggestions: string[] = [];

  if (name.includes('validation') || message.includes('validation')) {
    category = 'Validation';
    severity = ErrorSeverity.LOW;
    suggestions.push('Check input values');
    suggestions.push('Verify required fields are filled');
  } else if (name.includes('permission') || message.includes('permission')) {
    category = 'Permission';
    severity = ErrorSeverity.MEDIUM;
    suggestions.push('Check user permissions');
    suggestions.push('Verify user access level');
  } else if (message.includes('network') || message.includes('fetch')) {
    category = 'Network';
    severity = ErrorSeverity.HIGH;
    suggestions.push('Check internet connection');
    suggestions.push('Retry the operation');
  } else if (message.includes('database') || message.includes('sql')) {
    category = 'Database';
    severity = ErrorSeverity.HIGH;
    suggestions.push('Check database connection');
    suggestions.push('Verify data integrity');
  } else if (name.includes('syntax') || name.includes('reference')) {
    category = 'Code';
    severity = ErrorSeverity.CRITICAL;
    suggestions.push('Check for coding errors');
    suggestions.push('Review recent changes');
  }

  return { category, severity, suggestions };
};

// Global error handler setup
export const setupGlobalErrorHandling = (): void => {
  const errorTracker = ErrorTracker.getInstance();

  // Handle unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    const error = event.reason instanceof Error 
      ? event.reason 
      : new Error(String(event.reason));
    
    errorTracker.trackError(error, ErrorSeverity.HIGH);
    console.error('Unhandled promise rejection:', error);
  });

  // Handle global errors
  window.addEventListener('error', (event) => {
    const error = event.error instanceof Error 
      ? event.error 
      : new Error(event.message);
    
    errorTracker.trackError(error, ErrorSeverity.HIGH);
    console.error('Global error:', error);
  });

  // Handle resource loading errors
  window.addEventListener('error', (event) => {
    if (event.target && event.target !== window) {
      const error = new Error(`Resource loading failed: ${(event.target as any).src || 'unknown'}`);
      errorTracker.trackError(error, ErrorSeverity.MEDIUM);
    }
  }, true);
};

// Development helpers
export const logErrorAnalytics = (): void => {
  if (process.env.NODE_ENV === 'development') {
    const tracker = ErrorTracker.getInstance();
    const analytics = tracker.getAnalytics();
    // Analytics available via tracker.getAnalytics() if needed
  }
};

export const exportErrorReport = (): string => {
  const tracker = ErrorTracker.getInstance();
  const analytics = tracker.getAnalytics();
  
  const report = {
    timestamp: new Date().toISOString(),
    analytics,
    userAgent: navigator.userAgent,
    url: window.location.href
  };
  
  return JSON.stringify(report, null, 2);
};