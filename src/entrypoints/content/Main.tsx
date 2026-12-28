import { useState, type MouseEvent } from "react";

import DownloadIcon from "@/assets/download.svg?react";
import { ExportDialog } from "@/features/export/ExportDialog";
import type { WordEntry } from "@/features/export/types";

import { getWordEntry } from "./naver";

export const Content = () => {
  // Read when Export is clicked; the dialog is open while this is set
  const [ exportEntry, setExportEntry ] = useState<WordEntry | null>(null);

  const onClickExport = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setExportEntry(getWordEntry());
  };

  return (
    <>
      <button
        type="button"
        className="action-btn"
        onClick={onClickExport} 
      >
        <DownloadIcon />
        Export
      </button>
      {exportEntry && (
        <ExportDialog entry={exportEntry} onClose={() => setExportEntry(null)} />
      )}
    </>
  );
};