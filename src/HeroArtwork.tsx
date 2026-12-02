import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { mountHeroOrbits } from "./hero-orbits";
import { projects } from "./data/projects";

export function HeroArtwork({ revealProject }: { revealProject: () => void }) {
  const artworkRef = useRef<HTMLDivElement>(null);
  const rearRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  const orbits = useRef<ReturnType<typeof mountHeroOrbits>>(undefined);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const artwork = artworkRef.current;
    const rear = rearRef.current;
    const front = frontRef.current;
    if (!artwork || !rear || !front) return;
    const scene = mountHeroOrbits(artwork, rear, front);
    orbits.current = scene;
    return () => scene?.destroy();
  }, []);

  useEffect(() => {
    orbits.current?.setPaused(paused);
  }, [paused]);

  const toggleLabel = paused ? "Play hero animation" : "Pause hero animation";
  const MotionIcon = paused ? Play : Pause;

  return (
    <div className="hero-artwork" ref={artworkRef}>
      <div className="hero-artwork-scene" aria-hidden="true">
        <div className="hero-artwork-dial" />
        <canvas className="hero-artwork-orbits" ref={rearRef} width={480} height={480} />
        <div className="hero-artwork-shadow" />
        <div className="hero-artwork-core">
          <img
            src="/brand/rakibhq-hero-core.webp"
            width={960}
            height={960}
            decoding="async"
            alt=""
          />
        </div>
        <canvas className="hero-artwork-orbits" ref={frontRef} width={480} height={480} />
      </div>
      <nav className="hero-projects" aria-label="Featured project shortcuts">
        {projects.filter(project => project.showOnPersonal).slice(0, 3).map(project => (
          <a
            key={project.slug}
            href={`#project-${project.slug}`}
            onClick={event => {
              if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              const id = event.currentTarget.hash.slice(1);
              if (!document.getElementById(id)) revealProject();
              document.getElementById(id)?.focus({ preventScroll: true });
            }}
          >
            <img src={project.image} alt="" width="20" height="20" />
            <span>{project.name}</span>
          </a>
        ))}
      </nav>
      <button
        type="button"
        className="hero-artwork-toggle"
        aria-label={toggleLabel}
        title={toggleLabel}
        onClick={() => setPaused(value => !value)}
      >
        <MotionIcon size={13} aria-hidden="true" />
      </button>
    </div>
  );
}
