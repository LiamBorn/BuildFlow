/**
 * The help center (#help-center): six topics, a search that looks through all of them, and an
 * address for each topic (#help-center/prices). The words are in helpTopics.ts.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { HELP_TOPICS, helpHash, type HelpTopic } from "./helpTopics";
import "./help-page.css";

/** Does this topic, or something in it, say all the words? */
function found(topic: HelpTopic, words: string[]) {
  const says = (...texts: string[]) => {
    const text = texts.join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  };
  const whole = says(topic.title, topic.short);
  const steps = (topic.steps ?? []).filter((step) => whole || says(step.title, step.text));
  const answers = topic.answers.filter((answer) => whole || says(answer.q, answer.a));
  return { topic, steps, answers, some: steps.length > 0 || answers.length > 0 };
}

export function HelpPage({ footer, onOpenHash }: { footer: ReactNode; onOpenHash: (hash: string) => void }) {
  const rootRef = useRef<HTMLElement>(null);
  const [query, setQuery] = useState("");
  const words = useMemo(() => query.toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const results = useMemo(() => HELP_TOPICS.map((topic) => found(topic, words)).filter((result) => result.some), [words]);

  const goTo = (id: string, smooth = true) => {
    const target = rootRef.current?.querySelector<HTMLElement>(`#help-${id}`);
    if (!target) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView?.({ behavior: smooth && !still ? "smooth" : "auto", block: "start" });
    target.focus({ preventScroll: true });
  };

  // opened with a topic in the address, or a topic picked while the page is open
  useEffect(() => {
    const open = () => {
      const id = window.location.hash.split("?")[0].split("/")[1];
      if (id) window.requestAnimationFrame(() => goTo(id, false));
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  return (
    <main className="cs-page cpx-page hlp-page" id="help-center" ref={rootRef}>
      <section className="cpx-section hlp-hero" aria-labelledby="hlp-title">
        <div className="cpx-inner-narrow">
          <h1 className="pov-title" id="hlp-title">
            Help center
          </h1>
          <p className="cpx-body">How BuildFlow works, in plain words.</p>
          <label className="hlp-search">
            <Search size={20} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search, for example: photo"
              aria-label="Search the help"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear the search">
                <X size={18} />
              </button>
            )}
          </label>
        </div>
      </section>

      {words.length === 0 && (
        <nav className="hlp-topics" aria-label="Topics">
          {HELP_TOPICS.map((topic) => {
            const Icon = topic.icon;
            return (
              <a
                key={topic.id}
                href={helpHash(topic.id)}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                  event.preventDefault();
                  window.history.replaceState(window.history.state, "", helpHash(topic.id));
                  goTo(topic.id);
                }}
              >
                <Icon size={22} aria-hidden="true" />
                <strong>{topic.title}</strong>
                <span>{topic.short}</span>
              </a>
            );
          })}
        </nav>
      )}

      <p className="hlp-count" role="status">
        {words.length === 0
          ? ""
          : results.length === 0
            ? "Nothing found. Try another word, or write to us."
            : `Found in ${results.length} ${results.length === 1 ? "topic" : "topics"}`}
      </p>

      {results.map(({ topic, steps, answers }) => (
        <section className="hlp-topic" id={`help-${topic.id}`} tabIndex={-1} aria-labelledby={`help-${topic.id}-title`} key={topic.id}>
          <header>
            <h2 id={`help-${topic.id}-title`}>{topic.title}</h2>
            {words.length === 0 && <p>{topic.intro}</p>}
          </header>
          {steps.length > 0 && (
            <ol className={`hlp-steps${topic.id === "phone" ? " is-phone" : ""}`}>
              {steps.map((step) => (
                <li key={step.title}>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                  {step.picture && (
                    <img
                      src={step.picture.src}
                      alt={step.picture.alt}
                      width={step.picture.width}
                      height={step.picture.height}
                      loading="lazy"
                    />
                  )}
                </li>
              ))}
            </ol>
          )}
          <div className="hlp-answers">
            {answers.map((answer) => (
              <details key={answer.q} open={words.length > 0 || undefined}>
                <summary>
                  {answer.q}
                  <ChevronDown size={18} aria-hidden="true" />
                </summary>
                <p>{answer.a}</p>
                {answer.link && (
                  <button type="button" className="hlp-link" onClick={() => onOpenHash(answer.link!.hash)}>
                    {answer.link.label}
                  </button>
                )}
              </details>
            ))}
          </div>
        </section>
      ))}

      {footer}
    </main>
  );
}
