/**
 * Settings › Security: the second step of signing in, the password, and where one is signed in. Your own login only.
 *
 * The server decides everything (server/src/features/sign-in/service.ts); this page shows its answer and never keeps the key or the
 * spare codes longer than they are on the screen.
 */
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Copy, Download, Laptop, Monitor, ShieldCheck, Smartphone, Tablet } from "lucide-react";
import { LOST_PHONE_DAYS, passwordProblem, passwordStrength, squareCodePath, type SecurityStatus } from "@buildflow/shared";
import { ApiError } from "../api";
import { formatDate } from "../formatDate";
import "../look/security.css";
import "./security-plain.css";
import { CodeBoxes } from "./CodeBoxes";
import type { SettingsPaneProps } from "./panes";
import {
  changePassword,
  confirmTwoStep,
  fetchSecurity,
  newSpareCodes,
  signOutDevice,
  signOutOthers,
  startTwoStep,
  stopLostPhone,
  stopTwoStep
} from "./securityApi";
import { ProofField, PROVIDERS, Secret, signInAgain } from "./Proof";
import { dayAndTime, deviceWords, lastUsedWords, sinceWords } from "./securityWords";

const DEVICE_ICONS = { computer: Monitor, phone: Smartphone, tablet: Tablet } as const;
const messageOf = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong. Please try again.");

/** What is open under a row. One at a time. */
type Open = "turn-on" | "scan" | "turn-off" | "new-codes" | "password" | null;

