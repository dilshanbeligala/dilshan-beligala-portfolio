"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, BadgeCheck, Maximize2, X } from "lucide-react";
import type { Certification } from "@/data/certifications";

export function CertificateCard({ certificate: cert }: { certificate: Certification }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [previewOpen, setPreviewOpen] = useState(false);
  const close = () => dialog.current?.close();
  const open = () => {
    if (status !== "ready" || !dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    setPreviewOpen(true);
  };

  return <li className="ai-credential ai-panel certificate-card" data-ai-reveal>
    <div className="certificate-media" data-status={status}>
      {status !== "error" && <button type="button" ref={trigger} className="certificate-preview" onClick={open} disabled={status !== "ready"} aria-label={`Preview full certificate: ${cert.title}`}>
        <Image src={cert.image.src} alt={cert.image.alt} width={cert.image.width} height={cert.image.height}
          sizes="(max-width: 760px) 85vw, (max-width: 1100px) 42vw, 28vw"
          onLoad={() => setStatus("ready")} onError={() => setStatus("error")} />
        {status === "ready" && <span className="certificate-expand"><Maximize2 size={16} aria-hidden="true" /> View certificate</span>}
      </button>}
      {status === "loading" && <span className="certificate-loading" role="status">Loading certificate preview…</span>}
      {status === "error" && <div className="certificate-unavailable"><BadgeCheck size={28} aria-hidden="true" /><p>Certificate preview unavailable.</p><a href={cert.verificationUrl} target="_blank" rel="noopener noreferrer">Open issuer credential <span className="sr-only">(opens in a new tab)</span></a></div>}
    </div>
    <div className="certificate-copy">
      <p className="ai-label"><BadgeCheck size={18} aria-hidden="true" /> Certificate of completion</p>
      <h4>{cert.title}</h4>
      <p className="ai-issuer">{cert.issuer}</p>
      <p className="certificate-id">Credential ID <span>{cert.credentialId}</span></p>
      <a className="text-link certificate-verify" href={cert.verificationUrl} target="_blank" rel="noopener noreferrer">Verify credential <ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only"> for {cert.title} (opens in a new tab)</span></a>
    </div>
    <dialog ref={dialog} className="certificate-dialog" aria-labelledby={headingId} onClose={() => { setPreviewOpen(false); trigger.current?.focus({ preventScroll: true }); }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div className="certificate-dialog-content">
        <header className="certificate-dialog-heading">
          <div><p className="ai-label">{cert.issuer}</p><h2 id={headingId}>{cert.title}</h2></div>
          <button type="button" className="certificate-close" onClick={close} aria-label="Close certificate preview"><X size={22} aria-hidden="true" /></button>
        </header>
        {previewOpen && <Image src={cert.image.src} alt={cert.image.alt} width={cert.image.width} height={cert.image.height} sizes="(max-width: 900px) 92vw, 900px" />}
        <a className="text-link" href={cert.verificationUrl} target="_blank" rel="noopener noreferrer">Verify credential <ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>
      </div>
    </dialog>
  </li>;
}
