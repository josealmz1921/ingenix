'use client';

import { useFieldState } from 'informed';

export default function Message({ field, id }: { field: string; id: string }) {
  const { error, showError } = useFieldState(field);

  if (!showError || typeof error !== 'string') {
    return (
      null
    );
  }

  return (
    <span id={id} role="alert">
      {error}
    </span>
  );
}