export function SecurityPane({ openView }: Pick<SettingsPaneProps, "openView">) {
  const [status, setStatus] = useState<SecurityStatus | null>(null);
  const [loadError, setLoadError] = useState("");
  const [open, setOpen] = useState<Open>(null);
  const [setup, setSetup] = useState<{ key: string; uri: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = () => {
    setLoadError("");
    fetchSecurity()
      .then((answer) => {
        if (!answer?.twoStep || !Array.isArray(answer.devices)) throw new Error("Could not load this page.");
        setStatus(answer);
      })
      .catch((err: unknown) => setLoadError(messageOf(err)));
  };
  useEffect(load, []);

  if (!status)
    return (
      <div className="sec">
        {loadError ? (
          <div className="sec-card" role="alert">
            <p>{loadError}</p>
            <div className="sec-buttons">
              <button type="button" className="sec-btn" onClick={load}>
                Try again
              </button>
            </div>
          </div>
        ) : (
          <p className="sec-quiet" role="status">
            Loading…
          </p>
        )}
      </div>
    );

  const { demo, twoStep, password, devices } = status;
  const provider = status.provider ? PROVIDERS[status.provider] : null;
  const others = devices.filter((device) => !device.thisOne).length;

  const show = (next: Open) => {
    setOpen((now) => (now === next ? null : next));
    setSetup(null);
    setCodes(null);
    setNotice("");
    setError("");
  };
  /** Something is done: close what was open and say so. */
  const done = (after: SecurityStatus, words: string) => {
    setStatus(after);
    setOpen(null);
    setSetup(null);
    setNotice(words);
    setError("");
  };
  const signOut = async (id: string | null) => {
    setBusy(id ?? "others");
    setNotice("");
    setError("");
    try {
      const { status: after, signedOut } = await (id === null ? signOutOthers() : signOutDevice(id));
      done(after, signedOut === 1 ? "That device is signed out." : `${signedOut} devices are signed out.`);
    } catch (err) {
      setError(messageOf(err));
      load();
    }
    setBusy("");
  };
  const stopWaiting = async () => {
    setBusy("lost");
    try {
      done((await stopLostPhone()).status, "Stopped. Nobody gets in without a code.");
    } catch (err) {
      setError(messageOf(err));
    }
    setBusy("");
  };

  return (
    <div className="sec">
      {demo && (
        <p className="sec-card">
          This is the shared demo login. Everybody who looks at the demo uses it, so nothing here can be changed. With a login of your own,
          all of this works.
        </p>
      )}
      <div className="sec-say" aria-live="polite">
        {notice && <p className="sec-card is-good">{notice}</p>}
      </div>
      {error && (
        <p className="sec-card is-bad" role="alert">
          {error}
        </p>
      )}

      {twoStep.lostPhoneReadyAt && (
        <div className="sec-card is-warn" role="status">
          <b>Somebody said they lost your phone</b>
          <p>
            From {dayAndTime(twoStep.lostPhoneReadyAt)} one can sign in as you without a code. If that wasn&apos;t you, stop it and choose a
            new password.
          </p>
          <div className="sec-buttons">
            <button type="button" className="sec-btn is-main" onClick={() => void stopWaiting()} disabled={busy === "lost"}>
              Stop it
            </button>
          </div>
        </div>
      )}

      <section className="sec-group" aria-label="Signing in">
        <Row
          title="Two-step sign-in"
          text={
            twoStep.on
              ? `On since ${formatDate(twoStep.since ?? "")}. BuildFlow asks for a code from your phone.`
              : `A code from your phone, as well as ${password.has ? "your password" : provider}.`
          }
        >
          <button
            type="button"
            role="switch"
            className="sec-switch"
            aria-checked={twoStep.on}
            aria-label="Two-step sign-in"
            disabled={demo}
            onClick={() => show(twoStep.on ? "turn-off" : open === "scan" ? "scan" : "turn-on")}
          >
            <span />
          </button>
        </Row>
        {open === "turn-on" && (
          <Proof
            status={status}
            title={status.proof === "just-signed-in" ? "Turn two-step sign-in on?" : "First, so we know it's you"}
            button="Continue"
            onCancel={() => show(null)}
            run={async (proof) => {
              setSetup(await startTwoStep(proof));
              setOpen("scan");
            }}
          />
        )}
        {open === "scan" && setup && (
          <Scan
            setup={setup}
            keyLocked={twoStep.keyLocked}
            onCancel={() => show(null)}
            onDone={(answer) => {
              done(answer.status, "");
              setCodes(answer.backupCodes);
            }}
          />
        )}
        {open === "turn-off" && (
          <Proof
            status={status}
            title="Turn two-step sign-in off?"
            text={`${password.has ? "Your password" : provider} alone is enough to sign in then. Your spare codes stop working.`}
            button="Turn it off"
            onCancel={() => show(null)}
            run={async (proof) => done((await stopTwoStep(proof)).status, "Two-step sign-in is off.")}
          />
        )}
        {codes && <SpareCodes codes={codes} email={status.email} others={others} onClose={() => setCodes(null)} />}
        {twoStep.on && !codes && (
          <Row
            title="Spare codes"
            text={`${twoStep.backupCodesLeft === 0 ? "None" : twoStep.backupCodesLeft} left. Each gets you in once without your phone.`}
            warn={twoStep.backupCodesLeft < 3}
          >
            <button type="button" className="sec-btn" onClick={() => show("new-codes")} aria-expanded={open === "new-codes"}>
              Make new ones
            </button>
          </Row>
        )}
        {open === "new-codes" && (
          <Proof
            status={status}
            title="Make 8 new spare codes?"
            text="The ones you have now stop working."
            button="Make new ones"
            onCancel={() => show(null)}
            run={async (proof) => {
              const answer = await newSpareCodes(proof);
              done(answer.status, "");
              setCodes(answer.backupCodes);
            }}
          />
        )}
        {twoStep.on && !twoStep.keyLocked && <OpenKey />}

        <Row
          title="Password"
          text={
            !password.has
              ? `You sign in with ${provider}, so you have none.`
              : password.changedAt
                ? `Changed ${sinceWords(password.changedAt)}`
                : "Use one you don't use anywhere else."
          }
        >
          <button type="button" className="sec-btn" disabled={demo} onClick={() => show("password")} aria-expanded={open === "password"}>
            {password.has ? "Change" : "Set one"}
          </button>
        </Row>
        {open === "password" && (
          <NewPassword
            status={status}
            onCancel={() => show(null)}
            onDone={(after) =>
              done(after, "Your password is changed. Your other devices are signed out, and Macs have to be connected again.")
            }
          />
        )}
      </section>

      {!demo && (
        <section className="sec-group" aria-labelledby="sec-devices">
          <div className="sec-head">
            <h2 id="sec-devices">Signed in on {devices.length === 1 ? "1 device" : `${devices.length} devices`}</h2>
            {others > 0 && (
              <button type="button" className="sec-btn" onClick={() => void signOut(null)} disabled={busy !== ""}>
                Sign out the others
              </button>
            )}
          </div>
          {devices.map((device) => {
            const Icon = DEVICE_ICONS[device.kind ?? "computer"];
            const name = deviceWords(device);
            return (
              <Row
                key={device.id}
                icon={<Icon aria-hidden="true" />}
                title={name}
                text={`${lastUsedWords(device)}${device.lastUsedAt ? ` · Signed in ${sinceWords(device.signedInAt)}` : ""}`}
              >
                {device.thisOne ? (
                  <span className="sec-tag">This one</span>
                ) : (
                  <button
                    type="button"
                    className="sec-btn"
                    aria-label={`Sign out ${name}`}
                    onClick={() => void signOut(device.id)}
                    disabled={busy !== ""}
                  >
                    Sign out
                  </button>
                )}
              </Row>
            );
          })}
        </section>
      )}

      <section className="sec-group" aria-label="More">
        <Row
          icon={<Laptop aria-hidden="true" />}
          title="BuildFlow for Mac"
          text={
            status.macs === 0
              ? "No Mac is connected. Those have a page of their own."
              : `${status.macs === 1 ? "1 Mac is" : `${status.macs} Macs are`} connected. Those have a page of their own.`
          }
        >
          <button type="button" className="sec-btn" onClick={() => openView("devices")}>
            Open Devices
          </button>
        </Row>
      </section>

      <section className="sec-group" aria-labelledby="sec-lost">
        <div className="sec-head">
          <h2 id="sec-lost">If you lose your phone</h2>
        </div>
        <div className="sec-card">
          <p>
            Sign in with a spare code, then turn two-step sign-in off and on again with the new phone. If you are still signed in somewhere,
            you can do it there.
          </p>
          <p>
            No phone and no spare codes? Choose &quot;I have neither&quot; when you sign in. We send a link to your email, and{" "}
            {LOST_PHONE_DAYS} days after you press it you can sign in without a code. We write to you when that starts, and you can stop it.
            Nobody else can let you in sooner: not the owner of your workspace, and not us.
          </p>
        </div>
      </section>
    </div>
  );
}

function Row({
  icon,
  title,
  text,
  warn,
  children
}: {
  icon?: ReactNode;
  title: string;
  text: string;
  warn?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="sec-row">
      {icon && <span className="sec-icon">{icon}</span>}
      <div>
        <b>{title}</b>
        <small className={warn ? "is-warn" : undefined}>{text}</small>
      </div>
      {children}
    </div>
  );
}

/** Said when the server has nothing to lock the key with (BUILDFLOW_SECRET). */
function OpenKey() {
  return (
    <p className="sec-card is-warn">
      The key of your phone app is kept on this server without a lock, because the server has no secret set. Codes work all the same.
      Whoever runs the server can fix it with BUILDFLOW_SECRET.
    </p>
  );
}

function useFocusOnOpen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("input, button")?.focus();
  }, []);
  return ref;
}

