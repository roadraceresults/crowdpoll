import { mkdir, readFile, readdir, rm, stat, utimes, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client
} from "@aws-sdk/client-s3";
import type { SpacesConfig } from "../config.js";

export interface RecordingObject {
  key: string;
  lastModified: Date;
}

/** Where beta-tester recordings are kept: private Spaces objects, or a git-ignored folder on a development machine. */
export interface RecordingStore {
  readonly kind: "spaces" | "folder";
  put(key: string, body: Buffer, receivedAt: Date): Promise<void>;
  get(key: string): Promise<Buffer>;
  list(prefix: string): Promise<RecordingObject[]>;
  remove(keys: string[]): Promise<void>;
}

export const RECORDINGS_PREFIX = "recordings/";

/** DeleteObjects takes at most 1 000 keys per call. */
const DELETE_CHUNK = 1000;

// Spaces speaks the S3 API: https://docs.digitalocean.com/products/spaces/reference/s3-sdk-examples/
export function createSpacesRecordingStore(spaces: SpacesConfig): RecordingStore {
  const client = new S3Client({
    region: spaces.region,
    endpoint: `https://${spaces.region}.digitaloceanspaces.com`,
    forcePathStyle: false,
    credentials: { accessKeyId: spaces.key, secretAccessKey: spaces.secret }
  });
  return {
    kind: "spaces",
    async put(key, body, receivedAt) {
      await client.send(
        new PutObjectCommand({
          Bucket: spaces.bucket,
          Key: key,
          Body: body,
          ACL: "private",
          ContentType: "application/x-ndjson",
          Metadata: { "received-at": receivedAt.toISOString(), account: key.split("/")[1] ?? "" }
        })
      );
    },
    async get(key) {
      const answer = await client.send(new GetObjectCommand({ Bucket: spaces.bucket, Key: key }));
      const bytes = await answer.Body?.transformToByteArray();
      return Buffer.from(bytes ?? []);
    },
    async list(prefix) {
      const found: RecordingObject[] = [];
      let token: string | undefined;
      do {
        const page = await client.send(
          new ListObjectsV2Command({ Bucket: spaces.bucket, Prefix: prefix, ContinuationToken: token })
        );
        for (const item of page.Contents ?? []) {
          if (item.Key) found.push({ key: item.Key, lastModified: item.LastModified ?? new Date(0) });
        }
        token = page.IsTruncated ? page.NextContinuationToken : undefined;
      } while (token);
      return found.sort(byKey);
    },
    async remove(keys) {
      for (let start = 0; start < keys.length; start += DELETE_CHUNK) {
        const chunk = keys.slice(start, start + DELETE_CHUNK);
        await client.send(
          new DeleteObjectsCommand({
            Bucket: spaces.bucket,
            Delete: { Objects: chunk.map((Key) => ({ Key })), Quiet: true }
          })
        );
      }
    }
  };
}

/**
 * The development store: the folder stands for the `recordings/` prefix, so `recordings/<account>/<visit>/<seq>.jsonl`
 * is `<root>/<account>/<visit>/<seq>.jsonl`. Only `.jsonl` files are recording objects; the dev tool's `player/`
 * folder beside them is not.
 */
export function createFolderRecordingStore(root: string): RecordingStore {
  if (process.env.NODE_ENV === "production") {
    throw new Error("The .recordings folder store is refused in production");
  }
  const base = resolve(root);
  const pathOf = (key: string, folder = false): string => {
    const within = key === RECORDINGS_PREFIX.slice(0, -1) ? "" : key.startsWith(RECORDINGS_PREFIX) ? key.slice(RECORDINGS_PREFIX.length) : null;
    if (within === null || within.startsWith("/") || within.split(/[\\/]/).includes("..")) throw new Error(`Refused recording key: ${key}`);
    const path = resolve(base, within);
    const inside = relative(base, path);
    if ((inside === "" && !folder) || inside.startsWith("..") || isAbsolute(inside)) throw new Error(`Refused recording key: ${key}`);
    return path;
  };
  return {
    kind: "folder",
    async put(key, body, receivedAt) {
      const path = pathOf(key);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, body);
      await utimes(path, receivedAt, receivedAt);
    },
    async get(key) {
      return readFile(pathOf(key));
    },
    async list(prefix) {
      const start = pathOf(prefix.replace(/\/$/, ""), true);
      const found: RecordingObject[] = [];
      const walk = async (folder: string): Promise<void> => {
        let entries;
        try {
          entries = await readdir(folder, { withFileTypes: true });
        } catch (err) {
          if ((err as NodeJS.ErrnoException).code === "ENOENT") return;
          throw err;
        }
        for (const entry of entries) {
          const path = join(folder, entry.name);
          if (entry.isDirectory()) await walk(path);
          else if (entry.isFile() && entry.name.endsWith(".jsonl")) {
            const key = RECORDINGS_PREFIX + relative(base, path).split(sep).join("/");
            if (key.startsWith(prefix)) found.push({ key, lastModified: (await stat(path)).mtime });
          }
        }
      };
      await walk(start);
      return found.sort(byKey);
    },
    async remove(keys) {
      for (const key of keys) await rm(pathOf(key), { force: true });
    }
  };
}

function byKey(a: RecordingObject, b: RecordingObject): number {
  return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
}
