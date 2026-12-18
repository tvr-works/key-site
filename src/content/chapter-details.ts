import { projectUrl, type Chapter } from "./chapters"

interface DetailSection {
  heading: string
  paragraphs: string[]
  code?: string
}

interface ChapterDetail {
  intro: string
  sections: DetailSection[]
  scope?: string
  references: { label: string; href: string }[]
}

// Evidence and release boundaries are recorded in docs/chapter-content.md.
export const chapterDetails: Record<Chapter["id"], ChapterDetail> = {
  use: {
    intro:
      "Key accepts standard input, writes to standard output, and keeps prompts and errors separate from the values your scripts consume.",
    sections: [
      {
        heading: "Save secrets from anywhere.",
        paragraphs: [
          "Run key add github/token to enter a value at a hidden prompt. If you already have a password generator you like, pipe its output straight into Key. The secret stays out of command arguments and shell history.",
          "Here, OpenSSL generates a random value and Key saves it as app/secret. Key preserves ordinary UTF-8 input, including any line breaks the generator writes.",
        ],
        code: "openssl rand -base64 32 | key add app/secret",
      },
      {
        heading: "Build your own shortcuts.",
        paragraphs: [
          "In zsh, press Tab to complete a saved entry name. For an interactive picker, key list prints one name per line. With fzf installed, add this function to your zsh configuration and run kc to choose a secret. If you cancel, the clipboard stays untouched.",
        ],
        code: `kc() {
  setopt localoptions pipefail
  local entry
  entry=$(key list | fzf) || return
  [[ -n "$entry" ]] || return
  key copy -- "$entry"
}`,
      },
      {
        heading: "Work with one-time codes.",
        paragraphs: [
          "Save the Base32 setup secret from your authenticator setup screen. If you have an otpauth URL, use only its secret parameter. For this entry, key get prints the current code and key copy puts it on your clipboard.",
          "To move an authenticator to another app, key copy --totp-secret github/mfa copies the setup secret itself. Anyone with that secret can generate future codes.",
        ],
        code: "key add --totp-secret github/mfa\nkey copy github/mfa",
      },
      {
        heading: "Know where plaintext goes.",
        paragraphs: [
          "When you pipe key get into another tool, Key sends the stored value without adding a newline. The receiving tool gets the plaintext. Running key lock ends the local unlocked session, but it can’t erase terminal output, clipboard contents, or copies another program has made.",
        ],
      },
    ],
    scope:
      "When an application needs a secret as an environment variable, give it one directly with key run.",
    references: [
      { label: "Command reference", href: `${projectUrl}#command-reference` },
      {
        label: "Authentication and sessions",
        href: `${projectUrl}#how-access-works`,
      },
    ],
  },
  run: {
    intro:
      "Many development tools already read environment variables. Key supplies their values when you start a command, using the same vault and Mac authentication you use in your terminal.",
    sections: [
      {
        heading: "Give each command the secrets it needs.",
        paragraphs: [
          "Each --env option connects a variable to a saved entry. API_KEY is the name your application expects. app/api is the entry in your vault. In zsh, press Tab after API_KEY= to complete its name.",
          "Everything after -- belongs to the command. Use an executable name or path. Shell aliases and functions aren’t available.",
        ],
        code: "key run --env API_KEY=app/api -- npm run dev",
      },
      {
        heading: "Keep secrets out of project files.",
        paragraphs: [
          "Your command inherits your environment. Mapped values override existing variables for that launch. Key leaves your shell unchanged and creates no .env file. Restart the command to pick up a changed secret.",
        ],
      },
      {
        heading: "Start with a complete set of secrets.",
        paragraphs: [
          "Repeat --env for each variable. Key reads all requested entries from one verified vault state. If you cancel authentication or any entry is unavailable, the command won’t start.",
          "Use regular secrets in a device-enrolled vault. Authenticator entries and --allow-stale are unavailable with key run.",
        ],
        code: "key run --env DATABASE_URL=app/test-db --env API_KEY=app/test-api -- npm test",
      },
      {
        heading: "Build and automate on your Mac.",
        paragraphs: [
          "Your build keeps its working directory and terminal. Once it starts, its exit status passes through to the calling process, so your script can respond to a failed build.",
          "A local CI runner can reuse an unlocked session. After 15 minutes without vault-key use, macOS can ask for approval again. Plan for someone to be present when that happens.",
        ],
        code: "key run --env GITHUB_TOKEN=github/token -- ./build.sh",
      },
      {
        heading: "Work with coding agents.",
        paragraphs: [
          "An agent can work in a project without a plaintext credentials file. Give a trusted test command a test credential when it needs one. Review the scripts and working directory before launching them.",
          "The mappings choose what Key passes at launch. An agent that can run the authorized Key CLI may also request other secrets while the vault is unlocked.",
        ],
        code: "key run --env API_KEY=app/test-api -- npm test",
      },
      {
        heading: "Know what happens after launch.",
        paragraphs: [
          "The command and its child processes can read, log, or share the values they receive. Key doesn’t mask their output. Locking Key or changing an entry can’t take those values back.",
        ],
      },
    ],
    references: [
      {
        label: "Run a command with secrets",
        href: `${projectUrl}#run-a-command-with-secrets`,
      },
      {
        label: "Authentication and sessions",
        href: `${projectUrl}#how-access-works`,
      },
      { label: "Command reference", href: `${projectUrl}#command-reference` },
    ],
  },
  authenticate: {
    intro:
      "An enrolled Mac is a Mac you have explicitly approved to access the vault. Its private keys are protected by the Secure Enclave, and macOS enforces your approval when those keys are used.",
    sections: [
      {
        heading: "Approve access through macOS.",
        paragraphs: [
          "User presence means macOS asks you to authorize protected key access. It can offer Touch ID while looking for a nearby paired Apple Watch, with your Mac password as a fallback. The available methods depend on your hardware and settings.",
          "Key attaches this requirement to the protected private keys themselves. There is no separate vault password to remember, and your Mac password is not used to derive the vault’s encryption key.",
        ],
      },
      {
        heading: "Two private keys, each bound to this Mac.",
        paragraphs: [
          "Each enrolled Mac creates two Secure Enclave P-256 private keys. A signing key authorizes changes to device access. A separate key-agreement key opens an encrypted copy of the vault key addressed to that Mac, called a wrapper.",
          "These private keys cannot be exported as usable keys for another Mac. Copying the vault folder, or signing into the same cloud account, does not enroll another computer.",
        ],
      },
      {
        heading: "A random vault key, encrypted for each device.",
        paragraphs: [
          "The vault uses a random 256-bit key. CryptoKit’s HPKE, Hybrid Public Key Encryption, wraps it separately for each active Mac using P-256 key agreement, HKDF-SHA256 key derivation, and AES-256-GCM encryption.",
          "Each wrapper is bound to its vault, key, recipient, and the device-access change that created it. Moving it into a different context does not create valid access.",
          "Secret values are sealed with AES-256-GCM. Their vault, entry identity, name, type, and revision are authenticated alongside the ciphertext, tying each value to where it belongs.",
        ],
      },
      {
        heading: "The unlocked session expires after inactivity.",
        paragraphs: [
          "Key Agent, the signed background service, holds the unwrapped vault key in memory during a session. The raw key is not saved in the synced folder or as a reusable Keychain item. The Secure Enclave protects the device private keys; Key Agent performs vault decryption.",
          "The session expires after 15 minutes without vault-key use. Using the key extends that window; key lock or an agent restart ends it. Individual reads, pipelines, and key run share this session, so you don’t need to approve every read. Other software able to use the authorized CLI can also use that unlocked access.",
        ],
      },
    ],
    scope:
      "These protections describe device-enrolled vaults. Existing Keychain-backed vaults require an explicit migration.",
    references: [
      {
        label: "Migration guidance",
        href: `${projectUrl}#moving-to-a-device-enrolled-vault`,
      },
      {
        label: "Apple’s authentication policy",
        href: "https://developer.apple.com/documentation/LocalAuthentication/LAPolicy/deviceOwnerAuthentication",
      },
    ],
  },
  sync: {
    intro:
      "Suppose your provider delivers a new history record before the encrypted entry it references. Key keeps the last verified state and pauses operations that need the missing file. Arrival order does not decide what the vault trusts.",
    sections: [
      {
        heading: "Every change extends a verified history.",
        paragraphs: [
          "A saved change creates new encrypted objects and a manifest: an authenticated record of the vault’s entries and their history. Existing versions stay immutable. SHA-256 digests identify exact file contents; HMAC-SHA256 authenticates the manifest. Changes to device access also require an active Mac’s digital signature.",
          "Before releasing a value, Key checks that the encrypted entry matches the exact object and revision in its authenticated manifest.",
        ],
      },
      {
        heading: "Each Mac remembers what it has verified.",
        paragraphs: [
          "Each Mac keeps a local checkpoint of its verified history. New history must connect to that checkpoint and pass authentication. A returning Mac follows device-access and key changes in order, verifying each transition before opening its next wrapped key.",
          "A newer timestamp cannot make incomplete data valid, and an older copy cannot silently reset what this Mac trusts. An explicit --allow-stale read can use its last complete verified version. It cannot authorize a write or bypass failed security checks.",
        ],
      },
      {
        heading: "Key detects competing histories.",
        paragraphs: [
          "Two Macs can save changes before receiving each other’s updates. If those changes create competing histories, Key pauses ordinary reads and writes. Immutable files preserve both branches; an explicit stale read can use this Mac’s last complete verified state. The provider’s last-write timestamp does not choose the winning secret.",
          "Competing enrollment, revocation, or key transitions are security conflicts. They are never automatically merged as ordinary content edits.",
        ],
      },
      {
        heading: "A write finishes only after verification.",
        paragraphs: [
          "Key stages encrypted files, publishes entries before their manifest, and verifies the saved objects before advancing its checkpoint. That final update succeeds only if the checkpoint still matches the one the operation started from.",
          "Local recovery records let Key inspect an interrupted write and retain the previous state or finish a verified new one. Missing or contradictory evidence stops the operation; it does not cause an empty replacement vault to be created.",
        ],
      },
      {
        heading: "Verification is independent of the provider.",
        paragraphs: [
          "Encryption, history checks, and device authorization happen in Key. Local APFS and iCloud Drive have been directly qualified; other folder-based providers still need compatible filesystem behavior and testing.",
          "Your scripts can use the same entry names across enrolled Macs. Verification cannot make a provider deliver missing files or replace a backup. Secret values are encrypted; entry names and structural metadata remain visible in storage.",
        ],
      },
    ],
    scope: "These history protections apply to device-enrolled vaults.",
    references: [
      {
        label: "Provider support and conflicts",
        href: `${projectUrl}#provider-setup-and-conflicts`,
      },
    ],
  },
  recover: {
    intro:
      "With a surviving enrolled Mac and usable vault files, you can authorize a replacement. Every active Mac has equal authority; the first computer you enrolled has no special role that must survive.",
    sections: [
      {
        heading: "Keep access on more than one Mac.",
        paragraphs: [
          "An enrolled Mac is one you have approved to open the vault. After authentication and review, any active Mac can approve a replacement or revoke a lost device without exporting its own private keys.",
          "Keep at least two Macs enrolled and back up the vault files. Another enrolled Mac can authorize a replacement. The backup preserves the data.",
        ],
        code: "key share devices",
      },
      {
        heading: "Changing access changes the encryption.",
        paragraphs: [
          "Adding or removing a Mac creates a new random vault key and re-encrypts the complete current snapshot. Each active Mac receives its own encrypted copy of that key. A newly enrolled Mac receives current data without receiving old encryption keys.",
          "A revoked Mac receives no copy of the new key, preventing it from reading the new snapshot and future changes. Revocation cannot erase old secrets, exports, or history that Mac already had the keys to open.",
        ],
      },
      {
        heading: "Enrollment proves which Mac you are adding.",
        paragraphs: [
          "A new Mac creates its own Secure Enclave identity and answers an invitation that expires after 10 minutes. You compare the displayed device pair and comparison code on both Macs before approving. Approval is bound to that exact exchange.",
          "The approving Mac signs the access change, and the vault key is encrypted for the approved identity. Copying the exchanged messages cannot substitute a different device.",
        ],
      },
      {
        heading: "Physical keys for recovery after every Mac is lost.",
        paragraphs: [
          "Register a compatible PIV hardware key while you still have access. If every enrolled Mac is lost, you can use the registered key and the complete encrypted vault files to recover. You’ll need the key’s PIV PIN and a physical touch to approve its use.",
          "A hardware key holds no copy of your vault. Back up the complete folder separately. Register and check a second key, then store it apart from the first. Either registered key can recover the vault independently.",
        ],
      },
    ],
    scope:
      "Without a surviving enrolled Mac or a previously registered recovery key, your vault files alone can’t restore access. Your Mac password and cloud account can’t restore it either.",
    references: [
      {
        label: "Enrollment and device continuity",
        href: `${projectUrl}#enrolling-another-mac`,
      },
      {
        label: "Hardware recovery guide",
        href: `${projectUrl}/blob/main/docs/recovery-user-guide.md`,
      },
    ],
  },
}
