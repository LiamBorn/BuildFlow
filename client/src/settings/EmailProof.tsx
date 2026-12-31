/** Under the email on your own page of Settings, while another address stands in it: the server asks who is changing it. */
import { useEffect, useState } from "react";
import type { SecurityStatus } from "@buildflow/shared";
import { ProofField, PROVIDERS, signInAgain } from "./Proof";
import { fetchSecurity } from "./securityApi";

export function EmailProof({ value, onChange, problem }: { value: string; onChange: (value: string) => void; problem?: string }) {
  const [status, setStatus] = useState<Pick<SecurityStatus, "proof" | "provider">>({ proof: "password", provider: null });
  useEffect(() => {
    let gone = false;
    fetchSecurity()
      .then((answer) => !gone && answer?.proof && setStatus(answer))
      .catch(() => undefined); // it goes on asking for the password, and the server has the last word
    return () => {
      gone = true;
    };
  }, []);
  return (
    <div className="sec sec-email-proof">
      <ProofField status={status} value={value} onChange={onChange} problem={problem} />
      {status.proof === "sign-in-again" && status.provider && (
        <div className="sec-buttons">
          <button type="button" className="sec-btn" onClick={() => signInAgain(status, "profile")}>
            Sign in with {PROVIDERS[status.provider]}
          </button>
        </div>
      )}
    </div>
  );
}
