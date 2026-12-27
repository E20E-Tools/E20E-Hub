# Graph Report - src  (2026-12-27)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3743 nodes · 11837 edges · 124 communities (112 shown, 12 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 116 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `aaa7acc9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 41
- Community 42
- Community 43
- Community 44
- Community 45
- Community 46
- Community 47
- Community 48
- Community 49
- Community 50
- Community 51
- Community 52
- Community 53
- Community 54
- Community 55
- Community 56
- Community 57
- Community 58
- Community 59
- Community 60
- Community 61
- Community 62
- Community 63
- Community 64
- Community 65
- Community 66
- Community 67
- Community 68
- Community 69
- Community 70
- Community 71
- Community 72
- Community 73
- Community 74
- Community 75
- Community 76
- Community 77
- Community 78
- Community 79
- Community 80
- Community 81
- Community 82
- Community 83
- Community 84
- Community 85
- Community 86
- Community 87
- Community 88
- Community 89
- Community 90
- Community 91
- Community 92
- Community 93
- Community 94
- Community 95
- Community 96
- Community 97
- Community 98
- Community 99
- Community 100
- Community 101
- Community 102
- Community 103
- Community 104
- Community 105
- Community 106
- Community 107
- Community 108
- Community 109
- Community 110
- Community 111
- Community 112
- Community 113
- Community 114
- Community 115
- Community 116
- Community 118
- Community 119
- Community 120
- Community 121
- Community 122

## God Nodes (most connected - your core abstractions)
1. `useLanguage()` - 188 edges
2. `Button` - 187 edges
3. `useAdminCopy()` - 150 edges
4. `cn()` - 71 edges
5. `Input` - 58 edges
6. `fill()` - 56 edges
7. `Card()` - 47 edges
8. `AssistantChat()` - 45 edges
9. `QueryBuilder` - 41 edges
10. `Product` - 41 edges

## Surprising Connections (you probably didn't know these)
- `historyFor()` --calls--> `db()`  [EXTRACTED]
  lib/command.server.ts → selfhost/server/db.ts
- `keyLabel()` --calls--> `folderLabel()`  [EXTRACTED]
  components/admin/settings-code-map-views.tsx → lib/code-map-graph.ts
- `Route` --calls--> `pageUrl()`  [EXTRACTED]
  routes/affiliates.tsx → lib/seo.ts
- `Route` --calls--> `pageUrl()`  [EXTRACTED]
  routes/try.$productId.tsx → lib/seo.ts
- `PrivacyPage()` --calls--> `useLanguage()`  [EXTRACTED]
  routes/privacy.tsx → lib/language.tsx

## Import Cycles
- None detected.

## Communities (124 total, 12 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (70): AffiliatesTab(), submit(), Draft, Preview(), slugId(), CategoriesTab(), Row, toRows() (+62 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (81): ToolRequestDialog, FormTermsNote(), FieldError(), RequestDraftControls(), RequestReview(), RequestImages(), Receipt, RequestReceipt() (+73 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (58): CopyDecision(), copy(), Decision, Item, SavedDecisions(), SaveDecision(), TeamTrial(), FeatureGate() (+50 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (63): Channel, mailConfigured(), Message, resendConfigured(), resendFrom(), savedSmtp(), sendApplicationMail(), smtpConfig() (+55 more)

### Community 4 - "Community 4"
Cohesion: 0.07
Nodes (47): ChatProductPage(), ProductExperience(), CompareTray(), ProductToolsActions(), TeamTrials(), refresh(), DISCOVERY_GOALS, useLanguage() (+39 more)

### Community 5 - "Community 5"
Cohesion: 0.06
Nodes (63): importModels(), save(), aiConfigSchema, AiSettingsView, AiSpeed, applyChatEngine, getAiSettings, listOpenAiModels (+55 more)

