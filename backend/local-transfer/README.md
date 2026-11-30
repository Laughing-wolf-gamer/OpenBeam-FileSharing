# OpenBeam Local Transfer

The local transfer host lets people upload files to a parent computer and lets
other devices on the same Wi-Fi/LAN download them without internet access. Files
are stored on the parent and are not sent to OpenBeam's cloud.

## Install the Windows host app

Download the Windows installer from the [OpenBeam Local Transfer page](https://openbeam.cloud/local-transfer).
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

The release workflow builds a per-user Windows installer and attaches it to a
GitHub Release when a `local-transfer-v*` tag is pushed. It can build for free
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

The website's download button points to the latest installer asset. Verify the
GitHub Actions build and download the installer from a clean Windows machine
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
