import { useRef, useState } from "react";
import { FOOT_SLOTS, type FootImagesForm as FootImagesValue, type FootSlotId } from "../types/forms";
import { uploadImage } from "../firebase/storage";
import { isFirebaseConfigured } from "../firebase/config";

interface Props {
  value: FootImagesValue;
  onChange: (next: FootImagesValue) => void;
}

type SlotState = "idle" | "uploading" | "error";

export function FootImagesForm({ value, onChange }: Props) {
  const [slotState, setSlotState] = useState<Record<FootSlotId, SlotState>>({
    leftFront: "idle",
    leftSole: "idle",
    leftMedial: "idle",
    rightFront: "idle",
    rightSole: "idle",
    rightMedial: "idle",
  });
  const [slotError, setSlotError] = useState<Record<FootSlotId, string | null>>({
    leftFront: null,
    leftSole: null,
    leftMedial: null,
    rightFront: null,
    rightSole: null,
    rightMedial: null,
  });

  const configured = isFirebaseConfigured();

  const handlePick = async (slot: FootSlotId, file: File) => {
    setSlotState((s) => ({ ...s, [slot]: "uploading" }));
    setSlotError((e) => ({ ...e, [slot]: null }));
    try {
      const uploaded = await uploadImage(file, slot);
      onChange({ ...value, [slot]: uploaded });
      setSlotState((s) => ({ ...s, [slot]: "idle" }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      setSlotError((e) => ({ ...e, [slot]: msg }));
      setSlotState((s) => ({ ...s, [slot]: "error" }));
    }
  };

  const handleRemove = (slot: FootSlotId) => {
    const next = { ...value };
    delete next[slot];
    onChange(next);
    setSlotError((e) => ({ ...e, [slot]: null }));
    setSlotState((s) => ({ ...s, [slot]: "idle" }));
  };

  return (
    <section className="section">
      <h3 className="section-title plain">Foot Images</h3>
      <p className="hint">Capture clear images of the front and sole views for both feet.</p>

      {!configured && (
        <p className="banner-error">
          Firebase Storage is not configured. Set VITE_FIREBASE_* in <code>.env.local</code> to enable uploads.
        </p>
      )}

      <div className="foot-grid">
        {FOOT_SLOTS.map((slot) => (
          <FootSlot
            key={slot.id}
            slot={slot.id}
            label={slot.label}
            image={value[slot.id]}
            state={slotState[slot.id]}
            error={slotError[slot.id]}
            disabled={!configured}
            onPick={handlePick}
            onRemove={handleRemove}
          />
        ))}
      </div>
    </section>
  );
}

interface SlotProps {
  slot: FootSlotId;
  label: string;
  image: FootImagesValue[FootSlotId];
  state: SlotState;
  error: string | null;
  disabled: boolean;
  onPick: (slot: FootSlotId, file: File) => void;
  onRemove: (slot: FootSlotId) => void;
}

function FootSlot({ slot, label, image, state, error, disabled, onPick, onRemove }: SlotProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const triggerPick = () => {
    if (disabled || state === "uploading") return;
    inputRef.current?.click();
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) onPick(slot, f);
    e.target.value = "";
  };

  return (
    <div className="foot-slot">
      <div className="foot-slot-label">{label}</div>

      <button
        type="button"
        className={`foot-dropzone${image ? " has-image" : ""}${disabled ? " disabled" : ""}`}
        onClick={triggerPick}
        disabled={disabled || state === "uploading"}
      >
        {image ? (
          <img src={image.url} alt={label} className="foot-thumb" />
        ) : state === "uploading" ? (
          <div className="foot-zone-text">
            <div className="foot-zone-icon">⏳</div>
            <div>Uploading…</div>
          </div>
        ) : (
          <div className="foot-zone-text">
            <div className="foot-zone-icon">📷</div>
            <div>Click to upload or capture</div>
            <div className="foot-zone-sub">Place foot clearly in frame.</div>
          </div>
        )}
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={onFile}
        hidden
      />

      {error && <div className="field-err">{error}</div>}

      {image && state !== "uploading" && (
        <button type="button" className="link foot-remove" onClick={() => onRemove(slot)}>
          Remove
        </button>
      )}
    </div>
  );
}
