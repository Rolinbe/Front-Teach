// src/api/cloudinary.ts

import { translate, tr } from "@/lib/i18n";

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

// ─────────────────────────────────────────────
// ERREUR
// ─────────────────────────────────────────────

export class CloudinaryError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "CloudinaryError";
  }
}

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  format: string;
  bytes: number;
  tailleMo: number;
  dureeSecondes: number | null; // présent pour vidéo/audio
  mimeType: string;
}

export interface CloudinaryImageUploadResult {
  url: string;
  publicId: string;
  format: string;
  bytes: number;
  tailleMo: number;
  width: number;
  height: number;
}

// Recadrage Cloudinary centré sur le visage + format/webp/avif optimisé,
// pour une photo de profil toujours présentable (carré, crop_face).
export function getOptimizedImageUrl(
  url: string | null | undefined,
  options: { width?: number; height?: number } = {},
): string | null {
  if (!url) return null;

  const marker = "/image/upload/";
  const idx = url.indexOf(marker);
  if (idx === -1) return url;

  const rest = url.slice(idx + marker.length);
  const firstSegment = rest.split("/")[0];
  if (firstSegment.includes("_")) return url;

  const width = options.width ?? 400;
  const height = options.height ?? 400;
  const transformation = `w_${width},h_${height},c_fill,g_face,f_auto,q_auto`;

  return `${url.slice(0, idx + marker.length)}${transformation}/${rest}`;
}

// ─────────────────────────────────────────────
// UPLOAD AVEC PROGRESSION
// ─────────────────────────────────────────────

export function uploadVideoToCloudinary(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<CloudinaryUploadResult> {
  return new Promise((resolve, reject) => {
    if (!CLOUD_NAME || !UPLOAD_PRESET) {
      reject(new CloudinaryError("Configuration Cloudinary manquante (variables d'environnement)"));
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", UPLOAD_PRESET);
    formData.append("resource_type", "video");

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let data: any = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        reject(new CloudinaryError(translate("Réponse invalide de Cloudinary")));
        return;
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new CloudinaryError(tr(data?.error?.message) || translate("Échec de l'upload"), xhr.status));
        return;
      }

      resolve({
        url: data.secure_url,
        publicId: data.public_id,
        format: data.format,
        bytes: data.bytes,
        tailleMo: Number((data.bytes / (1024 * 1024)).toFixed(2)),
        dureeSecondes: data.duration ? Math.round(data.duration) : null,
        mimeType: `video/${data.format}`,
      });
    };

    xhr.onerror = () => reject(new CloudinaryError(translate("Erreur réseau pendant l'upload")));

    xhr.send(formData);
  });
}

export function uploadImageToCloudinary(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<CloudinaryImageUploadResult> {
  return new Promise((resolve, reject) => {
    if (!CLOUD_NAME || !UPLOAD_PRESET) {
      reject(new CloudinaryError("Configuration Cloudinary manquante (variables d'environnement)"));
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", UPLOAD_PRESET);
    formData.append("resource_type", "image");

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let data: any = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        reject(new CloudinaryError(translate("Réponse invalide de Cloudinary")));
        return;
      }
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new CloudinaryError(tr(data?.error?.message) || translate("Échec de l'upload"), xhr.status));
        return;
      }
      resolve({
        url: data.secure_url,
        publicId: data.public_id,
        format: data.format,
        bytes: data.bytes,
        tailleMo: Number((data.bytes / (1024 * 1024)).toFixed(2)),
        width: data.width,
        height: data.height,
      });
    };

    xhr.onerror = () => reject(new CloudinaryError(translate("Erreur réseau pendant l'upload")));
    xhr.send(formData);
  });
}

// ─────────────────────────────────────────────
// UPLOAD GÉNÉRIQUE (PDF, AUDIO, SLIDES, TEXTE...)
// ─────────────────────────────────────────────

export type CloudinaryResourceType = "image" | "video" | "raw" | "auto";

// Détermine le resource_type Cloudinary en fonction du fichier :
//  - PDF  → "image"  (Cloudinary le rend prévisualisable dans un iframe)
//  - audio → "video" (Cloudinary stocke l'audio sous resource_type video)
//  - vidéo → "video"
//  - image → "image"
//  - autres (ppt, pptx, doc, docx, ...) → "raw"
export function resolveCloudinaryResourceType(file: File): CloudinaryResourceType {
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "video";
  if (file.type === "application/pdf") return "image";
  if (file.type.startsWith("image/")) return "image";

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (["ppt", "pptx", "odp", "doc", "docx", "zip", "txt"].includes(ext)) return "raw";
  return "raw";
}

export function uploadFileToCloudinary(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<CloudinaryUploadResult> {
  return new Promise((resolve, reject) => {
    if (!CLOUD_NAME || !UPLOAD_PRESET) {
      reject(new CloudinaryError("Configuration Cloudinary manquante (variables d'environnement)"));
      return;
    }

    const resourceType = resolveCloudinaryResourceType(file);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", UPLOAD_PRESET);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let data: {
        secure_url?: string;
        public_id?: string;
        format?: string;
        bytes?: number;
        duration?: number;
        width?: number;
        height?: number;
        error?: { message?: string };
      } | null = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        reject(new CloudinaryError(translate("Réponse invalide de Cloudinary")));
        return;
      }
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new CloudinaryError(tr(data?.error?.message) || translate("Échec de l'upload"), xhr.status));
        return;
      }
      if (!data?.secure_url || !data.public_id) {
        reject(new CloudinaryError(translate("Réponse Cloudinary incomplète")));
        return;
      }
      const bytes = data.bytes ?? 0;
      resolve({
        url: data.secure_url,
        publicId: data.public_id,
        format: data.format ?? "",
        bytes,
        tailleMo: Number((bytes / (1024 * 1024)).toFixed(2)),
        dureeSecondes: data.duration ? Math.round(data.duration) : null,
        mimeType: file.type || "application/octet-stream",
      });
    };

    xhr.onerror = () => reject(new CloudinaryError(translate("Erreur réseau pendant l'upload")));
    xhr.send(formData);
  });
}
