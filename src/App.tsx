import { useCallback, useEffect, useMemo, useState } from "react";
import { Routes, Route, Navigate, useNavigate, useParams } from "react-router-dom";
import { onAuthStateChanged, type User } from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "./firebase/config";
import { ADMIN_EMAIL, isAdminSession, subscribeAdmin } from "./auth/adminAuth";
import { AuthPage } from "./components/AuthPage";
import { Sidebar } from "./components/Sidebar";
import { PatientForm } from "./components/PatientForm";
import { ProviderForm } from "./components/ProviderForm";
import { PhysicianForm } from "./components/PhysicianForm";
import { ObservationForm } from "./components/ObservationForm";
import { FootImagesForm } from "./components/FootImagesForm";
import { FootMeasurementsForm } from "./components/FootMeasurementsForm";
import { BundlePreview } from "./components/BundlePreview";
import { PatientDetail } from "./components/PatientDetail";
import { Dashboard } from "./components/Dashboard";
import { buildFhirBundleFromForm, BundleType, FhirBundle } from "./fhir/FhirBundleBuilder";
import { FhirApiClient, FhirPatient } from "./fhir/FhirApiClient";
import { hasErrors, validateForm } from "./utils/validation";
import type { DashboardForm } from "./types/forms";

const DEFAULT_BASE_URL =
  (import.meta.env.VITE_FHIR_BASE_URL as string | undefined) ??
  "https://fhir-bootcamp.medblocks.com/fhir";

const initialForm: DashboardForm = {
  patient: { givenName: "", familyName: "", email: "", gender: "unknown", birthDate: "" },
  provider: { centre: "", state: "", district: "" },
  physician: { givenName: "", familyName: "" },
  observations: { diabetes: false, trophicUlcer: false, notes: "" },
  footImages: {},
  footMeasurements: {
    lengthLeft: "",
    lengthRight: "",
    widthLeft: "",
    widthRight: "",
    ballGirthLeft: "",
    ballGirthRight: "",
    instepGirthLeft: "",
    instepGirthRight: "",
    archHeightLeft: "",
    archHeightRight: "",
  },
};

function extractCreatedPatientId(response: unknown): string | null {
  if (!response || typeof response !== "object") return null;
  const r = response as { entry?: Array<{ response?: { location?: string } }> };
  if (!Array.isArray(r.entry)) return null;
  for (const e of r.entry) {
    const loc = e.response?.location;
    if (loc && /^Patient\//.test(loc)) {
      const m = loc.match(/^Patient\/([^/]+)/);
      if (m) return m[1];
    }
  }
  return null;
}

export default function App() {
  const [baseUrl] = useState<string>(DEFAULT_BASE_URL);
  const [patients, setPatients] = useState<FhirPatient[]>([]);
  const [patientsLoading, setPatientsLoading] = useState(false);
  const [patientsError, setPatientsError] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [adminActive, setAdminActive] = useState<boolean>(() => isAdminSession());
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setAuthReady(true);
      return;
    }
    const unsubscribe = onAuthStateChanged(getFirebaseAuth(), (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => subscribeAdmin(setAdminActive), []);

  const signedIn = Boolean(user) || adminActive;
  const sidebarUser: User | { displayName: string; email: string } | null = user
    ? user
    : adminActive
      ? { displayName: "Admin", email: ADMIN_EMAIL }
      : null;

  const client = useMemo(() => new FhirApiClient(baseUrl), [baseUrl]);

  const loadPatients = useCallback(async () => {
    setPatientsLoading(true);
    setPatientsError(null);
    const res = await client.searchPatients();
    if (res.ok && res.data?.entry) {
      setPatients(res.data.entry.map((e) => e.resource));
    } else if (res.ok) {
      setPatients([]);
    } else {
      setPatientsError(res.error ?? "Failed to load patients");
      setPatients([]);
    }
    setPatientsLoading(false);
  }, [client]);

  useEffect(() => {
    if (signedIn) loadPatients();
  }, [loadPatients, signedIn]);

  if (!authReady) {
    return <div className="auth-shell"><div className="auth-loading">Loading…</div></div>;
  }

  if (!signedIn || !sidebarUser) {
    return <AuthPage />;
  }

  return (
    <div className="layout">
      <Sidebar user={sidebarUser} isAdmin={adminActive} />

      <main className="main">
        <Routes>
          <Route
            path="/"
            element={<Navigate to={adminActive ? "/admin/dashboard" : "/patient"} replace />}
          />
          <Route
            path="/patient"
            element={
              <NewPatientPage
                client={client}
                baseUrl={baseUrl}
                onPatientCreated={loadPatients}
              />
            }
          />
          <Route
            path="/dashboard"
            element={
              <DashboardRoute
                client={client}
                patients={patients}
                loading={patientsLoading}
                error={patientsError}
                onRefresh={loadPatients}
              />
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <DashboardRoute
                client={client}
                patients={patients}
                loading={patientsLoading}
                error={patientsError}
                onRefresh={loadPatients}
              />
            }
          />
          <Route
            path="/patient/:id"
            element={<PatientDetailRoute client={client} />}
          />
          <Route
            path="*"
            element={<Navigate to={adminActive ? "/admin/dashboard" : "/patient"} replace />}
          />
        </Routes>
      </main>
    </div>
  );
}

