import { createHash } from "node:crypto";
import type { AppConfig } from "../config.js";
import { emailKeyOf } from "../auth/emailKey.js";

export const RECORDER_REFERENCE = "/testRecorder.js";
export const RRWEB_REFERENCE = "/rrwebRecord.js";

export interface TestRecordingState {
  active: boolean;
  reason: "off" | "no-recorder" | "active";
}

/** Whether the running build carries the recorder (it is in the asset manifest only when built with the switch on). */
export function isRecordingBuild(manifest: Record<string, string>): boolean {
  return Object.prototype.hasOwnProperty.call(manifest, RECORDER_REFERENCE);
}

/** Recording is active only when the switch is on and the build has the recorder. */
export function testRecordingState(
  config: Pick<AppConfig, "testRecording">,
  manifest: Record<string, string>
): TestRecordingState {
  if (!config.testRecording.enabled) return { active: false, reason: "off" };
  if (!isRecordingBuild(manifest)) return { active: false, reason: "no-recorder" };
  return { active: true, reason: "active" };
}

export function isTester(config: Pick<AppConfig, "testRecording">, email: string | null | undefined): boolean {
  if (!email) return false;
  return config.testRecording.testerKeys.has(emailKeyOf(email.trim().toLowerCase()));
}

/** A one-way digest of the address's email key: names a tester in recordings without the address itself. */
export function emailDigest(email: string): string {
  return createHash("sha256").update(emailKeyOf(email.trim().toLowerCase())).digest("hex").slice(0, 16);
}
