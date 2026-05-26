export interface FindingCode {
  system: string;
  code: string;
  display: string;
}

export const FINDINGS: Record<"diabetes" | "trophicUlcer", FindingCode> = {
  diabetes: {
    system: "http://snomed.info/sct",
    code: "73211009",
    display: "Diabetes mellitus (disorder)",
  },
  trophicUlcer: {
    system: "http://snomed.info/sct",
    code: "8511007",
    display: "Trophic ulcer (disorder)",
  },
};

export const OBSERVATION_CATEGORY = {
  system: "http://terminology.hl7.org/CodeSystem/observation-category",
  code: "exam",
  display: "Exam",
};
