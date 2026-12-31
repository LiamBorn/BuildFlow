/** Which browser on which system, in the words people use, from what a browser says about itself (User-Agent). */
export type DeviceWords = { browser: string | null; system: string | null; deviceKind: "computer" | "phone" | "tablet" | null };

// the order matters: Edge and Opera also say Chrome, and Chrome also says Safari
const BROWSERS: Array<[RegExp, string]> = [
  [/\bEdg(e|A|iOS)?\//, "Edge"],
  [/\b(OPR|OPT|Opera)\//, "Opera"],
  [/\bSamsungBrowser\//, "Samsung Internet"],
  [/\b(Firefox|FxiOS)\//, "Firefox"],
  [/\b(Chrome|CriOS|Chromium)\//, "Chrome"],
  [/\bVersion\/[\d.]+.*\bSafari\//, "Safari"]
];

const SYSTEMS: Array<[RegExp, string, DeviceWords["deviceKind"]]> = [
  [/\biPhone\b|\biPod\b/, "iPhone", "phone"],
  [/\biPad\b/, "iPad", "tablet"],
  [/\bAndroid\b.*\bMobile\b/, "Android phone", "phone"],
  [/\bAndroid\b/, "Android tablet", "tablet"],
  [/\bWindows\b/, "Windows", "computer"],
  [/\bMac OS X\b|\bMacintosh\b/, "Mac", "computer"], // an iPad's Safari says this too, and can't be told apart
  [/\bCrOS\b/, "Chromebook", "computer"],
  [/\bLinux\b/, "Linux", "computer"]
];

export function describeDevice(userAgent: string | undefined): DeviceWords {
  const text = (userAgent ?? "").slice(0, 600);
  const system = SYSTEMS.find(([pattern]) => pattern.test(text));
  return {
    browser: BROWSERS.find(([pattern]) => pattern.test(text))?.[1] ?? null,
    system: system?.[1] ?? null,
    deviceKind: system?.[2] ?? null
  };
}
