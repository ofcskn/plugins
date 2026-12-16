# Concept mappings

Map by responsibility. Check the target's current documentation before relying on an API.

| Responsibility | SwiftUI (UIKit) | Kotlin Compose | Flutter | Expo / React Native |
|----------------|-----------------|----------------|---------|---------------------|
| Screen | `View` (`UIViewController`) | screen composable | widget | screen component, route file |
| View state | `@Observable` model | `ViewModel` + `StateFlow` | view model (`ChangeNotifier`) | hook |
| Local view state | `@State` | `remember` | `StatefulWidget` | `useState` |
| Injection | `@Environment`, initialiser | Hilt | constructor at the root | context, factory |
| Stack navigation | `NavigationStack` | Navigation Compose | `Navigator` | Expo Router or React Navigation stack |
| Tabs | `TabView` | Material navigation bar | `NavigationBar` / `CupertinoTabBar` | native tabs |
| Async | `async`/`await`, actors | coroutines, `Flow` | `Future`, `Stream` | promises |
| Preferences | `UserDefaults` | DataStore | `shared_preferences` | AsyncStorage or MMKV |
| Secrets | Keychain | Keystore | `flutter_secure_storage` | `expo-secure-store` |
| Database | SwiftData, Core Data | Room | Drift, sqflite | `expo-sqlite` |
| Tests | Swift Testing, XCTest | JUnit, Compose tests | `flutter test` | Jest, Testing Library |

## Common traps

- Local data: a new library does not read the old file or key format by itself. Write the migration and test it from a build of the old app.
- iOS keychain items and Android keystore keys depend on app id and signing identity.
- Threading rules differ: keep UI updates on the main thread in every target.
- Widgets, Live Activities, watch apps and some services stay native even in a cross-platform app.