### Community 6 - "Community 6"
Cohesion: 0.05
Nodes (20): AuthErr, AuthEvent, ChangeHandler, createBrowserClient(), exec(), Session, User, clean() (+12 more)

### Community 7 - "Community 7"
Cohesion: 0.08
Nodes (54): ContentSection(), CustomersSection(), AssistantTab(), Detail(), downloadCsv(), Drawer(), EnterpriseSection(), Filters() (+46 more)

### Community 8 - "Community 8"
Cohesion: 0.05
Nodes (64): save(), remove(), change(), change(), submit(), save(), save(), save() (+56 more)

### Community 9 - "Community 9"
Cohesion: 0.07
Nodes (49): fill(), fill2(), Product, chipCode(), ChipInspectorBody(), CircuitCoreStage(), Line, useMobile() (+41 more)

### Community 10 - "Community 10"
Cohesion: 0.05
Nodes (43): ARCHY_MUTED_STORAGE_KEY, ARCHY_GREETING_MAX, ARCHY_GUIDE_DELAY_RANGE, ARCHY_PITCH_RANGE, ARCHY_RATE_RANGE, archyGreetingSchema, ArchyGreetingSettings, ArchyRoute (+35 more)

### Community 11 - "Community 11"
Cohesion: 0.05
Nodes (48): AiMessageRow, listAssistantReplies, toAssistantReplyRow(), BUDGET_ALERT_RATIO, CHAT_GLOBAL_BUCKET, CHAT_GLOBAL_DAY_LIMIT, ipEmailSubject(), RECOMMEND_GLOBAL_BUCKET (+40 more)

### Community 12 - "Community 12"
Cohesion: 0.10
Nodes (48): probe(), AdminAttrs, adminCreateUser(), adminDeleteUser(), adminGetUserById(), adminListUsers(), adminUpdateUserById(), allowAttempt() (+40 more)

### Community 13 - "Community 13"
Cohesion: 0.06
Nodes (38): AdminShell(), ICONS, NavList(), Frame(), NotAdminScreen(), SignInScreen(), DirtyContext, DirtyProvider() (+30 more)

### Community 14 - "Community 14"
Cohesion: 0.06
Nodes (39): ArchyGuide(), ArchyOpenIntent, idleSequence, jokes, Challenge, ChatMessage, GateSession, LiveMsg (+31 more)

### Community 15 - "Community 15"
Cohesion: 0.07
Nodes (44): AREA_LABELS, AreaChips(), AreaDetail(), AreaDiagram(), size(), CardBoundary, CodeChecksCard, CodeMapOverview() (+36 more)

### Community 16 - "Community 16"
Cohesion: 0.07
Nodes (41): IssueEditor(), TrialBrief(), CloudOption(), useWorkPolicy(), AskRecords(), search(), blank, Card (+33 more)

### Community 17 - "Community 17"
Cohesion: 0.09
Nodes (45): EaLayer, CATEGORY_LAYER, chipWidth(), CYCLE_MS, explodeAt(), groupByLayer(), iso(), layerFor() (+37 more)

### Community 18 - "Community 18"
Cohesion: 0.08
Nodes (38): JourneyRating(), MetricsPreference(), ProductCase(), ProductExercise(), change(), save(), start(), Exercise (+30 more)

### Community 19 - "Community 19"
Cohesion: 0.09
Nodes (40): FactList(), HelpLinks(), Interactive(), Island(), JourneyLayout(), Lang, LayoutProps, MissionLayout() (+32 more)

### Community 20 - "Community 20"
Cohesion: 0.07
Nodes (42): amount, content(), core, currencies, evaluate(), fresh(), Goal, goals (+34 more)

### Community 21 - "Community 21"
Cohesion: 0.13
Nodes (26): FunctionInfo, Relation, TableInfo, ALLOWED_SCHEMAS, arrayLiteral(), castType(), Compiled, CompileError (+18 more)

