export const chapters = [
  {
    id: "use",
    number: "01",
    label: "Use",
    title: "Secrets in your terminal.",
    description:
      "Store passwords, API keys, and authenticator secrets. Copy them or pipe them between your favorite tools.",
    detail: "Make Key part of your shell.",
  },
  {
    id: "run",
    number: "02",
    label: "Run",
    title: "Secrets for the tools you run.",
    description:
      "Give applications, scripts, and builds the secrets they need as environment variables. No .env file required.",
    detail: "Run commands with secrets from your vault.",
  },
  {
    id: "authenticate",
    number: "03",
    label: "Authenticate",
    title: "Your presence opens it.",
    description:
      "Approve access with Touch ID, Apple Watch, or your Mac password.",
    detail: "Device keys and the unlocked session",
  },
  {
    id: "sync",
    number: "04",
    label: "Sync",
    title: "Safe sync.\nYour choice of provider.",
    description:
      "Keep one vault across your Macs, through a sync folder you choose.",
    detail: "History, conflicts, and checkpoints",
  },
  {
    id: "recover",
    number: "05",
    label: "Recover",
    title: "Keep access when a Mac is lost.",
    description:
      "Authorize a replacement from another enrolled Mac, or recover with a registered hardware key and your encrypted vault files.",
    detail: "Device continuity and hardware recovery",
  },
] as const

export type Chapter = (typeof chapters)[number]

export const projectUrl = "https://github.com/tvr-works/key"
export const releaseVersion = "0.5.0"
export const releaseDocsUrl = `${projectUrl}/blob/v${releaseVersion}`
export const installCommand =
  "brew tap tvr-works/tap && brew install --cask tvr-works/tap/key"

export const setupUrl = `${projectUrl}#install-and-choose-a-release-channel`
