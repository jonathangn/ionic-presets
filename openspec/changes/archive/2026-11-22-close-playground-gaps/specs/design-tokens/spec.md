# Spec Delta

## MODIFIED Requirements

### Requirement: Mode and dark overrides
The `modes` group SHALL accept `ios` and `md` sub-documents that override any token group except `modes`, `dark` and `components`, including `colors` and `app`, for one platform mode only. The `dark` group SHALL accept overrides for `colors` and `app` that apply in the dark palette. Override keys MUST name tokens that exist in the base document. The radius and spacing scales a mode resolves to, the base scale with the mode's overrides on top, MUST keep the same order rules as the base scales.

#### Scenario: iOS-only radius
- **WHEN** `modes.ios.radius.md` is `10px` and `modes.md` is absent
- **THEN** the ios mode resolves `radius.md` as `10px` and the md mode resolves the base value

#### Scenario: iOS-only color
- **WHEN** `modes.ios.colors.primary` is `#007aff`
- **THEN** the ios mode resolves `colors.primary` as `#007aff` and the md mode resolves the base value

#### Scenario: Unknown override key
- **WHEN** `modes.ios` contains a token that is not defined in the base document
- **THEN** validation fails and the error names that key

#### Scenario: Mode override out of order
- **WHEN** `modes.ios.radius.sm` is `20px` and the base `radius.md` is `8px`
- **THEN** validation fails with an error at `modes.ios.radius.sm` that names `radius.md`

### Requirement: Defaults follow Ionic
The default token document SHALL use Ionic's default theme colors, app colors, stepped scales and font family, and Ionic's md values for component radii, size and elevation where one global scale can express them. Default typography sizes and weights SHALL leave Ionic's native text in place in both modes. Where Ionic's native values differ by component or by mode, the default MAY differ from Ionic, and each such difference MUST be documented.

#### Scenario: Empty document
- **WHEN** a document contains only `version`
- **THEN** it resolves to the full default document

#### Scenario: Default colors
- **WHEN** CSS is generated from the default document
- **THEN** every `--ion-color-*`, `--ion-background-color*` and `--ion-text-color*` value equals Ionic's default

#### Scenario: Documented differences
- **WHEN** a default token replaces a native Ionic value that differs by component or mode
- **THEN** that difference is listed in the core package documentation

#### Scenario: Native typography at the defaults
- **WHEN** the default document is applied to an Ionic app in ios and in md mode
- **THEN** toolbar titles, card titles, card subtitles and buttons keep Ionic's native font sizes and weights
