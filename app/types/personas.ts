export interface PersonaRecord {
  id: string;
  name: string;
  avatar_id: string;
}

export interface PersonaListResponse {
  personas: PersonaRecord[];
  total_count: number;
}
