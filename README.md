# FHIR Bundle Dashboard

React + TypeScript dashboard that captures patient, provider/center and a diabetes-related
observation, packages them into a valid FHIR R4 `Bundle` (transaction or collection) and
POSTs the bundle to a FHIR R4 server (default: the Medblocks FHIR bootcamp sandbox).

## Tech stack

- React 18 + TypeScript
- Vite (dev server / bundler)
- axios (HTTP)
- No external state library — plain React `useState`

## Project layout

```
src/
  components/
    PatientForm.tsx         # name, gender, DOB
    ProviderForm.tsx        # Practitioner | Organization (name, state, district)
    ObservationForm.tsx     # diabetes observation (LOINC + UCUM coded)
    BundlePreview.tsx       # JSON + server response panel
  fhir/
    codes.ts                # LOINC + UCUM mappings for diabetes observations
    FhirBundleBuilder.ts    # buildFhirBundleFromForm()
    FhirApiClient.ts        # POST /, GET /metadata
  utils/
    validation.ts           # basic client-side validation
  types/forms.ts            # form types
  example.ts                # sample data + runExample()
  App.tsx                   # dashboard
  main.tsx                  # entry
```

## Getting started

```bash
npm install
cp .env.example .env        # optional — override VITE_FHIR_BASE_URL
npm run dev                 # http://localhost:5173
```

`VITE_FHIR_BASE_URL` defaults to `https://fhir-bootcamp.medblocks.com/fhir`. The base URL
field in the dashboard is editable at runtime — useful when pointing at a local HAPI server
to avoid CORS issues.

### Scripts

- `npm run dev` — start Vite dev server
- `npm run build` — typecheck + production build to `dist/`
- `npm run preview` — preview the production build
- `npm run typecheck` — `tsc --noEmit`

## Data mapping

| Form field                    | FHIR location                                                            |
| ----------------------------- | ------------------------------------------------------------------------ |
| Patient.givenName / family    | `Patient.name[0].given[0]` / `Patient.name[0].family`                    |
| Patient.gender                | `Patient.gender` (`male`/`female`/`other`/`unknown`)                     |
| Patient.birthDate             | `Patient.birthDate` (YYYY-MM-DD)                                         |
| Provider.kind                 | resource type: `Practitioner` or `Organization`                          |
| Provider.name                 | `Practitioner.name[0].text` or `Organization.name`                       |
| Provider.state / district     | `address[0].state` / `address[0].district`                               |
| Observation.kind              | `Observation.code.coding[0]` — LOINC                                     |
| Observation.value             | `Observation.valueQuantity.value` (UCUM unit auto-applied)               |
| Observation.effectiveDateTime | `Observation.effectiveDateTime`                                          |
| (auto)                        | `Observation.subject` → Patient · `Observation.performer` → Provider     |

### LOINC codes used

| Kind                  | LOINC    | Unit  |
| --------------------- | -------- | ----- |
| Fasting glucose       | 1558-6   | mg/dL |
| Random glucose        | 2345-7   | mg/dL |
| Post-prandial glucose | 87422-2  | mg/dL |
| HbA1c                 | 4548-4   | %     |

## Programmatic usage

```ts
import { buildFhirBundleFromForm } from "./src/fhir/FhirBundleBuilder";
import { FhirApiClient } from "./src/fhir/FhirApiClient";

const bundle = buildFhirBundleFromForm({
  patient: { givenName: "Aarav", familyName: "Sharma", gender: "male", birthDate: "1985-04-12" },
  provider: { kind: "Organization", name: "Sunrise Diabetes Clinic", state: "Karnataka", district: "Bengaluru Urban" },
  observation: { kind: "fasting-glucose", value: "126", effectiveDateTime: "2026-05-25T08:30" },
});

const client = new FhirApiClient("https://fhir-bootcamp.medblocks.com/fhir");
const result = await client.postBundle(bundle);
console.log(result.status, result.data);
```

See [`src/example.ts`](src/example.ts) for a ready-to-run version.

## Bundle shape (example)

```jsonc
{
  "resourceType": "Bundle",
  "type": "transaction",
  "entry": [
    {
      "fullUrl": "urn:uuid:…",
      "resource": { "resourceType": "Patient", "name": [...], "gender": "male", "birthDate": "1985-04-12" },
      "request": { "method": "POST", "url": "Patient" }
    },
    {
      "fullUrl": "urn:uuid:…",
      "resource": { "resourceType": "Organization", "name": "Sunrise Diabetes Clinic", "address": [...] },
      "request": { "method": "POST", "url": "Organization" }
    },
    {
      "fullUrl": "urn:uuid:…",
      "resource": {
        "resourceType": "Observation",
        "status": "final",
        "code": { "coding": [{ "system": "http://loinc.org", "code": "1558-6", ... }] },
        "subject": { "reference": "urn:uuid:…patient" },
        "performer": [{ "reference": "urn:uuid:…provider", "type": "Organization" }],
        "valueQuantity": { "value": 126, "unit": "mg/dL", "system": "http://unitsofmeasure.org", "code": "mg/dL" },
        "effectiveDateTime": "2026-05-25T08:30:00.000Z"
      },
      "request": { "method": "POST", "url": "Observation" }
    }
  ]
}
```

Cross-resource links use `urn:uuid:` references inside the bundle so the server resolves them
when committing the transaction.

## CORS notes

- The Medblocks sandbox at `https://fhir-bootcamp.medblocks.com/fhir/` is configured for browser
  access, so the dashboard can POST directly from `localhost`.
- For other servers (e.g. a self-hosted HAPI) you may need to either enable CORS on the server,
  or add a Vite dev proxy in `vite.config.ts`:

  ```ts
  server: {
    proxy: {
      "/fhir": { target: "http://localhost:8080", changeOrigin: true, rewrite: (p) => p.replace(/^\/fhir/, "/fhir") }
    }
  }
  ```

  Then set `VITE_FHIR_BASE_URL=/fhir`.

## Response handling

`FhirApiClient.postBundle` returns `{ ok, status, data, error? }`. The dashboard surfaces:

- HTTP status code
- The full server payload (a FHIR `Bundle` of type `transaction-response` on success, or an
  `OperationOutcome` on failure)
- A human-readable error message for network / non-2xx responses
