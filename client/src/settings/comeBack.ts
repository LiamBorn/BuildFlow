/** A page of Settings to open again after a round trip to Google or Microsoft, which come back to "/" and forget where one was. */
const KEY = "buildflow.settingsAfterSignIn";

export function comeBackTo(view: string): void {
  try {
    window.sessionStorage.setItem(KEY, view);
  } catch {
    /* a private window: they open Settings themselves */
  }
}

/** Once. */
export function takeComeBack(): string | null {
  try {
    const view = window.sessionStorage.getItem(KEY);
    window.sessionStorage.removeItem(KEY);
    return view;
  } catch {
    return null;
  }
}
