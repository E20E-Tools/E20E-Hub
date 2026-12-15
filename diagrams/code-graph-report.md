# Graph Report - src  (2026-12-15)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3387 nodes · 10810 edges · 117 communities (112 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 109 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5761e1ce`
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

## God Nodes (most connected - your core abstractions)
1. `Button` - 184 edges
2. `useLanguage()` - 181 edges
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
- `next()` --calls--> `trackJourney()`  [EXTRACTED]
  routes/discover.tsx → lib/journey-client.ts
- `keyLabel()` --calls--> `folderLabel()`  [EXTRACTED]
  components/admin/settings-code-map-views.tsx → lib/code-map-graph.ts
- `PrivacyPage()` --calls--> `useLanguage()`  [EXTRACTED]
  routes/privacy.tsx → lib/language.tsx
- `Route` --calls--> `pageUrl()`  [EXTRACTED]
  routes/affiliates.tsx → lib/seo.ts

## Import Cycles
- None detected.

## Communities (117 total, 5 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (58): AffiliatesTab(), submit(), Draft, Preview(), slugId(), CategoriesTab(), Row, toRows() (+50 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (69): TeamTrials(), refresh(), TrialCard(), fail(), label(), remote(), save(), TrialBrief() (+61 more)

### Community 2 - "Community 2"
Cohesion: 0.09
Nodes (53): ContentSection(), CustomersSection(), AssistantTab(), Detail(), downloadCsv(), Drawer(), EnterpriseSection(), Filters() (+45 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (48): Box, CHIP_CODE_MAX, CircuitLayout, circuitLayout(), desktopLayout(), hTrace(), mobileLayout(), row() (+40 more)

### Community 4 - "Community 4"
Cohesion: 0.08
Nodes (37): CommandPalette(), AdminShell(), Go, ICONS, NavList(), introVideo(), IntroVideoButton(), IntroVideoCard() (+29 more)

### Community 5 - "Community 5"
Cohesion: 0.05
Nodes (60): save(), save(), lines(), remove(), validate(), submit(), save(), save() (+52 more)

### Community 6 - "Community 6"
Cohesion: 0.06
Nodes (50): Diagram, DIAGRAMS, newTab, SERVICE_LABEL, SKILLS, SOURCE_LABEL, STATUS_KEY, useOpenDiagram() (+42 more)

### Community 7 - "Community 7"
Cohesion: 0.08
Nodes (53): importModels(), save(), createSupabaseAdminClient(), createSupabaseFetch(), isNewSupabaseApiKey(), aiConfigSchema, AiSettingsView, AiSpeed (+45 more)

### Community 8 - "Community 8"
Cohesion: 0.06
Nodes (48): RateChat(), GuardContext, ipEmailSubject(), listTourVisits, AssistantTurn, deleteFaqAnswer, rateLiveChat, RateResult (+40 more)

### Community 9 - "Community 9"
Cohesion: 0.06
Nodes (35): Decision, Item, TeamTrial(), ProductCase(), ar, dictionaries, en, Direction (+27 more)

### Community 10 - "Community 10"
Cohesion: 0.08
Nodes (44): FeatureOnly(), cubicPath(), HubBox, hubLink(), hubU(), L2DItem, l2dLayout(), LEGACY_DESKTOP_FILES (+36 more)

### Community 11 - "Community 11"
Cohesion: 0.08
Nodes (36): draftFrom(), Editor(), emptyDraft(), Errors, ProductDraft, ProductsTab(), folderKey(), ImagePicker() (+28 more)

### Community 12 - "Community 12"
Cohesion: 0.09
Nodes (44): openToolRequestInChat(), EA_LAYERS, EaLayer, CATEGORY_LAYER, chipWidth(), CYCLE_MS, explodeAt(), groupByLayer() (+36 more)

### Community 13 - "Community 13"
Cohesion: 0.08
Nodes (42): AcquisitionGuidePanel(), AcquisitionGuide, acquisitionGuide(), salesMailto(), archoneLaunchLabel(), allowed(), EMPTY_BENEFICIARY_DETAILS, list (+34 more)

### Community 14 - "Community 14"
Cohesion: 0.08
Nodes (44): AREA_LABELS, AreaChips(), AreaDetail(), AreaDiagram(), size(), CardBoundary, CodeChecksCard, CodeMapView() (+36 more)

### Community 15 - "Community 15"
Cohesion: 0.08
Nodes (45): Db, issueTourVisitToken(), recordTourSupport(), secret(), tourVisitorIdentity(), verifyTourVisitToken(), AccessPayload, b64u() (+37 more)

### Community 16 - "Community 16"
Cohesion: 0.12
Nodes (37): ChatProductPage(), RequestImages(), fill(), useLanguage(), Product, chipCode(), ChipInspectorBody(), CircuitCoreStage() (+29 more)

### Community 17 - "Community 17"
Cohesion: 0.12
Nodes (38): FactList(), HelpLinks(), Interactive(), Island(), JourneyLayout(), Lang, LayoutProps, MissionLayout() (+30 more)

### Community 18 - "Community 18"
Cohesion: 0.09
Nodes (37): Appearance, AppearanceSettings(), save(), applyTheme(), fromSettings(), LEVELS, Percent(), SPEEDS (+29 more)

### Community 19 - "Community 19"
Cohesion: 0.11
Nodes (41): areaName(), Branch(), BundleView(), cached(), clip(), ClusterView(), CodeChecksCard(), COLOURED (+33 more)

### Community 20 - "Community 20"
Cohesion: 0.13
Nodes (41): AdminAttrs, adminCreateUser(), adminDeleteUser(), adminGetUserById(), adminListUsers(), adminUpdateUserById(), allowAttempt(), AuthError (+33 more)

### Community 21 - "Community 21"
Cohesion: 0.08
Nodes (37): relatedPassages(), SEARCH_GLOBAL_BUCKET, SEARCH_GLOBAL_DAY_LIMIT, SEARCH_IP_DAY_LIMIT, searchByMeaning, SemanticSearchResult, embeddingModel(), indexedDocs() (+29 more)

### Community 22 - "Community 22"
Cohesion: 0.08
Nodes (36): supabaseAdmin, sendAssistantMessage, approveIssue, joinNewsletter, manageNewsletter, monthSchema, newsletterPreferences, prefsSchema (+28 more)

### Community 23 - "Community 23"
Cohesion: 0.08
Nodes (37): flapGlyph(), hasArabic(), splitFlapUnits(), branchGeometry(), buildBranch(), Dir, distanceTo(), fitLabel() (+29 more)

### Community 24 - "Community 24"
Cohesion: 0.07
Nodes (31): Copy, appGradient(), appHue(), BOOT_STORAGE_KEY, BootStore, markBooted(), shouldBoot(), AppIcon() (+23 more)

### Community 25 - "Community 25"
Cohesion: 0.08
Nodes (40): boxFaces(), P(), buildingFor(), BuildingKind, BuildingSpec, cityBounds(), Footprint, GPt (+32 more)

### Community 26 - "Community 26"
Cohesion: 0.08
Nodes (31): TestCase, ArchyOperations(), EVENT_LABELS, JourneyOverview(), NewsletterPreview(), AI_PRESETS, AiDraft, ArchyComparison() (+23 more)

### Community 27 - "Community 27"
Cohesion: 0.07
Nodes (31): getCodeMap, Guarded, buildCodeMap(), CODE_EXTENSIONS, CODE_MAP_COMPONENTS, CODE_MAP_KINDS, CODE_MAP_VERSION, CodeflowEnvelope (+23 more)

### Community 28 - "Community 28"
Cohesion: 0.12
Nodes (34): fill2(), chipSlots(), coverRadius(), easeInOut(), EXPAND_MS, IDLE_MS, LENS_RADIUS, lensRadius() (+26 more)

### Community 29 - "Community 29"
Cohesion: 0.07
Nodes (20): CircuitCoreThumb(), GalaxyThumb(), E20eOsThumb(), EaLayersThumb(), MetropolisThumb(), FlipDeckThumb(), LegacyDigitalThumb(), BlueprintThumb() (+12 more)

### Community 30 - "Community 30"
Cohesion: 0.08
Nodes (3): clean(), QueryBuilder, QueryResult

### Community 31 - "Community 31"
Cohesion: 0.12
Nodes (28): DashboardSection(), Kpi(), MiniList(), Row(), FaqReplies(), CustomerFunnel(), WeeklyFunnel(), beep() (+20 more)

### Community 32 - "Community 32"
Cohesion: 0.09
Nodes (27): attachSupabaseAuth, BodyTooLargeError, bodyTooLargeResponse, isBodyTooLarge(), limitRequestBody(), MAX_BODY_BYTES, tooLarge(), consumeLastCapturedError() (+19 more)

### Community 33 - "Community 33"
Cohesion: 0.08
Nodes (30): Hotspots(), areaGraph(), byWeight(), AreaLink, areaOf(), AreaSummary, buildGraph(), CodeGraph (+22 more)

### Community 34 - "Community 34"
Cohesion: 0.10
Nodes (28): CopyDecision(), copy(), SavedDecisions(), ProductExercise(), change(), save(), start(), CompareTray() (+20 more)

### Community 35 - "Community 35"
Cohesion: 0.09
Nodes (28): dashboardQuery, Frame(), NotAdminScreen(), SIGN_IN_COOLDOWN_MS, SIGN_IN_MAX_FAILURES, SignInScreen(), DirtyProvider(), getAdminAccess (+20 more)

### Community 36 - "Community 36"
Cohesion: 0.09
Nodes (30): ALL_CATEGORIES, ASSET_BUCKET, bundledFonts, colorTokens, defaultSettings, FilterChip, FontChoice, fontChoices (+22 more)

### Community 37 - "Community 37"
Cohesion: 0.08
Nodes (26): ArchyLibrary(), createSupabaseFetch(), isNewSupabaseApiKey(), requireSupabaseAuth, CompositeTypes, Constants, Database, DatabaseWithoutInternals (+18 more)

### Community 38 - "Community 38"
Cohesion: 0.09
Nodes (32): cleanup(), save(), show(), restore(), admin(), cleanupRetention, getApplicationHealth, getRetentionPolicies (+24 more)

### Community 39 - "Community 39"
Cohesion: 0.10
Nodes (28): HeaderBrandLogo(), choices, LanguageSwitcher(), isActivePath(), MAIN_NAV, NavItem, SEARCH_PAGES, showsIntroVideo() (+20 more)

### Community 40 - "Community 40"
Cohesion: 0.10
Nodes (20): RFC-3986, Route, postgresStore, Row, filesystemStore, s3SettingsFromEnv(), s3Store(), k() (+12 more)

### Community 41 - "Community 41"
Cohesion: 0.14
Nodes (25): VisitTracker(), pending, startTourVisit, updateTourVisit, TOUR_VISIT_SESSION, TourVisit, tourVisitPatch(), distinctKeys() (+17 more)

### Community 42 - "Community 42"
Cohesion: 0.09
Nodes (19): bearerOf(), Options, AuthErr, AuthEvent, ChangeHandler, createBrowserClient(), exec(), send() (+11 more)

### Community 43 - "Community 43"
Cohesion: 0.12
Nodes (27): FormTermsNote(), Receipt, RequestReceipt(), currentVisitorAccess(), eventStorageKey(), trackJourney(), ConsultantContact, consultantContact() (+19 more)

### Community 44 - "Community 44"
Cohesion: 0.08
Nodes (23): AdminActivityRow, AiMessageRow, listAssistantReplies, toAssistantReplyRow(), ACTIVITY_GROUPS, ActivityGroup, AiUsageView, AssistantReplyRow (+15 more)

### Community 45 - "Community 45"
Cohesion: 0.10
Nodes (14): ABOUT_IMAGE_URL, ABOUT_PATH_URL, ABOUT_STEPS_URL, DesignThemeId, isDesignThemeId(), BoardFrame(), THEME_STAGES, THEME_ART (+6 more)

### Community 46 - "Community 46"
Cohesion: 0.26
Nodes (8): TableInfo, castType(), CompileError, Compiler, ident(), parseSelect(), Filter, QuerySpec

### Community 47 - "Community 47"
Cohesion: 0.11
Nodes (14): ArchyActions, finishArchyClip(), playArchyClip(), archyGestureClips(), Pose, poses, createArchyRig(), Finish (+6 more)

### Community 48 - "Community 48"
Cohesion: 0.10
Nodes (24): pageUrl(), robotsText(), SITE_ORIGIN, SITE_ORIGIN_META, siteOrigin(), shareImageMeta(), parseTerms(), termsText() (+16 more)

### Community 49 - "Community 49"
Cohesion: 0.17
Nodes (24): Composition, f(), gridComposition(), khatam(), KHATAM_RATIO, P, pointedArch(), polygon() (+16 more)

### Community 50 - "Community 50"
Cohesion: 0.08
Nodes (26): CodeMapViewsCard(), keyLabel(), CodeMapKind, CheckId, CodeCheck, ColorBy, colorScale(), FlowLink (+18 more)

### Community 51 - "Community 51"
Cohesion: 0.15
Nodes (20): BrandLogo(), maskableNow(), behindSun(), depthIndex(), formatTDays(), formatTMinus(), idHue(), Orbit (+12 more)

### Community 52 - "Community 52"
Cohesion: 0.13
Nodes (16): Draft, Faq, FeedbackSection(), key, load(), Rating, Stars(), useLeaveGuard() (+8 more)

### Community 53 - "Community 53"
Cohesion: 0.14
Nodes (20): PlatformMark(), SiteFooter(), catalogQueryOptions, localizedSettings(), FeatureStatusRow, linkedFooterParts(), defaultFeatureFlags, FEATURE_KEYS (+12 more)

### Community 54 - "Community 54"
Cohesion: 0.13
Nodes (22): bearer(), crossSite(), handleNeon(), health(), json(), readJson(), requestAuth(), Change (+14 more)

### Community 55 - "Community 55"
Cohesion: 0.10
Nodes (19): archyPage(), AssistantChallenge, AssistantRegistration, AssistantResult, CHALLENGE_IP_HOURLY_LIMIT, CHALLENGE_REUSE_WINDOW_SECONDS, CHAT_LIMIT_MESSAGE, getAssistantChallenge (+11 more)

### Community 56 - "Community 56"
Cohesion: 0.11
Nodes (23): AnimationIntensity, defaultDesignTheme, DesignThemeMeta, DesignThemeSetting, FONT_FAMILIES, fontsHrefFor(), INTENSITY_SCALE, isProductLayout() (+15 more)

### Community 57 - "Community 57"
Cohesion: 0.16
Nodes (14): DirtyContext, Request, useConfirm(), AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter() (+6 more)

### Community 58 - "Community 58"
Cohesion: 0.12
Nodes (16): ProductMotion(), Toaster(), ToasterProps, SiteSettings, getLanguageCookie, savedLanguage(), languageFromCookie(), isStaleChunkError() (+8 more)

### Community 59 - "Community 59"
Cohesion: 0.15
Nodes (20): AdminResult, publishableClient(), deleteTestimonial, listAllTestimonials, listTestimonials, Row, saveTestimonial, testimonialsQueryOptions (+12 more)

### Community 60 - "Community 60"
Cohesion: 0.14
Nodes (17): authenticateCronRequest(), checkLimits(), consumeLimits(), hashSubject(), LimitOutcome, noteBudgetUsage(), rateLimitSubjectKey(), SYSTEM_ACTOR_ID (+9 more)

### Community 61 - "Community 61"
Cohesion: 0.14
Nodes (19): uploadAdminImage, RequestIdentity, resolveRequestIdentity(), verifiedRequestAccount(), ownedReplay(), RequestResult, submitRequest, normaliseRequest() (+11 more)

### Community 62 - "Community 62"
Cohesion: 0.11
Nodes (22): AMOUNT_RANGES, base, csvCell(), CURRENCIES, FINANCIAL_KINDS, HOURS, httpsLink, OFFER_STATUSES (+14 more)

### Community 63 - "Community 63"
Cohesion: 0.13
Nodes (18): needsVisitorReply(), REQUEST_STATUSES, clarifyRequest, getMyChatHistory, getMyJourney, historySchema, inputSchema, TrackedChat (+10 more)

### Community 64 - "Community 64"
Cohesion: 0.12
Nodes (16): SaveDecision(), FeatureGate(), openAssistantWindow(), DISCOVERY_GOALS, DiscoveryGoal, productImages, ComparePage(), explainComparison() (+8 more)

### Community 65 - "Community 65"
Cohesion: 0.12
Nodes (21): onSave(), saveThemeCustomization, DESIGN_THEME_IDS, assetPath, cardRules(), clamp(), compactCustomization(), CUSTOM_COLOR_TOKENS (+13 more)

### Community 66 - "Community 66"
Cohesion: 0.21
Nodes (13): blobStore(), hmac(), safeEqual(), asRole(), guessType(), safeObjectPath(), serveObject(), signature() (+5 more)

### Community 67 - "Community 67"
Cohesion: 0.16
Nodes (19): RequestDraftControls(), RequestReview(), currentTourVisit(), DEFAULT_CONTACT_EMAIL, getPublicContactEmail, recommendTools, isPublicRequestType(), PublicRequestType (+11 more)

### Community 68 - "Community 68"
Cohesion: 0.16
Nodes (14): applyNeonEnv(), Env, runtimeDatabaseUrl(), siteUrl(), neonFetch(), withApiSecurityHeaders(), fetch(), filePath() (+6 more)

### Community 69 - "Community 69"
Cohesion: 0.15
Nodes (18): band(), depthFactor(), DESKTOP, desktopPlan(), FloorPlan, generateFloorPlan(), mirror(), mx() (+10 more)

### Community 70 - "Community 70"
Cohesion: 0.13
Nodes (18): FunctionInfo, Relation, ALLOWED_SCHEMAS, arrayLiteral(), Compiled, embeddedName(), encodeValue(), int() (+10 more)

### Community 71 - "Community 71"
Cohesion: 0.24
Nodes (3): authErr(), BrowserAuth, call()

### Community 72 - "Community 72"
Cohesion: 0.12
Nodes (13): show(), ContactInfo, contactInfoSchema, previewSettingsRestore, validateRestore(), DEFAULT_TERMS_AR, DEFAULT_TERMS_EN, TERMS_MAX (+5 more)

### Community 73 - "Community 73"
Cohesion: 0.18
Nodes (16): ArchyLauncher(), onToggle(), idleSequence, jokes, sessionStore(), AtlasPuppet(), ARCHY_LIGHTWEIGHT_KEY, archyLightweightChoice() (+8 more)

### Community 74 - "Community 74"
Cohesion: 0.15
Nodes (18): cleanField(), cleanString(), DraftRecord, DraftStatus, MAX, NON_SENSITIVE, parseRequestDraft(), PERSONAL (+10 more)

### Community 75 - "Community 75"
Cohesion: 0.17
Nodes (13): Catalog, current(), functionCandidates(), key(), load(), relationsFor(), tableInfo(), CatalogLookup (+5 more)

### Community 76 - "Community 76"
Cohesion: 0.20
Nodes (16): placedNavigation(), CatalogWorkbench(), downloadCard(), chooseDirection(), DirectionId, directions, read(), refresh() (+8 more)

### Community 77 - "Community 77"
Cohesion: 0.28
Nodes (13): JourneyRating(), MetricsPreference(), pending, PublicJourneyEvent, browserPrivacySignal(), METRICS_OPT_OUT_KEY, METRICS_PREFERENCE_EVENT, metricsAllowed() (+5 more)

### Community 78 - "Community 78"
Cohesion: 0.18
Nodes (16): ARCHY_TOUR_HAND, ARCHY_TOUR_KEY, ARCHY_TOUR_MS, ARCHY_TOUR_PHASES, ARCHY_TOUR_SCALE, ARCHY_TOUR_SPEECH_CAP_MS, archyTour, ArchyTourPhase (+8 more)

### Community 79 - "Community 79"
Cohesion: 0.18
Nodes (16): clearLegacy(), GUEST_CHAT_OWNER, historyKey(), KeyStore, LEGACY_KEYS, loadAccountState(), parse(), parseHistory() (+8 more)

### Community 80 - "Community 80"
Cohesion: 0.13
Nodes (13): listen(), textFor(), ARCHY_GREETING_SESSION_KEY, ARCHY_GREETING_VISIBLE_MS, ARCHY_HOP_DELAY_MS, ARCHY_MODEL_WAIT_MS, ARCHY_MUTED_STORAGE_KEY, SessionReader (+5 more)

### Community 81 - "Community 81"
Cohesion: 0.26
Nodes (15): decodeComparisonIds(), EMPTY_MY_TOOLS, isPublicProductId(), MAX_COMPARE, MY_TOOLS_CHANGED, MY_TOOLS_KEY, MyToolsRead, MyToolsValue (+7 more)

### Community 82 - "Community 82"
Cohesion: 0.24
Nodes (14): clusterCentres(), clusterTargets(), Formation, FORMATION_MS, formationAt(), FORMATIONS, gridTargets(), particleCount() (+6 more)

### Community 83 - "Community 83"
Cohesion: 0.24
Nodes (13): getJourneyOverview, recordJourneyEvent, recordJourney(), JOURNEY_EVENTS, JourneyAggregateRow, JourneyEvent, journeyEventSchema, monthlyRequestCount() (+5 more)

### Community 84 - "Community 84"
Cohesion: 0.21
Nodes (11): defaultFrom(), installResendBridge(), bridged(), Mail, sendMail(), sendSmtp(), sendTestMail(), smtp() (+3 more)

### Community 85 - "Community 85"
Cohesion: 0.20
Nodes (12): Challenge, ChatMessage, GateSession, limitedDraft(), LiveMsg, ReplyRating(), rate(), rateArchyReply (+4 more)

### Community 86 - "Community 86"
Cohesion: 0.20
Nodes (13): ToolRequestDialog, FieldError(), Frame(), FrameDescription(), FrameFooter(), FrameHeader(), FrameTitle(), hiddenTrap (+5 more)

### Community 87 - "Community 87"
Cohesion: 0.18
Nodes (11): EMAIL_SENDING_ACTIVE, notifyContactSubmission(), contactSettingsSchema, ContactSettingsView, getContactSettings, saveContactSettings, verify(), offerRow() (+3 more)

### Community 88 - "Community 88"
Cohesion: 0.35
Nodes (11): AssistantChat(), ask(), expireSession(), live(), save(), startHuman(), stopHuman(), submit() (+3 more)

### Community 89 - "Community 89"
Cohesion: 0.37
Nodes (12): ARCHONE_ID, archoneSoonTarget(), calendarStamp(), launchDayLabel(), launchGoogleCalendarHref(), launchIcs(), launchInstantFor(), launchMonthGrid() (+4 more)

### Community 90 - "Community 90"
Cohesion: 0.27
Nodes (12): archyTourNeedsRewind(), archyTourStorage(), markArchyTourDone(), requestArchyTourClip(), resetArchyTour(), setArchyTourPhase(), shouldRunArchyTour(), startBrowserTourVisit() (+4 more)

### Community 91 - "Community 91"
Cohesion: 0.27
Nodes (12): filterCatalog(), quarterRanges, buildTechnologyRoadmap(), proposedPhase(), ROADMAP_PHASES, ROADMAP_YEARS, RoadmapPeriod, roadmapPeriods() (+4 more)

### Community 92 - "Community 92"
Cohesion: 0.26
Nodes (9): ArchyGuide(), ArchyOpenIntent, createSupabaseClient(), createSupabaseFetch(), isNewSupabaseApiKey(), serverSupabaseUrl(), archyComparePrompt(), archyContext() (+1 more)

### Community 93 - "Community 93"
Cohesion: 0.21
Nodes (9): clamp(), DiagramDownload, DiagramViewer(), onKeyDown(), onPointerDown(), onPointerMove(), pair(), DiagramViewerSource (+1 more)

### Community 94 - "Community 94"
Cohesion: 0.23
Nodes (6): AffiliateRow, affiliatesQueryOptions, listAffiliates, AffiliatesPage(), fallbackAffiliates(), Route

### Community 95 - "Community 95"
Cohesion: 0.18
Nodes (10): ARCHY_GREETING_MAX, ARCHY_GUIDE_DELAY_RANGE, ARCHY_PITCH_RANGE, ARCHY_RATE_RANGE, archyGreetingSchema, ArchyGreetingSettings, ArchyRoute, clamp() (+2 more)

### Community 96 - "Community 96"
Cohesion: 0.25
Nodes (7): atlasActions, objects, Companion(), Props, WatchFilm(), WatchProps, WelcomeScene()

### Community 97 - "Community 97"
Cohesion: 0.24
Nodes (9): ArchyPage, contextForAnswer(), kinds, pagePrompts(), pages, cases, CaseStudy, Pair (+1 more)

### Community 98 - "Community 98"
Cohesion: 0.18
Nodes (4): CATALOG_TTL_MS, Entry, signed, SIGNED_URL_REUSE_MS

### Community 99 - "Community 99"
Cohesion: 0.27
Nodes (3): BlobStore, withContentPackage(), packaged()

### Community 100 - "Community 100"
Cohesion: 0.31
Nodes (9): addRequestReply, composeNotice(), emailSendingConfigured(), notifyCustomer(), RequestNotice, RequestRow, sender(), STATUS_TEXT (+1 more)

### Community 101 - "Community 101"
Cohesion: 0.40
Nodes (9): SupportPage(), invalid(), k(), payload(), select(), submit(), text(), tr() (+1 more)

### Community 102 - "Community 102"
Cohesion: 0.42
Nodes (7): CategoryShare, categoryShares(), donutArcs(), summarize(), WarmGlassSummary, WG_SERIES, WarmGlassStage()

### Community 103 - "Community 103"
Cohesion: 0.29
Nodes (6): ChatHistory(), when(), messageTimeKey(), OrderableMessage, orderChatMessages(), SENDER_RANK

### Community 104 - "Community 104"
Cohesion: 0.25
Nodes (7): requestSchema, SERVICE_TIMELINES, ServiceKind, hiddenTrap, Route, SERVICE_ICONS, ServiceSearch

### Community 106 - "Community 106"
Cohesion: 0.29
Nodes (7): AnyClient, AuthApiError, AuthError, createClient(), PostgrestError, registerServerFactory(), SupabaseClient

### Community 107 - "Community 107"
Cohesion: 0.52
Nodes (4): ReplyBody(), ChatMarkdown(), chatLinkTarget(), chatProductId()

### Community 108 - "Community 108"
Cohesion: 0.43
Nodes (4): readMigrationStatus(), JournalEntry, MigrationStatus, migrationStatus()

### Community 109 - "Community 109"
Cohesion: 0.33
Nodes (3): createServerClient(), exec(), role()

### Community 110 - "Community 110"
Cohesion: 0.40
Nodes (3): loadTurnstile(), TurnstileApi, TurnstileWidget()

### Community 111 - "Community 111"
Cohesion: 0.53
Nodes (5): enc, encode(), key(), signRetentionPreview(), verifyRetentionPreview()

### Community 114 - "Community 114"
Cohesion: 0.67
Nodes (3): serviceDetails(), key(), label()

## Knowledge Gaps
- **1 isolated node(s):** `RFC-3986`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 898 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useLanguage()` connect `Community 16` to `Community 1`, `Community 2`, `Community 3`, `Community 4`, `Community 8`, `Community 9`, `Community 10`, `Community 12`, `Community 13`, `Community 17`, `Community 22`, `Community 23`, `Community 24`, `Community 25`, `Community 28`, `Community 31`, `Community 34`, `Community 39`, `Community 43`, `Community 45`, `Community 48`, `Community 49`, `Community 51`, `Community 52`, `Community 53`, `Community 56`, `Community 58`, `Community 59`, `Community 62`, `Community 63`, `Community 64`, `Community 67`, `Community 73`, `Community 76`, `Community 77`, `Community 82`, `Community 85`, `Community 86`, `Community 88`, `Community 89`, `Community 91`, `Community 92`, `Community 94`, `Community 101`, `Community 102`, `Community 103`, `Community 104`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **What connects `RFC-3986` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.06980240549828179 - nodes in this community are weakly interconnected._
- **Why does `Button` connect `Community 31` to `Community 0`, `Community 1`, `Community 2`, `Community 4`, `Community 6`, `Community 8`, `Community 9`, `Community 11`, `Community 13`, `Community 16`, `Community 17`, `Community 18`, `Community 22`, `Community 26`, `Community 34`, `Community 35`, `Community 37`, `Community 39`, `Community 43`, `Community 52`, `Community 53`, `Community 57`, `Community 58`, `Community 59`, `Community 62`, `Community 63`, `Community 64`, `Community 67`, `Community 73`, `Community 85`, `Community 86`, `Community 88`, `Community 89`, `Community 91`, `Community 92`, `Community 93`, `Community 94`, `Community 101`, `Community 103`, `Community 104`?**
  _High betweenness centrality (0.078) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.051131354687040845 - nodes in this community are weakly interconnected._
- **Why does `useAdminCopy()` connect `Community 2` to `Community 0`, `Community 33`, `Community 35`, `Community 4`, `Community 6`, `Community 11`, `Community 14`, `Community 16`, `Community 18`, `Community 19`, `Community 52`, `Community 50`, `Community 57`, `Community 26`, `Community 93`, `Community 31`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.09471153846153846 - nodes in this community are weakly interconnected._