export interface SampleCallRecord {
  persona: string;
  phone_number: string;
  ivr_digits: string;
  lags: string;
  avatar_id: string;
  default_pretext: string;
}

export interface SampleCallListResponse {
  samples: SampleCallRecord[];
  total_count: number;
}
