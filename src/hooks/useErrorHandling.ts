/**
 * Custom hooks for error handling and user feedback
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { ErrorHandler, RBACError, ValidationError, PermissionError, ERROR_CODES, ErrorSeverity } from '../lib/errors';
import { FormValidator, ValidationResult } from '../lib/validation';

// Hook for managing error states
export const useErrorState = () => {
  const [error, setError] = useState<Error | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isErrorVisible, setIsErrorVisible] = useState(false);
  
  const errorHandler = ErrorHandler.getInstance();

  const handleError = useCallback((
    error: Error,
    context?: any,
    severity: ErrorSeverity = ErrorSeverity.MEDIUM
  ) => {
    const report = errorHandler.handleError(error, context, severity);
    setError(error);
    setErrorMessage(errorHandler.getUserFriendlyMessage(error));
    setIsErrorVisible(true);
    return report;
  }, [errorHandler]);

  const clearError = useCallback(() => {
    setError(null);
    setErrorMessage('');
    setIsErrorVisible(false);
  }, []);

  const getUserFriendlyMessage = useCallback((error: Error) => {
    return errorHandler.getUserFriendlyMessage(error);
  }, [errorHandler]);

  return {
    error,
    errorMessage,
    isErrorVisible,
    handleError,
    clearError,
    getUserFriendlyMessage
  };
};

// Hook for async operations with loading states and error handling
export const useAsyncOperation = <T = any>() => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<T | null>(null);
  const { error, handleError, clearError } = useErrorState();
  const abortControllerRef = useRef<AbortController | null>(null);

  const execute = useCallback(async (
    operation: (signal?: AbortSignal) => Promise<T>,
    options?: {
      onSuccess?: (data: T) => void;
      onError?: (error: Error) => void;
      clearPreviousData?: boolean;
      errorSeverity?: ErrorSeverity;
    }
  ): Promise<T | null> => {
    // Cancel previous operation if still running
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();
    const { signal } = abortControllerRef.current;

    setLoading(true);
    clearError();
    
    if (options?.clearPreviousData) {
      setData(null);
    }

    try {
      const result = await operation(signal);
      
      if (!signal.aborted) {
        setData(result);
        options?.onSuccess?.(result);
        return result;
      }
      
      return null;
    } catch (err) {
      if (!signal.aborted) {
        const error = err instanceof Error ? err : new Error('An unexpected error occurred');
        handleError(error, { operation: operation.name }, options?.errorSeverity);
        options?.onError?.(error);
      }
      return null;
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }, [handleError, clearError]);

  const cancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    cancel();
    setData(null);
    clearError();
  }, [cancel, clearError]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    loading,
    data,
    error,
    execute,
    cancel,
    reset
  };
};

// Hook for form validation and submission
export const useFormValidation = <T extends Record<string, any>>(
  initialData: T,
  validator: FormValidator
) => {
  const [formData, setFormData] = useState<T>(initialData);
  const [errors, setErrors] = useState<{ [K in keyof T]?: string }>({});
  const [touched, setTouched] = useState<{ [K in keyof T]?: boolean }>({});
  const [isValid, setIsValid] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateField = useCallback((field: keyof T, value: any) => {
    const result = validator.validateField(field as string, value);
    setErrors(prev => ({
      ...prev,
      [field]: result.error
    }));
    return result;
  }, [validator]);

  const validateAll = useCallback((): ValidationResult => {
    const result = validator.validate(formData);
    setErrors(result.errors as { [K in keyof T]?: string });
    setIsValid(result.isValid);
    
    // Mark all fields as touched
    const allTouched = Object.keys(formData).reduce((acc, key) => ({
      ...acc,
      [key]: true
    }), {} as { [K in keyof T]?: boolean });
    setTouched(allTouched);
    
    return result;
  }, [validator, formData]);

  const updateField = useCallback((field: keyof T, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setTouched(prev => ({ ...prev, [field]: true }));
    
    // Validate field immediately if it was already touched
    if (touched[field]) {
      validateField(field, value);
    }
  }, [touched, validateField]);

  const handleBlur = useCallback((field: keyof T) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    validateField(field, formData[field]);
  }, [formData, validateField]);

  const submitForm = useCallback(async <R>(
    submitFn: (data: T) => Promise<R>,
    options?: {
      onSuccess?: (result: R) => void;
      onError?: (error: Error) => void;
      resetOnSuccess?: boolean;
    }
  ): Promise<R | null> => {
    const validationResult = validateAll();
    
    if (!validationResult.isValid) {
      if (validationResult.firstError) {
        throw new ValidationError(validationResult.firstError, 'form');
      }
      return null;
    }

    setIsSubmitting(true);
    try {
      const result = await submitFn(formData);
      
      if (options?.resetOnSuccess) {
        reset();
      }
      
      options?.onSuccess?.(result);
      return result;
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Submission failed');
      options?.onError?.(err);
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, validateAll]);

  const reset = useCallback((newData?: T) => {
    setFormData(newData || initialData);
    setErrors({});
    setTouched({});
    setIsValid(true);
    setIsSubmitting(false);
  }, [initialData]);

  const getFieldProps = useCallback((field: keyof T) => ({
    value: formData[field],
    onChange: (value: any) => updateField(field, value),
    onBlur: () => handleBlur(field),
    error: touched[field] ? errors[field] : undefined,
    hasError: Boolean(touched[field] && errors[field])
  }), [formData, errors, touched, updateField, handleBlur]);

  return {
    formData,
    errors,
    touched,
    isValid,
    isSubmitting,
    updateField,
    handleBlur,
    validateField,
    validateAll,
    submitForm,
    reset,
    getFieldProps
  };
};

// Hook for permission checking with error handling
export const usePermissions = () => {
  const checkPermission = useCallback((
    userPermissions: string[],
    requiredPermission: string,
    throwOnError: boolean = false
  ): boolean => {
    const hasPermission = userPermissions.includes(requiredPermission);
    
    if (!hasPermission && throwOnError) {
      throw new PermissionError(
        `Permission '${requiredPermission}' is required`,
        requiredPermission
      );
    }
    
    return hasPermission;
  }, []);

  const checkLevel = useCallback((
    userLevel: number,
    requiredLevel: number,
    throwOnError: boolean = false
  ): boolean => {
    const hasLevel = userLevel >= requiredLevel;
    
    if (!hasLevel && throwOnError) {
      throw new PermissionError(
        `Level ${requiredLevel} is required (current: ${userLevel})`,
        `level_${requiredLevel}`,
        userLevel
      );
    }
    
    return hasLevel;
  }, []);

  const checkAnyPermission = useCallback((
    userPermissions: string[],
    requiredPermissions: string[],
    throwOnError: boolean = false
  ): boolean => {
    const hasAnyPermission = requiredPermissions.some(permission => 
      userPermissions.includes(permission)
    );
    
    if (!hasAnyPermission && throwOnError) {
      throw new PermissionError(
        `One of these permissions is required: ${requiredPermissions.join(', ')}`,
        requiredPermissions.join('|')
      );
    }
    
    return hasAnyPermission;
  }, []);

  return {
    checkPermission,
    checkLevel,
    checkAnyPermission
  };
};

// Hook for retry logic with exponential backoff
export const useRetry = () => {
  const retry = useCallback(async <T>(
    operation: () => Promise<T>,
    options?: {
      maxAttempts?: number;
      delay?: number;
      backoffFactor?: number;
      retryCondition?: (error: Error) => boolean;
    }
  ): Promise<T> => {
    const {
      maxAttempts = 3,
      delay = 1000,
      backoffFactor = 2,
      retryCondition = () => true
    } = options || {};

    let lastError: Error;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Operation failed');
        
        if (attempt === maxAttempts || !retryCondition(lastError)) {
          throw lastError;
        }
        
        // Wait before retrying with exponential backoff
        const waitTime = delay * Math.pow(backoffFactor, attempt - 1);
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
    
    throw lastError!;
  }, []);

  return { retry };
};

// Hook for debounced operations
export const useDebounce = () => {
  const timeoutRef = useRef<NodeJS.Timeout>();

  const debounce = useCallback(<T extends any[]>(
    fn: (...args: T) => void,
    delay: number
  ) => {
    return (...args: T) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      timeoutRef.current = setTimeout(() => {
        fn(...args);
      }, delay);
    };
  }, []);

  const cancel = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return { debounce, cancel };
};