/**
 * Notification context and hooks for managing toast notifications
 */

import { createContext, useContext, useState, useCallback } from 'react';
import { ToastNotification } from '../components/ui/Alerts';

// Notification context interface
interface NotificationContextType {
  notifications: ToastNotification[];
  addNotification: (notification: Omit<ToastNotification, 'id'>) => string;
  removeNotification: (id: string) => void;
  clearAllNotifications: () => void;
  showSuccess: (message: string, title?: string, options?: Partial<ToastNotification>) => string;
  showError: (message: string, title?: string, options?: Partial<ToastNotification>) => string;
  showWarning: (message: string, title?: string, options?: Partial<ToastNotification>) => string;
  showInfo: (message: string, title?: string, options?: Partial<ToastNotification>) => string;
}

// Create context
const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

// Provider component
export const NotificationProvider = ({ children }: { children: any }) => {
  const [notifications, setNotifications] = useState<ToastNotification[]>([]);

  const addNotification = useCallback((notification: Omit<ToastNotification, 'id'>): string => {
    const id = crypto.randomUUID();
    const newNotification: ToastNotification = {
      ...notification,
      id,
      duration: notification.duration ?? 5000
    };

    setNotifications(prev => [...prev, newNotification]);
    return id;
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const showSuccess = useCallback((
    message: string, 
    title?: string, 
    options?: Partial<ToastNotification>
  ): string => {
    return addNotification({
      type: 'success',
      title,
      message,
      ...options
    });
  }, [addNotification]);

  const showError = useCallback((
    message: string, 
    title?: string, 
    options?: Partial<ToastNotification>
  ): string => {
    return addNotification({
      type: 'error',
      title,
      message,
      persistent: true, // Error notifications are persistent by default
      ...options
    });
  }, [addNotification]);

  const showWarning = useCallback((
    message: string, 
    title?: string, 
    options?: Partial<ToastNotification>
  ): string => {
    return addNotification({
      type: 'warning',
      title,
      message,
      duration: 7000, // Warnings last a bit longer
      ...options
    });
  }, [addNotification]);

  const showInfo = useCallback((
    message: string, 
    title?: string, 
    options?: Partial<ToastNotification>
  ): string => {
    return addNotification({
      type: 'info',
      title,
      message,
      ...options
    });
  }, [addNotification]);

  const value: NotificationContextType = {
    notifications,
    addNotification,
    removeNotification,
    clearAllNotifications,
    showSuccess,
    showError,
    showWarning,
    showInfo
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

// Hook to use notifications
export const useNotifications = (): NotificationContextType => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

// Hook for form submission with notifications
export const useFormSubmission = () => {
  const { showSuccess, showError } = useNotifications();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitForm = useCallback(async (
    submitFn: () => Promise<any>,
    options?: {
      successMessage?: string;
      errorMessage?: string;
      onSuccess?: (result: any) => void;
      onError?: (error: Error) => void;
    }
  ): Promise<any | null> => {
    setIsSubmitting(true);
    try {
      const result = await submitFn();
      
      if (options?.successMessage) {
        showSuccess(options.successMessage);
      }
      
      if (options?.onSuccess) {
        options.onSuccess(result);
      }
      
      return result;
    } catch (error) {
      const errorMessage = options?.errorMessage || 
        (error instanceof Error ? error.message : 'An error occurred');
      
      showError(errorMessage);
      
      if (options?.onError && error instanceof Error) {
        options.onError(error);
      }
      
      return null;
    } finally {
      setIsSubmitting(false);
    }
  }, [showSuccess, showError]);

  return {
    submitForm,
    isSubmitting
  };
};

// Hook for API operations with automatic error handling
export const useApiOperation = () => {
  const { showError } = useNotifications();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const execute = useCallback(async (
    operation: () => Promise<any>,
    options?: {
      showErrorNotification?: boolean;
      errorMessage?: string;
    }
  ): Promise<any | null> => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await operation();
      return result;
    } catch (err) {
      const error = err instanceof Error ? err : new Error('An error occurred');
      setError(error);
      
      if (options?.showErrorNotification !== false) {
        const message = options?.errorMessage || error.message || 'An error occurred';
        showError(message);
      }
      
      return null;
    } finally {
      setLoading(false);
    }
  }, [showError]);

  const reset = useCallback(() => {
    setError(null);
    setLoading(false);
  }, []);

  return {
    execute,
    loading,
    error,
    reset
  };
};

// Hook for confirmation dialogs with notifications
// Note: This is deprecated. Use ConfirmationContext's useConfirmation instead
export const useConfirmation = () => {
  // Try to use ConfirmationContext if available, otherwise fall back to browser confirm
  try {
    const { useConfirmation: useConfirmationDialog } = require('./ConfirmationContext');
    return useConfirmationDialog();
  } catch {
    // Fallback to browser confirm if ConfirmationContext is not available
    const confirm = useCallback((
      message: string,
      title?: string
    ): Promise<boolean> => {
      return new Promise((resolve) => {
        const result = window.confirm(`${title ? title + '\n\n' : ''}${message}`);
        resolve(result);
      });
    }, []);

    const confirmDeletion = useCallback((
      itemName: string,
      onConfirm?: () => void | Promise<void>
    ): Promise<boolean> => {
      return confirm(
        `Are you sure you want to delete "${itemName}"? This action cannot be undone.`,
        'Confirm Deletion'
      ).then(async (confirmed) => {
        if (confirmed && onConfirm) {
          await onConfirm();
        }
        return confirmed;
      });
    }, [confirm]);

    return {
      confirm,
      confirmDeletion
    };
  }
};

// Hook for loading states
export const useLoadingState = (initialState: boolean = false) => {
  const [loading, setLoading] = useState(initialState);

  const withLoading = useCallback(async (
    operation: () => Promise<any>
  ): Promise<any> => {
    setLoading(true);
    try {
      return await operation();
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    setLoading,
    withLoading
  };
};