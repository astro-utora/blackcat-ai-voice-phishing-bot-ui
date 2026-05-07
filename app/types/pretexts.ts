export interface PretextRecord {
  id: string;
  objective: string;
}

export interface PretextListResponse {
  pretexts: PretextRecord[];
  total_count: number;
}
