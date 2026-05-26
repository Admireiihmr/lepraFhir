import type { ProviderForm as ProviderFormData } from "../types/forms";
import type { ValidationErrors } from "../utils/validation";
import { Field, Section } from "./Field";

interface Props {
  value: ProviderFormData;
  errors: ValidationErrors;
  onChange: (next: ProviderFormData) => void;
}

export function ProviderForm({ value, errors, onChange }: Props) {
  const update = <K extends keyof ProviderFormData>(key: K, v: ProviderFormData[K]) =>
    onChange({ ...value, [key]: v });

  return (
    <Section title="Provider">
      <div className="row">
        <Field label="Centre" error={errors["provider.centre"]}>
          <input value={value.centre} onChange={(e) => update("centre", e.target.value)} />
        </Field>
        <Field label="State" error={errors["provider.state"]}>
          <input value={value.state} onChange={(e) => update("state", e.target.value)} />
        </Field>
      </div>
      <div className="row">
        <Field label="District" error={errors["provider.district"]}>
          <input value={value.district} onChange={(e) => update("district", e.target.value)} />
        </Field>
        <div />
      </div>
    </Section>
  );
}
