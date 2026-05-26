import axios, { AxiosError, AxiosInstance } from "axios";
import type { FhirBundle } from "./FhirBundleBuilder";
import { APP_TAG_CODE, APP_TAG_SYSTEM } from "./FhirBundleBuilder";

const APP_TAG_FILTER = `${APP_TAG_SYSTEM}|${APP_TAG_CODE}`;

export interface FhirResult<T = unknown> {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
}

export interface FhirPatient {
  resourceType: "Patient";
  id?: string;
  name?: Array<{ family?: string; given?: string[]; text?: string; use?: string }>;
  gender?: string;
  birthDate?: string;
  meta?: { lastUpdated?: string };
}

export interface FhirObservation {
  resourceType: "Observation";
  id?: string;
  status?: string;
  code?: { coding?: Array<{ system?: string; code?: string; display?: string }>; text?: string };
  subject?: { reference?: string };
  effectiveDateTime?: string;
  valueQuantity?: { value?: number; unit?: string };
  meta?: { lastUpdated?: string };
}

export interface FhirMedia {
  resourceType: "Media";
  id?: string;
  status?: string;
  subject?: { reference?: string };
  createdDateTime?: string;
  bodySite?: { text?: string };
  content?: {
    contentType?: string;
    url?: string;
    title?: string;
  };
  meta?: { lastUpdated?: string };
}

export interface SearchBundle<T> {
  resourceType: "Bundle";
  type: string;
  total?: number;
  entry?: Array<{ fullUrl?: string; resource: T }>;
}

export class FhirApiClient {
  private http: AxiosInstance;
  readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.http = axios.create({
      baseURL: this.baseUrl,
      headers: {
        "Content-Type": "application/fhir+json",
        Accept: "application/fhir+json",
      },
      timeout: 20000,
    });
  }

  private async run<T>(req: () => Promise<{ status: number; data: T }>): Promise<FhirResult<T>> {
    try {
      const res = await req();
      return { ok: true, status: res.status, data: res.data };
    } catch (err) {
      const ax = err as AxiosError;
      return {
        ok: false,
        status: ax.response?.status ?? 0,
        data: (ax.response?.data as T) ?? null,
        error: ax.message,
      };
    }
  }

  postBundle(bundle: FhirBundle) {
    return this.run<unknown>(() => this.http.post("/", bundle));
  }

  capabilityStatement() {
    return this.run<unknown>(() => this.http.get("/metadata"));
  }

  searchPatients(count = 50) {
    const tag = encodeURIComponent(APP_TAG_FILTER);
    return this.run<SearchBundle<FhirPatient>>(() =>
      this.http.get(`/Patient?_tag=${tag}&_count=${count}&_sort=-_lastUpdated`),
    );
  }

  getPatient(id: string) {
    return this.run<FhirPatient>(() => this.http.get(`/Patient/${id}`));
  }

  getObservationsForPatient(patientId: string, count = 50) {
    const tag = encodeURIComponent(APP_TAG_FILTER);
    return this.run<SearchBundle<FhirObservation>>(() =>
      this.http.get(
        `/Observation?subject=Patient/${patientId}&_tag=${tag}&_count=${count}&_sort=-_lastUpdated`,
      ),
    );
  }

  getMediaForPatient(patientId: string, count = 20) {
    const tag = encodeURIComponent(APP_TAG_FILTER);
    return this.run<SearchBundle<FhirMedia>>(() =>
      this.http.get(
        `/Media?subject=Patient/${patientId}&_tag=${tag}&_count=${count}&_sort=-_lastUpdated`,
      ),
    );
  }
}