### Community 22 - "Community 22"
Cohesion: 0.07
Nodes (33): NewsletterPreview(), createSupabaseFetch(), isNewSupabaseApiKey(), requireSupabaseAuth, CompositeTypes, Constants, Database, DatabaseWithoutInternals (+25 more)

### Community 23 - "Community 23"
Cohesion: 0.11
Nodes (43): areaName(), Branch(), BundleView(), cached(), clip(), ClusterView(), CodeChecksCard(), CodeMapViewsCard() (+35 more)

### Community 24 - "Community 24"
Cohesion: 0.09
Nodes (44): boxFaces(), P(), buildingFor(), BuildingKind, BuildingSpec, cityBounds(), Footprint, GPt (+36 more)

### Community 25 - "Community 25"
Cohesion: 0.09
Nodes (35): ArchyOperations(), ClassicDashboard(), CommandCenter, dashboardQuery, DashboardSection(), Kpi(), MiniList(), Row() (+27 more)

### Community 26 - "Community 26"
Cohesion: 0.08
Nodes (32): AssistantChat(), ask(), expireSession(), live(), save(), startHuman(), stopHuman(), submit() (+24 more)

### Community 27 - "Community 27"
Cohesion: 0.08
Nodes (24): RFC-3986, Route, postgresStore, Row, BlobStore, filePath(), filesystemStore, s3SettingsFromEnv() (+16 more)

### Community 28 - "Community 28"
Cohesion: 0.08
Nodes (31): ProductMotion(), FooterContent(), SiteFooter(), Toaster(), ToasterProps, ARCHY_TOUR_KEY, linkedFooterParts(), directionOf() (+23 more)

### Community 29 - "Community 29"
Cohesion: 0.08
Nodes (39): deleteFaqAnswer, rateLiveChat, RateResult, readVisitorRating, saveFaqAnswer, cleanStars(), cleanText(), adminCloseLiveChat (+31 more)

### Community 30 - "Community 30"
Cohesion: 0.08
Nodes (37): flapGlyph(), hasArabic(), splitFlapUnits(), branchGeometry(), buildBranch(), Dir, distanceTo(), fitLabel() (+29 more)

### Community 31 - "Community 31"
Cohesion: 0.07
Nodes (36): PlatformMark(), ALL_CATEGORIES, localizedSettings(), pageUrl(), shareImageMeta(), buildTechnologyRoadmap(), proposedPhase(), ROADMAP_PHASES (+28 more)

### Community 32 - "Community 32"
Cohesion: 0.07
Nodes (31): Box, CHIP_CODE_MAX, CircuitLayout, circuitLayout(), desktopLayout(), hTrace(), mobileLayout(), row() (+23 more)

### Community 33 - "Community 33"
Cohesion: 0.07
Nodes (20): CircuitCoreThumb(), GalaxyThumb(), E20eOsThumb(), EaLayersThumb(), MetropolisThumb(), FlipDeckThumb(), LegacyDigitalThumb(), BlueprintThumb() (+12 more)

### Community 34 - "Community 34"
Cohesion: 0.09
Nodes (32): SIGN_IN_COOLDOWN_MS, SIGN_IN_MAX_FAILURES, HeaderBrandLogo(), WatchFilm(), WatchProps, WelcomeScene(), choices, LanguageSwitcher() (+24 more)

### Community 35 - "Community 35"
Cohesion: 0.10
Nodes (30): createSupabaseAdminClient(), createSupabaseFetch(), isNewSupabaseApiKey(), DEFAULT_CONTACT_EMAIL, getPublicContactEmail, contactSettingsSchema, ContactSettingsView, getContactSettings (+22 more)

### Community 36 - "Community 36"
Cohesion: 0.08
Nodes (33): draftFrom(), save(), emptyDraft(), Errors, lines(), ProductDraft, ProductsTab(), validate() (+25 more)

### Community 37 - "Community 37"
Cohesion: 0.10
Nodes (29): FaqReplies(), Draft, Faq, FeedbackSection(), key, load(), Rating, Stars() (+21 more)

