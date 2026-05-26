import { buildFhirBundleFromForm } from "./fhir/FhirBundleBuilder";
import { FhirApiClient } from "./fhir/FhirApiClient";
import type { DashboardForm } from "./types/forms";

export const sampleForm: DashboardForm = {
  patient: {
    givenName: "Aarav",
    familyName: "Sharma",
    email: "aarav.sharma@example.com",
    gender: "male",
    birthDate: "1985-04-12",
  },
  provider: {
    centre: "Sunrise Lepra Centre",
    state: "Karnataka",
    district: "Bengaluru Urban",
  },
  physician: {
    givenName: "Priya",
    familyName: "Mehta",
  },
  observations: {
    diabetes: true,
    trophicUlcer: true,
    notes: "Ulcer on plantar surface of right foot; counselled on foot care.",
  },
  footImages: {},
  footMeasurements: {
    lengthLeft: "25.5",
    lengthRight: "25.3",
    widthLeft: "9.8",
    widthRight: "9.7",
    ballGirthLeft: "23.0",
    ballGirthRight: "22.8",
    instepGirthLeft: "",
    instepGirthRight: "",
    archHeightLeft: "",
    archHeightRight: "",
  },
};

export async function runExample(): Promise<void> {
  const bundle = buildFhirBundleFromForm(sampleForm, "transaction");
  console.log("Bundle:", JSON.stringify(bundle, null, 2));

  const client = new FhirApiClient("https://fhir-bootcamp.medblocks.com/fhir");
  const result = await client.postBundle(bundle);
  console.log("Status:", result.status);
  console.log("Response:", result.data);
}
