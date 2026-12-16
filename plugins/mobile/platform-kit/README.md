# platform-kit

Mobile platform rules: build and review iOS screens against Apple Human Interface Guidelines, and verify Android screens on a device, including touch targets and labels measured with adb.

| Skill | What it does |
|-------|--------------|
| `android-ux` | Builds and verifies Android screens for real device use - edge-to-edge, predictive back, 48 dp targets, window sizes, dark theme, large text, permissions - and measures a connected device with adb. Use for any Android UI in Compose, Expo, React Native or Flutter. |
| `apple-hig` | Builds and reviews iOS and iPadOS screens against Apple Human Interface Guidelines - targets, Dynamic Type, dark mode, navigation, sheets, alerts, Liquid Glass, accessibility. Use for any iOS UI in SwiftUI, Expo, React Native or Flutter. |

`skills/android-ux/scripts/android-check.mjs` needs `adb` and a device or emulator. It measures touch targets and missing labels and saves screenshots; `--variants` changes dark theme, text size and rotation and restores them.

Quick install in Claude Code:

```shellscript
/plugin install platform-kit --marketplace ofcskn/plugins
```

Installation for every host is in the [repository README](../../../README.md#install). MIT licensed.