### Community 38 - "Community 38"
Cohesion: 0.11
Nodes (30): VisitTracker(), video(), pending, startBrowserTourVisit(), startTourVisit, updateTourVisit, TOUR_VISIT_SESSION, TourVisit (+22 more)

### Community 39 - "Community 39"
Cohesion: 0.09
Nodes (27): attachSupabaseAuth, BodyTooLargeError, bodyTooLargeResponse, isBodyTooLarge(), limitRequestBody(), MAX_BODY_BYTES, tooLarge(), consumeLastCapturedError() (+19 more)

### Community 40 - "Community 40"
Cohesion: 0.12
Nodes (32): chipSlots(), coverRadius(), easeInOut(), EXPAND_MS, IDLE_MS, LENS_RADIUS, lensRadius(), lissajous() (+24 more)

### Community 41 - "Community 41"
Cohesion: 0.09
Nodes (34): cleanup(), save(), show(), restore(), show(), admin(), cleanupRetention, getApplicationHealth (+26 more)

### Community 42 - "Community 42"
Cohesion: 0.10
Nodes (27): bearer(), crossSite(), handleNeon(), health(), json(), readJson(), requestAuth(), Change (+19 more)

### Community 43 - "Community 43"
Cohesion: 0.11
Nodes (29): InfinityHub(), infinityLink(), cubicPath(), HubBox, hubU(), L2DItem, l2dLayout(), LEGACY_DESKTOP_FILES (+21 more)

### Community 44 - "Community 44"
Cohesion: 0.08
Nodes (28): buildCodeMap(), CODE_EXTENSIONS, CODE_MAP_COMPONENTS, CODE_MAP_KINDS, CODE_MAP_VERSION, CodeflowEnvelope, CodeMap, CodeMapFile (+20 more)

### Community 45 - "Community 45"
Cohesion: 0.10
Nodes (28): metricSignal, getJourneyOverview, recordJourneyEvent, recordJourney(), HOME_EVENTS, JOURNEY_EVENTS, JourneyAggregateRow, journeyEventSchema (+20 more)

### Community 46 - "Community 46"
Cohesion: 0.13
Nodes (22): blobStore(), Options, SelfhostConfig, hmac(), safeEqual(), ANON, asRole(), DbRole (+14 more)

### Community 47 - "Community 47"
Cohesion: 0.09
Nodes (28): embeddingModel(), indexedDocs(), queryCache, queryVector(), ReindexResult, reindexSemantic(), semanticConfigured(), semanticContext() (+20 more)

### Community 48 - "Community 48"
Cohesion: 0.09
Nodes (24): EVENT_LABELS, JourneyOverview(), SettingsHistory(), ArchitectureOverview, CodeMapOverview, DESCRIPTIONS, icons, SettingsSection() (+16 more)

### Community 49 - "Community 49"
Cohesion: 0.13
Nodes (21): Request, useConfirm(), AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter(), AlertDialogHeader() (+13 more)

### Community 50 - "Community 50"
Cohesion: 0.11
Nodes (32): Db, issueTourVisitToken(), recordTourSupport(), secret(), tourVisitorIdentity(), verifyTourVisitToken(), AccessPayload, b64u() (+24 more)

### Community 51 - "Community 51"
Cohesion: 0.12
Nodes (26): AcquisitionGuidePanel(), AcquisitionGuide, acquisitionGuide(), salesMailto(), archoneLaunchLabel(), DiscoveryGoal, localizeBeneficiaryDetails(), MaturityLevel (+18 more)

### Community 52 - "Community 52"
Cohesion: 0.11
Nodes (27): labels, HomeMetrics(), pct(), DesignThemeSetting, byRole, captions, cases, goals (+19 more)

