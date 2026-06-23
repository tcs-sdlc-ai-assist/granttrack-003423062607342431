export type ExportType = 'audit' | 'board_packet';

export type ExportStatus = 'queued' | 'processing' | 'completed' | 'failed';

export interface DataExport {
  id: string;
  cycle_id: string;
  export_type: ExportType;
  requested_by: string;
  status: ExportStatus;
  generated_at: string | null;
  download_url: string | null;
  created_at: string;
}

export interface ExportGenerateRequest {
  cycle_id: string;
  export_type: ExportType;
}
