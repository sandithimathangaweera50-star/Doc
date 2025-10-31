/**
 * Form validation utilities
 */

import { createValidationError, ValidationError } from './errors';

// Validation rule types
export interface ValidationRule {
  validate: (value: any) => boolean;
  message: string;
}

export interface FieldValidation {
  field: string;
  rules: ValidationRule[];
}

// Common validation rules
export const validationRules = {
  required: (message: string = 'This field is required'): ValidationRule => ({
    validate: (value: any) => {
      if (typeof value === 'string') return value.trim().length > 0;
      return value !== null && value !== undefined && value !== '';
    },
    message
  }),

  minLength: (min: number, message?: string): ValidationRule => ({
    validate: (value: string) => !value || value.length >= min,
    message: message || `Must be at least ${min} characters long`
  }),

  maxLength: (max: number, message?: string): ValidationRule => ({
    validate: (value: string) => !value || value.length <= max,
    message: message || `Must be no more than ${max} characters long`
  }),

  email: (message: string = 'Must be a valid email address'): ValidationRule => ({
    validate: (value: string) => {
      if (!value) return true;
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(value);
    },
    message
  }),

  pattern: (regex: RegExp, message: string): ValidationRule => ({
    validate: (value: string) => !value || regex.test(value),
    message
  }),

  numeric: (message: string = 'Must be a number'): ValidationRule => ({
    validate: (value: any) => {
      if (!value && value !== 0) return true;
      return !isNaN(Number(value));
    },
    message
  }),

  min: (min: number, message?: string): ValidationRule => ({
    validate: (value: any) => {
      if (!value && value !== 0) return true;
      const num = Number(value);
      return !isNaN(num) && num >= min;
    },
    message: message || `Must be at least ${min}`
  }),

  max: (max: number, message?: string): ValidationRule => ({
    validate: (value: any) => {
      if (!value && value !== 0) return true;
      const num = Number(value);
      return !isNaN(num) && num <= max;
    },
    message: message || `Must be no more than ${max}`
  }),

  positive: (message: string = 'Must be a positive number'): ValidationRule => ({
    validate: (value: any) => {
      if (!value && value !== 0) return true;
      const num = Number(value);
      return !isNaN(num) && num > 0;
    },
    message
  }),

  integer: (message: string = 'Must be a whole number'): ValidationRule => ({
    validate: (value: any) => {
      if (!value && value !== 0) return true;
      const num = Number(value);
      return !isNaN(num) && Number.isInteger(num);
    },
    message
  }),

  custom: (validator: (value: any) => boolean, message: string): ValidationRule => ({
    validate: validator,
    message
  })
};

// Validation result interface
export interface ValidationResult {
  isValid: boolean;
  errors: { [field: string]: string };
  firstError?: string;
}

// Form validator class
export class FormValidator {
  private validations: FieldValidation[] = [];

  public addField(field: string, rules: ValidationRule[]): FormValidator {
    this.validations.push({ field, rules });
    return this;
  }

  public validate(data: { [key: string]: any }): ValidationResult {
    const errors: { [field: string]: string } = {};

    for (const validation of this.validations) {
      const { field, rules } = validation;
      const value = data[field];

      for (const rule of rules) {
        if (!rule.validate(value)) {
          errors[field] = rule.message;
          break; // Stop at first error for this field
        }
      }
    }

    const isValid = Object.keys(errors).length === 0;
    const firstError = isValid ? undefined : Object.values(errors)[0];

    return {
      isValid,
      errors,
      firstError
    };
  }

  public validateField(field: string, value: any): { isValid: boolean; error?: string } {
    const validation = this.validations.find(v => v.field === field);
    if (!validation) {
      return { isValid: true };
    }

    for (const rule of validation.rules) {
      if (!rule.validate(value)) {
        return { isValid: false, error: rule.message };
      }
    }

    return { isValid: true };
  }

  public clear(): FormValidator {
    this.validations = [];
    return this;
  }
}

// Pre-defined validators for common forms
export const userFormValidator = new FormValidator()
  .addField('email', [
    validationRules.required('Email is required'),
    validationRules.email()
  ])
  .addField('password', [
    validationRules.required('Password is required'),
    validationRules.minLength(6, 'Password must be at least 6 characters long')
  ])
  .addField('firstName', [
    validationRules.required('First name is required'),
    validationRules.maxLength(50, 'First name must be less than 50 characters')
  ])
  .addField('lastName', [
    validationRules.required('Last name is required'),
    validationRules.maxLength(50, 'Last name must be less than 50 characters')
  ]);

