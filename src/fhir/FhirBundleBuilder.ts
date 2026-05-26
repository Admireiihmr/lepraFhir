import type { DashboardForm, FootSlotId, FootSide, FootMeasurementKey } from "../types/forms";
import { FOOT_SLOTS, FOOT_MEASUREMENTS } from "../types/forms";
import { FINDINGS, OBSERVATION_CATEGORY } from "./codes";

const MEASUREMENT_SYSTEM = "http://example.org/fhir/CodeSystem/foot-measurements";
const BODYSITE_LEFT = { system: "http://snomed.info/sct", code: "22335008", display: "Left foot" };
const BODYSITE_RIGHT = { system: "http://snomed.info/sct", code: "7569003", display: "Right foot" };

export const APP_TAG_SYSTEM = "http://lepra.app/tags";
export const APP_TAG_CODE = "lepra-intake";
const APP_META = {
  tag: [{ system: APP_TAG_SYSTEM, code: APP_TAG_CODE, display: "Lepra FHIR Intake" }],
};

export type BundleType = "transaction" | "collection";

export interface BundleEntry {
  fullUrl: string;
  resource: Record<string, unknown>;
  request?: {
    method: "POST" | "PUT";
    url: string;
  };
}

export interface FhirBundle {
  resourceType: "Bundle";
  type: BundleType;
  entry: BundleEntry[];
}

const uuid = (): string =>
  (crypto as Crypto & { randomUUID?: () => string }).randomUUID
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === "x" ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      });

const urn = (id: string): string => `urn:uuid:${id}`;

function toFhirDateTime(input?: string): string {
  if (!input) return new Date().toISOString();
  if (/Z$|[+-]\d{2}:\d{2}$/.test(input)) return input;
  const parsed = new Date(input);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  return new Date().toISOString();
}

function buildPatient(form: DashboardForm["patient"], id: string): BundleEntry {
  const telecom = form.email
    ? [{ system: "email", value: form.email, use: "home" }]
    : undefined;

  return {
    fullUrl: urn(id),
    resource: {
      resourceType: "Patient",
      meta: APP_META,
      name: [
        {
          use: "official",
          family: form.familyName,
          given: [form.givenName],
        },
      ],
      telecom,
      gender: form.gender,
      birthDate: form.birthDate || undefined,
    },
    request: { method: "POST", url: "Patient" },
  };
}

function buildOrganization(form: DashboardForm["provider"], id: string): BundleEntry {
  return {
    fullUrl: urn(id),
    resource: {
      resourceType: "Organization",
      meta: APP_META,
      name: form.centre,
      address: [
        {
          use: "work",
          state: form.state || undefined,
          district: form.district || undefined,
        },
      ],
    },
    request: { method: "POST", url: "Organization" },
  };
}

function buildPractitioner(form: DashboardForm["physician"], id: string): BundleEntry {
  return {
    fullUrl: urn(id),
    resource: {
      resourceType: "Practitioner",
      meta: APP_META,
      name: [
        {
          use: "official",
          family: form.familyName,
          given: [form.givenName],
        },
      ],
    },
    request: { method: "POST", url: "Practitioner" },
  };
}

function buildFindingObservation(
  finding: keyof typeof FINDINGS,
  patientRef: string,
  practitionerRef: string,
  organizationRef: string,
  notes: string,
  id: string,
): BundleEntry {
  const code = FINDINGS[finding];

  const resource: Record<string, unknown> = {
    resourceType: "Observation",
    meta: APP_META,
    status: "final",
    category: [{ coding: [OBSERVATION_CATEGORY] }],
    code: {
      coding: [{ system: code.system, code: code.code, display: code.display }],
      text: code.display,
    },
    subject: { reference: patientRef },
    effectiveDateTime: toFhirDateTime(),
    valueBoolean: true,
    performer: [{ reference: practitionerRef }, { reference: organizationRef }],
  };

  if (notes && notes.trim()) {
    resource.note = [{ text: notes.trim() }];
  }

  return {
    fullUrl: urn(id),
    resource,
    request: { method: "POST", url: "Observation" },
  };
}

function buildFootImageMedia(
  slot: FootSlotId,
  image: { url: string; contentType: string },
  patientRef: string,
  practitionerRef: string,
  id: string,
): BundleEntry {
  const meta = FOOT_SLOTS.find((s) => s.id === slot);
  const bodySite = meta?.bodySite ?? slot;
  const label = meta?.label ?? slot;

  return {
    fullUrl: urn(id),
    resource: {
      resourceType: "Media",
      meta: APP_META,
      status: "completed",
      type: {
        coding: [
          {
            system: "http://terminology.hl7.org/CodeSystem/media-type",
            code: "image",
            display: "Image",
          },
        ],
      },
      subject: { reference: patientRef },
      operator: { reference: practitionerRef },
      createdDateTime: toFhirDateTime(),
      bodySite: { text: bodySite },
      content: {
        contentType: image.contentType || "image/jpeg",
        url: image.url,
        title: label,
      },
    },
    request: { method: "POST", url: "Media" },
  };
}

