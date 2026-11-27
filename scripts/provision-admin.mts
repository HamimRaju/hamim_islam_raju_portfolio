import { createRequire } from "node:module";
import { createInterface } from "node:readline";
import { closeMongoClient, getMongoClient } from "../lib/mongodb.ts";
import { getServerEnvironment } from "../lib/server-env.ts";
import { getProvisioningAuth } from "../lib/auth.ts";

const require = createRequire(import.meta.url);
const { loadEnvConfig } = require("@next/env") as typeof import("@next/env");

loadEnvConfig(process.cwd());

function ask(question: string): Promise<string> {
  return new Promise((resolve) => {
    const terminal = createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    terminal.question(question, (answer) => {
      terminal.close();
      resolve(answer);
    });
  });
}

function askSecret(question: string): Promise<string> {
  if (!process.stdin.isTTY || !process.stdin.setRawMode) {
    return Promise.reject(
      new Error("Run the provisioning command in an interactive terminal."),
    );
  }

  return new Promise((resolve, reject) => {
    const wasRaw = process.stdin.isRaw;
    let secret = "";

    const finish = (error?: Error) => {
      process.stdin.removeListener("data", onData);
      process.stdin.setRawMode(Boolean(wasRaw));
      process.stdin.pause();
      process.stdout.write("\n");

      if (error) reject(error);
      else resolve(secret);
    };

    const onData = (chunk: Buffer) => {
      for (const character of chunk.toString("utf8")) {
        if (character === "\u0003" || character === "\u0004") {
          finish(new Error("Provisioning cancelled."));
          return;
        }

        if (character === "\r" || character === "\n") {
          finish();
          return;
        }

        if (character === "\u007f" || character === "\b") {
          secret = secret.slice(0, -1);
          continue;
        }

        if (character >= " ") {
          secret += character;
        }
      }
    };

    process.stdout.write(question);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on("data", onData);
  });
}

async function provisionAdmin(): Promise<void> {
  if (process.argv.length > 2) {
    throw new Error(
      "Do not pass credentials as command-line arguments. Use the interactive prompts.",
    );
  }

  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error("Run the provisioning command in an interactive terminal.");
  }

  const environment = getServerEnvironment();
  const { adminEmail } = environment;
  const existingAdmin = await getMongoClient(environment.mongodbUri)
    .db(environment.mongodbDb)
    .collection("user")
    .findOne(
      { role: { $regex: /(^|,)admin(,|$)/ } },
      { projection: { _id: 1 } },
    );

  if (existingAdmin) {
    throw new Error("An administrator has already been provisioned.");
  }

  const confirmation = await ask(
    `Provision the first administrator for ${adminEmail}? Type the email to confirm: `,
  );

  if (confirmation.trim().toLowerCase() !== adminEmail) {
    throw new Error("Administrator provisioning was not confirmed.");
  }

  const name = (await ask("Administrator display name: ")).trim();
  if (!name || name.length > 100) {
    throw new Error("Enter a display name between 1 and 100 characters.");
  }

  const password = await askSecret("New password (hidden): ");
  if (password.length < 12 || password.length > 128) {
    throw new Error("The password must be between 12 and 128 characters.");
  }

  const confirmationPassword = await askSecret("Confirm password (hidden): ");
  if (password !== confirmationPassword) {
    throw new Error("The passwords did not match.");
  }

  await getProvisioningAuth().api.createUser({
    body: {
      email: adminEmail,
      name,
      password,
      role: "admin",
      data: { emailVerified: true },
    },
  });

  process.stdout.write("Administrator account provisioned successfully.\n");
}

try {
  await provisionAdmin();
} catch {
  process.stderr.write(
    "Administrator provisioning failed. Check the environment, database connection, and whether this account already exists.\n",
  );
  process.exitCode = 1;
} finally {
  await closeMongoClient().catch(() => undefined);
}
