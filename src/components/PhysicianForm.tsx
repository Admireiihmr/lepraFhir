import type { PhysicianForm as PhysicianFormData } from "../types/forms";
import type { ValidationErrors } from "../utils/validation";
import { Field, Section } from "./Field";

interface Props {
  value: PhysicianFormData;
  errors: ValidationErrors;
  onChange: (next: PhysicianFormData) => void;
}

export function PhysicianForm({ value, errors, onChange }: Props) {
  const update = <K extends keyof PhysicianFormData>(key: K, v: PhysicianFormData[K]) =>
    onChange({ ...value, [key]: v });

  return (
    <Section title="Physician">
      <div className="row">
        <Field label="Given name" error={errors["physician.givenName"]}>
          <input value={value.givenName} onChange={(e) => update("givenName", e.target.value)} />
        </Field>
        <Field label="Family name" error={errors["physician.familyName"]}>
          <input value={value.familyName} onChange={(e) => update("familyName", e.target.value)} />
        </Field>
      </div>
    </Section>
  );
}
