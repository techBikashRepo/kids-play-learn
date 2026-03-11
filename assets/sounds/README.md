# Kids Play & Learn — Sound System

All sounds in this app are **synthesized in real-time** using the
Web Audio API, so **no audio files are required** to run the app.

## Sounds generated:

| Sound         | Trigger       | Web Audio Type     |
| ------------- | ------------- | ------------------ |
| click.wav     | Button tap    | Triangle 880Hz     |
| correct.wav   | Right answer  | Arpeggio 523→784Hz |
| wrong.wav     | Wrong answer  | Descending 330Hz   |
| celebrate.wav | Game complete | Fanfare melody     |
| piano-do.wav  | Piano key C4  | Triangle 261Hz     |
| piano-re.wav  | Piano key D4  | Triangle 293Hz     |
| piano-mi.wav  | Piano key E4  | Triangle 329Hz     |
| piano-fa.wav  | Piano key F4  | Triangle 349Hz     |
| piano-sol.wav | Piano key G4  | Triangle 392Hz     |
| piano-la.wav  | Piano key A4  | Triangle 440Hz     |
| piano-si.wav  | Piano key B4  | Triangle 493Hz     |
| animal-\*.wav | Animal sound  | DTMF synthesis     |
| coin.wav      | Star earned   | Beep 1047Hz        |

## Pronunciation

All word pronunciations use the **Web Speech API**:

- English: `lang = "en-US"` (or `en-IN`)
- Hindi: `lang = "hi-IN"`

Voice availability depends on the OS/browser. Hindi voice
is available on Android, modern iOS, and Windows with
Hindi language pack installed.

## To add custom sounds:

Drop MP3/WAV files here and update `SOUND_FILES` in script.js.
