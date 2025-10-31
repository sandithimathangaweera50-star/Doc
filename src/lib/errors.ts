/**
 * Error handling utilities and custom error classes
 */

// Custom error types
export class RBACError extends Error {
  public readonly code: string;
  public readonly details?: any;

  constructor(message: string, code: string, details?: any) {
    super(message);
    this.name = 'RBACError';
    this.code = code;
    this.details = details;
  }
}

export class ValidationError extends Error {
  public readonly field: string;
  public readonly value?: any;

  constructor(message: string, field: string, value?: any) {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
    this.value = value;
  }
}

export class PermissionError extends Error {
  public readonly requiredPermission: string;
  public readonly userLevel?: number;

  constructor(message: string, requiredPermission: string, userLevel?: number) {
    super(message);
    this.name = 'PermissionError';
    this.requiredPermission = requiredPermission;
    this.userLevel = userLevel;
  }
}

// Error codes
export const ERROR_CODES = {
  // Authentication errors
  AUTH_REQUIRED: 'AUTH_REQUIRED',
  AUTH_INVALID: 'AUTH_INVALID',
  AUTH_EXPIRED: 'AUTH_EXPIRED',
  
  // Permission errors
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  INSUFFICIENT_LEVEL: 'INSUFFICIENT_LEVEL',
  
  // Validation errors
  INVALID_INPUT: 'INVALID_INPUT',
  REQUIRED_FIELD: 'REQUIRED_FIELD',
  INVALID_FORMAT: 'INVALID_FORMAT',
  
  // Database errors
  NOT_FOUND: 'NOT_FOUND',
  DUPLICATE_ENTRY: 'DUPLICATE_ENTRY',
  DATABASE_ERROR: 'DATABASE_ERROR',
  
  // Network errors
  NETWORK_ERROR: 'NETWORK_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
  
  // Business logic errors
  BUSINESS_RULE_VIOLATION: 'BUSINESS_RULE_VIOLATION',
  INVALID_OPERATION: 'INVALID_OPERATION'
} as const;

// Error severity levels
export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

// Error reporting interface
export interface ErrorReport {
  id: string;
  timestamp: Date;
  error: Error;
  severity: ErrorSeverity;
  context?: any;
  userAgent?: string;
  userId?: string;
  stackTrace?: string;
}

// Error handler utility
export class ErrorHandler {
  private static instance: ErrorHandler;
  private errorReports: ErrorReport[] = [];

  public static getInstance(): ErrorHandler {
    if (!ErrorHandler.instance) {
      ErrorHandler.instance = new ErrorHandler();
    }
    return ErrorHandler.instance;
  }

  public handleError(error: Error, context?: any, severity: ErrorSeverity = ErrorSeverity.MEDIUM): ErrorReport {
    const report: ErrorReport = {
      id: crypto.randomUUID(),
      timestamp: new Date(),
      error,
      severity,
      context,
      userAgent: navigator.userAgent,
      stackTrace: error.stack
    };

    this.errorReports.push(report);
    
    // Log to console in development
    if (import.meta.env.DEV) {
      console.error('Error Report:', report);
    }

    // Send to monitoring service in production
    if (import.meta.env.PROD) {
      this.sendToMonitoring(report);
    }

    return report;
  }

  public getErrorMessage(error: Error): string {
    if (error instanceof ValidationError) {
      return `Validation error: ${error.message}`;
    }
    
    if (error instanceof PermissionError) {
      return `Access denied: ${error.message}`;
    }
    
    if (error instanceof RBACError) {
      switch (error.code) {
        case ERROR_CODES.NOT_FOUND:
          return 'The requested resource was not found.';
        case ERROR_CODES.DUPLICATE_ENTRY:
          return 'This item already exists.';
        case ERROR_CODES.DATABASE_ERROR:
          return 'A database error occurred. Please try again.';
        case ERROR_CODES.NETWORK_ERROR:
          return 'Network error. Please check your connection.';
        default:
          return error.message || 'An unexpected error occurred.';
      }
    }

    return error.message || 'An unexpected error occurred.';
  }

  public getUserFriendlyMessage(error: Error): string {
    if (error instanceof ValidationError) {
      return `Please check the ${error.field} field and try again.`;
    }
    
    if (error instanceof PermissionError) {
      return 'You do not have permission to perform this action.';
    }
    
    if (error instanceof RBACError) {
      switch (error.code) {
        case ERROR_CODES.AUTH_REQUIRED:
          return 'Please log in to continue.';
        case ERROR_CODES.AUTH_EXPIRED:
          return 'Your session has expired. Please log in again.';
        case ERROR_CODES.NOT_FOUND:
          return 'The item you are looking for could not be found.';
        case ERROR_CODES.NETWORK_ERROR:
          return 'Unable to connect. Please check your internet connection.';
        case ERROR_CODES.SERVER_ERROR:
          return 'Our servers are experiencing issues. Please try again later.';
        default:
          return 'Something went wrong. Please try again.';
      }
    }

    return 'Something went wrong. Please try again.';
  }

  private async sendToMonitoring(report: ErrorReport): Promise<void> {
    try {
      // In a real application, you would send this to a monitoring service
      // like Sentry, LogRocket, or a custom error reporting endpoint
    } catch (error) {
      console.error('Failed to send error report:', error);
    }
  }

  public getRecentErrors(count: number = 10): ErrorReport[] {
    return this.errorReports
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, count);
  }

  public clearErrors(): void {
    this.errorReports = [];
  }
}

// Utility functions for common error scenarios
export const createValidationError = (field: string, message: string, value?: any): ValidationError => {
  return new ValidationError(message, field, value);
};

export const createPermissionError = (permission: string, message?: string, userLevel?: number): PermissionError => {
  const defaultMessage = `Permission '${permission}' is required for this action`;
  return new PermissionError(message || defaultMessage, permission, userLevel);
};

export const createRBACError = (code: string, message: string, details?: any): RBACError => {
  return new RBACError(message, code, details);
};