export const roleFormValidator = new FormValidator()
  .addField('name', [
    validationRules.required('Role name is required'),
    validationRules.minLength(2, 'Role name must be at least 2 characters'),
    validationRules.maxLength(50, 'Role name must be less than 50 characters'),
    validationRules.pattern(/^[a-zA-Z0-9\s\-_]+$/, 'Role name can only contain letters, numbers, spaces, hyphens, and underscores')
  ])
  .addField('description', [
    validationRules.maxLength(500, 'Description must be less than 500 characters')
  ])
  .addField('level', [
    validationRules.required('Level is required'),
    validationRules.numeric(),
    validationRules.positive(),
    validationRules.integer()
  ]);

export const levelFormValidator = new FormValidator()
  .addField('name', [
    validationRules.required('Level name is required'),
    validationRules.minLength(2, 'Level name must be at least 2 characters'),
    validationRules.maxLength(50, 'Level name must be less than 50 characters')
  ])
  .addField('description', [
    validationRules.maxLength(500, 'Description must be less than 500 characters')
  ])
  .addField('level', [
    validationRules.required('Level number is required'),
    validationRules.numeric(),
    validationRules.positive(),
    validationRules.integer(),
    validationRules.max(100, 'Level cannot be greater than 100')
  ]);

// Async validation utilities
export interface AsyncValidationRule {
  validate: (value: any) => Promise<boolean>;
  message: string;
}

export class AsyncFormValidator {
  private validations: { field: string; rules: AsyncValidationRule[] }[] = [];

  public addField(field: string, rules: AsyncValidationRule[]): AsyncFormValidator {
    this.validations.push({ field, rules });
    return this;
  }

  public async validate(data: { [key: string]: any }): Promise<ValidationResult> {
    const errors: { [field: string]: string } = {};

    for (const validation of this.validations) {
      const { field, rules } = validation;
      const value = data[field];

      for (const rule of rules) {
        try {
          const isValid = await rule.validate(value);
          if (!isValid) {
            errors[field] = rule.message;
            break; // Stop at first error for this field
          }
        } catch (error) {
          errors[field] = 'Validation failed';
          break;
        }
      }
    }

    const isValid = Object.keys(errors).length === 0;
    const firstError = isValid ? undefined : Object.values(errors)[0];

    return {
      isValid,
      errors,
      firstError
    };
  }
}

// Utility functions
export const validateSingleField = (value: any, rules: ValidationRule[]): { isValid: boolean; error?: string } => {
  for (const rule of rules) {
    if (!rule.validate(value)) {
      return { isValid: false, error: rule.message };
    }
  }
  return { isValid: true };
};

export const createFieldError = (field: string, value: any, rules: ValidationRule[]): ValidationError | null => {
  const result = validateSingleField(value, rules);
  if (!result.isValid) {
    return createValidationError(field, result.error!, value);
  }
  return null;
};

// Form state management utility
export interface FormState<T> {
  data: T;
  errors: { [K in keyof T]?: string };
  touched: { [K in keyof T]?: boolean };
  isSubmitting: boolean;
  isValid: boolean;
}

export class FormStateManager<T extends Record<string, any>> {
  private state: FormState<T>;
  private validator: FormValidator;
  private onStateChange?: (state: FormState<T>) => void;

  constructor(initialData: T, validator: FormValidator, onStateChange?: (state: FormState<T>) => void) {
    this.state = {
      data: initialData,
      errors: {},
      touched: {},
      isSubmitting: false,
      isValid: true
    };
    this.validator = validator;
    this.onStateChange = onStateChange;
  }

  public getState(): FormState<T> {
    return { ...this.state };
  }

  public updateField(field: keyof T, value: any): void {
    this.state = {
      ...this.state,
      data: { ...this.state.data, [field]: value },
      touched: { ...this.state.touched, [field]: true }
    };

    // Validate the field
    const validation = this.validator.validateField(field as string, value);
    this.state = {
      ...this.state,
      errors: {
        ...this.state.errors,
        [field]: validation.error
      }
    };

    this.updateValidityState();
    this.onStateChange?.(this.state);
  }

  public setSubmitting(isSubmitting: boolean): void {
    this.state = { ...this.state, isSubmitting };
    this.onStateChange?.(this.state);
  }

  public validateAll(): ValidationResult {
    const result = this.validator.validate(this.state.data);
    
    this.state = {
      ...this.state,
      errors: result.errors as { [K in keyof T]?: string },
      isValid: result.isValid,
      touched: Object.keys(this.state.data).reduce((acc, key) => ({
        ...acc,
        [key]: true
      }), {} as { [K in keyof T]?: boolean })
    };

    this.onStateChange?.(this.state);
    return result;
  }

  public reset(newData?: T): void {
    this.state = {
      data: newData || this.state.data,
      errors: {},
      touched: {},
      isSubmitting: false,
      isValid: true
    };
    this.onStateChange?.(this.state);
  }

  private updateValidityState(): void {
    const hasErrors = Object.values(this.state.errors).some(error => error);
    this.state = { ...this.state, isValid: !hasErrors };
  }
}