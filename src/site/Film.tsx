import { useRef, useState } from 'react';
import { Play } from 'lucide-react';

export function Film() {
  const ref = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const base = import.meta.env.BASE_URL;
  return (
    <section className="film" aria-label="Short film">
      <video ref={ref} src={`${base}film.mp4`} poster={`${base}film.jpg`} preload="none" playsInline muted controls={on} onEnded={() => { setOn(false); ref.current?.load(); }} />
      {!on && <button onClick={() => { setOn(true); void ref.current?.play(); }}><Play size={18} fill="currentColor" /> Watch the lamp come on, 12 seconds</button>}
    </section>
  );
}
