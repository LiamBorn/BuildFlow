/**
 * The shell's marks, on the page's body as well: the dialogs and menus stand there, outside the shell, and the sheets reach them
 * through these (look-layers.ts, readBody). Under names of their own, because `.bf-shell[data-bf-mode]` means the shell itself.
 */
import { useLayoutEffect } from "react";
import { preferenceAttributes, type AppPreferences } from "../preferences";

export function BodyMarks({ preferences }: { preferences: AppPreferences }) {
  const marks = JSON.stringify(preferenceAttributes(preferences));
  useLayoutEffect(() => {
    const { body } = document;
    const own = Object.entries(JSON.parse(marks) as Record<string, string>).map(
      ([name, value]) => [name.replace("data-bf-", "data-on-"), value] as const
    );
    body.classList.add("shell-on");
    for (const [name, value] of own) body.setAttribute(name, value);
    return () => {
      body.classList.remove("shell-on");
      for (const [name] of own) body.removeAttribute(name);
    };
  }, [marks]);
  return null;
}
