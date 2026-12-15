# Graph Report - src  (2026-12-15)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3406 nodes · 10857 edges · 118 communities (110 shown, 8 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 109 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a9bc2cf2`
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
- Community 117

## God Nodes (most connected - your core abstractions)
1. `useLanguage()` - 184 edges
2. `Button` - 184 edges
3. `useAdminCopy()` - 147 edges
4. `cn()` - 71 edges
5. `Input` - 58 edges
6. `fill()` - 56 edges
7. `Card()` - 47 edges
8. `AssistantChat()` - 42 edges
9. `QueryBuilder` - 41 edges
10. `useStageMotion()` - 41 edges

## Surprising Connections (you probably didn't know these)
- `when()` --calls--> `formatDate()`  [EXTRACTED]
  components/chat-history.tsx → lib/format-date.ts
- `keyLabel()` --calls--> `folderLabel()`  [EXTRACTED]
  components/admin/settings-code-map-views.tsx → lib/code-map-graph.ts
- `CommandSeparator` --calls--> `cn()`  [EXTRACTED]
  components/ui/command.tsx → lib/utils.ts
- `CommandShortcut()` --calls--> `cn()`  [EXTRACTED]
  components/ui/command.tsx → lib/utils.ts
- `next()` --calls--> `trackJourney()`  [EXTRACTED]
  routes/discover.tsx → lib/journey-client.ts

## Import Cycles
- None detected.

## Communities (118 total, 8 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (75): BrandLogo(), fill(), fill2(), Product, chipCode(), ChipInspectorBody(), CircuitCoreStage(), Line (+67 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (58): AffiliatesTab(), submit(), Draft, Preview(), slugId(), CategoriesTab(), Row, toRows() (+50 more)

### Community 2 - "Community 2"
Cohesion: 0.04
Nodes (72): DependencyMap(), Desk(), ProductScene(), Props, cubicPath(), HubBox, hubLink(), hubU() (+64 more)

