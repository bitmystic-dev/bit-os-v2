import { Capacitor } from "@capacitor/core";

const BACKEND_URL = "https://bitos-backend.lovable.app";

export async function getVersion(): Promise<string> {
  try {
    const url = Capacitor.isNativePlatform() ? `${BACKEND_URL}/version.txt` : "/version.txt";
    const response = await fetch(url);
    return (await response.text()).trim();
  } catch {
    return "unknown";
  }
}
