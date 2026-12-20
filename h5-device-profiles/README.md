# H5 Control device profiles

Signed device profiles for the H5 Control app. The app identifies a connected DAC/amp
(SyncLink model name, Bluetooth name, USB vendor/product ID or USB product name), picks the
matching profile, and downloads newer ones from this repository's GitHub Pages site:

    https://rajeshmuralie.github.io/claude/h5-device-profiles/

The app keeps the last good copies for offline use and ships with built-in copies.

## What a profile can do

A profile **describes** a device: which driver it uses, its controls, their SyncLink opcodes,
ranges and labels, and its welcome screen (title, subtitle, colours, image assets in this repo).
It never contains code. Drivers built into the app today:

| driver     | what it is |
|------------|------------|
| `synclink` | Shanling SyncLink (Bluetooth LE / Classic RFCOMM). Settings are kind-6 opcodes (`0x6xx`). |
| `uac`      | Any USB Audio Class DAC: output format, UAC volume / mute. |

Another brand's control protocol (FiiO, Topping, iBasso, Qudelix, …) has to be worked out on the
real device and written as a new driver in the app first; then a profile here can use it.

## Editing a profile

1. Edit or add `profiles/<id>.json` (`id` = file name). **Bump `version`** on every change: the app
   never goes back to a lower version.
2. Sign: `PROFILES_KEY=/path/to/profiles-signing-ed25519.pem node tools/sign.mjs`
   (rebuilds `index.json`, writes every `.sig`). The private key is kept out of this repo.
3. Commit and push. Pages publishes within a minute; the app checks at most every 12 hours, or at
   once from Device → Device profile → Check for updates.

Unsigned or wrongly signed files, a hash that differs from the index, or a profile that fails the
app's schema check are ignored by the app.
