import { useEffect, useState } from "react";
import { FhirApiClient, FhirObservation, FhirPatient } from "../fhir/FhirApiClient";
import { formatDateTime, observationLabel, patientName } from "../fhir/format";

interface Props {
  client: FhirApiClient;
  patients: FhirPatient[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onOpenPatient: (id: string) => void;
}

type ObsState = FhirObservation[] | "loading";

export function Dashboard({
  client,
  patients,
  loading,
  error,
  onRefresh,
  onOpenPatient,
}: Props) {
  const [obsByPatient, setObsByPatient] = useState<Record<string, ObsState>>({});

  useEffect(() => {
    let cancelled = false;

    const init: Record<string, ObsState> = {};
    for (const p of patients) {
      if (p.id) init[p.id] = "loading";
    }
    setObsByPatient(init);

    patients.forEach(async (p) => {
      if (!p.id) return;
      const res = await client.getObservationsForPatient(p.id, 20);
      if (cancelled) return;
      const obs =
        res.ok && res.data?.entry ? res.data.entry.map((e) => e.resource) : [];
      setObsByPatient((prev) => ({ ...prev, [p.id!]: obs }));
    });

    return () => {
      cancelled = true;
    };
  }, [client, patients]);

  const loaded = Object.values(obsByPatient).filter(
    (v): v is FhirObservation[] => Array.isArray(v),
  );
  const totalObs = loaded.reduce((s, o) => s + o.length, 0);
  const stillLoading = Object.values(obsByPatient).some((v) => v === "loading");

  return (
    <>
      <div className="page-header">
        <h1>Dashboard</h1>
        <button type="button" className="btn ghost" onClick={onRefresh} disabled={loading}>
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="stat-num">{patients.length}</span>
          <span className="stat-label">Patients</span>
        </div>
        <div className="stat">
          <span className="stat-num">{stillLoading ? "…" : totalObs}</span>
          <span className="stat-label">Observations</span>
        </div>
      </div>

      {error && <p className="banner-error">{error}</p>}

      <div className="card">
        <h3 className="section-title plain">All patients</h3>

        {loading && patients.length === 0 && <p className="hint">Loading patients…</p>}

        {!loading && patients.length === 0 && (
          <p className="hint">No patients yet. Submit one from "New patient".</p>
        )}

        {patients.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Gender</th>
                <th>DOB</th>
                <th>Findings</th>
                <th>Last update</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {patients.map((p, idx) => {
                const obs = p.id ? obsByPatient[p.id] : undefined;
                const findings =
                  !p.id || obs === undefined
                    ? "—"
                    : obs === "loading"
                      ? "…"
                      : obs.length === 0
                        ? "—"
                        : obs.map((o) => observationLabel(o)).join(", ");
                return (
                  <tr key={p.id ?? `row-${idx}`}>
                    <td>
                      <button
                        type="button"
                        className="link"
                        onClick={() => p.id && onOpenPatient(p.id)}
                      >
                        {patientName(p)}
                      </button>
                    </td>
                    <td>{p.gender ?? "—"}</td>
                    <td>{p.birthDate ?? "—"}</td>
                    <td>{findings}</td>
                    <td>{formatDateTime(p.meta?.lastUpdated)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn small"
                        onClick={() => p.id && onOpenPatient(p.id)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
