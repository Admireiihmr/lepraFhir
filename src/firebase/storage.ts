import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { getFirebaseStorage } from "./config";

export interface UploadedImage {
  url: string;
  contentType: string;
  path: string;
}

const FOLDER = "fhirPatients";

function safeId(): string {
  return (crypto as Crypto & { randomUUID?: () => string }).randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function extensionFor(file: File): string {
  const dot = file.name.lastIndexOf(".");
  if (dot >= 0 && dot < file.name.length - 1) return file.name.slice(dot);
  if (file.type === "image/jpeg") return ".jpg";
  if (file.type === "image/png") return ".png";
  if (file.type === "image/webp") return ".webp";
  return "";
}

export async function uploadImage(file: File, slot: string): Promise<UploadedImage> {
  const storage = getFirebaseStorage();
  const path = `${FOLDER}/${slot}/${safeId()}${extensionFor(file)}`;
  const r = ref(storage, path);
  const snap = await uploadBytes(r, file, { contentType: file.type });
  const url = await getDownloadURL(r);
  return { url, contentType: snap.metadata.contentType ?? file.type, path };
}
