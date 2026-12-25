# Hindi Reel Subtitles
A privacy-first, dependency-free subtitle editor for short videos. Built for Hindi, Rajasthani and other Unicode languages.

**हिंदी/राजस्थानी वीडियो के लिए एक छोटा, ऑफलाइन सबटाइटल टूल।** अपने वीडियो या स्क्रिप्ट को खोलें, कैप्शन की शुरुआत और अंत सही करें, फिर SRT या WebVTT डाउनलोड करें। वीडियो किसी सर्वर पर नहीं जाता।

## Try it
- Download this repository and open `index.html` in a modern browser. No install, API key, or account needed.
- Choose a local video (optional). Paste the spoken script and specify its total length.
- Generate estimated cues, play the video, adjust timestamps and text, and download SRT or WebVTT.
- Import an existing SRT to fix timings. Shift every cue forward/backward, sort, and validate.
- A built-in example works even without a video file.

On desktop, you can also serve the folder with:
```sh
python -m http.server 8000
```
Then open `http://localhost:8000`. Supported playback formats depend on your browser. To generate a single-file version, run `node build-standalone.cjs`.

## Scope & privacy
- Automatic timing is estimated from text length and punctuation. **Not speech recognition, translation or automatic transcription.** Always check against the real narration.
- Devanagari grapheme-aware character counts via `Intl.Segmenter` when supported, with an approximate fallback on older browsers.
- Preview only: this tool does not burn subtitles into a video. Import the exported file into an editor that supports that subtitle format.
- No servers, network requests, third-party libraries, tracking or ads. Only the caption draft settings are saved in browser local storage (when available). The video itself is never saved by this app. Clear browser site data to remove the saved script, settings, and captions.
- Some browsers restrict local file access/clipboard. Use downloads, or the optional local server above.

## Tests / development
Requires Node.js 18+ for tests only. No dependencies to install:
```sh
node --test test/core.test.cjs
```
`core.js` provides reusable timing, segmentation, validation and subtitle parsing/export. `app.js` is the interface, `style.css` the responsive layout.

## Help improve it
Please test with real, non-sensitive Hindi/Rajasthani scripts. File an issue for malformed timing, wrapping or accessibility bugs. Include a small reproducible subtitle sample rather than a private recording.
See [CONTRIBUTING.md](CONTRIBUTING.md) and [LICENSE](LICENSE).

Initial version 0.1.0. This is an independent open-source project; it makes no claim of affiliation with any AI provider or social platform.
