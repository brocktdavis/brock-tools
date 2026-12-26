import { useState, type MouseEvent } from "react";

import { downloadAudioBlob, downloadAudioToBlob } from "@/utils/audioDownload";

import DownloadIcon from "@/assets/download.svg?react";
import { Menu } from "@/components/Menu";
import { isAnkiError } from "@/lib/anki/errors";
import { sendMessage } from "@/lib/messaging";
import { preferences } from "@/lib/storage/preferences";

const WORD_SPAN_SELECTOR = "span.u_word_dic";

export const Content = () => {
  const ankiPreferences = useStoredItem(preferences);

  const downloadAudio = async () => {
    const wordSpan = document.querySelector<HTMLElement>(WORD_SPAN_SELECTOR);
    const koreanWord = wordSpan?.textContent;
    if (!koreanWord) {
      throw new Error("Word could not be determined.");
    }

    const baseUrl = import.meta.env.WXT_AUDIO_API_BASE_URL;
    if (!baseUrl) {
      throw new Error("WXT_AUDIO_API_BASE_URL is not set in environment");
    }
    const audioUrl = new URL(`${baseUrl}${koreanWord}`);

    const blob = await downloadAudioToBlob(audioUrl);
    downloadAudioBlob(blob, koreanWord);
  };

  const exportToNote = async () => {
    const wordSpan = document.querySelector<HTMLElement>(WORD_SPAN_SELECTOR);
    const koreanWord = wordSpan?.textContent;
    if (!koreanWord) {
      throw new Error("Word could not be determined.");
    }

    const fields = {
      "Korean": koreanWord,
      "Homonym Index": null,
      "English": "<TODO>",
      "Origin": "<TODO>",
      "Audio": "<TODO>",
      "Image": null,
      "Notes": null,
      "Reference Link": window.location.href,
    };

    if (!ankiPreferences?.defaultNoteTypeId || !ankiPreferences.defaultDeckId) {
      console.log('No deck or no note type!');
      return;
    }

    try {
      await sendMessage("createNote", {
        noteTypeId: ankiPreferences.defaultNoteTypeId,
        deckId: ankiPreferences.defaultDeckId,
        fields,
      });
    } catch (error) {
      // TODO: show these in the export dialog
      if (isAnkiError(error) && error.kind === "unreachable") {
        console.error("Could not connect to Anki. Is it running?", error);
      } else if (isAnkiError(error) && error.kind === "rejected") {
        console.error(`Anki rejected the note: ${error.message}`, error);
      } else {
        console.error("Could not create the note.", error);
      }
    }
  };

  const onClickDownload = async (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    downloadAudio();
  };

  const onClickExport = async (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    exportToNote();
  };

  return (
    <>
      <button
        type="button"
        className="action-btn"
        onClick={onClickDownload} 
      >
        <DownloadIcon />
        Download
      </button>
      <button
        type="button"
        className="action-btn"
        onClick={onClickExport} 
      >
        <DownloadIcon />
        Export
      </button>
      <Menu label="Open" menuContent={<span>Hello</span>} />
    </>
  );
};