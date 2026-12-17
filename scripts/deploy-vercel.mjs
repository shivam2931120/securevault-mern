import { readFile, chmod } from "node:fs/promises";
import { spawn } from "node:child_process";
import { parse } from "dotenv";
import mongoose from "mongoose";
const privateFile = ".env.production.local";
function run(args, input) {
  return new Promise((resolve, reject) => {
    const child = spawn("vercel", args, {
      stdio: [input === undefined ? "inherit" : "pipe", "inherit", "inherit"],
    });
    child.on("error", () =>
      reject(
        new Error("Vercel CLI unavailable. Install it and run vercel login."),
      ),
    );
    child.on("exit", (code) =>
      code === 0
        ? resolve()
        : reject(
            new Error(
              "Vercel command failed. Check project access and authentication.",
            ),
          ),
    );
    if (input !== undefined) child.stdin.end(input);
  });
}
try {
  let values;
  try {
    values = parse(await readFile(privateFile));
    await chmod(privateFile, 0o600);
  } catch {
    throw new Error(
      `Create ${privateFile} with your Atlas MONGODB_URI first. This file is ignored by Git and Vercel uploads.`,
    );
  }
  const uri = values.MONGODB_URI;
  if (
    !uri?.startsWith("mongodb+srv://") ||
    new URL(uri).pathname !== "/securevault"
  )
    throw new Error(
      "Use an Atlas mongodb+srv URI with /securevault as its database path.",
    );
  const origin = values.APP_ORIGIN ?? "https://securevault-mern.vercel.app";
  if (new URL(origin).origin !== origin || !origin.startsWith("https://"))
    throw new Error(
      "APP_ORIGIN must be the exact HTTPS production origin without a trailing slash.",
    );
  console.log("Checking Atlas connectivity without displaying credentials…");
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 1,
    });
    await mongoose.connection.db.admin().ping();
  } catch {
    throw new Error(
      "Atlas connection failed. Check the database username/password, URI, and Atlas Network Access rules.",
    );
  } finally {
    await mongoose.disconnect();
  }
  // Send the secret through stdin, never command arguments, logs, or committed files.
  await run(
    [
      "env",
      "add",
      "MONGODB_URI",
      "production",
      "--sensitive",
      "--force",
      "--yes",
    ],
    uri,
  );
  await run(
    ["env", "add", "APP_ORIGIN", "production", "--force", "--yes"],
    origin,
  );
  await run(
    ["env", "add", "TRUST_PROXY_HOPS", "production", "--force", "--yes"],
    "1",
  );
  await run(["deploy", "--prod", "--yes"]);
  const ready = await fetch(`${origin}/api/ready`);
  if (!ready.ok)
    throw new Error(
      "Deployment finished but MongoDB readiness is not healthy. Check Atlas permissions/network rules and Vercel project configuration.",
    );
  console.log(`Database connected. Deployment ready: ${origin}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Deployment failed.");
  process.exitCode = 1;
}
