export type MaterialCategory = 'notes' | 'pyq';

export interface StudyMaterial {
  id: string;
  title: string;
  description: string;
  category: MaterialCategory;
  originalFileName: string;
  mimeType: 'application/pdf';
  sizeBytes: number;
  secureUrl: string;
  subjectId: string;
  subject: { id: string; name: string; code: string } | null;
  unitId: string | null;
  unit: { id: string; unitNumber: number; name: string } | null;
  uploadedAt: string | null;
}

export interface MaterialsListResponse {
  items: StudyMaterial[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