interface NewPatientPageProps {
  client: FhirApiClient;
  baseUrl: string;
  onPatientCreated: () => Promise<void>;
}

function NewPatientPage({ client, baseUrl, onPatientCreated }: NewPatientPageProps) {
  const [form, setForm] = useState<DashboardForm>(initialForm);
  const [bundleType] = useState<BundleType>("transaction");
  const [bundle, setBundle] = useState<FhirBundle | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [response, setResponse] = useState<unknown>(null);
  const [status, setStatus] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  const errors = useMemo(() => validateForm(form), [form]);
  const valid = !hasErrors(errors);
  const visibleErrors = showErrors ? errors : {};

  const handleSubmit = async () => {
    setShowErrors(true);
    if (!valid) return;
    const built = buildFhirBundleFromForm(form, bundleType);
    setBundle(built);
    setSubmitting(true);
    setResponse(null);
    setStatus(null);
    setErrorMsg(null);

    const result = await client.postBundle(built);
    setStatus(result.status);
    setResponse(result.data);
    if (!result.ok) setErrorMsg(result.error ?? "Request failed");
    setSubmitting(false);

    if (result.ok) {
      await onPatientCreated();
      extractCreatedPatientId(result.data);
    }
  };

  const handleReset = () => {
    setForm(initialForm);
    setBundle(null);
    setResponse(null);
    setStatus(null);
    setErrorMsg(null);
    setShowErrors(false);
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Leprasy Foot Measurement Application</h1>
      </div>

      <div className="card">
        <PatientForm
          value={form.patient}
          errors={visibleErrors}
          onChange={(patient) => setForm({ ...form, patient })}
        />
      </div>

      <div className="card">
        <ProviderForm
          value={form.provider}
          errors={visibleErrors}
          onChange={(provider) => setForm({ ...form, provider })}
        />
      </div>

      <div className="card">
        <PhysicianForm
          value={form.physician}
          errors={visibleErrors}
          onChange={(physician) => setForm({ ...form, physician })}
        />
      </div>

      <div className="card">
        <ObservationForm
          value={form.observations}
          errors={visibleErrors}
          onChange={(observations) => setForm({ ...form, observations })}
        />
      </div>

      <div className="card">
        <FootMeasurementsForm
          value={form.footMeasurements}
          errors={visibleErrors}
          onChange={(footMeasurements) => setForm({ ...form, footMeasurements })}
        />
      </div>

      <div className="card">
        <FootImagesForm
          value={form.footImages}
          onChange={(footImages) => setForm({ ...form, footImages })}
        />
      </div>

      <div className="actions">
        <button type="button" className="btn ghost" onClick={handleReset}>
          Reset
        </button>
        <button
          type="button"
          className="btn primary"
          disabled={submitting}
          onClick={handleSubmit}
        >
          {submitting ? "Submitting…" : "SUBMIT"}
        </button>
        {showErrors && !valid && (
          <span className="field-err">Fix the highlighted fields.</span>
        )}
      </div>
      
      <BundlePreview
        bundle={bundle}
        response={response}
        error={errorMsg}
        status={status}
        baseUrl={baseUrl}
      />
    </>
  );
}

function PatientDetailRoute({ client }: { client: FhirApiClient }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  if (!id) return null;
  return (
    <PatientDetail
      client={client}
      patientId={id}
      onBack={() => navigate(-1)}
    />
  );
}

interface DashboardRouteProps {
  client: FhirApiClient;
  patients: FhirPatient[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

function DashboardRoute({ client, patients, loading, error, onRefresh }: DashboardRouteProps) {
  const navigate = useNavigate();
  return (
    <Dashboard
      client={client}
      patients={patients}
      loading={loading}
      error={error}
      onRefresh={onRefresh}
      onOpenPatient={(id) => navigate(`/patient/${id}`)}
    />
  );
}
