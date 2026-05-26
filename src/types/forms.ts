export type Gender = "male" | "female" | "other" | "unknown";

export interface PatientForm {
  givenName: string;
  familyName: string;
  email: string;
  gender: Gender;
  birthDate: string;
}

export interface ProviderForm {
  centre: string;
  state: string;
  district: string;
}

export interface PhysicianForm {
  givenName: string;
  familyName: string;
}

export interface ObservationsForm {
  diabetes: boolean;
  trophicUlcer: boolean;
  notes: string;
}

export type FootSlotId =
  | "leftFront"
  | "leftSole"
  | "leftMedial"
  | "rightFront"
  | "rightSole"
  | "rightMedial";

export interface FootImage {
  url: string;
  contentType: string;
  path: string;
}

export type FootImagesForm = Partial<Record<FootSlotId, FootImage>>;

export interface FootMeasurementsForm {
  lengthLeft: string;
  lengthRight: string;
  widthLeft: string;
  widthRight: string;
  ballGirthLeft: string;
  ballGirthRight: string;
  instepGirthLeft: string;
  instepGirthRight: string;
  archHeightLeft: string;
  archHeightRight: string;
}

export type FootMeasurementKey =
  | "length"
  | "width"
  | "ballGirth"
  | "instepGirth"
  | "archHeight";

export type FootSide = "left" | "right";

export const FOOT_MEASUREMENTS: {
  key: FootMeasurementKey;
  label: string;
  required: boolean;
  snomedCode: string;
}[] = [
  { key: "length", label: "Length", required: true, snomedCode: "248333004" },
  { key: "width", label: "Width", required: true, snomedCode: "248358000" },
  { key: "ballGirth", label: "Ball Girth", required: true, snomedCode: "ball-girth" },
  { key: "instepGirth", label: "Instep Girth", required: false, snomedCode: "instep-girth" },
  { key: "archHeight", label: "Arch Height", required: false, snomedCode: "arch-height" },
];

export interface DashboardForm {
  patient: PatientForm;
  provider: ProviderForm;
  physician: PhysicianForm;
  observations: ObservationsForm;
  footImages: FootImagesForm;
  footMeasurements: FootMeasurementsForm;
}

export const FOOT_SLOTS: { id: FootSlotId; label: string; bodySite: string }[] = [
  { id: "leftFront", label: "Left Foot - Front View", bodySite: "Left foot, front view" },
  { id: "leftSole", label: "Left Foot - Sole View", bodySite: "Left foot, sole view" },
  { id: "leftMedial", label: "Left Foot - Side View (Medial)", bodySite: "Left foot, medial view" },
  { id: "rightFront", label: "Right Foot - Front View", bodySite: "Right foot, front view" },
  { id: "rightSole", label: "Right Foot - Sole View", bodySite: "Right foot, sole view" },
  { id: "rightMedial", label: "Right Foot - Side View (Medial)", bodySite: "Right foot, medial view" },
];
