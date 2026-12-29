"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import { Maximize2, X } from "lucide-react";

type ProjectImage = { src: string; alt: string; width: number; height: number };

export function ProjectImagePreview({ name, image }: { name: string; image: ProjectImage }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const [previewOpen, setPreviewOpen] = useState(false);

  function open() {
    if (!dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    setPreviewOpen(true);
  }

  function close() {
    dialog.current?.close();
  }

  return <div className="independent-project-media">
    <button className="project-image-trigger" type="button" ref={trigger} onClick={open} aria-haspopup="dialog" aria-label={`View full-screen image of ${name}`}>
      <Image className="home-project-image" src={image.src} alt={image.alt} width={image.width} height={image.height} unoptimized />
      <span className="project-image-action"><Maximize2 size={16} aria-hidden="true" /> View full image</span>
    </button>
    <dialog className="project-image-dialog" ref={dialog} aria-labelledby={headingId} onClose={() => { setPreviewOpen(false); trigger.current?.focus({ preventScroll: true }); }}>
      <div className="project-image-dialog-shell">
        <header className="project-image-dialog-header">
          <h2 id={headingId}>{name} — project preview</h2>
          <button type="button" className="project-image-close" onClick={close} aria-label="Close full-screen image"><X size={23} aria-hidden="true" /></button>
        </header>
        <div className="project-image-dialog-stage" onClick={event => { if (event.target === event.currentTarget) close(); }}>
          {previewOpen && <Image src={image.src} alt={image.alt} width={image.width} height={image.height} unoptimized />}
        </div>
      </div>
    </dialog>
  </div>;
}