### Community 53 - "Community 53"
Cohesion: 0.12
Nodes (24): openToolRequestInChat(), bestMatch(), CLEAR_MS, cycleMs(), DEFAULT_PROBLEMS, HOLD_MS, problemFor(), scoreProduct() (+16 more)

### Community 54 - "Community 54"
Cohesion: 0.10
Nodes (21): BrandLogo(), maskableNow(), boardCentres(), cableAt(), BANDS, Breakable(), easeInOut(), FileIcon() (+13 more)

### Community 55 - "Community 55"
Cohesion: 0.14
Nodes (5): authErr(), BrowserAuth, call(), Channel, send()

### Community 56 - "Community 56"
Cohesion: 0.17
Nodes (25): Composition, f(), gridComposition(), khatam(), KHATAM_RATIO, P, pointedArch(), polygon() (+17 more)

### Community 57 - "Community 57"
Cohesion: 0.10
Nodes (21): Archi(), cards, CommandCenter(), delta(), Filter, Health(), icons, Panel (+13 more)

### Community 58 - "Community 58"
Cohesion: 0.07
Nodes (25): CodeMapKind, CheckId, CodeCheck, codeChecks(), importCount(), ColorBy, FlowLink, FlowNode (+17 more)

### Community 59 - "Community 59"
Cohesion: 0.12
Nodes (24): AdminResult, AffiliateRow, affiliatesQueryOptions, listAffiliates, buildCatalog(), getProductScreenshots, optimizedImage(), productScreenshotsQuery() (+16 more)

### Community 60 - "Community 60"
Cohesion: 0.09
Nodes (22): areaGraph(), byWeight(), AreaLink, areaOf(), AreaSummary, buildGraph(), CodeGraph, CodeMapDiff (+14 more)

### Community 61 - "Community 61"
Cohesion: 0.14
Nodes (13): ArchyActions, finishArchyClip(), playArchyClip(), archyGestureClips(), Pose, poses, createArchyRig(), Finish (+5 more)

### Community 62 - "Community 62"
Cohesion: 0.08
Nodes (23): AMOUNT_RANGES, base, csvCell(), CURRENCIES, FINANCIAL_KINDS, HOURS, httpsLink, OFFER_STATUSES (+15 more)

### Community 63 - "Community 63"
Cohesion: 0.12
Nodes (17): applyNeonEnv(), Env, runtimeDatabaseUrl(), siteUrl(), neonFetch(), withApiSecurityHeaders(), fetch(), derive() (+9 more)

### Community 64 - "Community 64"
Cohesion: 0.13
Nodes (19): featureFlagsSchema, FeatureStatusRow, authoritativeFeatureState(), defaultFeatureFlags, FEATURE_KEYS, FEATURE_LABELS, FEATURE_PATHS, FeatureFlags (+11 more)

### Community 65 - "Community 65"
Cohesion: 0.14
Nodes (12): areas, Geo(), topo, Center, download(), reportBlob(), Stats, T (+4 more)

### Community 66 - "Community 66"
Cohesion: 0.15
Nodes (19): Drafts, fromCatalog(), SIZE_DEFAULT, SIZE_LABEL, TOKEN_LABEL, saveThemeCustomization, DESIGN_THEME_IDS, assetPath (+11 more)

### Community 67 - "Community 67"
Cohesion: 0.12
Nodes (19): getLanguageCookie, savedLanguage(), languageFromCookie(), RequestIdentity, resolveRequestIdentity(), verifiedRequestAccount(), REQUEST_STATUSES, clarifyRequest (+11 more)

### Community 68 - "Community 68"
Cohesion: 0.13
Nodes (21): ArchitectureCatalog, ArchitectureSnapshotData, backendOf(), buildSnapshotData(), CatalogForeignKey, CatalogTable, commitSha(), configuredServices() (+13 more)

### Community 69 - "Community 69"
Cohesion: 0.14
Nodes (13): outlook(), readAmount(), readiness(), scenarios, areas, emptyOrganisation, EnterpriseLab(), familyOrder (+5 more)

