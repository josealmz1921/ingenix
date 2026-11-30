'use client';

import { heroAppearances, type HeroAppearance } from '@/src/page-builder/registry/hero-appearance';
import styles from './builder.module.css';

const options: Record<HeroAppearance, { label: string; description: string }> = {
  contained: {
    label: 'Contained',
    description: 'Fondo y contenido dentro del ancho máximo del sitio.',
  },
  'full-width': {
    label: 'Full Width',
    description: 'Fondo de borde a borde y contenido dentro del ancho máximo.',
  },
  'full-bleed': {
    label: 'Full Bleed',
    description: 'Fondo y contenido a todo el ancho, con márgenes internos seguros.',
  },
};

type Props = {
  id: string;
  value: unknown;
  errors: string[];
  onChange: (value: HeroAppearance) => void;
};

export default function HeroAppearanceField({ id, value, errors, onChange }: Props) {
  const selected = heroAppearances.find((option) => option === value) ?? 'contained';

  return (
    <fieldset
      className={styles.appearanceField}
      aria-describedby={`${id}-help${errors.length ? ` ${id}-error` : ''}`}
      aria-invalid={errors.length > 0 || undefined}
    >
      <legend>Apariencia</legend>
      <div className={styles.appearanceOptions}>
        {heroAppearances.map((option) => (
          <label key={option} className={styles.appearanceOption}>
            <input
              type="radio"
              name={id}
              value={option}
              checked={selected === option}
              onChange={() => onChange(option)}
            />
            <span
              className={styles.appearanceThumbnail}
              data-appearance={option}
              aria-hidden="true"
            />
            <span>{options[option].label}</span>
          </label>
        ))}
      </div>
      <p id={`${id}-help`} className={styles.help}>
        {options[selected].description}
      </p>
      {errors.length > 0 && (
        <p id={`${id}-error`} className={styles.fieldError} role="alert">
          {errors.join(' ')}
        </p>
      )}
    </fieldset>
  );
}
