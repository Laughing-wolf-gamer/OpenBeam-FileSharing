# OpenBeam Local Transfer

The local transfer host lets people upload files to a parent computer and lets
other devices on the same Wi-Fi/LAN download them without internet access. Files
are stored on the parent and are not sent to OpenBeam's cloud.

## Install the Windows host app

Choose Windows 7, 10, or 11 on the [OpenBeam Local Transfer page](https://openbeam.cloud/local-transfer) to download the matching installer. Windows 10 and 11 use the current build. Windows 7 uses a separate legacy build based on Electron 22, which is no longer supported or security-maintained; use it only on trusted private networks.
Install and launch **OpenBeam Local Transfer** on the parent computer. The app
shows available local network addresses; choose the address reachable from the
child device and share its room link. The child opens that link in any modern
browser; no child-side installation is required.

Both devices must be on the same Wi-Fi/LAN, or the child must connect to a
hotspot provided by the parent. Keep the host app open while transferring.
Files are stored in the app's per-user data directory and persist across
restarts. Set `LOCAL_TRANSFER_STORAGE` before launching the app to choose a
different storage directory.

## Build and publish a Windows installer

The release workflow builds per-user Windows installers for Windows 10/11 and
Windows 7 and attaches them to a GitHub Release when a `local-transfer-v*` tag
is pushed. The Windows 7 build uses Electron 22 because newer Electron versions
do not support Windows 7; Electron 22 is end-of-life and receives no security
updates. It can build for free
without a code-signing certificate; Windows may show a SmartScreen warning for
an unsigned installer. To sign releases, configure both repository secrets:
`WINDOWS_CERTIFICATE_BASE64` (a base64-encoded Windows code-signing PFX) and
`WINDOWS_CERTIFICATE_PASSWORD`. These are supplied to electron-builder as
`CSC_LINK` and `CSC_KEY_PASSWORD`; do not commit them. Configure both secrets or
neither. Signing reduces security warnings, but SmartScreen reputation may
still take time to establish.

Create and push a release tag after reviewing the release:

```powershell
git tag local-transfer-v1.0.0
git push origin local-transfer-v1.0.0
```

The website's download buttons point to the matching installer assets in the
latest release. Verify both installers on their supported Windows versions
before announcing a release.

## Run the development host from Node.js

For development or admin-managed use, install the backend dependencies and run:

```powershell
cd backend
npm run local-transfer
```

Open one of the printed room links and share it with devices on the same
network. The link contains a private room key; anyone who has it can upload
and download all files in that room.

Allow the app through the parent's firewall only on trusted private networks.
Do not configure router port-forwarding or expose the service to the public
internet.

The development host stores files under `backend/local-transfer/storage` by
default. Room files and the room key persist across restarts. The default limits
are 100 GB per file and 250 GB total. Set `LOCAL_TRANSFER_PORT`,
`LOCAL_TRANSFER_HOST`, `LOCAL_TRANSFER_STORAGE`,
`LOCAL_TRANSFER_MAX_FILE_BYTES`, or `LOCAL_TRANSFER_MAX_STORAGE_BYTES` to
customize the development host.

Files remain in the host storage until manually removed. Stop the service before
cleaning its storage directory.
