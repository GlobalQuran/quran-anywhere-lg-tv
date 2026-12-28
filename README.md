# Global Quran for LG TV

**Listen to the Quran on your LG TV, verse by verse.** The Arabic is shown large in the Mushaf lettering, with the translation underneath, on a calm backdrop that moves with the recitation.

<p align="center"><img src="store/screenshots/2-listen-day.png" alt="Listening to a verse: the Arabic in the Mushaf font with tajweed colours and the translation below" width="880"></p>

<table>
<tr>
<td width="50%" align="center"><img src="store/screenshots/1-home-day.png" alt="Home screen"><br><sub><b>Home</b> · resume where you stopped</sub></td>
<td width="50%" align="center"><img src="store/screenshots/3-surahs-day.png" alt="All 114 surahs"><br><sub><b>Surahs</b> · all 114, one press away</sub></td>
</tr>
<tr>
<td align="center"><img src="store/screenshots/5-listen-night.png" alt="Listening at night"><br><sub><b>Night look</b></sub></td>
<td align="center"><img src="store/screenshots/4-settings-day.png" alt="Settings"><br><sub><b>Settings</b> · reciter, translation, look</sub></td>
</tr>
</table>

## What you get

- 🎧 All 114 surahs, verse by verse, from the reciter you choose
- 🌍 A translation in your language, with transliteration if you like
- 🌗 Day and Night looks, with gentle moving backgrounds
- 📺 Made for the remote: arrows, OK and Back. Play/pause and skip keys work too
- ⭕ A ring on every surah shows how much of it you have listened to, and turns solid gold when you finish it
- 🔄 Optional sign-in with a short code (no typing on the TV) so your place, progress and settings follow you across Global Quran apps
- 🆓 Free, no ads, no tracking

## Get it

**Coming soon to the LG Content Store.** Until then, you can put it on your own TV (see below), or try it in your web browser.

## Try it in your browser

```bash
npm start        # then open http://localhost:8790
```

Use the arrow keys and Enter. Esc or Backspace is Back.

## Put it on your own LG TV

1. On the TV, install **Developer Mode** from the LG Content Store. Sign in with a free LG developer account and turn on **Dev Mode Status** and **Key Server**. Note the TV's IP address and passphrase.
2. On your computer (needs [Node.js](https://nodejs.org)):
   ```bash
   npx -y -p @webos-tools/cli ares-setup-device --add tv --info "{'host':'<TV IP>','port':'9922','username':'prisoner'}"
   npx -y -p @webos-tools/cli ares-novacom --device tv --getkey     # type the passphrase shown on the TV
   npm run package && npm run install-tv && npm run launch-tv
   ```
   (`prisoner` is the standard username LG uses for every TV in Developer Mode.)
3. Developer Mode expires after a while: extend it in the Developer Mode app on the TV.

---

## For developers

- Plain HTML, CSS and JavaScript in `app/`, with no build step. It's packaged as an `.ipk` for webOS.
- Works on webOS 4 and up (Chromium 53+): ES2015 and flexbox, no async/await.
- Drawn at 1920 × 1080 and scaled to the screen.
- The Mushaf lettering uses colour fonts. If a TV draws them in one colour, the app notices and switches to Amiri Quran with tajweed colours.
- `npm run inspect-tv` opens the TV's web inspector.
- Text, translations and audio come from the [Global Quran API](https://docs.globalquran.com). The API key in the code only identifies the app; it isn't a secret.

## Part of Quran Anywhere

The Global Quran reader on every screen: [web](https://github.com/GlobalQuran/quran-anywhere) · [phones, tablets and computers](https://github.com/GlobalQuran/quran-anywhere-app) · [Apple TV](https://github.com/GlobalQuran/quran-anywhere-apple-tv) · [Android TV](https://github.com/GlobalQuran/quran-anywhere-android-tv) · **LG TV** · [Apple Watch and Wear OS](https://github.com/GlobalQuran/quran-anywhere-watch) · [Apple Vision Pro](https://github.com/GlobalQuran/quran-anywhere-vision-pro) · [Meta Quest](https://github.com/GlobalQuran/quran-anywhere-quest-vr) · [WordPress](https://github.com/GlobalQuran/quran-anywhere-wordpress)

## License

The code is licensed under [Apache 2.0](LICENSE). The names "Global Quran" and "Quran Anywhere" and their logos are not part of that license, so if you build on this code, please give your app its own name.

The Quran text, translations, recitations and Mushaf fonts (from [Quran.com](https://quran.com)) come from their own sources and keep their own terms.