### Community 3 - "Community 3"
Cohesion: 0.07
Nodes (72): FormTermsNote(), JourneyRating(), MetricsPreference(), FieldError(), RequestDraftControls(), RequestReview(), RequestImages(), Receipt (+64 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (57): CopyDecision(), copy(), Decision, Item, SavedDecisions(), SaveDecision(), TeamTrial(), FeatureGate() (+49 more)

### Community 5 - "Community 5"
Cohesion: 0.05
Nodes (75): save(), remove(), change(), change(), submit(), save(), save(), save() (+67 more)

### Community 6 - "Community 6"
Cohesion: 0.05
Nodes (57): CommandPalette(), introVideo(), IntroVideoButton(), IntroVideoCard(), IntroVideoDialog(), Shot, isTypingTarget(), SearchPage (+49 more)

### Community 7 - "Community 7"
Cohesion: 0.05
Nodes (54): clamp(), DiagramDownload, DiagramViewer(), onKeyDown(), onPointerDown(), onPointerMove(), pair(), DiagramViewerSource (+46 more)

### Community 8 - "Community 8"
Cohesion: 0.05
Nodes (44): CircuitCoreThumb(), Composition, f(), gridComposition(), khatam(), KHATAM_RATIO, P, pointedArch() (+36 more)

### Community 9 - "Community 9"
Cohesion: 0.07
Nodes (50): ChatProductPage(), PlatformMark(), catalogQueryOptions, localizedProduct(), isProductLayout(), useLanguage(), scopeDetails(), pageUrl() (+42 more)

### Community 10 - "Community 10"
Cohesion: 0.08
Nodes (41): DashboardSection(), Kpi(), MiniList(), Row(), FaqReplies(), Draft, Faq, FeedbackSection() (+33 more)

### Community 11 - "Community 11"
Cohesion: 0.06
Nodes (52): authenticateCronRequest(), ArchitectureActionResult, ArchitectureStatus, getArchitectureStatus, Guarded, rebuildCodeDiagrams, refreshArchitectureSnapshot, requireAdmin() (+44 more)

### Community 12 - "Community 12"
Cohesion: 0.10
Nodes (46): AdminAttrs, adminCreateUser(), adminDeleteUser(), adminGetUserById(), adminListUsers(), adminUpdateUserById(), allowAttempt(), AuthError (+38 more)

### Community 13 - "Community 13"
Cohesion: 0.07
Nodes (45): AREA_LABELS, AreaChips(), AreaDetail(), AreaDiagram(), size(), CardBoundary, CodeChecksCard, CodeMapOverview() (+37 more)

### Community 14 - "Community 14"
Cohesion: 0.07
Nodes (40): ArchyLibrary(), TestCase, ArchyOperations(), ProductQuality(), QualityField, AI_PRESETS, AiDraft, ArchyComparison() (+32 more)

### Community 15 - "Community 15"
Cohesion: 0.07
Nodes (49): Db, issueTourVisitToken(), recordTourSupport(), secret(), tourVisitorIdentity(), verifyTourVisitToken(), AccessPayload, b64u() (+41 more)

### Community 16 - "Community 16"
Cohesion: 0.06
Nodes (38): cleanup(), save(), show(), restore(), show(), CATALOG_TTL_MS, Entry, signed (+30 more)

### Community 17 - "Community 17"
Cohesion: 0.11
Nodes (43): areaName(), Branch(), BundleView(), cached(), clip(), ClusterView(), CodeChecksCard(), CodeMapViewsCard() (+35 more)

### Community 18 - "Community 18"
Cohesion: 0.09
Nodes (43): boxFaces(), P(), buildingFor(), BuildingKind, BuildingSpec, cityBounds(), Footprint, GPt (+35 more)

### Community 19 - "Community 19"
Cohesion: 0.08
Nodes (32): HeaderBrandLogo(), choices, LanguageSwitcher(), isActivePath(), MAIN_NAV, NavItem, SEARCH_PAGES, showsIntroVideo() (+24 more)

### Community 20 - "Community 20"
Cohesion: 0.11
Nodes (26): AdminShell(), ICONS, NavList(), Request, useConfirm(), AlertDialogAction, AlertDialogCancel, AlertDialogContent (+18 more)

### Community 21 - "Community 21"
Cohesion: 0.09
Nodes (30): ProductMotion(), Toaster(), ToasterProps, VisitTracker(), fontsHref(), getLanguageCookie, savedLanguage(), Direction (+22 more)

### Community 22 - "Community 22"
Cohesion: 0.09
Nodes (35): AdminResult, AffiliateRow, affiliatesQueryOptions, listAffiliates, ASSET_BUCKET, fallbackCatalog, buildCatalog(), getCatalog (+27 more)

### Community 23 - "Community 23"
Cohesion: 0.06
Nodes (33): CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables (+25 more)

### Community 24 - "Community 24"
Cohesion: 0.07
Nodes (28): ALL_CATEGORIES, bundledFonts, colorTokens, FilterChip, FontChoice, fontChoices, isKnownFont(), isValidColor() (+20 more)

### Community 25 - "Community 25"
Cohesion: 0.10
Nodes (28): draftFrom(), Editor(), save(), emptyDraft(), Errors, lines(), ProductDraft, ProductsTab() (+20 more)

### Community 26 - "Community 26"
Cohesion: 0.09
Nodes (27): attachSupabaseAuth, BodyTooLargeError, bodyTooLargeResponse, isBodyTooLarge(), limitRequestBody(), MAX_BODY_BYTES, tooLarge(), consumeLastCapturedError() (+19 more)

### Community 27 - "Community 27"
Cohesion: 0.09
Nodes (34): deleteFaqAnswer, adminChatVisitorSupport, adminCloseLiveChat, adminInput(), adminSendLiveMessage, adminTakeOverChat, endVisitorLiveChat, LiveResult (+26 more)

### Community 28 - "Community 28"
Cohesion: 0.11
Nodes (28): GuardContext, pending, startBrowserTourVisit(), updateBrowserTourVisit(), listTourVisits, startTourVisit, updateTourVisit, TOUR_VISIT_SESSION (+20 more)

### Community 29 - "Community 29"
Cohesion: 0.08
Nodes (3): clean(), QueryBuilder, rpcCall()

### Community 30 - "Community 30"
Cohesion: 0.11
Nodes (27): Appearance, AppearanceSettings(), applyTheme(), fromSettings(), LEVELS, Percent(), SPEEDS, toHex() (+19 more)

### Community 31 - "Community 31"
Cohesion: 0.08
Nodes (28): Guarded, buildCodeMap(), CODE_EXTENSIONS, CODE_MAP_COMPONENTS, CODE_MAP_KINDS, CODE_MAP_VERSION, CodeflowEnvelope, CodeMap (+20 more)

### Community 32 - "Community 32"
Cohesion: 0.11
Nodes (32): RecommendResult, recommendTools, TEXT, guardRecommendation, RECOMMEND_LIMIT_MESSAGE, approvedAnswers(), chatInstructions(), chatSchema (+24 more)

### Community 33 - "Community 33"
Cohesion: 0.09
Nodes (25): dashboardQuery, beep(), useLiveChatAlerts(), Frame(), NotAdminScreen(), SIGN_IN_COOLDOWN_MS, SIGN_IN_MAX_FAILURES, SignInScreen() (+17 more)

### Community 34 - "Community 34"
Cohesion: 0.09
Nodes (26): EMAIL_SENDING_ACTIVE, notifyContactSubmission(), contactSettingsSchema, ContactSettingsView, getContactSettings, saveContactSettings, verify(), checkLimits() (+18 more)

### Community 35 - "Community 35"
Cohesion: 0.15
Nodes (26): ContentSection(), CustomersSection(), InboxSection(), MfaReadiness(), AccountTab(), AdminsTab(), passwordStrength(), SecuritySection() (+18 more)

### Community 36 - "Community 36"
Cohesion: 0.11
Nodes (19): RFC-3986, Route, postgresStore, Row, filesystemStore, s3Store(), k(), call() (+11 more)

### Community 37 - "Community 37"
Cohesion: 0.09
Nodes (29): allowed(), beneficiaryDetailsSchema, DISCOVERY_GOALS, DiscoveryGoal, EMPTY_BENEFICIARY_DETAILS, list, LocalizedBeneficiaryDetails, LocalList (+21 more)

### Community 38 - "Community 38"
Cohesion: 0.07
Nodes (24): CodeMapKind, CheckId, CodeCheck, ColorBy, flowLayout(), FlowLink, FlowNode, FolderInfo (+16 more)

### Community 39 - "Community 39"
Cohesion: 0.13
Nodes (26): ARCHY_TOUR_HAND, ARCHY_TOUR_KEY, ARCHY_TOUR_MS, ARCHY_TOUR_PHASES, ARCHY_TOUR_SCALE, ARCHY_TOUR_SPEECH_CAP_MS, archyTour, archyTourNeedsRewind() (+18 more)

### Community 40 - "Community 40"
Cohesion: 0.12
Nodes (22): RequestIdentity, resolveRequestIdentity(), verifiedRequestAccount(), ownedReplay(), RequestResult, submitRequest, normaliseRequest(), IMAGE_TYPES (+14 more)

### Community 41 - "Community 41"
Cohesion: 0.11
Nodes (16): AuthErr, AuthEvent, ChangeHandler, exec(), send(), Session, User, Executor (+8 more)

### Community 42 - "Community 42"
Cohesion: 0.21
Nodes (22): FactList(), HelpLinks(), Interactive(), Island(), JourneyLayout(), Lang, MissionLayout(), Others() (+14 more)

### Community 43 - "Community 43"
Cohesion: 0.20
Nodes (27): addUpdate(), approveEditorial(), configured(), confirmation(), database(), editorialBody(), Entry, footer() (+19 more)

### Community 44 - "Community 44"
Cohesion: 0.13
Nodes (23): TeamTrials(), refresh(), TrialCard(), fail(), label(), remote(), save(), allTrials() (+15 more)

### Community 45 - "Community 45"
Cohesion: 0.11
Nodes (24): AnimationIntensity, defaultDesignTheme, DesignThemeId, DesignThemeMeta, DesignThemeSetting, FONT_FAMILIES, fontsHrefFor(), INTENSITY_SCALE (+16 more)

### Community 46 - "Community 46"
Cohesion: 0.16
Nodes (21): WorkControls(), Feature, features, issueCompletion, saveWorkPolicy, workCompletion, workPolicy, initialPolicy (+13 more)

### Community 47 - "Community 47"
Cohesion: 0.10
Nodes (22): areaGraph(), AreaLink, areaOf(), AreaSummary, buildGraph(), CodeGraph, CodeMapDiff, CodeMapSummary (+14 more)

### Community 48 - "Community 48"
Cohesion: 0.14
Nodes (20): FunctionInfo, ALLOWED_SCHEMAS, arrayLiteral(), castType(), Compiled, CompileError, embeddedName(), encodeValue() (+12 more)

### Community 49 - "Community 49"
Cohesion: 0.14
Nodes (13): ArchyActions, finishArchyClip(), playArchyClip(), archyGestureClips(), Pose, poses, createArchyRig(), Finish (+5 more)

### Community 50 - "Community 50"
Cohesion: 0.15
Nodes (22): importModels(), save(), aiConfigSchema, AiSettingsView, AiSpeed, applyChatEngine, getAiSettings, listOpenAiModels (+14 more)

### Community 51 - "Community 51"
Cohesion: 0.11
Nodes (22): AMOUNT_RANGES, base, CURRENCIES, FINANCIAL_KINDS, HOURS, httpsLink, OFFER_STATUSES, OFFER_TYPES (+14 more)

### Community 52 - "Community 52"
Cohesion: 0.13
Nodes (18): needsVisitorReply(), REQUEST_STATUSES, clarifyRequest, getMyChatHistory, getMyJourney, historySchema, inputSchema, TrackedChat (+10 more)

### Community 53 - "Community 53"
Cohesion: 0.11
Nodes (15): Route, Route, Route, Route, Route, Route, Route, courses (+7 more)

### Community 54 - "Community 54"
Cohesion: 0.29
Nodes (6): Relation, TableInfo, Compiler, ident(), Filter, QuerySpec

### Community 55 - "Community 55"
Cohesion: 0.10
Nodes (16): appGradient(), appHue(), BOOT_STORAGE_KEY, BootStore, markBooted(), shouldBoot(), AppIcon(), E20eOsStage() (+8 more)

### Community 56 - "Community 56"
Cohesion: 0.18
Nodes (22): along(), AUTO_START_MS, backgroundMix(), corePoint(), elastic(), fileSlots(), FIX_TOTAL_MS, FixPhase (+14 more)

### Community 57 - "Community 57"
Cohesion: 0.15
Nodes (19): ArchyLauncher(), onToggle(), idleSequence, jokes, sessionStore(), atlasActions, AtlasPuppet(), objects (+11 more)

### Community 58 - "Community 58"
Cohesion: 0.21
Nodes (19): ProductWaitlist(), waitlistCountText(), productSchema, ARCHONE_ID, archoneSoonTarget(), calendarStamp(), hasLaunched(), launchDayLabel() (+11 more)

### Community 59 - "Community 59"
Cohesion: 0.17
Nodes (18): filePath(), Options, derive(), deriveServiceKey(), rootSecret(), SelfhostConfig, selfhostConfig(), hmac() (+10 more)

### Community 60 - "Community 60"
Cohesion: 0.12
Nodes (19): color(), onSave(), DESIGN_THEME_IDS, assetPath, cardRules(), clamp(), CUSTOM_COLOR_TOKENS, CustomColorToken (+11 more)

### Community 61 - "Community 61"
Cohesion: 0.16
Nodes (15): IssueEditor(), TrialBrief(), CloudOption(), useWorkPolicy(), AskRecords(), search(), blank, Card (+7 more)

### Community 62 - "Community 62"
Cohesion: 0.14
Nodes (17): featureFlagsSchema, FeatureStatusRow, defaultFeatureFlags, FEATURE_KEYS, FEATURE_LABELS, FEATURE_PATHS, FeatureFlags, FeatureKey (+9 more)

### Community 63 - "Community 63"
Cohesion: 0.19
Nodes (18): accentFor(), ACCENTS, deckSettledAt(), easeOut(), FAN_MS, fanPose(), FLIP_GAP_MS, FLIP_MS (+10 more)

### Community 64 - "Community 64"
Cohesion: 0.14
Nodes (17): Challenge, ChatMessage, GateSession, limitedDraft(), LiveMsg, ToolRequestDialog, ReplyRating(), rate() (+9 more)

### Community 65 - "Community 65"
Cohesion: 0.15
Nodes (14): ReplyBody(), Chat, ChatHistory(), when(), Msg, RateChat(), ChatMarkdown(), readVisitorRating (+6 more)

### Community 66 - "Community 66"
Cohesion: 0.18
Nodes (16): bearer(), crossSite(), handleNeon(), health(), json(), readJson(), requestAuth(), Change (+8 more)

### Community 67 - "Community 67"
Cohesion: 0.24
Nodes (3): authErr(), BrowserAuth, call()

### Community 68 - "Community 68"
Cohesion: 0.14
Nodes (17): band(), depthFactor(), DESKTOP, desktopPlan(), FloorPlan, mirror(), mx(), rect() (+9 more)

### Community 69 - "Community 69"
Cohesion: 0.15
Nodes (20): branchGeometry(), buildBranch(), Dir, distanceTo(), fitLabel(), LABEL_FONT, labelWidth(), layoutBoxes() (+12 more)

### Community 70 - "Community 70"
Cohesion: 0.20
Nodes (9): blobStore(), s3SettingsFromEnv(), asRole(), serviceRunsAsOwner(), guessType(), safeObjectPath(), StorageBucket, storageError() (+1 more)

### Community 71 - "Community 71"
Cohesion: 0.23
Nodes (15): AcquisitionGuidePanel(), AcquisitionGuide, acquisitionGuide(), salesMailto(), archoneLaunchLabel(), localizeBeneficiaryDetails(), discoveryCriteria(), pick() (+7 more)

### Community 72 - "Community 72"
Cohesion: 0.17
Nodes (17): AssistantTurn, clearLegacy(), GUEST_CHAT_OWNER, historyKey(), KeyStore, LEGACY_KEYS, loadAccountState(), parse() (+9 more)

### Community 73 - "Community 73"
Cohesion: 0.16
Nodes (17): cleanField(), cleanString(), DraftRecord, DraftStatus, MAX, NON_SENSITIVE, parseRequestDraft(), PERSONAL (+9 more)

### Community 74 - "Community 74"
Cohesion: 0.13
Nodes (9): Channel, createBrowserClient(), AnyClient, AuthApiError, AuthError, createClient(), PostgrestError, registerServerFactory() (+1 more)

### Community 75 - "Community 75"
Cohesion: 0.18
Nodes (13): NewsletterPreview(), emailNewsletterPreview, getNewsletterPreview, joinNewsletter, manageNewsletter, monthSchema, newsletterPreferences, prefsSchema (+5 more)

### Community 76 - "Community 76"
Cohesion: 0.16
Nodes (14): ar, Copy, en, TerminalBody(), COMMANDS, completeCommand(), findProduct(), riyadhNow() (+6 more)

### Community 77 - "Community 77"
Cohesion: 0.17
Nodes (12): Catalog, current(), functionCandidates(), key(), load(), relationsFor(), tableInfo(), CatalogLookup (+4 more)

### Community 78 - "Community 78"
Cohesion: 0.22
Nodes (14): getJourneyOverview, recordJourneyEvent, recordJourney(), JOURNEY_EVENTS, JourneyAggregateRow, JourneyEvent, journeyEventSchema, monthlyRequestCount() (+6 more)

### Community 79 - "Community 79"
Cohesion: 0.26
Nodes (15): decodeComparisonIds(), EMPTY_MY_TOOLS, isPublicProductId(), MAX_COMPARE, MY_TOOLS_CHANGED, MY_TOOLS_KEY, MyToolsRead, MyToolsValue (+7 more)

### Community 80 - "Community 80"
Cohesion: 0.24
Nodes (14): clusterCentres(), clusterTargets(), Formation, FORMATION_MS, formationAt(), FORMATIONS, gridTargets(), particleCount() (+6 more)

### Community 81 - "Community 81"
Cohesion: 0.13
Nodes (4): maskableNow(), SEEDED_SITE_LOGO, THEME_ART, ThemeArt

### Community 82 - "Community 82"
Cohesion: 0.13
Nodes (12): listen(), textFor(), ARCHY_GREETING_SESSION_KEY, ARCHY_GREETING_VISIBLE_MS, ARCHY_HOP_DELAY_MS, ARCHY_MODEL_WAIT_MS, ARCHY_MUTED_STORAGE_KEY, SessionReader (+4 more)

### Community 83 - "Community 83"
Cohesion: 0.17
Nodes (13): AiMessageRow, listAssistantReplies, toAssistantReplyRow(), BUDGET_ALERT_RATIO, CHAT_GLOBAL_BUCKET, CHAT_GLOBAL_DAY_LIMIT, RECOMMEND_GLOBAL_BUCKET, RECOMMEND_GLOBAL_DAY_LIMIT (+5 more)

### Community 84 - "Community 84"
Cohesion: 0.26
Nodes (14): EA_LAYERS, EaLayer, CATEGORY_LAYER, chipWidth(), CYCLE_MS, explodeAt(), groupByLayer(), iso() (+6 more)

### Community 85 - "Community 85"
Cohesion: 0.23
Nodes (14): filterCatalog(), localizedSettings(), quarterRanges, buildTechnologyRoadmap(), proposedPhase(), ROADMAP_PHASES, ROADMAP_YEARS, RoadmapPeriod (+6 more)

### Community 86 - "Community 86"
Cohesion: 0.21
Nodes (11): defaultFrom(), installResendBridge(), bridged(), Mail, sendMail(), sendSmtp(), sendTestMail(), smtp() (+3 more)

### Community 87 - "Community 87"
Cohesion: 0.26
Nodes (13): openToolRequestInChat(), bestMatch(), CLEAR_MS, cycleMs(), DEFAULT_PROBLEMS, HOLD_MS, problemFor(), scoreProduct() (+5 more)

### Community 88 - "Community 88"
Cohesion: 0.22
Nodes (12): CatalogWorkbench(), downloadCard(), directionBootstrap, DirectionId, directions, read(), refresh(), subscribe() (+4 more)

### Community 89 - "Community 89"
Cohesion: 0.35
Nodes (11): AssistantChat(), ask(), expireSession(), live(), save(), startHuman(), stopHuman(), submit() (+3 more)

### Community 90 - "Community 90"
Cohesion: 0.29
Nodes (10): chipSlots(), coverRadius(), easeInOut(), EXPAND_MS, IDLE_MS, LENS_RADIUS, lensRadius(), lissajous() (+2 more)

### Community 91 - "Community 91"
Cohesion: 0.26
Nodes (9): ArchyGuide(), ArchyOpenIntent, createSupabaseClient(), createSupabaseFetch(), isNewSupabaseApiKey(), serverSupabaseUrl(), archyComparePrompt(), archyContext() (+1 more)

### Community 92 - "Community 92"
Cohesion: 0.23
Nodes (8): createSupabaseFetch(), isNewSupabaseApiKey(), requireSupabaseAuth, ArchyVisitorSummary, getMyArchySummary, listVisitorProfiles, summarizeVisitors(), VisitorProfile

### Community 93 - "Community 93"
Cohesion: 0.27
Nodes (8): applyNeonEnv(), Env, runtimeDatabaseUrl(), siteUrl(), neonFetch(), withApiSecurityHeaders(), fetch(), selfhostResponse()

### Community 94 - "Community 94"
Cohesion: 0.18
Nodes (10): ARCHY_GREETING_MAX, ARCHY_GUIDE_DELAY_RANGE, ARCHY_PITCH_RANGE, ARCHY_RATE_RANGE, archyGreetingSchema, ArchyGreetingSettings, ArchyRoute, clamp() (+2 more)

### Community 95 - "Community 95"
Cohesion: 0.24
Nodes (9): rateLiveChat, RateResult, saveFaqAnswer, cleanStars(), cleanText(), CommonQuestion, FAQ_PROMPT_LIMIT, MAX_STARS (+1 more)

### Community 96 - "Community 96"
Cohesion: 0.24
Nodes (11): Box, CHIP_CODE_MAX, CircuitLayout, circuitLayout(), desktopLayout(), hTrace(), mobileLayout(), row() (+3 more)

### Community 97 - "Community 97"
Cohesion: 0.33
Nodes (8): FooterContent(), SiteFooter(), defaultSettings, FooterLink, footerLinksSchema, linkedFooterParts(), readFooterLinks(), Route

### Community 98 - "Community 98"
Cohesion: 0.27
Nodes (3): BlobStore, withContentPackage(), packaged()

### Community 99 - "Community 99"
Cohesion: 0.31
Nodes (10): FocusDiagram(), column(), shown(), stroke(), FoldersCard(), linkItems(), node(), LinkList() (+2 more)

### Community 100 - "Community 100"
Cohesion: 0.40
Nodes (9): SupportPage(), invalid(), k(), payload(), select(), submit(), text(), tr() (+1 more)

### Community 101 - "Community 101"
Cohesion: 0.22
Nodes (7): AdminActivityRow, ACTIVITY_GROUPS, ActivityGroup, AiUsageView, AssistantReplyRow, csvCell(), toCsv()

### Community 102 - "Community 102"
Cohesion: 0.36
Nodes (8): composeNotice(), emailSendingConfigured(), notifyCustomer(), RequestNotice, RequestRow, sender(), STATUS_TEXT, statusNeedsNotice()

### Community 103 - "Community 103"
Cohesion: 0.42
Nodes (7): CategoryShare, categoryShares(), donutArcs(), summarize(), WarmGlassSummary, WG_SERIES, WarmGlassStage()

### Community 104 - "Community 104"
Cohesion: 0.43
Nodes (4): readMigrationStatus(), JournalEntry, MigrationStatus, migrationStatus()

### Community 105 - "Community 105"
Cohesion: 0.40
Nodes (3): loadTurnstile(), TurnstileApi, TurnstileWidget()

### Community 107 - "Community 107"
Cohesion: 0.40
Nodes (3): Beneficiary, OperationRow, RING_COLORS

### Community 109 - "Community 109"
Cohesion: 0.67
Nodes (3): serviceDetails(), key(), label()

### Community 112 - "Community 112"
Cohesion: 0.50
Nodes (3): architecture, Practice, productPractice

### Community 113 - "Community 113"
Cohesion: 0.50
Nodes (3): familyStories, FamilyStory, StoryCopy

## Knowledge Gaps
- **1 isolated node(s):** `RFC-3986`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 904 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useLanguage()` connect `Community 9` to `Community 0`, `Community 2`, `Community 3`, `Community 4`, `Community 6`, `Community 7`, `Community 8`, `Community 10`, `Community 14`, `Community 18`, `Community 19`, `Community 21`, `Community 22`, `Community 42`, `Community 44`, `Community 45`, `Community 51`, `Community 52`, `Community 53`, `Community 55`, `Community 56`, `Community 57`, `Community 58`, `Community 63`, `Community 64`, `Community 65`, `Community 71`, `Community 75`, `Community 76`, `Community 80`, `Community 84`, `Community 85`, `Community 87`, `Community 88`, `Community 89`, `Community 90`, `Community 91`, `Community 97`, `Community 100`, `Community 103`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **What connects `RFC-3986` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.0585446299732014 - nodes in this community are weakly interconnected._
- **Why does `Button` connect `Community 7` to `Community 1`, `Community 3`, `Community 4`, `Community 6`, `Community 9`, `Community 10`, `Community 14`, `Community 19`, `Community 20`, `Community 21`, `Community 22`, `Community 25`, `Community 30`, `Community 33`, `Community 35`, `Community 42`, `Community 44`, `Community 46`, `Community 51`, `Community 52`, `Community 57`, `Community 58`, `Community 61`, `Community 64`, `Community 65`, `Community 71`, `Community 75`, `Community 85`, `Community 89`, `Community 91`, `Community 100`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.06486254295532647 - nodes in this community are weakly interconnected._
- **Why does `useAdminCopy()` connect `Community 7` to `Community 1`, `Community 33`, `Community 35`, `Community 99`, `Community 6`, `Community 9`, `Community 10`, `Community 13`, `Community 14`, `Community 17`, `Community 20`, `Community 25`, `Community 30`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.03837719298245614 - nodes in this community are weakly interconnected._