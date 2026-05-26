import { useEffect, useState } from "react";
import { FhirApiClient, FhirObservation, FhirPatient } from "../fhir/FhirApiClient";
import {
  formatDateTime,
  observationLabel,
  observationValue,
  patientName,
  patientSummary,
} from "../fhir/format";

interface Props {
  client: FhirApiClient;
  patientId: string;
  onBack: () => void;
}

export function PatientDetail({ client, patientId, onBack }: Props) {
  const [patient, setPatient] = useState<FhirPatient | null>(null);
  const [observations, setObservations] = useState<FhirObservation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      setPatient(null);
      setObservations([]);

      const [pRes, oRes] = await Promise.all([
        client.getPatient(patientId),
        client.getObservationsForPatient(patientId),
      ]);

      if (cancelled) return;

      if (!pRes.ok) setError(pRes.error ?? "Failed to load patient");
      else setPatient(pRes.data);

      if (oRes.ok && oRes.data?.entry) {
        setObservations(oRes.data.entry.map((e) => e.resource));
      }
      setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [client, patientId]);

  return (
    <>
      <div className="page-header">
        <button type="button" className="link" onClick={onBack}>
          ← Back to dashboard
        </button>
      </div>

      {loading && <p className="hint">Loading patient…</p>}
      {error && <p className="banner-error">{error}</p>}

      {patient && (
        <>
          <div className="card">
            <h1 className="page-title">{patientName(patient)}</h1>
            <p className="hint">{patientSummary(patient)}</p>
            <p className="hint">
              ID <code>{patient.id}</code> ·{" "}
              <a
                href={`${client.baseUrl}/Patient/${patient.id}`}
                target="_blank"
                rel="noreferrer"
              >
                open on server
              </a>
            </p>
          </div>

          <div className="card">
            <h3 className="section-title plain">
              Observations ({observations.length})
            </h3>
            {observations.length === 0 ? (
              <p className="hint">No observations recorded.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Finding</th>
                    <th>Value</th>
                    <th>Effective</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {observations.map((o) => (
                    <tr key={o.id}>
                      <td>{observationLabel(o)}</td>
                      <td>{observationValue(o)}</td>
                      <td>{formatDateTime(o.effectiveDateTime)}</td>
                      <td>{o.status ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </>
  );
}
