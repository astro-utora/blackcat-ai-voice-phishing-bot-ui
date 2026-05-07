import React, { useState, useEffect } from "react";
import {
  AvatarQuality,
  StartAvatarRequest,
} from "@heygen/streaming-avatar";

import { Select, Field } from "../ui";
import { PersonaRecord } from "../../app/types/personas";

interface AvatarConfigProps {
  onConfigChange: (config: StartAvatarRequest) => void;
  config: StartAvatarRequest;
}

export const AvatarConfig: React.FC<AvatarConfigProps> = ({
  onConfigChange,
  config,
}) => {
  const [personas, setPersonas] = useState<PersonaRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch personas from API
  useEffect(() => {
    const fetchPersonas = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/personas');
        
        if (!response.ok) {
          throw new Error(`Failed to fetch personas: ${response.status}`);
        }
        
        const data = await response.json();
        setPersonas(data.personas || []);
        setError(null);
      } catch (err) {
        console.error('Error fetching personas:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch personas');
        setPersonas([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPersonas();
  }, []);

  const onChange = <T extends keyof StartAvatarRequest>(
    key: T,
    value: StartAvatarRequest[T],
  ) => {
    onConfigChange({ ...config, [key]: value });
  };

  const currentAvatar = personas.find(persona => persona.avatar_id === config.avatarName);

  return (
    <div className="w-full space-y-5">
      <Field label="Avatar">
        {loading ? (
          <div className="p-2 text-gray-500">Loading personas...</div>
        ) : error ? (
          <div className="p-2 text-red-500">Error: {error}</div>
        ) : (
          <Select
            isSelected={(option) => option.avatar_id === config.avatarName}
            options={personas}
            placeholder={personas.length > 0 ? "Select Avatar" : "No personas available"}
            renderOption={(option) => option.name}
            value={currentAvatar?.name}
            onSelect={(option) => onChange("avatarName", option.avatar_id)}
          />
        )}
      </Field>
      <Field label="Avatar Quality">
        <Select
          isSelected={(option) => option === config.quality}
          options={Object.values(AvatarQuality)}
          renderOption={(option) => option}
          value={config.quality}
          onSelect={(option) => onChange("quality", option)}
        />
      </Field>
    </div>
  );
};
