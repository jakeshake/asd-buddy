# Home server (Docker / Unraid)

Run ASD Buddy on your own server to use it in a computer browser and keep it synced with the Android app.
One container holds one family's record.

![ASD Buddy in a computer browser](screenshots/computer-today.png)

*Screenshots use made-up demo data.*

## Install on Unraid

1. Copy the template to the flash drive (Unraid terminal):

   ```bash
   wget -O /boot/config/plugins/dockerMan/templates-user/my-asd-buddy.xml \
     https://raw.githubusercontent.com/jakeshake/asd-buddy/main/unraid/asd-buddy.xml
   ```

   The template is also published in [jakeshake/unraid-templates](https://github.com/jakeshake/unraid-templates).

2. Docker → **Add Container** → Template: **asd-buddy** → **Apply**.
3. Open the container **Log** and copy the sync key (also in `appdata/asd-buddy/sync-key.txt`).
4. Open the Web UI and enter the key.

## Updating

On Unraid: **Docker → Check for Updates → apply update** on `asd-buddy`. With plain Docker, pull the image and recreate
the container with the same `/data` volume. Update the phone app at the same time.

## Plain Docker

```bash
docker run -d --name asd-buddy -p 8420:8420 -v /path/to/data:/data --restart unless-stopped ghcr.io/jakeshake/asd-buddy:latest
docker logs asd-buddy   # shows the sync key
```

## Connect the phone

Install the newest APK, then **More → Home server sync**. Enter the server address (for example
`192.168.1.10:8420`) and the key. What is already on the phone and on the server is combined.

If your data is on the phone today, connect the phone **before** entering anything on the computer.

## How syncing behaves

- The app works offline. It syncs when opened, a few seconds after a change, and every 20 seconds while open.
  It does not sync while closed.
- Separate entries from different devices are all kept. Deletions carry over.
- If two devices change the very same field before syncing, the one that syncs last wins. If one deletes an
  entry the other edited, the edited entry is kept.
- Dose reminders ring on the phone only, and each phone chooses whether to ring.
- Use the same app version on every device. A device that is older than the data stops syncing and says so.

## Using it away from home

The server speaks plain HTTP. On your own network that is usually acceptable. For access from outside, put it
behind HTTPS (for example a Cloudflare Tunnel or a reverse proxy) or use a VPN. Do not forward the port to the
internet as it is.

The app signs in with the sync key only. A browser sign-in page in front of `/api/` (such as Cloudflare Access)
will block the phone from syncing.

## Backups

The server keeps the last 30 saved versions and one per day for 60 days in `data/backups/`. Each file can be
restored with **More → Backup & export → Restore from backup**. Restoring switches sync off on that device first.

To make a restored copy replace what the server holds: stop the container, move `state.json` out of the data
folder, start it, restore on one device, then connect that device before the others. Devices that still hold
newer entries will add them back when they reconnect; erase those first if you don't want that.

Back up the data folder along with the rest of your appdata. It is not encrypted on disk.

## Settings

| Variable | Default | Meaning |
| --- | --- | --- |
| `SYNC_KEY` | generated | Your own key, 12 characters or more. |
| `PORT` | `8420` | Port inside the container. |
| `PUID` / `PGID` | `99` / `100` | Owner of the data files. |

To change a generated key, delete `sync-key.txt`, restart, and reconnect each device.

## Run without Docker

```bash
npm install
npx expo export --platform web
node server/server.mjs
```
