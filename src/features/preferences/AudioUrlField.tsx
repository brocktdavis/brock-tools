import { useState } from "react";

import { useStoredItem } from "@/hooks/useStoredItem";
import { audioBaseUrl } from "@/lib/storage/preferences";

type AudioUrlFieldProps = {
  onSave: (action: () => Promise<void>) => void;
};

export const AudioUrlField = ({ onSave }: AudioUrlFieldProps) => {
  const stored = useStoredItem(audioBaseUrl);
  const [ draft, setDraft ] = useState<string>(); // Storage updates too late to control the input
  const [ invalid, setInvalid ] = useState(false);

  return (
    <div>
      <label>
        Audio base URL (optional)
        <input
          type="url"
          placeholder="https://example.com/audio?text="
          aria-describedby="audio-url-hint"
          aria-invalid={invalid}
          value={draft ?? stored ?? ""}
          onChange={(e) => {
            const text = e.target.value;
            setDraft(text);
            setInvalid(!e.target.validity.valid);
            onSave(() => audioBaseUrl.setValue(text.trim()));
          }}
        />
      </label>
      <p className="preferences-hint" id="audio-url-hint">
        To add audio to notes, enter the address of a service you're allowed to use. The word is
        added to the end, and the address must return an MP3.
      </p>
      {invalid && (
        <p className="preferences-error" role="alert">
          Enter a full address, starting with https:// or http://.
        </p>
      )}
    </div>
  );
};
