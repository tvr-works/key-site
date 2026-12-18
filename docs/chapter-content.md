# Go deeper content

The five inline articles explain shell workflows, running commands with secrets, device-enrolled authentication, verified folder synchronization, and device continuity. The writing names mechanisms, explains their consequences, and states the limits that matter to the reader. Use and Run share a command walkthrough. Authenticate, Sync, and Recover use explanatory illustrations.

Copy lives in `src/content/chapter-details.ts`. `src/components/feature-details.tsx` renders the shared article content; `src/components/chapter-reader.tsx` owns the overview, reading layout, focus, and scroll navigation. Desktop uses shadcn Scroll Area, while mobile uses document scrolling. The article stays available below the overview, with a sticky Back to overview control. Go deeper moves focus to the article heading and scrolls its start into view. Both controls respect reduced motion. Reading pauses automatic playback, and changing chapters mounts a fresh overview.

## Evidence reviewed

Source repository: `/Users/tim.vanreenen/Code/key`, clean checkout at `2adba7de353acce68f5a3a0303259cba25d851f5`, inspected September 6, 2026. These are source and documentation observations, not a new execution or security audit of Key. The marketing site's build, accessibility checks, and browser checks are separate.

The December 17, 2026 refresh checks the shell examples, process behavior, session limits, and hardware recovery against [Key v0.5.0](https://github.com/tvr-works/key/tree/v0.5.0) (`6b3decf`). Earlier Sync implementation notes below retain their original scope.

### Use

- `Sources/KeyCore/KeyCLIApplication.swift`: secure/piped input, get output formatting, copy dispatch, lock, and TOTP normalization.
- `Sources/KeyCore/InputOutput.swift`: terminal echo suppression, UTF-8 piped input, and separate stdout/stderr.
- `Sources/KeyCore/V3DeviceWrappedVaultMutationService.swift`: ordinary secrets preserve their input; TOTP seeds are normalized.
- `README.md`, Quick start: supported command examples, external generator composition, optional fzf, Base32 seeds, and the absence of full otpauth URL support.

The examples do not put a secret literal in command arguments. This does not promise that piping a value removes it from the memory or output of receiving programs. Locking does not erase previously revealed values.

### Run

- `README.md` and `docs/release.md` describe the environment mappings, zsh completion, device enrollment requirement, and the switch to `--totp-secret` for Add and Edit.
- `Sources/KeyCore/KeyCLIApplication.swift` resolves the executable, requests all entries together, and checks the complete response before launching. `RunExecutable.swift` overlays the mappings on the inherited environment and calls `execve`.
- `V3DeviceWrappedReadOnlyVaultRuntime.readForRun` reads under one verified session and rechecks authority. `V3RecoveryVaultRuntimeTests` covers cancellation, incomplete reads, authenticator rejection and a real command with encrypted fixtures. `docs/roadmap.md` records the signed Preview exercise and its limits.

Show trusted commands on an enrolled Mac. Session reuse can still require interactive approval. The command and descendants can log or retain secrets. Mappings describe launch inputs and do not restrict other access through the unlocked CLI. Avoid claims about agent isolation, output masking or unattended CI. The sample projects and scripts illustrate applications that already consume the named variables.

### Authenticate

- `Sources/KeyCore/V3EnrollmentDeviceIdentityStore.swift`: separate Secure Enclave P-256 signing and key-agreement keys; `kSecAttrAccessibleWhenUnlockedThisDeviceOnly`; `.privateKeyUsage` and `.userPresence` access control.
- `Sources/KeyCore/V3VaultKeyHPKE.swift`: CryptoKit HPKE with P-256, HKDF-SHA256, AES-256-GCM, and binding to vault ID, key ID, recipient, and authority transition.
- `Sources/KeyCore/V3EntryCipher.swift` and `V3EntryAuthenticationContext.swift`: authenticated encryption tied to entry identity, name, type, revision, vault, and key.
- `Sources/KeyCore/V3DeviceWrappedVaultKeySession.swift`: memory-only raw key storage, 15-minute inactivity expiration, invalidation, and refresh on key use.
- `Sources/KeyCore/KeyServiceHandler.swift`: production composition of device-wrapped key access, reads, mutations, and catch-up.
- [Apple authentication policy](https://developer.apple.com/documentation/LocalAuthentication/LAPolicy/deviceOwnerAuthentication): Touch ID and paired Watch discovery can run in parallel; password fallback and hardware/settings conditions apply.
- [Apple Secure Enclave key protection](https://developer.apple.com/documentation/Security/protecting-keys-with-the-secure-enclave): private key material is not exportable in plaintext.

Do not imply that the vault's AES operations happen inside the Secure Enclave, that the raw vault key never enters process memory, or that each secret read requires separate approval. The Enclave protects device private keys; Key Agent uses the unwrapped vault key in a bounded session. The Mac password authorizes key access and is not a vault-key derivation or catastrophe-recovery method.

### Sync

- `Sources/KeyCore/V3DeviceWrappedManifestEnvelope.swift`, `V3ManifestAuthentication.swift`, and `V3EntryCipher.swift`: authenticated manifests, exact object digests, and entry verification.
- `Sources/KeyCore/V3ManifestReplayProtection.swift` and `V3ManifestCheckpointKeychainStore.swift`: exact, local, conditionally advanced checkpoints.
- `Sources/KeyCore/V3DeviceWrappedCatchUpCoordinator.swift`: authenticated forward progress, ordered content/key transitions, conflict classification, and explicit stale-read gates.
- `Sources/KeyCore/V3DeviceWrappedContentMutationPublisher.swift`: anchored transaction recovery records, staged immutable publication, entries before manifest, read-back validation, and conditional checkpoint advance.
- `Sources/KeyCore/V3DeviceWrappedInterruptedTransactionRecoverer.swift`: recovery of ordinary device-wrapped transactions.
- `docs/security-continuity-recovery.md`: APFS/iCloud qualification, filesystem requirements, availability versus failed verification, and recovery limitations.

The text distinguishes hashes that identify bytes from keyed authentication that establishes trust. It does not promise provider availability, hidden entry names, compatibility with every provider, or recovery from a folder backup alone.

#### Documentation mismatch: automatic merging

The README describes automatic merging of independent edits. The repository also contains a reconciler and tests for such merge plans, but this is insufficient evidence for automatic merging in the shipping device-enrolled path. `KeyServiceHandler.swift` wires `V3DeviceWrappedVaultRuntime` to `V3DeviceWrappedReadOnlyVaultRuntime` and the device-wrapped catch-up coordinator. `V3DeviceWrappedCatchUpAccessGate.requireCurrent` refuses competing content histories for ordinary reads/writes; explicit stale reads retain the local checkpoint. The inspected device-wrapped read-only adapter's conflict-inspection methods are empty/not-found, and resolution is refused.

The site therefore describes detection, branch preservation, pausing, and explicit stale reads. It does not promise automatic merging or an interactive per-entry resolution workflow for this path. Before adding those claims, trace their integration into the device-enrolled production composition and verify end-to-end behavior. The separate Key repository and its README were not modified in this task.

### Recover

- `Sources/KeyCore/V3DeviceWrappedEnrollmentTransition.swift`, `V3DeviceWrappedEnrollmentTransitionValidation.swift`, and `V3DeviceWrappedEnrollmentTransitionPublisher.swift`: approved enrollment, fresh vault key, complete current-snapshot re-encryption, per-device wrappers, and publication.
- `Sources/KeyCore/V3DeviceWrappedRevocationWorkflow.swift`: device revocation and a new key for remaining active devices.
- [Hardware recovery guide](https://github.com/tvr-works/key/blob/v0.5.0/docs/recovery-user-guide.md) and `docs/piv-recovery-contract.md` describe hardware recovery in Stable since 0.3.0. It requires a previously registered PIV key, its PIN and touch, and complete encrypted vault files. Two independently registered keys provide redundancy. Either can recover the vault.

## Release scope

Authentication, running commands with secrets, verified history and continuity describe device-enrolled vaults. Existing Keychain-backed vaults require explicit migration. Migrating does not register a hardware recovery key.

## Use and Run walkthroughs

`src/content/command-walkthrough.ts` pairs each example with its explanation.
`src/components/command-demo.tsx` renders the same terminal for
both chapters. Use shows Add, Copy, Codes, Pipe, Pick and Get. Run shows Build,
Develop, Test and Automate. Get prints `github/token` and Build supplies the same entry as `GITHUB_TOKEN`. Run derives the
command and table from the same vault entry and variable pairs.

The full loop runs for 2 minutes and 20 seconds. Use gives Add 10 seconds,
Copy 6, Codes and Pipe 8 each, and Pick and Get 6 each. Run gives Build and
Test 12 seconds each and Develop and Automate 8 each. Authenticate, Sync and
Recover get 12, 20 and 24 seconds respectively.
The rail tracks elapsed time across the chapter. The selected example’s underline tracks its
own interval and stays solid with reduced motion.
The clock runs while the page is visible and at least half the demo is in view.
Swiping through the overview lets playback continue. Tapping the demo, selecting
text with a mouse or reading an article pauses it. Play resumes the remaining
time and returns a desktop reader to the overview. Back to overview keeps playback
paused. Selecting an example pauses at the start of that example.
Returning to a chapter restores its first example. Explore Run moves focus from the Use article to the Run tab and
brings the overview into view. Reduced motion suppresses the transitions.
Examples never run commands, access a vault or write to the clipboard.

The browser suite checks the five prerendered articles, keyboard navigation,
example selection, responsive layouts and automated accessibility rules.
It does not certify screen readers or exercise the Key binary.

## Authentication overview

`AuthenticateDemo` shows Touch ID, Apple Watch, and password together in one
surface. The caption explains that macOS can prompt Touch ID and Apple Watch
at the same time, with either method approving the request and the Mac password
as an alternative. This is a simultaneous choice, not a sequence of steps.

The supplied Touch ID PNG is rendered white with CSS, preserving its original
transparency and shape. Watch and password remain inline SVGs. There are
no scene selectors, credential inputs, OS authentication calls, live announcements,
or independent playback timers. All three methods remain visible on mobile.
Protected-key policy and device dependencies remain grounded in the product
sources recorded above. This illustrates available authentication methods rather
than reproducing a system prompt.

## Sync overview

The Sync overview leads with “Safe sync. Your choice of provider.” and explains
one vault across multiple Macs. `SyncDemo` shows one Mac publishing through a
shared folder to two independently verifying Macs. The folder contains a sequence
of manifest states: backward arrows represent parent-hash references, and downward
links identify the encrypted entries referenced by each state. Numbers 01–03 are
illustrative state labels, not filenames or the storage schema. Each receiving
Mac has its own local checkpoint; the diagram does not imply a central server
or a distinguished primary device. It depicts one publication, and any active
enrolled Mac can publish changes.

The summary covers file and history checks before advancing a local checkpoint.
The article explains SHA-256 references and authenticated records. A missing file delays acceptance;
altered entries and competing histories stop advancement. This remains scoped to
the device-enrolled implementation and does not promise automatic conflict merging.
Source tracing confirmed these mechanisms at product commit
`2adba7de353acce68f5a3a0303259cba25d851f5`:

- `V3DeviceWrappedManifestCandidateBuilder.swift`: the parent envelope digest and
  entry inventory are covered by HMAC authentication.
- `V3DeviceWrappedSameEpochCatchUpService.swift`: verify the direct parent,
  authentication, unchanged device authority, and the complete referenced snapshot
  before conditionally replacing the checkpoint.
- `V3DeviceWrappedReadOnlyVaultRuntime.swift`: the snapshot validator checks exact
  entry bytes, structure, and authenticated metadata against manifest references.
- `V3EntryCipher.swift`: verify the expected digest and context, then authenticate
  and decrypt the entry with AES-256-GCM before releasing plaintext.

The network folds into a vertical arrangement at narrow container widths. Sync
has additional reading-pane height for its diagram and summary, with the same
bottom inset for Go deeper and Play. Other chapters retain their existing height.
The caption conveys the diagram’s meaning in accessible text; decorative graphics
are hidden from assistive technology. No additional controls or animation timers
are introduced. The existing automated page accessibility check covers the new
figure and the unchanged technical article.

## Recover overview

`RecoverDemo` depicts an enrolled Mac plus usable encrypted vault files enabling
a replacement Mac. The summary explains that adding or revoking a device rotates the vault key and
re-encrypts the current snapshot. The evidence and limits in the Recover section
above still apply. The overview does not imply automatic replacement enrollment
or that revocation erases previously accessible data.

The physical-key section shows two generic tokens to illustrate an optional
independent backup. One registered token and the complete encrypted vault
files are sufficient. Sync and Recover share `MacIllustration`.
