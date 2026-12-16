<!-- design-kit:start -->
## Design contract

Follow this in every change without being asked. It applies before writing code, not only in review.

**Before code**
1. Name the use case and the domain concepts it touches. Reuse existing types and components before adding new ones.
2. Give each responsibility one owner (GRASP): behaviour goes where the data is (Information Expert); whoever contains or records an object creates it (Creator); UI events go to a controller, view model or hook (Controller); vary by type through polymorphism, not repeated `switch` (Polymorphism); put an interface in front of what is likely to change (Protected Variations, Indirection); when no domain object fits, invent a focused one (Pure Fabrication); keep Low Coupling and High Cohesion.

**Layers**
- View: renders state and forwards events. No network, storage or business rules.
- State holder (view model, hook, store): turns use cases into view state.
- Domain: plain types and rules. No UI or platform imports.
- Data: repositories and services. Never imports views.

**Components**
- A screen composes components. A component has one job; extract it when a file passes about 300 lines or a function 80.
- Colours, spacing and text styles come from the theme. Text follows the user's size setting.
- Every control has an accessible name and a platform-sized touch target (iOS 44 pt, Android 48 dp).
- Build for the platform: Apple Human Interface Guidelines on iOS, Material and Android quality guidelines on Android. Do not copy one onto the other.

**Done means** the design check passes (`node .design-kit/design-check.mjs` when installed), tests pass, and you say which responsibility each new type owns.
<!-- design-kit:end -->
