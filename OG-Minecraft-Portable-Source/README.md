# OG Minecraft Desktop

A **local Windows desktop app** for up to five independently authenticated Microsoft/Minecraft Java accounts. Built with Electron and Mineflayer.

## Portable Windows EXE

This archive provides source code and an automated GitHub Actions build for a **portable EXE**, not a compiled EXE. See `PORTABLE-BUILD.md` for step-by-step instructions to build it on a hosted Windows runner without batch files.

Smart App Control may still block an unsigned portable EXE. Do not disable Windows security protections to run it.

## Security and data storage

- Microsoft passwords are never collected by the app.
- Microsoft authentication tokens are cached locally by Mineflayer/Prismarine Auth in Electron's `userData/auth-cache` folder, typically `%APPDATA%/og-desktop-client/auth-cache` (exact path depends on Electron app name).
- Account emails and server settings are stored in Electron's userData directory as `settings.json`.
- The app uses context isolation, sandboxed rendering, disabled Node integration, restricted IPC, and only allows launching Microsoft's official sign-in URL.
- **Do not share your auth-cache folder or full application data folder.** Its tokens can provide access to your accounts.
- No Discord bot tokens, old `.env`, invoices or legacy authentication caches were included in this ZIP.
- Only use the software with your own accounts on servers permitting automation.

## Notes

- This is a local app: your **PC must remain powered on** for clients to stay connected. It is not cloud hosting.
- The app has not been verified against the live OG DonutSMP server. Minecraft versions, server plugins, queue systems, or auth changes may require adjustments.
- If chat doesn't display, check the connection log for version errors or kicks. Default version is `auto`.
- The app only connects to Minecraft **Java Edition**, not Bedrock.
- Switching server settings requires disconnecting all accounts.
- Removing an account does not delete its cached token. To fully sign out, close the app, then delete its specific auth cache data from the app userData folder. Be careful not to delete tokens for accounts you still use.
