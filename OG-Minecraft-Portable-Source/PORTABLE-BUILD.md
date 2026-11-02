# Make a portable Windows EXE (no BAT files)

This project contains the Electron/Mineflayer desktop app source, NOT a prebuilt executable.

## Build with GitHub Actions (runs on GitHub, not on your computer)

1. Create a **private** GitHub repository and upload the **contents** of this `OG-Desktop-Client` folder to the repository root, including `.github/workflows/build-windows.yml`.
2. Never upload your `.env`, `auth-cache`, Microsoft device codes, or credentials.
3. Open the repository's **Actions** tab, choose **Build portable Windows executable**, and click **Run workflow**. A push to `main` also initiates a build.
4. When the workflow finishes, open its run and download the `OG-Minecraft-Desktop-Portable` artifact. Extract the downloaded ZIP: inside is the portable `.exe`.
5. Launch the `.exe` on your Windows computer. Its account settings and auth-cache stay in your Windows application-data directory. The executable still needs internet access to connect to Minecraft and Microsoft.

This executable is **unsigned**. Windows Smart App Control might still block it. Do not disable security protections to force it to run. A commercial trusted signing certificate is required for consistently trusted distribution; the GitHub Actions build alone does not supply one.

## Local build, if PowerShell/npm is permitted

From this project directory in a trusted development environment, install Node.js 22+, run `npm install`, then `npm run dist:win`. On Windows, the output is in `dist/`.

## Security

Sign in only via the official Microsoft device-code page shown inside the application. Do not share codes or the auth-cache. This app uses the accounts you authorize on your own PC; the GitHub build needs no account credentials.
