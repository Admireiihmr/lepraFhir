import { useEffect, useState } from "react";
import { FhirApiClient, FhirMedia, FhirObservation, FhirPatient } from "../fhir/FhirApiClient";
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
  const [media, setMedia] = useState<FhirMedia[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      setPatient(null);
      setObservations([]);
      setMedia([]);

      const [pRes, oRes, mRes] = await Promise.all([
        client.getPatient(patientId),
        client.getObservationsForPatient(patientId),
        client.getMediaForPatient(patientId),
      ]);

      if (cancelled) return;

      if (!pRes.ok) setError(pRes.error ?? "Failed to load patient");
      else setPatient(pRes.data);

      if (oRes.ok && oRes.data?.entry) {
        setObservations(oRes.data.entry.map((e) => e.resource));
      }

      if (mRes.ok && mRes.data?.entry) {
        setMedia(mRes.data.entry.map((e) => e.resource));
      }
      setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [client, patientId]);

  const measurements = observations.filter((o) => o.valueQuantity);
  const findings = observations.filter((o) => !o.valueQuantity);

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
              Foot measurements ({measurements.length})
            </h3>
            {measurements.length === 0 ? (
              <p className="hint">No measurements recorded.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Measurement</th>
                    <th>Value</th>
                    <th>Effective</th>
                  </tr>
                </thead>
                <tbody>
                  {measurements.map((o) => (
                    <tr key={o.id}>
                      <td>{observationLabel(o)}</td>
                      <td>{observationValue(o)}</td>
                      <td>{formatDateTime(o.effectiveDateTime)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="card">
            <h3 className="section-title plain">
              Findings ({findings.length})
            </h3>
            {findings.length === 0 ? (
              <p className="hint">No findings recorded.</p>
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
                  {findings.map((o) => (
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

          <div className="card">
            <h3 className="section-title plain">
              Foot images ({media.length})
            </h3>
            {media.length === 0 ? (
              <p className="hint">No images uploaded.</p>
            ) : (
              <div className="media-grid">
                {media.map((m) => {
                  const url = m.content?.url;
                  const title =
                    m.content?.title ?? m.bodySite?.text ?? "Foot image";
                  return (
                    <figure key={m.id} className="media-tile">
                      {url ? (
                        <a href={url} target="_blank" rel="noreferrer">
                          <img
                            src={url}
                            alt={title}
                            className="media-thumb"
                            loading="lazy"
                          />
                        </a>
                      ) : (
                        <div className="media-thumb media-thumb-missing">
                          (no preview)
                        </div>
                      )}
                      <figcaption className="media-caption">{title}</figcaption>
                    </figure>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
