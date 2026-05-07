export interface PhoneNumberRecord {
  phone_number: string;
}

export interface PhoneNumberListResponse {
  phone_numbers: PhoneNumberRecord[];
  total_count: number;
}
