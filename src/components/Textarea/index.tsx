'use client';

import Input, { type FormInputProps } from '@/src/components/Input';

export default function Textarea(props: FormInputProps) {
  return (
    <Input {...props} kind="textarea" />
  );
}
