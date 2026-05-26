import type { FhirPatient, FhirObservation } from "./FhirApiClient";

export function patientName(p: FhirPatient): string {
  const n = p.name?.[0];
  if (!n) return "(no name)";
  if (n.text) return n.text;
  const given = (n.given ?? []).join(" ");
  return [given, n.family].filter(Boolean).join(" ") || "(no name)";
}

export function patientSummary(p: FhirPatient): string {
  const parts: string[] = [];
  if (p.gender) parts.push(p.gender);
  if (p.birthDate) parts.push(`DOB ${p.birthDate}`);
  return parts.join(" · ");
}

export function observationLabel(o: FhirObservation): string {
  return (
    o.code?.text ??
    o.code?.coding?.[0]?.display ??
    o.code?.coding?.[0]?.code ??
    "Observation"
  );
}

export function observationValue(o: FhirObservation): string {
  const asAny = o as FhirObservation & { valueBoolean?: boolean; valueString?: string };
  if (o.valueQuantity) {
    const { value, unit } = o.valueQuantity;
    if (value === undefined) return "—";
    return unit ? `${value} ${unit}` : String(value);
  }
  if (typeof asAny.valueBoolean === "boolean") return asAny.valueBoolean ? "Present" : "Absent";
  if (asAny.valueString) return asAny.valueString;
  return "—";
}

export function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}
