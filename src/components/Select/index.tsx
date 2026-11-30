'use client';

import Input, { type FormInputProps } from '@/src/components/Input';

export default function Select(props: FormInputProps) {
  return (
    <Input {...props} kind="select" />
  );
}
