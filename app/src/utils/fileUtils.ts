import { Platform } from "react-native";

/**
 * Standardizes local filesystem URIs across both iOS and Android 
 * for seamless injection into multipart/form-data boundaries.
 */
export const normalizeFileUri = (uri: string): string => {
  if (!uri) return "";
  if (Platform.OS === 'android') return uri;
  return uri.replace('file://', '');
};

const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  mov: 'video/mov',
  avi: 'video/avi',
  mkv: 'video/mkv',
};

/**
 * Constructs a React Native-compatible file object for standard multipart submissions.
 * Automatically deduces appropriate mime-types and ensures a valid filename extension
 * even for extensionless Android content:// URIs.
 */
export const prepareFileForUpload = (uri: string, fallbackName: string = 'file.jpg') => {
  const rawName = (uri.split('/').pop() || '').split('?')[0];
  let decodedName = rawName;
  try {
    decodedName = decodeURIComponent(rawName);
  } catch {
    decodedName = rawName;
  }

  const fallbackMatch = /\.([a-z0-9]+)$/i.exec(fallbackName);
  const fallbackExt = fallbackMatch ? fallbackMatch[1].toLowerCase() : 'jpg';
  const match = /\.([a-z0-9]+)$/i.exec(decodedName);
  const ext = match ? match[1].toLowerCase() : fallbackExt;
  const filename = (match ? decodedName : `${decodedName || 'file'}.${ext}`).replace(/[^a-z0-9._-]/gi, '_');
  const mime = MIME_BY_EXT[ext] || `image/${ext === 'jpg' ? 'jpeg' : ext}`;

  return {
    uri: normalizeFileUri(uri),
    type: mime,
    name: filename,
  } as any;
};
