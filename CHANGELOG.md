# Changelog

## 1.2.1

### Fixed

- `ChordProParser.parse()` now resets its per-parse state (song, current section, open section tag, line index and warnings), so a reused parser instance returns a fresh `Song` and fresh `warnings` on each call.
- Warning line numbers now match the source sheet when it starts with blank lines.
- `capo` must be a whole integer between 0 and 24, `tempo` a positive number up to 1000 and `duration` either seconds or `mm:ss`; values such as `5junk`, `-1` or `4m` now produce the existing `*_metadata_invalid` warnings instead of being partially parsed and stored.
- A duration given in seconds no longer also emits a `duration_time_format_invalid` warning.
- Tab lines must start with a letter string name; the previous `[aA-zZ]` character class also accepted `[`, `\`, `]`, `^`, `_` and `` ` ``.