### Community 70 - "Community 70"
Cohesion: 0.15
Nodes (18): band(), depthFactor(), DESKTOP, desktopPlan(), FloorPlan, generateFloorPlan(), mirror(), mx() (+10 more)

### Community 71 - "Community 71"
Cohesion: 0.18
Nodes (11): introVideo(), IntroVideoButton(), IntroVideoCard(), IntroVideoDialog(), Shot, CommandDialog(), CommandSeparator, CommandShortcut() (+3 more)

### Community 72 - "Community 72"
Cohesion: 0.19
Nodes (18): ARCHY_TOUR_MS, ARCHY_TOUR_PHASES, ARCHY_TOUR_SPEECH_CAP_MS, archyTourNeedsRewind(), ArchyTourPhase, ArchyTourSnapshot, archyTourStorage(), initial (+10 more)

### Community 73 - "Community 73"
Cohesion: 0.10
Nodes (9): Diagram, DIAGRAMS, newTab, SERVICE_LABEL, SKILLS, SOURCE_LABEL, STATUS_KEY, useOpenDiagram() (+1 more)

### Community 74 - "Community 74"
Cohesion: 0.15
Nodes (17): actorEmail(), GuardContext, historyFor(), loadCenter(), recordSignal(), sendReports(), updateCase(), Change (+9 more)

### Community 75 - "Community 75"
Cohesion: 0.11
Nodes (19): AnimationIntensity, defaultDesignTheme, DESIGN_THEMES, DesignThemeMeta, FONT_FAMILIES, fontsHrefFor(), INTENSITY_SCALE, isProductLayout() (+11 more)

### Community 76 - "Community 76"
Cohesion: 0.20
Nodes (14): ArchyLibrary(), TestCase, ProductQuality(), QualityField, ReplyRating(), rate(), admin(), archyHealth (+6 more)

### Community 77 - "Community 77"
Cohesion: 0.16
Nodes (17): TrialCard(), fail(), label(), remote(), save(), attemptSchema, calendar(), Plan (+9 more)

### Community 78 - "Community 78"
Cohesion: 0.23
Nodes (16): behindSun(), depthIndex(), formatTDays(), formatTMinus(), idHue(), Orbit, orbitLayout(), placeLabel() (+8 more)

### Community 79 - "Community 79"
Cohesion: 0.24
Nodes (13): CommandPalette(), isTypingTarget(), SearchPage, SiteSearch(), Command, CommandEmpty, CommandGroup, CommandInput (+5 more)

### Community 80 - "Community 80"
Cohesion: 0.20
Nodes (10): authenticateCronRequest(), noStore, Route, runArchitectureSnapshot(), Route, runDailyCleanup(), Route, noStore (+2 more)

### Community 81 - "Community 81"
Cohesion: 0.20
Nodes (15): answer(), archiFetch(), backup, base, expertise, gateway(), measure(), metered() (+7 more)

### Community 82 - "Community 82"
Cohesion: 0.16
Nodes (13): BoardAction, discover(), Experience, goals, Greeting(), Member, profiles, Signal() (+5 more)

### Community 83 - "Community 83"
Cohesion: 0.26
Nodes (16): sendBoard(), Discovery(), act(), ask(), card(), close(), enabled(), end() (+8 more)

### Community 84 - "Community 84"
Cohesion: 0.25
Nodes (14): decodeComparisonIds(), EMPTY_MY_TOOLS, isPublicProductId(), MAX_COMPARE, MY_TOOLS_CHANGED, MY_TOOLS_KEY, MyToolsRead, MyToolsValue (+6 more)

### Community 85 - "Community 85"
Cohesion: 0.29
Nodes (12): Board(), caseChange(), Detail(), update(), Line(), useSave(), labels(), commandSave (+4 more)

