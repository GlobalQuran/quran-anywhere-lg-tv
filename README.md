# Global Quran for LG TV (webOS)

Listen to the Quran, verse by verse, with its translation, on an LG TV. A web app (HTML, CSS, JavaScript; no build step) packaged as an `.ipk`.
Same features as the Apple TV and Android TV apps. The app lives in `app/`.

## Run it in a browser
```bash
npm start      # http://localhost:8790 (arrow keys, Enter; Esc or Backspace is Back)
```
The screen is drawn at 1920 x 1080 and scaled to the window. Sign-in by code needs the login service to allow web-app origins (done on the server for the TV app); try it on the TV.

## Put it on your own LG TV
1. On the TV install **Developer Mode** (LG Content Store), sign in with an LG developer account and switch **Dev Mode Status** and **Key Server** on. Note the TV's IP address and the passphrase.
2. On the computer (Node needed):
   ```bash
   npx -y -p @webos-tools/cli ares-setup-device --add tv --info "{'host':'<TV IP>','port':'9922','username':'prisoner'}"
   npx -y -p @webos-tools/cli ares-novacom --device tv --getkey      # enter the passphrase
   npm run package && npm run install-tv && npm run launch-tv
   ```
3. `npm run inspect-tv` opens the TV's web inspector. A Developer Mode session on the TV expires after a while and must be extended in the Developer Mode app.

## Remote
Arrows move, OK presses, Back goes back (Home: leaves). Play/Pause/Stop/FF/Rew keys work. In Listen the buttons fade after 5 s; Left and Right then step through verses. The Magic Remote's pointer works too.

## Notes
- Works on webOS 4 and up (Chromium 53+): ES2015, flexbox, no async/await.
- The Madani Mushaf lettering uses colour fonts (COLR). A TV browser that draws them in one colour is detected at run time and the app shows Amiri Quran with the tajweed colours instead.
- Public repository: the app sends an identification API key (not a secret) to the API only.
