# Building Boccantina Inventory as a Windows Desktop App

This project has been wired up with [Tauri v2](https://tauri.app), which wraps
the existing React/Vite frontend in a native desktop shell and produces a
proper Windows installer (`.exe`, NSIS-based).

**Good news about this specific app:** it's a fully client-side SPA. It
stores everything (inventory, orders, session) in the browser's
`localStorage` — there's no backend server and no API key required to run
it. The `@google/genai` and `express` packages in `package.json` are unused
leftovers from the AI Studio template and can be ignored or removed later.

What was added to make this a desktop app:
- `src-tauri/` — the Rust/Tauri shell (config, icons, minimal Rust entry point)
- `@tauri-apps/cli` and `@tauri-apps/api` in `package.json`
- `npm run desktop:dev` / `npm run desktop:build` scripts
- `.github/workflows/build-windows.yml` — a CI workflow that builds the
  installer on a real Windows machine in the cloud
- An app icon (`src-tauri/icons/`) generated from your existing gold "B"
  Boccantina logo

---

## Option A (recommended): Build via GitHub Actions — no Windows PC needed

Tauri's Windows installer step (NSIS) is built using native Windows tooling.
The most reliable way to produce it — without owning a Windows machine, and
without flaky Linux-to-Windows cross-compilation — is to let GitHub build it
for you on an actual `windows-latest` runner.

1. Push this project to a GitHub repository (public or private; Actions on
   private repos are free for a generous monthly minutes allowance).
2. Go to the repo's **Actions** tab, choose **Build Windows Installer**, and
   click **Run workflow**.
3. Wait for it to finish (a few minutes). Open the completed run and download
   the **boccantina-inventory-windows-installer** artifact — that's your
   `.exe` installer.
4. Double-click the `.exe` on any Windows 10/11 machine to install the app.
   Tauri apps on Windows use the system's built-in WebView2 runtime — it's
   pre-installed on virtually all current Windows 10/11 systems, and the
   installer will prompt to fetch it automatically if it's somehow missing.

You can also trigger it automatically by pushing a git tag like `v1.0.0`
(`git tag v1.0.0 && git push --tags`).

---

## Option B: Build locally on a Windows machine

If you have access to a Windows PC:

1. **Install prerequisites:**
   - [Node.js](https://nodejs.org) (LTS)
   - [Rust](https://www.rust-lang.org/tools/install) via `rustup` — accept
     the default options
   - [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
     — in the installer, select the "Desktop development with C++" workload
   - WebView2 — already included on current Windows 10/11; if missing,
     [Microsoft's installer](https://developer.microsoft.com/microsoft-edge/webview2/)
     will fetch it

2. **Install dependencies and build:**
   ```bash
   npm install
   npm run desktop:build
   ```

3. The installer will be generated at:
   ```
   src-tauri\target\release\bundle\nsis\Boccantina Inventory_1.0.0_x64-setup.exe
   ```
   That's the file you distribute/run to install the app.

To test the app in a dev window first (faster iteration, no installer):
```bash
npm run desktop:dev
```

---

## Why not build the .exe directly in this sandbox?

Producing a genuine Windows installer requires Microsoft's own Windows SDK
components, the MSVC linker, and the NSIS bundler running in a real Windows
(or carefully cross-compiled) environment. Attempting to fake this from a
restricted Linux sandbox tends to produce an installer that either doesn't
actually work on Windows or silently fails in subtle ways — which isn't
something to hand someone as a "finished" file. The GitHub Actions workflow
above runs on Microsoft's actual Windows infrastructure, so the result is a
real, working installer rather than a guess.

---

## Customizing further

- **App icon**: replace the files in `src-tauri/icons/` with your own (must
  include `icon.ico` for Windows) if you'd like something other than the
  generated gold "B" mark.
- **Window size / title**: edit `src-tauri/tauri.conf.json` under `app.windows`.
- **App version**: edit `version` in `src-tauri/tauri.conf.json` — this
  becomes part of the installer filename.
- **Auto-update**: Tauri supports built-in auto-updates if you want future
  versions to update themselves; ask if you'd like this wired up.
