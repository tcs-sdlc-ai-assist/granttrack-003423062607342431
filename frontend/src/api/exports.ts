import { apiGet, apiPost } from './client';
import type { DataExport, ExportGenerateRequest } from '@/types/export';

export async function generateExport(data: ExportGenerateRequest): Promise<DataExport> {
  return apiPost<DataExport>('/api/v1/exports', data);
}

export async function getExportStatus(id: string): Promise<DataExport> {
  return apiGet<DataExport>(`/api/v1/exports/${id}`);
}
