export const useExamples = [
  {
    label: "Add",
    durationMs: 10_000,
    command: "key add github/token",
    explanation:
      "Save a secret under a name you choose. Key prompts for the value and hides what you type.",
  },
  {
    label: "Copy",
    durationMs: 6_000,
    command: "key copy github/token",
    explanation:
      "Copy a secret straight to your clipboard without printing it in the terminal.",
  },
  {
    label: "Codes",
    durationMs: 8_000,
    command: "key add --totp-secret github/mfa\nkey copy github/mfa",
    explanation:
      "Save an authenticator setup secret, then copy a fresh one-time code whenever you need it.",
  },
  {
    label: "Pipe",
    durationMs: 8_000,
    command: "openssl rand -base64 32 | key add app/secret",
    explanation:
      "Generate a random secret and send it straight into your vault, keeping the value out of your shell history.",
  },
  {
    label: "Pick",
    durationMs: 6_000,
    command: "key list | fzf",
    explanation:
      "Search your vault interactively with fzf. Key lists entry names without revealing their values.",
  },
  {
    label: "Get",
    durationMs: 6_000,
    command: "key get github/token",
    explanation:
      "Print your GitHub token to standard output, or pipe it to a tool that reads from standard input.",
  },
] as const

export const runExamples = [
  {
    label: "Build",
    durationMs: 12_000,
    command: "./build.sh",
    mappings: [{ entry: "github/token", variable: "GITHUB_TOKEN" }],
    explanation:
      "Pass the same GitHub token to your build as GITHUB_TOKEN without exporting it into your shell.",
  },
  {
    label: "Develop",
    durationMs: 8_000,
    command: "npm run dev",
    mappings: [{ entry: "app/api", variable: "API_KEY" }],
    explanation:
      "Start your development server with the variable it expects. Keep the secret out of your project files.",
  },
  {
    label: "Test",
    durationMs: 12_000,
    command: "npm test",
    mappings: [
      { entry: "app/test-db", variable: "DATABASE_URL" },
      { entry: "app/test-api", variable: "API_KEY" },
    ],
    explanation:
      "Key reads both secrets together. If either is unavailable, the tests won’t start.",
  },
  {
    label: "Automate",
    durationMs: 8_000,
    command: "./sync.sh",
    mappings: [{ entry: "services/api", variable: "API_TOKEN" }],
    explanation:
      "Give a trusted automation script the credential it needs without keeping a plaintext secret in your project.",
  },
] as const

export function runCommand({
  command,
  mappings,
}: (typeof runExamples)[number]) {
  const flags = mappings.map(
    ({ entry, variable }) => `--env ${variable}=${entry}`
  )
  return ["key run", ...flags, `-- ${command}`].join(
    mappings.length > 1 ? " \\\n  " : " "
  )
}