### Community 86 - "Community 86"
Cohesion: 0.18
Nodes (11): CustomizeSettings(), color(), onSave(), formatSize(), readDesignColors(), isConsultantEmail(), isSafeColor(), isWhatsappNumber() (+3 more)

### Community 87 - "Community 87"
Cohesion: 0.17
Nodes (12): ArchyLauncher(), onToggle(), sessionStore(), ARCHY_LIGHTWEIGHT_KEY, archyLightweightChoice(), browserSaveData(), readArchyLightweight(), saveArchyLightweight() (+4 more)

### Community 88 - "Community 88"
Cohesion: 0.20
Nodes (11): atlasActions, AtlasPuppet(), objects, Companion(), Props, DependencyMap(), Desk(), ProductScene() (+3 more)

### Community 89 - "Community 89"
Cohesion: 0.25
Nodes (12): DesignThemeId, isDesignThemeId(), themeMeta(), PREVIEW_PARAM, PREVIEW_STORAGE_KEY, resolvePreviewTheme(), stripPreviewParam(), readStored() (+4 more)

### Community 90 - "Community 90"
Cohesion: 0.21
Nodes (11): TerminalBody(), COMMANDS, completeCommand(), findProduct(), riyadhNow(), runCommand(), status(), TermAction (+3 more)

### Community 91 - "Community 91"
Cohesion: 0.21
Nodes (9): clamp(), DiagramDownload, DiagramViewer(), onKeyDown(), onPointerDown(), onPointerMove(), pair(), DiagramViewerSource (+1 more)

### Community 92 - "Community 92"
Cohesion: 0.15
Nodes (5): SEEDED_SITE_LOGO, THEME_ART, ThemeArt, themedImage(), themedLogo()

### Community 93 - "Community 93"
Cohesion: 0.26
Nodes (11): ArchitectureActionResult, ArchitectureStatus, getArchitectureStatus, Guarded, rebuildCodeDiagrams, refreshArchitectureSnapshot, requireAdmin(), withinLimit() (+3 more)

### Community 94 - "Community 94"
Cohesion: 0.21
Nodes (7): clientIp(), schema, token, TrialCommand, TrialReply, TrialResponse, handleFeedback()

### Community 95 - "Community 95"
Cohesion: 0.33
Nodes (8): folderKey(), ImagePicker(), imagesQueryKey, MediaLibrary(), useAdminImages(), DialogDescription, AdminImage, imageFileSize()

### Community 96 - "Community 96"
Cohesion: 0.22
Nodes (11): save(), toHex(), fontsHref(), isKnownFont(), isValidColor(), siteFontStack(), themeCss(), cardRules() (+3 more)

### Community 97 - "Community 97"
Cohesion: 0.18
Nodes (4): CATALOG_TTL_MS, Entry, signed, SIGNED_URL_REUSE_MS

### Community 98 - "Community 98"
Cohesion: 0.18
Nodes (9): ContactInfo, contactInfoSchema, validateRestore(), DEFAULT_TERMS_AR, DEFAULT_TERMS_EN, TERMS_MAX, TermsBlock, TermsContent (+1 more)

### Community 99 - "Community 99"
Cohesion: 0.31
Nodes (10): FocusDiagram(), column(), shown(), stroke(), FoldersCard(), linkItems(), node(), LinkList() (+2 more)

### Community 100 - "Community 100"
Cohesion: 0.42
Nodes (9): admin(), buildArchitectureSnapshot(), currentDeploymentId(), ensureDeploymentSnapshot(), latestArchitectureSnapshot(), Row, saveArchitectureSnapshot(), toSnapshot() (+1 more)

### Community 101 - "Community 101"
Cohesion: 0.33
Nodes (7): analysis(), count(), mean(), within(), day(), matchesPeriod(), timing()

### Community 102 - "Community 102"
Cohesion: 0.22
Nodes (6): ARCHY_GREETING_SESSION_KEY, ARCHY_GREETING_VISIBLE_MS, ARCHY_HOP_DELAY_MS, ARCHY_MODEL_WAIT_MS, SessionReader, SessionWriter

