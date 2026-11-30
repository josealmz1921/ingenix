'use client';

import { useEffect, useId, type ReactNode } from 'react';
import { useField } from 'informed';
import Message from '@/src/components/Message';
import type { Validator } from '@/src/utilities/formValidations';

export type FormInputProps = {
  identifier: string;
  label: string;
  type?: string;
  kind?: 'input' | 'textarea' | 'select';
  value?: string;
  onChange?: (value: string) => void;
  validate?: Validator;
  validateDeps?: unknown[];
  required?: boolean;
  disabled?: boolean;
  maxLength?: number;
  placeholder?: string;
  autoComplete?: string;
  children?: ReactNode;
};

export default function FormInput({
  identifier, label, kind = 'input', type = 'text', value, onChange,
  validate, validateDeps, required, children, ...props
}: FormInputProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const { fieldApi, fieldState, informed, render, ref } = useField<Pick<FormInputProps, 'disabled'>, string>({
    name: identifier,
    type: kind === 'select' ? 'select' : kind === 'textarea' ? 'textArea' : 'text',
    initialValue: value,
    validate,
    validateDeps,
    validateOn: 'change-blur',
    showErrorIfTouched: true,
    onChange: (state) => onChange?.(String(state.value ?? '')),
  });

  // Keep asynchronously loaded records and cleared image descriptions in sync.
  useEffect(() => {
    if (value !== undefined && value !== fieldApi.getValue()) {
      fieldApi.setValue(value);
    }
  }, [value, fieldApi]);

  const common = {
    ...props,
    ...informed,
    ref,
    value: informed.value ?? '',
    id,
    name: identifier,
    'aria-required': required,
    'aria-invalid': Boolean(fieldState.showError && fieldState.error),
    'aria-describedby': fieldState.showError && fieldState.error ? errorId : undefined,
  };

  return (
    render(
      <label htmlFor={id}>
        {label}
        {kind === 'textarea' ? (
          <textarea {...common} />
        ) : kind === 'select' ? (
          <select {...common}>
            {children}
          </select>
        ) : (
          <input {...common} type={type} />
        )}
        <Message field={identifier} id={errorId} />
      </label>,
    )
  );
}
