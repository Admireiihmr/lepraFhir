import type { ObservationsForm } from "../types/forms";
import type { ValidationErrors } from "../utils/validation";
import { Section } from "./Field";

interface Props {
  value: ObservationsForm;
  errors: ValidationErrors;
  onChange: (next: ObservationsForm) => void;
}

export function ObservationForm({ value, errors, onChange }: Props) {
  const update = <K extends keyof ObservationsForm>(key: K, v: ObservationsForm[K]) =>
    onChange({ ...value, [key]: v });

  return (
    <Section title="Observations">
      <div className="checkboxes">
        <label className="checkbox">
          <input
            type="checkbox"
            checked={value.diabetes}
            onChange={(e) => update("diabetes", e.target.checked)}
          />
          <span>Diabetes</span>
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={value.trophicUlcer}
            onChange={(e) => update("trophicUlcer", e.target.checked)}
          />
          <span>Trophic ulcer present</span>
        </label>
      </div>

      <label className="field">
        <span className="field-label">Notes</span>
        <textarea
          rows={4}
          value={value.notes}
          onChange={(e) => update("notes", e.target.value)}
        />
      </label>

      {errors["observations"] && <em className="field-err">{errors["observations"]}</em>}
    </Section>
  );
}
