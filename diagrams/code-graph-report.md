# Graph Report - src  (2026-12-26)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3741 nodes · 11809 edges · 144 communities (129 shown, 15 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 116 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6baa1891`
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
- Community 118
- Community 119
- Community 120
- Community 121
- Community 122
- Community 123
- Community 124
- Community 125
- Community 126
- Community 127
- Community 128
- Community 129
- Community 130
- Community 131
- Community 132
- Community 133
- Community 134
- Community 135
- Community 136
- Community 138
- Community 139
- Community 140
- Community 141
- Community 142

## God Nodes (most connected - your core abstractions)
1. `useLanguage()` - 188 edges
2. `Button` - 187 edges
3. `useAdminCopy()` - 150 edges
4. `cn()` - 71 edges
5. `Input` - 58 edges
6. `fill()` - 56 edges
7. `Card()` - 47 edges
8. `AssistantChat()` - 44 edges
9. `QueryBuilder` - 41 edges
10. `Product` - 41 edges

## Surprising Connections (you probably didn't know these)
- `PrivacyPage()` --calls--> `useLanguage()`  [EXTRACTED]
  routes/privacy.tsx → lib/language.tsx
- `when()` --calls--> `formatDate()`  [EXTRACTED]
  components/chat-history.tsx → lib/format-date.ts
- `keyLabel()` --calls--> `folderLabel()`  [EXTRACTED]
  components/admin/settings-code-map-views.tsx → lib/code-map-graph.ts
- `probe()` --calls--> `db()`  [EXTRACTED]
  lib/command-probe.server.ts → selfhost/server/db.ts
- `analyze()` --calls--> `recommendTools`  [EXTRACTED]
  routes/request.tsx → lib/recommend.functions.ts

## Import Cycles
- None detected.

