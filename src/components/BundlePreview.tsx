import type { FhirBundle } from "../fhir/FhirBundleBuilder";

interface Props {
  bundle: FhirBundle | null;
  response: unknown;
  error: string | null;
  status: number | null;
  baseUrl: string;
}

interface CreatedResource {
  relative: string;
  status: string;
  url: string;
}

function extractCreated(response: unknown, baseUrl: string): CreatedResource[] {
  if (!response || typeof response !== "object") return [];
  const r = response as { resourceType?: string; entry?: Array<Record<string, unknown>> };
  if (r.resourceType !== "Bundle" || !Array.isArray(r.entry)) return [];

  const trimmed = baseUrl.replace(/\/$/, "");
  const out: CreatedResource[] = [];
  for (const entry of r.entry) {
    const resp = entry.response as { status?: string; location?: string } | undefined;
    const loc = resp?.location;
    if (!loc) continue;
    const relative = loc.replace(/\/_history\/.*$/, "");
    out.push({
      relative,
      status: resp?.status ?? "",
      url: `${trimmed}/${relative}`,
    });
  }
  return out;
}

export function BundlePreview({ bundle, response, error, status, baseUrl }: Props) {
  const created = extractCreated(response, baseUrl);
  if (!bundle && !response && !error) return null;

  return (
    <section className="result">
      {error && (
        <div className="result-error">
          <strong>Submission failed{status ? ` · HTTP ${status}` : ""}</strong>
          <p>{error}</p>
        </div>
      )}

      {created.length > 0 && (
        <div className="result-success">
          <strong>Saved to FHIR server{status ? ` · HTTP ${status}` : ""}</strong>
          <ul>
            {created.map((c) => (
              <li key={c.relative}>
                <code>{c.status}</code>{" "}
                <a href={c.url} target="_blank" rel="noreferrer">
                  {c.relative}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <details className="result-json">
        <summary>Bundle JSON</summary>
        {bundle && <pre className="json">{JSON.stringify(bundle, null, 2)}</pre>}
      </details>

      {response !== null && response !== undefined && (
        <details className="result-json">
          <summary>Server response</summary>
          <pre className="json">{JSON.stringify(response, null, 2)}</pre>
        </details>
      )}
    </section>
  );
}
