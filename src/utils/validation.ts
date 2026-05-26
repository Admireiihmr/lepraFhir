import type { DashboardForm } from "../types/forms";

export interface ValidationErrors {
  [field: string]: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateForm(form: DashboardForm): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!form.patient.givenName.trim()) errors["patient.givenName"] = "Required";
  if (!form.patient.familyName.trim()) errors["patient.familyName"] = "Required";
  if (form.patient.email && !EMAIL_RE.test(form.patient.email))
    errors["patient.email"] = "Invalid email";
  if (!form.patient.birthDate) errors["patient.birthDate"] = "Required";
  else if (new Date(form.patient.birthDate) > new Date())
    errors["patient.birthDate"] = "Cannot be in the future";

  if (!form.provider.centre.trim()) errors["provider.centre"] = "Required";
  if (!form.provider.state.trim()) errors["provider.state"] = "Required";
  if (!form.provider.district.trim()) errors["provider.district"] = "Required";

  if (!form.physician.givenName.trim()) errors["physician.givenName"] = "Required";
  if (!form.physician.familyName.trim()) errors["physician.familyName"] = "Required";

  if (!form.observations.diabetes && !form.observations.trophicUlcer)
    errors["observations"] = "Select at least one finding";

  const requiredMeasurements: (keyof typeof form.footMeasurements)[] = [
    "lengthLeft",
    "lengthRight",
    "widthLeft",
    "widthRight",
    "ballGirthLeft",
    "ballGirthRight",
  ];
  const allMeasurements: (keyof typeof form.footMeasurements)[] = [
    ...requiredMeasurements,
    "instepGirthLeft",
    "instepGirthRight",
    "archHeightLeft",
    "archHeightRight",
  ];

  for (const key of requiredMeasurements) {
    if (!String(form.footMeasurements[key] ?? "").trim()) {
      errors[`footMeasurements.${key}`] = "Required";
    }
  }
  for (const key of allMeasurements) {
    const raw = String(form.footMeasurements[key] ?? "").trim();
    if (!raw) continue;
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) {
      errors[`footMeasurements.${key}`] = "Must be a positive number";
    }
  }

  return errors;
}

export const hasErrors = (e: ValidationErrors): boolean => Object.keys(e).length > 0;
