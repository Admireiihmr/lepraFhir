import type { PatientForm as PatientFormData, Gender } from "../types/forms";
import type { ValidationErrors } from "../utils/validation";
import { Field, Section } from "./Field";

interface Props {
  value: PatientFormData;
  errors: ValidationErrors;
  onChange: (next: PatientFormData) => void;
}

const GENDERS: { value: Gender; label: string }[] = [
  { value: "unknown", label: "Unknown" },
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

export function PatientForm({ value, errors, onChange }: Props) {
  const update = <K extends keyof PatientFormData>(key: K, v: PatientFormData[K]) =>
    onChange({ ...value, [key]: v });

  return (
    <Section title="Patient">
      <div className="row">
        <Field label="Given name" error={errors["patient.givenName"]}>
          <input value={value.givenName} onChange={(e) => update("givenName", e.target.value)} />
        </Field>
        <Field label="Family name" error={errors["patient.familyName"]}>
          <input value={value.familyName} onChange={(e) => update("familyName", e.target.value)} />
        </Field>
      </div>

      <div className="row">
        <Field label="Email" error={errors["patient.email"]}>
          <input
            type="email"
            value={value.email}
            placeholder="patient@example.com"
            onChange={(e) => update("email", e.target.value)}
          />
        </Field>
        <Field label="Gender">
          <select value={value.gender} onChange={(e) => update("gender", e.target.value as Gender)}>
            {GENDERS.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="row">
        <Field label="Date of birth" error={errors["patient.birthDate"]}>
          <input
            type="date"
            value={value.birthDate}
            onChange={(e) => update("birthDate", e.target.value)}
          />
        </Field>
        <div />
      </div>
    </Section>
  );
}
