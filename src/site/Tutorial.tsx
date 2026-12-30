const at = (f: string) => `${import.meta.env.BASE_URL}case/${f}`;

/** The narrated CRM tour, with captions for anyone watching without sound. */
export function Tutorial() {
  return (
    <video className="tutorial" src={at('tutorial.mp4')} poster={at('tutorial-cover.jpg')} controls playsInline preload="none" aria-label="Narrated tour of the CRM">
      <track kind="captions" src={at('tutorial.vtt')} srcLang="en" label="English" />
    </video>
  );
}
