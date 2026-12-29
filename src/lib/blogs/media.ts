import { UPLOADS_DIR, uploadMediaAsset } from "@/lib/db/media";

export { UPLOADS_DIR };

export interface UploadedImageResult {
  id: string;
  url: string;
  width: number | null;
  height: number | null;
  sizeBytes: number;
  format: string;
  storage: "persistent-volume";
}

export async function processAndStoreImage(
  file: File,
  uploadedBy?: string | null
): Promise<UploadedImageResult> {
  const asset = await uploadMediaAsset(file, { uploadedBy });
  return {
    id: asset.id,
    url: asset.url,
    width: asset.width,
    height: asset.height,
    sizeBytes: asset.sizeBytes,
    format: asset.mimeType.replace("image/", ""),
    storage: "persistent-volume",
  };
}
