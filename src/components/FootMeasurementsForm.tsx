import { Field } from "./Field";
import type { FootMeasurementsForm as FootMeasurementsValue } from "../types/forms";
import type { ValidationErrors } from "../utils/validation";

interface Props {
  value: FootMeasurementsValue;
  errors: ValidationErrors;
  onChange: (next: FootMeasurementsValue) => void;
}

interface RowConfig {
  leftKey: keyof FootMeasurementsValue;
  rightKey: keyof FootMeasurementsValue;
  leftLabel: string;
  rightLabel: string;
  leftPlaceholder: string;
  rightPlaceholder: string;
  required: boolean;
}

const ROWS: RowConfig[] = [
  {
    leftKey: "lengthLeft",
    rightKey: "lengthRight",
    leftLabel: "Length Left (cm)",
    rightLabel: "Length Right (cm)",
    leftPlaceholder: "e.g., 25.5",
    rightPlaceholder: "e.g., 25.3",
    required: true,
  },
  {
    leftKey: "widthLeft",
    rightKey: "widthRight",
    leftLabel: "Width Left (cm)",
    rightLabel: "Width Right (cm)",
    leftPlaceholder: "e.g., 9.8",
    rightPlaceholder: "e.g., 9.7",
    required: true,
  },
  {
    leftKey: "ballGirthLeft",
    rightKey: "ballGirthRight",
    leftLabel: "Ball Girth Left (cm)",
    rightLabel: "Ball Girth Right (cm)",
    leftPlaceholder: "e.g., 23.0",
    rightPlaceholder: "e.g., 22.8",
    required: true,
  },
  {
    leftKey: "instepGirthLeft",
    rightKey: "instepGirthRight",
    leftLabel: "Instep Girth Left (cm)",
    rightLabel: "Instep Girth Right (cm)",
    leftPlaceholder: "e.g., 24.0",
    rightPlaceholder: "e.g., 24.0",
    required: false,
  },
  {
    leftKey: "archHeightLeft",
    rightKey: "archHeightRight",
    leftLabel: "Arch Height Left (cm)",
    rightLabel: "Arch Height Right (cm)",
    leftPlaceholder: "e.g., 3.5",
    rightPlaceholder: "e.g., 3.6",
    required: false,
  },
];

export function FootMeasurementsForm({ value, errors, onChange }: Props) {
  const set = (key: keyof FootMeasurementsValue, v: string) =>
    onChange({ ...value, [key]: v });

  return (
    <section className="section">
      <h3 className="section-title plain">Foot Measurements</h3>
      <p className="hint">
        Enter measurements for both feet (cm). Fields marked <span className="req">*</span> are required.
      </p>

      <div className="section-body">
        {ROWS.map((row) => (
          <div className="row" key={row.leftKey}>
            <Field
              label={labelWithStar(row.leftLabel, row.required)}
              error={errors[`footMeasurements.${row.leftKey}`]}
            >
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                placeholder={row.leftPlaceholder}
                value={value[row.leftKey]}
                onChange={(e) => set(row.leftKey, e.target.value)}
              />
            </Field>
            <Field
              label={labelWithStar(row.rightLabel, row.required)}
              error={errors[`footMeasurements.${row.rightKey}`]}
            >
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                placeholder={row.rightPlaceholder}
                value={value[row.rightKey]}
                onChange={(e) => set(row.rightKey, e.target.value)}
              />
            </Field>
          </div>
        ))}
      </div>
    </section>
  );
}

function labelWithStar(label: string, required: boolean): string {
  return required ? `${label} *` : label;
}