/** "Are you sure, and is it you?" */
function Proof({
  status,
  title,
  text,
  button,
  run,
  onCancel
}: {
  status: SecurityStatus;
  title: string;
  text?: string;
  button: string;
  run: (proof: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [proof, setProof] = useState("");
  const [again, setAgain] = useState(status.proof === "sign-in-again");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const ref = useFocusOnOpen<HTMLFormElement>();
  const asked = again ? { ...status, proof: "sign-in-again" as const } : status;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (again) return signInAgain(status, "security");
    if (!proof.trim() && status.proof === "password") return setProblem("Type your password.");
    if (!proof.trim() && status.proof === "code") return setProblem("Type a code.");
    setBusy(true);
    try {
      await run(proof);
    } catch (err) {
      if (err instanceof ApiError && err.code === "sign_in_again") setAgain(true);
      else setProblem(messageOf(err));
      setBusy(false);
    }
  };
  return (
    <form className="sec-card" ref={ref} onSubmit={(event) => void submit(event)} noValidate aria-label={title}>
      <b>{title}</b>
      {text && <p>{text}</p>}
      <ProofField
        status={asked}
        value={proof}
        problem={asked.proof === "password" || asked.proof === "code" ? problem : undefined}
        onChange={(value) => {
          setProof(value);
          setProblem("");
        }}
      />
      {asked.proof === "just-signed-in" && problem && (
        <p className="sec-problem" role="alert">
          {problem}
        </p>
      )}
      <div className="sec-buttons">
        <button type="submit" className="sec-btn is-main" disabled={busy}>
          {again && status.provider ? `Sign in with ${PROVIDERS[status.provider]}` : button}
        </button>
        <button type="button" className="sec-btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/** The square code, the key for typing, and the six boxes that prove the phone has it. */
function Scan({
  setup,
  keyLocked,
  onDone,
  onCancel
}: {
  setup: { key: string; uri: string };
  keyLocked: boolean;
  onDone: (answer: { status: SecurityStatus; backupCodes: string[] }) => void;
  onCancel: () => void;
}) {
  const [code, setCode] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const { path, side } = useMemo(() => squareCodePath(setup.uri), [setup.uri]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (code.length < 6) return setProblem("Type all 6 numbers.");
    setBusy(true);
    try {
      onDone(await confirmTwoStep(code));
    } catch (err) {
      setCode("");
      setProblem(messageOf(err));
      setBusy(false);
    }
  };
  return (
    <form className="sec-card" onSubmit={(event) => void submit(event)} noValidate aria-label="Connect your phone">
      <div className="sec-scan">
        <svg viewBox={`0 0 ${side} ${side}`} role="img" aria-label="Square code for your phone app" shapeRendering="crispEdges">
          <path d={path} />
        </svg>
        <div>
          <b>Scan this with your phone</b>
          <p>Use an app that makes sign-in codes: Passwords on an iPhone, Google Authenticator or Microsoft Authenticator, for example.</p>
          <label htmlFor="sec-code">Then type the 6 numbers it shows.</label>
          <CodeBoxes
            id="sec-code"
            value={code}
            onChange={(value) => {
              setCode(value);
              setProblem("");
            }}
            invalid={Boolean(problem)}
            describedBy={problem ? "sec-code-problem" : undefined}
            autoFocus
          />
          {problem && (
            <p className="sec-problem" id="sec-code-problem" role="alert">
              {problem}
            </p>
          )}
        </div>
      </div>
      <p>
        Can&apos;t scan it? Type this key into the app: <code className="sec-key">{setup.key.match(/.{1,4}/g)?.join(" ")}</code>
      </p>
      {!keyLocked && <OpenKey />}
      <div className="sec-buttons">
        <button type="submit" className="sec-btn is-main" disabled={busy}>
          Turn it on
        </button>
        <button type="button" className="sec-btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/** Shown once: the server keeps only their hashes. */
function SpareCodes({ codes, email, others, onClose }: { codes: string[]; email: string; others: number; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const text = `BuildFlow spare codes for ${email}\nEach works once, instead of the code from your phone.\n\n${codes.join("\n")}\n`;
  const save = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    link.download = "buildflow-spare-codes.txt";
    link.click();
    URL.revokeObjectURL(link.href);
  };
  return (
    <div className="sec-card is-good" ref={ref} tabIndex={-1} role="group" aria-labelledby="sec-codes-title">
      <b id="sec-codes-title">
        <ShieldCheck aria-hidden="true" /> Two-step sign-in is on
      </b>
      <p>Keep these 8 spare codes somewhere safe, in case you lose the phone. Each works once. You see them only now.</p>
      {others > 0 && <p>Your other devices stay signed in. If one of them isn&apos;t yours, sign it out below.</p>}
      <ul className="sec-codes">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="sec-buttons">
        <button
          type="button"
          className="sec-btn"
          onClick={() =>
            void navigator.clipboard
              ?.writeText(text)
              .then(() => setCopied(true))
              .catch(() => undefined)
          }
        >
          <Copy aria-hidden="true" /> {copied ? "Copied" : "Copy"}
        </button>
        <button type="button" className="sec-btn" onClick={save}>
          <Download aria-hidden="true" /> Save as a file
        </button>
        <button type="button" className="sec-btn is-main" onClick={onClose}>
          I&apos;ve kept them
        </button>
      </div>
    </div>
  );
}

function NewPassword({
  status,
  onDone,
  onCancel
}: {
  status: SecurityStatus;
  onDone: (after: SecurityStatus) => void;
  onCancel: () => void;
}) {
  const [proof, setProof] = useState("");
  const [next, setNext] = useState("");
  const [problem, setProblem] = useState<{ proof?: string; password?: string }>({});
  const [again, setAgain] = useState(status.proof === "sign-in-again");
  const [busy, setBusy] = useState(false);
  const ref = useFocusOnOpen<HTMLFormElement>();
  const asked = again ? { ...status, proof: "sign-in-again" as const } : status;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (again) return signInAgain(status, "security");
    const found = {
      proof:
        !proof.trim() && status.proof !== "just-signed-in" ? (status.proof === "code" ? "Type a code." : "Type your password.") : undefined,
      password: passwordProblem(next, status.email) ?? undefined
    };
    setProblem(found);
    if (found.proof || found.password) return;
    setBusy(true);
    try {
      onDone((await changePassword(proof, next)).status);
    } catch (err) {
      if (err instanceof ApiError && err.code === "sign_in_again") setAgain(true);
      else setProblem(err instanceof ApiError && err.field === "proof" ? { proof: err.message } : { password: messageOf(err) });
      setBusy(false);
    }
  };
  const strength = passwordStrength(next);
  return (
    <form
      className="sec-card"
      ref={ref}
      onSubmit={(event) => void submit(event)}
      noValidate
      aria-label={status.password.has ? "Change password" : "Set a password"}
    >
      <b>{status.password.has ? "Choose a new password" : "Set a password"}</b>
      <p>Your other devices are signed out, and Macs connected with BuildFlow for Mac have to be connected again.</p>
      <ProofField status={asked} value={proof} problem={problem.proof} onChange={(value) => (setProof(value), setProblem({}))} />
      {!again && (
        <Secret
          id="sec-new"
          label="New password"
          value={next}
          onChange={(value) => (setNext(value), setProblem({}))}
          autoComplete="new-password"
          problem={problem.password}
        >
          <small aria-live="polite">{next ? `Strength: ${strength.label}` : "At least 8 characters."}</small>
        </Secret>
      )}
      <div className="sec-buttons">
        <button type="submit" className="sec-btn is-main" disabled={busy}>
          {again && status.provider
            ? `Sign in with ${PROVIDERS[status.provider]}`
            : status.password.has
              ? "Change password"
              : "Set password"}
        </button>
        <button type="button" className="sec-btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
