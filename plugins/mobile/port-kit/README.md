# port-kit

Port a mobile app to another technology: reverse engineer it into a neutral specification, then rebuild it with data continuity and a parity check.

| Skill | What it does |
|-------|--------------|
| `app-adapt` | Rebuilds an existing app in another technology (Swift or Kotlin to Expo, React Native to Flutter and so on) from its specification, with a migration strategy, mapping, data and signing continuity and a parity check. Use to port, rewrite or move a mobile app. |
| `app-reverse` | Reverse engineers an existing app (Swift, Kotlin, Flutter, React Native, Expo, web) into a technology-neutral specification - use cases, screens, navigation, domain model, API, storage, platform features - with file evidence. Use before porting or rewriting, or to understand an inherited app. |

In Claude Code, installing this plugin also installs: `engineering-kit`, `platform-kit`, `ooad-kit`. Other hosts have no plugin dependencies: install those too.

Quick install in Claude Code:

```shellscript
/plugin install port-kit --marketplace ofcskn/plugins
```

Installation for every host is in the [repository README](../../../README.md#install). MIT licensed.