function buildFootMeasurementObservation(
  measurementKey: FootMeasurementKey,
  side: FootSide,
  valueCm: number,
  patientRef: string,
  practitionerRef: string,
  organizationRef: string,
  id: string,
): BundleEntry {
  const meta = FOOT_MEASUREMENTS.find((m) => m.key === measurementKey);
  const label = meta?.label ?? measurementKey;
  const sideLabel = side === "left" ? "Left" : "Right";
  const bodySite = side === "left" ? BODYSITE_LEFT : BODYSITE_RIGHT;

  return {
    fullUrl: urn(id),
    resource: {
      resourceType: "Observation",
      meta: APP_META,
      status: "final",
      category: [{ coding: [OBSERVATION_CATEGORY] }],
      code: {
        coding: [
          {
            system: MEASUREMENT_SYSTEM,
            code: `${measurementKey}-${side}`,
            display: `Foot ${label.toLowerCase()}, ${side}`,
          },
        ],
        text: `${sideLabel} foot ${label.toLowerCase()}`,
      },
      subject: { reference: patientRef },
      effectiveDateTime: toFhirDateTime(),
      valueQuantity: {
        value: valueCm,
        unit: "cm",
        system: "http://unitsofmeasure.org",
        code: "cm",
      },
      bodySite: { coding: [bodySite], text: `${sideLabel} foot` },
      performer: [{ reference: practitionerRef }, { reference: organizationRef }],
    },
    request: { method: "POST", url: "Observation" },
  };
}

export function buildFhirBundleFromForm(
  form: DashboardForm,
  type: BundleType = "transaction",
): FhirBundle {
  const patientId = uuid();
  const organizationId = uuid();
  const practitionerId = uuid();

  const entries: BundleEntry[] = [
    buildPatient(form.patient, patientId),
    buildOrganization(form.provider, organizationId),
    buildPractitioner(form.physician, practitionerId),
  ];

  const patientRef = urn(patientId);
  const practitionerRef = urn(practitionerId);
  const organizationRef = urn(organizationId);

  if (form.observations.diabetes) {
    entries.push(
      buildFindingObservation(
        "diabetes",
        patientRef,
        practitionerRef,
        organizationRef,
        form.observations.notes,
        uuid(),
      ),
    );
  }

  if (form.observations.trophicUlcer) {
    entries.push(
      buildFindingObservation(
        "trophicUlcer",
        patientRef,
        practitionerRef,
        organizationRef,
        form.observations.notes,
        uuid(),
      ),
    );
  }

  for (const slotMeta of FOOT_SLOTS) {
    const image = form.footImages?.[slotMeta.id];
    if (image?.url) {
      entries.push(
        buildFootImageMedia(slotMeta.id, image, patientRef, practitionerRef, uuid()),
      );
    }
  }

  if (form.footMeasurements) {
    const m = form.footMeasurements;
    const measurements: { key: FootMeasurementKey; side: FootSide; raw: string }[] = [
      { key: "length", side: "left", raw: m.lengthLeft },
      { key: "length", side: "right", raw: m.lengthRight },
      { key: "width", side: "left", raw: m.widthLeft },
      { key: "width", side: "right", raw: m.widthRight },
      { key: "ballGirth", side: "left", raw: m.ballGirthLeft },
      { key: "ballGirth", side: "right", raw: m.ballGirthRight },
      { key: "instepGirth", side: "left", raw: m.instepGirthLeft },
      { key: "instepGirth", side: "right", raw: m.instepGirthRight },
      { key: "archHeight", side: "left", raw: m.archHeightLeft },
      { key: "archHeight", side: "right", raw: m.archHeightRight },
    ];
    for (const item of measurements) {
      const raw = String(item.raw ?? "").trim();
      if (!raw) continue;
      const value = Number(raw);
      if (!Number.isFinite(value) || value <= 0) continue;
      entries.push(
        buildFootMeasurementObservation(
          item.key,
          item.side,
          value,
          patientRef,
          practitionerRef,
          organizationRef,
          uuid(),
        ),
      );
    }
  }

  const bundle: FhirBundle = {
    resourceType: "Bundle",
    type,
    entry: entries,
  };

  if (type === "collection") {
    bundle.entry = bundle.entry.map(({ request: _r, ...rest }) => rest);
  }

  return bundle;
}