## Communities (144 total, 15 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (59): AffiliatesTab(), submit(), Draft, Preview(), slugId(), CategoriesTab(), Row, toRows() (+51 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (63): ChatProductPage(), ar, en, fill(), fill2(), useLanguage(), Product, chipCode() (+55 more)

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (48): SaveDecision(), FeatureGate(), FeatureOnly(), ProductCase(), ProductExercise(), change(), start(), StepHelp() (+40 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (63): save(), remove(), change(), change(), submit(), save(), save(), save() (+55 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (55): AcquisitionGuidePanel(), toggle(), AcquisitionGuide, acquisitionGuide(), salesMailto(), archoneLaunchLabel(), allowed(), BeneficiaryDetails (+47 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (51): clusterCentres(), clusterTargets(), Formation, FORMATION_MS, formationAt(), FORMATIONS, gridTargets(), particleCount() (+43 more)

### Community 6 - "Community 6"
Cohesion: 0.07
Nodes (44): AREA_LABELS, AreaChips(), AreaDetail(), AreaDiagram(), size(), CardBoundary, CodeChecksCard, CodeMapOverview() (+36 more)

### Community 7 - "Community 7"
Cohesion: 0.07
Nodes (41): AssistantChat(), ask(), expireSession(), live(), save(), startHuman(), stopHuman(), submit() (+33 more)

### Community 8 - "Community 8"
Cohesion: 0.07
Nodes (50): Db, issueTourVisitToken(), recordTourSupport(), secret(), tourVisitorIdentity(), verifyTourVisitToken(), AccessPayload, b64u() (+42 more)

### Community 9 - "Community 9"
Cohesion: 0.07
Nodes (44): createSupabaseAdminClient(), createSupabaseFetch(), isNewSupabaseApiKey(), getAdminDashboard, getRequestAttachment, listAdmins, listRequestReplies, listSupportOffers (+36 more)

### Community 10 - "Community 10"
Cohesion: 0.07
Nodes (44): ipEmailSubject(), deleteFaqAnswer, rateLiveChat, RateResult, saveFaqAnswer, cleanStars(), cleanText(), CommonQuestion (+36 more)

### Community 11 - "Community 11"
Cohesion: 0.08
Nodes (34): ArchyLibrary(), TestCase, ArchyOperations(), NewsletterPreview(), ProductQuality(), QualityField, AI_PRESETS, AiDraft (+26 more)

### Community 12 - "Community 12"
Cohesion: 0.08
Nodes (44): HomeMetrics(), AssistantTab(), Detail(), downloadCsv(), Drawer(), EnterpriseSection(), Filters(), ListItem() (+36 more)

### Community 13 - "Community 13"
Cohesion: 0.08
Nodes (35): ProductMotion(), FooterContent(), SiteFooter(), Toaster(), ToasterProps, fontsHref(), linkedFooterParts(), getLanguageCookie (+27 more)

### Community 14 - "Community 14"
Cohesion: 0.10
Nodes (42): FormTermsNote(), FieldError(), RequestDraftControls(), RequestReview(), Receipt, RequestReceipt(), submit(), currentTourVisit() (+34 more)

### Community 15 - "Community 15"
Cohesion: 0.11
Nodes (43): areaName(), Branch(), BundleView(), cached(), clip(), ClusterView(), CodeChecksCard(), CodeMapViewsCard() (+35 more)

### Community 16 - "Community 16"
Cohesion: 0.09
Nodes (36): accentFor(), ACCENTS, deckSettledAt(), easeOut(), FAN_MS, fanPose(), FLIP_GAP_MS, FLIP_MS (+28 more)

### Community 17 - "Community 17"
Cohesion: 0.13
Nodes (41): AdminAttrs, adminCreateUser(), adminDeleteUser(), adminGetUserById(), adminListUsers(), adminUpdateUserById(), allowAttempt(), AuthError (+33 more)

### Community 18 - "Community 18"
Cohesion: 0.09
Nodes (26): AdminShell(), ICONS, NavList(), Request, useConfirm(), AlertDialogAction, AlertDialogCancel, AlertDialogContent (+18 more)

### Community 19 - "Community 19"
Cohesion: 0.09
Nodes (43): boxFaces(), P(), buildingFor(), BuildingKind, BuildingSpec, cityBounds(), Footprint, GPt (+35 more)

### Community 20 - "Community 20"
Cohesion: 0.08
Nodes (36): SEARCH_GLOBAL_BUCKET, SEARCH_GLOBAL_DAY_LIMIT, SEARCH_IP_DAY_LIMIT, searchByMeaning, SemanticSearchResult, embeddingModel(), indexedDocs(), queryCache (+28 more)

### Community 21 - "Community 21"
Cohesion: 0.07
Nodes (27): ASSET_BUCKET, fallbackCatalog, buildCatalog(), catalogQueryOptions, getCatalog, getProductScreenshots, optimizedImage(), productScreenshotsQuery() (+19 more)

### Community 22 - "Community 22"
Cohesion: 0.09
Nodes (35): signal(), trafficSource(), amount, content(), core, currencies, evaluate(), fresh() (+27 more)

### Community 23 - "Community 23"
Cohesion: 0.12
Nodes (30): ContentSection(), draftFrom(), Editor(), save(), emptyDraft(), Errors, lines(), ProductDraft (+22 more)

### Community 24 - "Community 24"
Cohesion: 0.09
Nodes (31): FaqReplies(), Draft, Faq, FeedbackSection(), key, load(), Rating, Stars() (+23 more)

### Community 25 - "Community 25"
Cohesion: 0.12
Nodes (26): blobStore(), Options, derive(), deriveServiceKey(), rootSecret(), SelfhostConfig, selfhostConfig(), hmac() (+18 more)

### Community 26 - "Community 26"
Cohesion: 0.08
Nodes (32): dashboardQuery, beep(), useLiveChatAlerts(), Frame(), NotAdminScreen(), SIGN_IN_COOLDOWN_MS, SIGN_IN_MAX_FAILURES, SignInScreen() (+24 more)

### Community 27 - "Community 27"
Cohesion: 0.07
Nodes (20): CircuitCoreThumb(), GalaxyThumb(), E20eOsThumb(), EaLayersThumb(), MetropolisThumb(), FlipDeckThumb(), LegacyDigitalThumb(), BlueprintThumb() (+12 more)

### Community 28 - "Community 28"
Cohesion: 0.08
Nodes (36): cleanup(), save(), show(), restore(), show(), admin(), cleanupRetention, getApplicationHealth (+28 more)

### Community 29 - "Community 29"
Cohesion: 0.09
Nodes (32): formatLaunchDate(), band(), depthFactor(), DESKTOP, desktopPlan(), doorSwing(), FloorPlan, generateFloorPlan() (+24 more)

### Community 30 - "Community 30"
Cohesion: 0.09
Nodes (27): attachSupabaseAuth, BodyTooLargeError, bodyTooLargeResponse, isBodyTooLarge(), limitRequestBody(), MAX_BODY_BYTES, tooLarge(), consumeLastCapturedError() (+19 more)

### Community 31 - "Community 31"
Cohesion: 0.08
Nodes (29): Box, CHIP_CODE_MAX, CircuitLayout, circuitLayout(), desktopLayout(), hTrace(), mobileLayout(), row() (+21 more)

### Community 32 - "Community 32"
Cohesion: 0.12
Nodes (32): CopyDecision(), copy(), Decision, Item, SavedDecisions(), TeamTrial(), save(), CompareTray() (+24 more)

### Community 33 - "Community 33"
Cohesion: 0.08
Nodes (30): Database, AiMessageRow, listAssistantReplies, toAssistantReplyRow(), BUDGET_ALERT_RATIO, CHAT_GLOBAL_BUCKET, CHAT_GLOBAL_DAY_LIMIT, RECOMMEND_GLOBAL_BUCKET (+22 more)

### Community 34 - "Community 34"
Cohesion: 0.08
Nodes (3): clean(), QueryBuilder, rpcCall()

### Community 35 - "Community 35"
Cohesion: 0.08
Nodes (28): archyPage(), ArchyPage, contextForAnswer(), kinds, pagePrompts(), pages, isChatGreeting(), isSiteQuestion() (+20 more)

### Community 36 - "Community 36"
Cohesion: 0.10
Nodes (25): AdminResult, AffiliateRow, affiliatesQueryOptions, listAffiliates, publishableClient(), resolveAsset(), listAllTestimonials, listTestimonials (+17 more)

### Community 37 - "Community 37"
Cohesion: 0.10
Nodes (29): InfinityHub(), infinityLink(), Greeting(), Signal(), cubicPath(), HubBox, hubLink(), hubU() (+21 more)

### Community 38 - "Community 38"
Cohesion: 0.10
Nodes (29): labels, BoardAction, byRole, captions, cases, discover(), Experience, goals (+21 more)

### Community 39 - "Community 39"
Cohesion: 0.12
Nodes (27): WatchFilm(), PlatformMark(), ProductExperience(), examples, labels, productGuide(), ProductTask, productTaskLabels (+19 more)

### Community 40 - "Community 40"
Cohesion: 0.12
Nodes (29): VisitTracker(), video(), pending, updateBrowserTourVisit(), listTourVisits, startTourVisit, updateTourVisit, TOUR_VISIT_SESSION (+21 more)

### Community 41 - "Community 41"
Cohesion: 0.08
Nodes (28): buildCodeMap(), CODE_EXTENSIONS, CODE_MAP_COMPONENTS, CODE_MAP_KINDS, CODE_MAP_VERSION, CodeflowEnvelope, CodeMap, CodeMapFile (+20 more)

### Community 42 - "Community 42"
Cohesion: 0.10
Nodes (21): RFC-3986, Route, postgresStore, Row, filePath(), filesystemStore, s3SettingsFromEnv(), s3Store() (+13 more)

### Community 43 - "Community 43"
Cohesion: 0.10
Nodes (21): CatalogLookup, executeSpec(), liveCatalog, parseData(), PgError, statusFor(), AuthErr, AuthEvent (+13 more)

### Community 44 - "Community 44"
Cohesion: 0.10
Nodes (24): pageUrl(), robotsText(), SITE_ORIGIN, siteOrigin(), shareImageMeta(), parseTerms(), termsText(), Route (+16 more)

### Community 45 - "Community 45"
Cohesion: 0.10
Nodes (21): BrandLogo(), maskableNow(), boardCentres(), cableJoints(), transformPercent(), BANDS, Breakable(), easeInOut() (+13 more)

### Community 46 - "Community 46"
Cohesion: 0.11
Nodes (20): createSupabaseFetch(), isNewSupabaseApiKey(), requireSupabaseAuth, ArchiControl(), mountArchi(), Guarded, approveIssue, emailNewsletterPreview (+12 more)

### Community 47 - "Community 47"
Cohesion: 0.18
Nodes (23): FactList(), HelpLinks(), Interactive(), Island(), JourneyLayout(), Lang, LayoutProps, MissionLayout() (+15 more)

### Community 48 - "Community 48"
Cohesion: 0.14
Nodes (25): CloudOption(), useWorkPolicy(), WorkControls(), supabaseAdmin, LimitRule, Feature, features, issueCompletion (+17 more)

### Community 49 - "Community 49"
Cohesion: 0.26
Nodes (8): TableInfo, castType(), CompileError, Compiler, ident(), parseSelect(), Filter, QuerySpec

### Community 50 - "Community 50"
Cohesion: 0.13
Nodes (23): importModels(), save(), aiConfigSchema, AiSettingsView, AiSpeed, applyChatEngine, getAiSettings, listOpenAiModels (+15 more)

### Community 51 - "Community 51"
Cohesion: 0.07
Nodes (25): CodeMapKind, CheckId, CodeCheck, codeChecks(), importCount(), ColorBy, FlowLink, FlowNode (+17 more)

### Community 52 - "Community 52"
Cohesion: 0.15
Nodes (27): approvedAnswers(), chatInstructions(), chatSchema, ChatTurn, chatWithAssistant(), citeAnswer(), groqProvider(), instructions() (+19 more)

### Community 53 - "Community 53"
Cohesion: 0.11
Nodes (25): AMOUNT_RANGES, base, csvCell(), CURRENCIES, FINANCIAL_KINDS, HOURS, httpsLink, OFFER_STATUSES (+17 more)

### Community 54 - "Community 54"
Cohesion: 0.17
Nodes (24): Composition, f(), gridComposition(), khatam(), KHATAM_RATIO, P, pointedArch(), polygon() (+16 more)

### Community 55 - "Community 55"
Cohesion: 0.10
Nodes (17): bundledFonts, colorTokens, defaultSettings, englishFooter(), FilterChip, FontChoice, fontChoices, mapProduct() (+9 more)

### Community 56 - "Community 56"
Cohesion: 0.20
Nodes (27): addUpdate(), approveEditorial(), configured(), confirmation(), database(), editorialBody(), Entry, footer() (+19 more)

### Community 57 - "Community 57"
Cohesion: 0.12
Nodes (15): areas, Geo(), topo, Center, download(), reportBlob(), Stats, T (+7 more)

### Community 58 - "Community 58"
Cohesion: 0.20
Nodes (15): CommandPalette(), Shot, isTypingTarget(), SearchPage, SiteSearch(), Command, CommandDialog(), CommandEmpty (+7 more)

### Community 59 - "Community 59"
Cohesion: 0.18
Nodes (19): ClassicDashboard(), CommandCenter, DashboardSection(), Kpi(), MiniList(), Row(), CustomerFunnel(), WeeklyFunnel() (+11 more)

### Community 60 - "Community 60"
Cohesion: 0.13
Nodes (21): listen(), textFor(), ArchyLauncher(), onToggle(), idleSequence, jokes, sessionStore(), atlasActions (+13 more)

### Community 61 - "Community 61"
Cohesion: 0.14
Nodes (21): TeamTrials(), refresh(), TrialCard(), fail(), label(), remote(), save(), TrialBrief() (+13 more)

### Community 62 - "Community 62"
Cohesion: 0.09
Nodes (22): areaGraph(), byWeight(), AreaLink, areaOf(), AreaSummary, buildGraph(), CodeGraph, CodeMapDiff (+14 more)

### Community 63 - "Community 63"
Cohesion: 0.12
Nodes (19): Copy, needsVisitorReply(), REQUEST_STATUSES, clarifyRequest, getMyChatHistory, getMyJourney, historySchema, inputSchema (+11 more)

### Community 64 - "Community 64"
Cohesion: 0.14
Nodes (13): ArchyActions, finishArchyClip(), playArchyClip(), archyGestureClips(), Pose, poses, createArchyRig(), Finish (+5 more)

### Community 65 - "Community 65"
Cohesion: 0.11
Nodes (18): Archi(), cards, CommandCenter(), delta(), Filter, Health(), icons, Panel (+10 more)

### Community 66 - "Community 66"
Cohesion: 0.13
Nodes (20): featureFlagsSchema, hasLaunched(), FeatureStatusRow, readNavigation(), defaultFeatureFlags, FEATURE_KEYS, FEATURE_LABELS, FEATURE_PATHS (+12 more)

### Community 67 - "Community 67"
Cohesion: 0.13
Nodes (22): currentAuthUser(), currentOwner(), currentViewer(), tokenFor(), cleanField(), cleanString(), DraftRecord, MAX (+14 more)

### Community 68 - "Community 68"
Cohesion: 0.19
Nodes (4): authErr(), BrowserAuth, call(), createBrowserClient()

### Community 69 - "Community 69"
Cohesion: 0.15
Nodes (17): folderKey(), ImagePicker(), imagesQueryKey, MediaLibrary(), useAdminImages(), useImageUpload(), Preview(), ProductScreenshotsField() (+9 more)

### Community 70 - "Community 70"
Cohesion: 0.10
Nodes (19): ARCHY_GREETING_MAX, ARCHY_GUIDE_DELAY_RANGE, ARCHY_PITCH_RANGE, ARCHY_RATE_RANGE, archyGreetingSchema, ArchyGreetingSettings, ArchyRoute, clamp() (+11 more)

### Community 71 - "Community 71"
Cohesion: 0.15
Nodes (18): CustomizeSettings(), color(), onSave(), Drafts, formatSize(), fromCatalog(), readDesignColors(), SIZE_DEFAULT (+10 more)

### Community 72 - "Community 72"
Cohesion: 0.15
Nodes (15): ReplyBody(), Chat, ChatHistory(), when(), Msg, RateChat(), ChatMarkdown(), readVisitorRating (+7 more)

### Community 73 - "Community 73"
Cohesion: 0.16
Nodes (16): RequestImages(), ownedReplay(), RequestResult, submitRequest, normaliseRequest(), IMAGE_TYPES, imageDimensions(), matchesImageSignature() (+8 more)

### Community 74 - "Community 74"
Cohesion: 0.13
Nodes (21): ArchitectureCatalog, ArchitectureSnapshotData, backendOf(), buildSnapshotData(), CatalogForeignKey, CatalogTable, commitSha(), configuredServices() (+13 more)

### Community 75 - "Community 75"
Cohesion: 0.23
Nodes (17): ProductWaitlist(), waitlistCountText(), productSchema, ARCHONE_ID, archoneSoonTarget(), calendarStamp(), launchDayLabel(), launchGoogleCalendarHref() (+9 more)

### Community 76 - "Community 76"
Cohesion: 0.18
Nodes (16): pct(), metricSignal, getJourneyOverview, recordJourneyEvent, recordJourney(), HOME_EVENTS, JOURNEY_EVENTS, JourneyAggregateRow (+8 more)

### Community 77 - "Community 77"
Cohesion: 0.10
Nodes (9): Diagram, DIAGRAMS, newTab, SERVICE_LABEL, SKILLS, SOURCE_LABEL, STATUS_KEY, useOpenDiagram() (+1 more)

### Community 78 - "Community 78"
Cohesion: 0.18
Nodes (17): HeaderBrandLogo(), localizedSettings(), placedNavigation(), chooseDirection(), directionBootstrap, DirectionId, directions, read() (+9 more)

### Community 79 - "Community 79"
Cohesion: 0.15
Nodes (16): IntroVideoButton(), choices, LanguageSwitcher(), isActivePath(), MAIN_NAV, NavItem, SEARCH_PAGES, showsIntroVideo() (+8 more)

### Community 80 - "Community 80"
Cohesion: 0.19
Nodes (17): Appearance, AppearanceSettings(), save(), applyTheme(), fromSettings(), LEVELS, Percent(), SPEEDS (+9 more)

### Community 81 - "Community 81"
Cohesion: 0.16
Nodes (16): actorEmail(), GuardContext, historyFor(), loadCenter(), recordSignal(), sendReports(), updateCase(), Change (+8 more)

### Community 82 - "Community 82"
Cohesion: 0.19
Nodes (16): clientIp(), bearer(), crossSite(), handleNeon(), health(), json(), readJson(), requestAuth() (+8 more)

### Community 83 - "Community 83"
Cohesion: 0.15
Nodes (16): ALLOWED_SCHEMAS, arrayLiteral(), Compiled, embeddedName(), encodeValue(), int(), isFilterOp(), OPS (+8 more)

### Community 84 - "Community 84"
Cohesion: 0.23
Nodes (16): behindSun(), depthIndex(), formatTDays(), formatTMinus(), idHue(), Orbit, orbitLayout(), placeLabel() (+8 more)

### Community 85 - "Community 85"
Cohesion: 0.15
Nodes (18): branchGeometry(), buildBranch(), Dir, distanceTo(), fitLabel(), LABEL_FONT, labelWidth(), LayoutBranch (+10 more)

### Community 86 - "Community 86"
Cohesion: 0.26
Nodes (12): JourneyRating(), MetricsPreference(), eventStorageKey(), pending, PublicJourneyEvent, browserPrivacySignal(), METRICS_OPT_OUT_KEY, METRICS_PREFERENCE_EVENT (+4 more)

### Community 87 - "Community 87"
Cohesion: 0.14
Nodes (13): AskRecords(), search(), blank, Card, cardSchema, Hit, kinds, read() (+5 more)

### Community 88 - "Community 88"
Cohesion: 0.17
Nodes (15): saveThemeCustomization, isDesignThemeId(), assetPath, cardRules(), clamp(), compactCustomization(), CustomColorToken, isEmptyCustomization() (+7 more)

### Community 89 - "Community 89"
Cohesion: 0.26
Nodes (13): Board(), caseChange(), Detail(), update(), Line(), useSave(), labels(), commandSave (+5 more)

### Community 90 - "Community 90"
Cohesion: 0.20
Nodes (10): authenticateCronRequest(), noStore, Route, runArchitectureSnapshot(), Route, runDailyCleanup(), Route, noStore (+2 more)

### Community 91 - "Community 91"
Cohesion: 0.20
Nodes (15): answer(), archiFetch(), backup, base, expertise, gateway(), measure(), metered() (+7 more)

### Community 92 - "Community 92"
Cohesion: 0.21
Nodes (14): DesignThemeId, fontsHrefFor(), themeFontsHref(), themeMeta(), PREVIEW_PARAM, PREVIEW_STORAGE_KEY, previewUrl(), resolvePreviewTheme() (+6 more)

### Community 93 - "Community 93"
Cohesion: 0.20
Nodes (13): Frame(), FrameDescription(), FrameFooter(), FrameHeader(), FrameTitle(), hiddenTrap, InlineContext, ToolRequestDialog() (+5 more)

### Community 94 - "Community 94"
Cohesion: 0.21
Nodes (14): ARCHY_TOUR_HAND, ARCHY_TOUR_KEY, ARCHY_TOUR_PHASES, ARCHY_TOUR_SCALE, archyTour, ArchyTourPhase, ArchyTourSnapshot, initial (+6 more)

### Community 95 - "Community 95"
Cohesion: 0.23
Nodes (14): ALL_CATEGORIES, filterCatalog(), quarterRanges, buildTechnologyRoadmap(), proposedPhase(), ROADMAP_PHASES, ROADMAP_YEARS, RoadmapPeriod (+6 more)

### Community 96 - "Community 96"
Cohesion: 0.26
Nodes (16): sendBoard(), Discovery(), act(), ask(), card(), close(), enabled(), end() (+8 more)

### Community 97 - "Community 97"
Cohesion: 0.21
Nodes (11): defaultFrom(), installResendBridge(), bridged(), Mail, sendMail(), sendSmtp(), sendTestMail(), smtp() (+3 more)

### Community 98 - "Community 98"
Cohesion: 0.19
Nodes (10): Companion(), Props, WatchProps, DependencyMap(), Desk(), ProductScene(), ask(), Props (+2 more)

### Community 99 - "Community 99"
Cohesion: 0.15
Nodes (11): ARCHY_GREETING_SESSION_KEY, ARCHY_GREETING_VISIBLE_MS, ARCHY_HOP_DELAY_MS, ARCHY_MODEL_WAIT_MS, ARCHY_MUTED_STORAGE_KEY, SessionReader, SessionWriter, pickArchyVoice() (+3 more)

### Community 100 - "Community 100"
Cohesion: 0.26
Nodes (13): openToolRequestInChat(), bestMatch(), CLEAR_MS, cycleMs(), DEFAULT_PROBLEMS, HOLD_MS, problemFor(), scoreProduct() (+5 more)

### Community 101 - "Community 101"
Cohesion: 0.13
Nodes (14): AnimationIntensity, defaultDesignTheme, DESIGN_THEME_IDS, DESIGN_THEMES, DesignThemeMeta, DesignThemeSetting, FONT_FAMILIES, INTENSITY_SCALE (+6 more)

### Community 102 - "Community 102"
Cohesion: 0.20
Nodes (7): outlook(), readAmount(), readiness(), scenarios, areas, emptyOrganisation, EnterpriseLab()

### Community 103 - "Community 103"
Cohesion: 0.26
Nodes (12): ARCHY_TOUR_MS, archyTourNeedsRewind(), archyTourStorage(), markArchyTourDone(), requestArchyTourClip(), resetArchyTour(), setArchyTourPhase(), shouldRunArchyTour() (+4 more)

### Community 104 - "Community 104"
Cohesion: 0.30
Nodes (12): EaLayer, CATEGORY_LAYER, chipWidth(), CYCLE_MS, explodeAt(), groupByLayer(), iso(), layerFor() (+4 more)

### Community 105 - "Community 105"
Cohesion: 0.21
Nodes (9): schema, token, TrialCommand, trialFeedback, TrialReply, TrialResponse, FeedbackPage(), InvitationForm() (+1 more)

### Community 106 - "Community 106"
Cohesion: 0.16
Nodes (5): bearerOf(), createServerClient(), exec(), role(), fromTable()

### Community 107 - "Community 107"
Cohesion: 0.21
Nodes (9): clamp(), DiagramDownload, DiagramViewer(), onKeyDown(), onPointerDown(), onPointerMove(), pair(), DiagramViewerSource (+1 more)

### Community 108 - "Community 108"
Cohesion: 0.27
Nodes (8): applyNeonEnv(), Env, runtimeDatabaseUrl(), siteUrl(), neonFetch(), withApiSecurityHeaders(), fetch(), selfhostResponse()

### Community 109 - "Community 109"
Cohesion: 0.15
Nodes (5): SEEDED_SITE_LOGO, THEME_ART, ThemeArt, themedImage(), themedLogo()

### Community 110 - "Community 110"
Cohesion: 0.26
Nodes (11): ArchitectureActionResult, ArchitectureStatus, getArchitectureStatus, Guarded, rebuildCodeDiagrams, refreshArchitectureSnapshot, requireAdmin(), withinLimit() (+3 more)

### Community 111 - "Community 111"
Cohesion: 0.29
Nodes (7): ArchyGuide(), ArchyOpenIntent, archyComparePrompt(), archyContext(), suggestArchyRoute(), ArchyVisitorSummary, getMyArchySummary

### Community 112 - "Community 112"
Cohesion: 0.18
Nodes (4): CATALOG_TTL_MS, Entry, signed, SIGNED_URL_REUSE_MS

### Community 113 - "Community 113"
Cohesion: 0.35
Nodes (10): SupportPage(), invalid(), k(), payload(), select(), submit(), text(), tr() (+2 more)

### Community 114 - "Community 114"
Cohesion: 0.27
Nodes (3): BlobStore, withContentPackage(), packaged()

### Community 115 - "Community 115"
Cohesion: 0.29
Nodes (9): Catalog, current(), functionCandidates(), FunctionInfo, key(), load(), Relation, relationsFor() (+1 more)

### Community 116 - "Community 116"
Cohesion: 0.27
Nodes (9): COMMANDS, findProduct(), riyadhNow(), runCommand(), status(), TermAction, TermContext, TermProduct (+1 more)

### Community 117 - "Community 117"
Cohesion: 0.31
Nodes (10): FocusDiagram(), column(), shown(), stroke(), FoldersCard(), linkItems(), node(), LinkList() (+2 more)

### Community 118 - "Community 118"
Cohesion: 0.20
Nodes (9): CompositeTypes, Constants, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables, TablesInsert (+1 more)

### Community 119 - "Community 119"
Cohesion: 0.42
Nodes (9): admin(), buildArchitectureSnapshot(), currentDeploymentId(), ensureDeploymentSnapshot(), latestArchitectureSnapshot(), Row, saveArchitectureSnapshot(), toSnapshot() (+1 more)

### Community 120 - "Community 120"
Cohesion: 0.27
Nodes (8): DEFAULT_CONTACT_EMAIL, getPublicContactEmail, PublicRequestType, requestSchema, contactEmailQuery, hiddenTrap, RequestSearch, TYPE_KEYS

### Community 121 - "Community 121"
Cohesion: 0.29
Nodes (8): countHome(), reply(), useFamily(), close(), open(), start(), stop(), endDrag()

### Community 122 - "Community 122"
Cohesion: 0.33
Nodes (7): analysis(), count(), mean(), within(), day(), matchesPeriod(), timing()

### Community 123 - "Community 123"
Cohesion: 0.29
Nodes (7): AnyClient, AuthApiError, AuthError, createClient(), PostgrestError, registerServerFactory(), SupabaseClient

### Community 124 - "Community 124"
Cohesion: 0.29
Nodes (3): ABOUT_IMAGE_URL, ABOUT_PATH_URL, ABOUT_STEPS_URL

### Community 125 - "Community 125"
Cohesion: 0.43
Nodes (3): introVideo(), IntroVideoCard(), IntroVideoDialog()

### Community 126 - "Community 126"
Cohesion: 0.33
Nodes (4): ExperienceSettings(), patch(), swap(), Stage

### Community 127 - "Community 127"
Cohesion: 0.43
Nodes (4): readMigrationStatus(), JournalEntry, MigrationStatus, migrationStatus()

### Community 128 - "Community 128"
Cohesion: 0.43
Nodes (6): classify(), counts, docs, examples, grams(), mass()

## Knowledge Gaps
- **6 isolated node(s):** `backup`, `base`, `expertise`, `policy`, `primary` (+1 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 991 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useLanguage()` connect `Community 1` to `Community 2`, `Community 4`, `Community 5`, `Community 7`, `Community 11`, `Community 12`, `Community 13`, `Community 14`, `Community 16`, `Community 19`, `Community 21`, `Community 22`, `Community 29`, `Community 32`, `Community 36`, `Community 37`, `Community 39`, `Community 44`, `Community 45`, `Community 47`, `Community 53`, `Community 54`, `Community 58`, `Community 59`, `Community 60`, `Community 63`, `Community 72`, `Community 73`, `Community 75`, `Community 78`, `Community 79`, `Community 84`, `Community 86`, `Community 92`, `Community 93`, `Community 95`, `Community 98`, `Community 100`, `Community 102`, `Community 104`, `Community 105`, `Community 111`, `Community 113`, `Community 120`, `Community 125`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **What connects `backup`, `base`, `expertise` to the rest of the system?**
  _6 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.06343434343434344 - nodes in this community are weakly interconnected._
- **Why does `useAdminCopy()` connect `Community 12` to `Community 0`, `Community 1`, `Community 4`, `Community 6`, `Community 11`, `Community 15`, `Community 18`, `Community 23`, `Community 24`, `Community 26`, `Community 58`, `Community 59`, `Community 65`, `Community 69`, `Community 71`, `Community 77`, `Community 80`, `Community 107`, `Community 117`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.057738572574178026 - nodes in this community are weakly interconnected._
- **Why does `Button` connect `Community 59` to `Community 0`, `Community 1`, `Community 2`, `Community 4`, `Community 7`, `Community 11`, `Community 12`, `Community 13`, `Community 14`, `Community 18`, `Community 21`, `Community 23`, `Community 24`, `Community 26`, `Community 32`, `Community 36`, `Community 44`, `Community 47`, `Community 48`, `Community 53`, `Community 58`, `Community 60`, `Community 61`, `Community 63`, `Community 69`, `Community 71`, `Community 72`, `Community 73`, `Community 75`, `Community 77`, `Community 79`, `Community 80`, `Community 87`, `Community 93`, `Community 95`, `Community 105`, `Community 107`, `Community 111`, `Community 113`, `Community 120`, `Community 125`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.07199297629499561 - nodes in this community are weakly interconnected._