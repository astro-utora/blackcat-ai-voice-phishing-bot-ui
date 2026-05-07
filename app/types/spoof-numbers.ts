export interface SpoofNumberRecord {
  spoof_number: string;
}

export interface SpoofNumberListResponse {
  spoof_numbers: SpoofNumberRecord[];
  total_count: number;
}
