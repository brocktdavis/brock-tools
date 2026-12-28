import { useEffect, useId, useRef, type ReactNode } from "react";

import "./Dialog.css";

type DialogProps = {
  title: string;
  /** Called when the dialog closes, including with Escape. */
  onClose: () => void;
  children: ReactNode;
};

/** A modal that is open for as long as it's rendered. */
export const Dialog = ({ title, onClose, children }: DialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog className="dialog" ref={dialogRef} aria-labelledby={titleId} onClose={onClose}>
      <h2 className="dialog-title" id={titleId}>{title}</h2>
      {children}
    </dialog>
  );
};
