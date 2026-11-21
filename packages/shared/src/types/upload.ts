export type FileCategory = 'video' | 'document' | 'image' | 'other';

export interface MediaUploadDTO {
  id: number;
  userId: number;
  originalName: string;
  storedFilename: string;
  fileUrl: string;
  mimeType: string;
  fileCategory: FileCategory;
  sizeBytes: number;
  createdAt: string;
}

export interface UploadFileResponse {
  id: number;
  url: string;
  filename: string;
  originalName: string;
  sizeBytes: number;
  mimeType: string;
  category: FileCategory;
}

export interface UploadListFilter {
  category?: FileCategory;
  page?: number;
  limit?: number;
}

