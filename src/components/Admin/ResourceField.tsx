import type { ContentField, ResourceRecord } from '@/src/content/adminResources';
import Input from '@/src/components/Input';
import Textarea from '@/src/components/Textarea';
import Select from '@/src/components/Select';
import { validateContentField } from '@/src/utilities/formValidations';

type Props = {
  field: ContentField;
  value: string;
  categories: ResourceRecord[];
  onChange: (value: string) => void;
  hasImage?: boolean;
};

export default function ResourceField({ field, value, categories, onChange, hasImage = false }: Props) {
  const common = {
    identifier: field.key,
    label: field.label,
    required: field.required || hasImage,
    value,
    onChange,
    maxLength: field.max,
    validate: (value: unknown) => validateContentField(field, value, hasImage),
    validateDeps: [hasImage],
  };
  return (
    field.kind === 'textarea' ? (
      <Textarea {...common} />
    ) : field.kind === 'category' ? (
      <Select {...common}>
        <option value="">Sin categoría</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {String(category.document.title)}
            {category.document.published ? '' : ' (borrador)'}
          </option>
        ))}
      </Select>
    ) : (
      <Input
        {...common}
        type={field.kind === 'phone' ? 'tel' : field.kind === 'url' || field.kind === 'email' ? field.kind : 'text'}
      />
    )
  );
}