### Community 103 - "Community 103"
Cohesion: 0.31
Nodes (8): ARCHY_TOUR_HAND, ARCHY_TOUR_SCALE, archyTour, Point, quadraticArc(), tourDuration(), tourEase(), useArchyTourMotion()

### Community 104 - "Community 104"
Cohesion: 0.25
Nodes (3): assistantRegistrationSchema, getRouter(), requestNonce()

### Community 105 - "Community 105"
Cohesion: 0.36
Nodes (6): Diagram(), ProductArt(), TwinArt(), familyStories, FamilyStory, StoryCopy

### Community 106 - "Community 106"
Cohesion: 0.29
Nodes (3): ABOUT_IMAGE_URL, ABOUT_PATH_URL, ABOUT_STEPS_URL

### Community 107 - "Community 107"
Cohesion: 0.33
Nodes (4): ExperienceSettings(), patch(), swap(), Stage

### Community 108 - "Community 108"
Cohesion: 0.43
Nodes (4): readMigrationStatus(), JournalEntry, MigrationStatus, migrationStatus()

### Community 109 - "Community 109"
Cohesion: 0.43
Nodes (6): classify(), counts, docs, examples, grams(), mass()

### Community 110 - "Community 110"
Cohesion: 0.29
Nodes (6): SEARCH_GLOBAL_BUCKET, SEARCH_GLOBAL_DAY_LIMIT, SEARCH_IP_DAY_LIMIT, SemanticSearchResult, SemanticHit, SemanticLanguage

### Community 111 - "Community 111"
Cohesion: 0.53
Nodes (5): enc, encode(), key(), signRetentionPreview(), verifyRetentionPreview()

## Knowledge Gaps
- **6 isolated node(s):** `backup`, `base`, `expertise`, `policy`, `primary` (+1 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 991 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useLanguage()` connect `Community 4` to `Community 1`, `Community 2`, `Community 3`, `Community 7`, `Community 9`, `Community 14`, `Community 17`, `Community 18`, `Community 19`, `Community 20`, `Community 24`, `Community 25`, `Community 26`, `Community 28`, `Community 30`, `Community 31`, `Community 34`, `Community 40`, `Community 43`, `Community 48`, `Community 51`, `Community 53`, `Community 54`, `Community 56`, `Community 69`, `Community 71`, `Community 78`, `Community 79`, `Community 87`, `Community 88`, `Community 89`, `Community 90`?**
  _High betweenness centrality (0.088) - this node is a cross-community bridge._
- **What connects `backup`, `base`, `expertise` to the rest of the system?**
  _6 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.0534134007585335 - nodes in this community are weakly interconnected._
- **Why does `useAdminCopy()` connect `Community 7` to `Community 0`, `Community 66`, `Community 99`, `Community 36`, `Community 37`, `Community 34`, `Community 4`, `Community 73`, `Community 13`, `Community 79`, `Community 48`, `Community 15`, `Community 86`, `Community 23`, `Community 25`, `Community 91`, `Community 95`, `Community 57`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05313131313131313 - nodes in this community are weakly interconnected._
- **Why does `Button` connect `Community 25` to `Community 0`, `Community 1`, `Community 2`, `Community 3`, `Community 4`, `Community 7`, `Community 13`, `Community 14`, `Community 16`, `Community 18`, `Community 19`, `Community 20`, `Community 22`, `Community 26`, `Community 28`, `Community 31`, `Community 34`, `Community 36`, `Community 37`, `Community 48`, `Community 49`, `Community 51`, `Community 66`, `Community 71`, `Community 73`, `Community 76`, `Community 77`, `Community 79`, `Community 86`, `Community 87`, `Community 91`, `Community 95`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.055600106923282544 - nodes in this community are weakly interconnected._