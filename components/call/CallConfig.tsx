import React, { useState, useEffect } from 'react';
import { Field, Select } from '../ui';
import { SpoofNumberRecord } from '../../app/types/spoof-numbers';
import { SampleCallRecord } from '../../app/types/sample-calls';

export interface CallInfo {
  phone_number: string;
  spoof_number?: string;
  pretext_id: string;
  persona_id: string;
  avatar_id: string;
  ivr_digits: string;
  lags: string;
}

interface CallConfigProps {
  onSelectionChange: (callInfo: CallInfo | null) => void;
  disabled?: boolean;
}

export const CallConfig: React.FC<CallConfigProps> = ({
  onSelectionChange,
  disabled = false,
}) => {
  const [sampleCalls, setSampleCalls] = useState<SampleCallRecord[]>([]);
  const [spoofNumbers, setSpoofNumbers] = useState<SpoofNumberRecord[]>([]);
  const [selectedSampleCall, setSelectedSampleCall] = useState<SampleCallRecord | null>(null);
  const [selectedSpoofNumber, setSelectedSpoofNumber] = useState<SpoofNumberRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch sample calls and spoof numbers from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch sample calls and spoof numbers in parallel
        const [sampleCallsResponse, spoofNumbersResponse] = await Promise.all([
          fetch('/api/call/samples'),
          fetch('/api/spoof-numbers')
        ]);
        
        if (!sampleCallsResponse.ok) {
          throw new Error(`Failed to fetch sample calls: ${sampleCallsResponse.status}`);
        }
        
        if (!spoofNumbersResponse.ok) {
          throw new Error(`Failed to fetch spoof numbers: ${spoofNumbersResponse.status}`);
        }
        
        const sampleCallsData = await sampleCallsResponse.json();
        const spoofNumbersData = await spoofNumbersResponse.json();
        
        setSampleCalls(sampleCallsData.samples || []);
        setSpoofNumbers(spoofNumbersData.spoof_numbers || []);
        
        setError(null);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch data');
        setSampleCalls([]);
        setSpoofNumbers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Update parent with current selections
  const updateParent = (sampleCall?: SampleCallRecord, spoofNumber?: SpoofNumberRecord) => {
    if (sampleCall) {
      onSelectionChange({
        phone_number: sampleCall.phone_number,
        spoof_number: spoofNumber?.spoof_number,
        pretext_id: sampleCall.default_pretext,
        persona_id: sampleCall.persona,
        avatar_id: sampleCall.avatar_id,
        ivr_digits: sampleCall.ivr_digits,
        lags: sampleCall.lags,
      });
    } else {
      onSelectionChange(null);
    }
  };

  // Auto-update parent when selections change
  useEffect(() => {
    if (selectedSampleCall) {
      updateParent(selectedSampleCall, selectedSpoofNumber || undefined);
    }
  }, [selectedSampleCall, selectedSpoofNumber]);

  // Handle sample call selection
  const handleSampleCallSelect = (sampleCallRecord: SampleCallRecord) => {
    setSelectedSampleCall(sampleCallRecord);
  };

  // Handle spoof number selection
  const handleSpoofNumberSelect = (spoofNumberRecord: SpoofNumberRecord) => {
    setSelectedSpoofNumber(spoofNumberRecord);
  };

  // Helper function to format text from snake_case to Title Case
  const formatText = (text: string): string => {
    return text
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  // Helper function to format persona with dash separator
  const formatPersona = (persona: string): string => {
    const words = persona.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1));
    if (words.length > 1) {
      return `${words[0]} - ${words.slice(1).join(' ')}`;
    }
    return words[0];
  };

  // Render function for dropdown options (more detailed)
  const renderSampleCallOption = (option: SampleCallRecord) => {
    return (
      <div className="py-1">
        <div className="font-medium text-gray-900">
          {formatPersona(option.persona)} • {option.phone_number}
        </div>
        <div className="text-sm text-gray-600 mt-1">
          IVR: {option.ivr_digits} | Pretext: {formatText(option.default_pretext)}
        </div>
      </div>
    );
  };

  // Render function for selected value display (more compact)
  const renderSampleCallDisplay = (option: SampleCallRecord) => {
    return `${formatPersona(option.persona)} • ${option.phone_number}`;
  };

  return (
    <div className="w-full space-y-5">
      <Field label="Sample Call">
        {loading ? (
          <div className="p-2 text-gray-500">Loading sample calls...</div>
        ) : error ? (
          <div className="p-2 text-red-500">Error: {error}</div>
        ) : (
          <Select
            isSelected={(option) => option.phone_number === selectedSampleCall?.phone_number && option.persona === selectedSampleCall?.persona}
            options={sampleCalls}
            placeholder={sampleCalls.length > 0 ? "Select a sample call" : "No sample calls available"}
            renderOption={(option) => renderSampleCallOption(option)}
            value={selectedSampleCall ? renderSampleCallDisplay(selectedSampleCall) : ''}
            onSelect={disabled ? () => {} : handleSampleCallSelect}
          />
        )}
      </Field>
      
      <Field label="Spoof Number (Optional)">
        {loading ? (
          <div className="p-2 text-gray-500">Loading spoof numbers...</div>
        ) : error ? (
          <div className="p-2 text-red-500">Error: {error}</div>
        ) : (
          <Select
            isSelected={(option) => option.spoof_number === selectedSpoofNumber?.spoof_number}
            options={spoofNumbers}
            placeholder={spoofNumbers.length > 0 ? "Select a spoof number (optional)" : "No spoof numbers available"}
            renderOption={(option) => option.spoof_number}
            value={selectedSpoofNumber ? selectedSpoofNumber.spoof_number : ''}
            onSelect={disabled ? () => {} : handleSpoofNumberSelect}
          />
        )}
      </Field>
    </div>
  );
};