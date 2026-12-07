export type Certification = {
  title: string;
  issuer: string;
  credentialId: string;
  verificationUrl: `https://verify.skilljar.com/c/${string}`;
  image: { src: string; width: number; height: number; alt: string };
};

const certificates = [
  { title: "Claude Code in Action", credentialId: "ffcy4sswocuw" },
  { title: "Claude Code 101", credentialId: "orffzpv25krz" },
  { title: "AI Fluency: Framework & Foundations", credentialId: "x8j9okdobxzj" },
] as const;

export const aiCertifications: readonly Certification[] = certificates.map(({ title, credentialId }) => ({
  title,
  issuer: "Anthropic",
  credentialId,
  verificationUrl: `https://verify.skilljar.com/c/${credentialId}`,
  image: {
    src: `/images/certificates/${credentialId}.webp`,
    width: 1600,
    height: 1237,
    alt: `Original Anthropic certificate of completion for ${title}, awarded to Chamika Dilshan.`,
  },
}));
