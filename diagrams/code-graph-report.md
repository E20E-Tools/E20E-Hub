# Graph Report - src  (2026-12-15)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3379 nodes · 10788 edges · 113 communities (106 shown, 7 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 109 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a8bf9ec1`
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

## God Nodes (most connected - your core abstractions)
1. `Button` - 186 edges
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
- `PrivacyPage()` --calls--> `useLanguage()`  [EXTRACTED]
  routes/privacy.tsx → lib/language.tsx
- `keyLabel()` --calls--> `folderLabel()`  [EXTRACTED]
  components/admin/settings-code-map-views.tsx → lib/code-map-graph.ts
- `next()` --calls--> `trackJourney()`  [EXTRACTED]
  routes/discover.tsx → lib/journey-client.ts
- `when()` --calls--> `formatDate()`  [EXTRACTED]
  components/chat-history.tsx → lib/format-date.ts
- `CommandShortcut()` --calls--> `cn()`  [EXTRACTED]
  components/ui/command.tsx → lib/utils.ts

## Import Cycles
- None detected.

## Communities (113 total, 7 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.04
Nodes (94): AffiliatesTab(), submit(), Draft, Preview(), slugId(), CategoriesTab(), Row, toRows() (+86 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (68): ChatProductPage(), FormTermsNote(), JourneyRating(), MetricsPreference(), FieldError(), RequestDraftControls(), RequestReview(), RequestImages() (+60 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (58): AiMessageRow, listAssistantReplies, toAssistantReplyRow(), BUDGET_ALERT_RATIO, CHAT_GLOBAL_BUCKET, CHAT_GLOBAL_DAY_LIMIT, ipEmailSubject(), RECOMMEND_GLOBAL_BUCKET (+50 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (55): CommandPalette(), introVideo(), IntroVideoButton(), IntroVideoCard(), IntroVideoDialog(), isTypingTarget(), SearchPage, SiteSearch() (+47 more)

### Community 4 - "Community 4"
Cohesion: 0.05
Nodes (44): CircuitCoreThumb(), Composition, f(), gridComposition(), khatam(), KHATAM_RATIO, P, pointedArch() (+36 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (35): DiagramDownload, DiagramViewerSource, View, AdminShell(), Go, ICONS, NavList(), DirtyContext (+27 more)

### Community 6 - "Community 6"
Cohesion: 0.05
Nodes (65): save(), remove(), change(), change(), save(), save(), save(), save() (+57 more)

### Community 7 - "Community 7"
Cohesion: 0.07
Nodes (50): AssistantChat(), ask(), expireSession(), live(), save(), startHuman(), stopHuman(), submit() (+42 more)

### Community 8 - "Community 8"
Cohesion: 0.08
Nodes (43): FeatureGate(), FeatureOnly(), Receipt, catalogQueryOptions, getCatalog, PublishableClient, manageNewsletter, newsletterPreferences (+35 more)

### Community 9 - "Community 9"
Cohesion: 0.07
Nodes (45): AREA_LABELS, AreaChips(), AreaDetail(), AreaDiagram(), size(), CardBoundary, CodeChecksCard, CodeMapOverview() (+37 more)

### Community 10 - "Community 10"
Cohesion: 0.07
Nodes (45): GuardContext, AssistantTurn, deleteFaqAnswer, rateLiveChat, RateResult, readVisitorRating, saveFaqAnswer, cleanStars() (+37 more)

### Community 11 - "Community 11"
Cohesion: 0.10
Nodes (42): FactList(), HelpLinks(), Interactive(), Island(), JourneyLayout(), Lang, LayoutProps, MissionLayout() (+34 more)

### Community 12 - "Community 12"
Cohesion: 0.12
Nodes (42): ContentSection(), CustomersSection(), AssistantTab(), Detail(), downloadCsv(), Drawer(), EnterpriseSection(), Filters() (+34 more)

### Community 13 - "Community 13"
Cohesion: 0.11
Nodes (43): areaName(), Branch(), BundleView(), cached(), clip(), ClusterView(), CodeChecksCard(), CodeMapViewsCard() (+35 more)

### Community 14 - "Community 14"
Cohesion: 0.08
Nodes (44): Db, issueTourVisitToken(), recordTourSupport(), secret(), tourVisitorIdentity(), verifyTourVisitToken(), AccessPayload, b64u() (+36 more)

### Community 15 - "Community 15"
Cohesion: 0.13
Nodes (42): AdminAttrs, adminCreateUser(), adminDeleteUser(), adminGetUserById(), adminListUsers(), adminUpdateUserById(), allowAttempt(), AuthError (+34 more)

### Community 16 - "Community 16"
Cohesion: 0.07
Nodes (31): ar, en, quarterRanges, Route, Route, Route, Route, Route (+23 more)

### Community 17 - "Community 17"
Cohesion: 0.09
Nodes (43): boxFaces(), P(), buildingFor(), BuildingKind, BuildingSpec, cityBounds(), Footprint, GPt (+35 more)

### Community 18 - "Community 18"
Cohesion: 0.08
Nodes (40): AcquisitionGuidePanel(), AcquisitionGuide, acquisitionGuide(), salesMailto(), allowed(), beneficiaryDetailsSchema, DiscoveryGoal, EMPTY_BENEFICIARY_DETAILS (+32 more)

### Community 19 - "Community 19"
Cohesion: 0.09
Nodes (33): FaqReplies(), Draft, Faq, FeedbackSection(), key, load(), Rating, Stars() (+25 more)

### Community 20 - "Community 20"
Cohesion: 0.08
Nodes (37): flapGlyph(), hasArabic(), splitFlapUnits(), branchGeometry(), buildBranch(), Dir, distanceTo(), fitLabel() (+29 more)

### Community 21 - "Community 21"
Cohesion: 0.09
Nodes (32): ArchyLibrary(), ArchyOperations(), EVENT_LABELS, JourneyOverview(), NewsletterPreview(), ProductFitFields(), bilingual(), bilingualList() (+24 more)

### Community 22 - "Community 22"
Cohesion: 0.09
Nodes (35): importModels(), save(), createSupabaseAdminClient(), createSupabaseFetch(), isNewSupabaseApiKey(), aiConfigSchema, AiSettingsView, AiSpeed (+27 more)

### Community 23 - "Community 23"
Cohesion: 0.09
Nodes (32): getJourneyOverview, recordJourneyEvent, recordJourney(), JOURNEY_EVENTS, JourneyAggregateRow, JourneyEvent, journeyEventSchema, monthlyRequestCount() (+24 more)

### Community 24 - "Community 24"
Cohesion: 0.08
Nodes (36): cleanup(), save(), show(), restore(), show(), admin(), cleanupRetention, getApplicationHealth (+28 more)

### Community 25 - "Community 25"
Cohesion: 0.11
Nodes (34): CopyDecision(), copy(), Decision, Item, SavedDecisions(), SaveDecision(), TeamTrial(), DISCOVERY_GOALS (+26 more)

### Community 26 - "Community 26"
Cohesion: 0.09
Nodes (29): ProductMotion(), Toaster(), ToasterProps, fontsHref(), getLanguageCookie, savedLanguage(), Direction, directionOf() (+21 more)

### Community 27 - "Community 27"
Cohesion: 0.09
Nodes (27): attachSupabaseAuth, BodyTooLargeError, bodyTooLargeResponse, isBodyTooLarge(), limitRequestBody(), MAX_BODY_BYTES, tooLarge(), consumeLastCapturedError() (+19 more)

### Community 28 - "Community 28"
Cohesion: 0.08
Nodes (29): Box, CHIP_CODE_MAX, CircuitLayout, circuitLayout(), desktopLayout(), hTrace(), mobileLayout(), row() (+21 more)

### Community 29 - "Community 29"
Cohesion: 0.12
Nodes (28): PlatformMark(), CompareTray(), SiteFooter(), ALL_CATEGORIES, filterCatalog(), localizedSettings(), linkedFooterParts(), buildTechnologyRoadmap() (+20 more)

### Community 30 - "Community 30"
Cohesion: 0.08
Nodes (3): clean(), QueryBuilder, rpcCall()

### Community 31 - "Community 31"
Cohesion: 0.10
Nodes (27): TestCase, Preview(), ProductScreenshotsField(), AI_PRESETS, AiDraft, AiSettings(), ArchyComparison(), compare() (+19 more)

### Community 32 - "Community 32"
Cohesion: 0.08
Nodes (28): Guarded, buildCodeMap(), CODE_EXTENSIONS, CODE_MAP_COMPONENTS, CODE_MAP_KINDS, CODE_MAP_VERSION, CodeflowEnvelope, CodeMap (+20 more)

### Community 33 - "Community 33"
Cohesion: 0.10
Nodes (31): cubicPath(), HubBox, hubU(), L2DItem, l2dLayout(), LEGACY_DESKTOP_FILES, LEGACY_FILENAMES, legacyFileName() (+23 more)

### Community 34 - "Community 34"
Cohesion: 0.10
Nodes (29): band(), depthFactor(), DESKTOP, desktopPlan(), doorSwing(), FloorPlan, generateFloorPlan(), mirror() (+21 more)

### Community 35 - "Community 35"
Cohesion: 0.12
Nodes (29): VisitTracker(), currentTourVisit(), pending, startBrowserTourVisit(), updateBrowserTourVisit(), listTourVisits, startTourVisit, updateTourVisit (+21 more)

### Community 36 - "Community 36"
Cohesion: 0.10
Nodes (20): RFC-3986, Route, postgresStore, Row, filesystemStore, s3SettingsFromEnv(), s3Store(), k() (+12 more)

### Community 37 - "Community 37"
Cohesion: 0.11
Nodes (23): applyNeonEnv(), Env, runtimeDatabaseUrl(), siteUrl(), neonFetch(), withApiSecurityHeaders(), fetch(), filePath() (+15 more)

### Community 38 - "Community 38"
Cohesion: 0.08
Nodes (25): submit(), createSupabaseFetch(), isNewSupabaseApiKey(), requireSupabaseAuth, createSupabaseClient(), createSupabaseFetch(), isNewSupabaseApiKey(), serverSupabaseUrl() (+17 more)

### Community 39 - "Community 39"
Cohesion: 0.12
Nodes (31): admin(), buildArchitectureSnapshot(), currentDeploymentId(), ensureDeploymentSnapshot(), latestArchitectureSnapshot(), Row, saveArchitectureSnapshot(), toSnapshot() (+23 more)

### Community 40 - "Community 40"
Cohesion: 0.13
Nodes (30): products, approvedAnswers(), chatInstructions(), chatSchema, ChatTurn, chatWithAssistant(), citeAnswer(), groqProvider() (+22 more)

### Community 41 - "Community 41"
Cohesion: 0.10
Nodes (24): Frame(), NotAdminScreen(), SIGN_IN_COOLDOWN_MS, SIGN_IN_MAX_FAILURES, SignInScreen(), DirtyProvider(), ADMIN_SECTIONS, AdminLocation (+16 more)

### Community 42 - "Community 42"
Cohesion: 0.24
Nodes (8): TableInfo, castType(), CompileError, Compiler, ident(), parseSelect(), Filter, QuerySpec

### Community 43 - "Community 43"
Cohesion: 0.14
Nodes (5): authErr(), BrowserAuth, call(), Channel, createBrowserClient()

### Community 44 - "Community 44"
Cohesion: 0.10
Nodes (21): appGradient(), appHue(), BOOT_STORAGE_KEY, BootStore, markBooted(), shouldBoot(), AppIcon(), E20eOsStage() (+13 more)

### Community 45 - "Community 45"
Cohesion: 0.10
Nodes (21): pageUrl(), robotsText(), SITE_ORIGIN, shareImageMeta(), Route, AffiliatesPage(), fallbackAffiliates(), Route (+13 more)

### Community 46 - "Community 46"
Cohesion: 0.09
Nodes (19): Diagram, DIAGRAMS, newTab, SERVICE_LABEL, SKILLS, SOURCE_LABEL, STATUS_KEY, useOpenDiagram() (+11 more)

### Community 47 - "Community 47"
Cohesion: 0.10
Nodes (25): choices, LanguageSwitcher(), isActivePath(), MAIN_NAV, NavItem, SEARCH_PAGES, showsIntroVideo(), SiteHeader() (+17 more)

### Community 48 - "Community 48"
Cohesion: 0.13
Nodes (20): ProductCase(), ProductExercise(), change(), save(), start(), Exercise, exerciseKey(), readExercise() (+12 more)

### Community 49 - "Community 49"
Cohesion: 0.09
Nodes (25): ASSET_BUCKET, bundledFonts, colorTokens, defaultSettings, fallbackCatalog, FilterChip, FontChoice, fontChoices (+17 more)

### Community 50 - "Community 50"
Cohesion: 0.07
Nodes (24): CodeMapKind, CheckId, CodeCheck, ColorBy, flowLayout(), FlowLink, FlowNode, FolderInfo (+16 more)

### Community 51 - "Community 51"
Cohesion: 0.14
Nodes (25): ARCHY_TOUR_HAND, ARCHY_TOUR_KEY, ARCHY_TOUR_MS, ARCHY_TOUR_PHASES, ARCHY_TOUR_SCALE, archyTour, archyTourNeedsRewind(), ArchyTourPhase (+17 more)

### Community 52 - "Community 52"
Cohesion: 0.11
Nodes (16): AuthErr, AuthEvent, ChangeHandler, exec(), send(), Session, User, Executor (+8 more)

### Community 53 - "Community 53"
Cohesion: 0.14
Nodes (23): WorkControls(), supabaseAdmin, LimitRule, Feature, features, issueCompletion, saveWorkPolicy, workCompletion (+15 more)

### Community 54 - "Community 54"
Cohesion: 0.12
Nodes (20): messageTimeKey(), OrderableMessage, orderChatMessages(), SENDER_RANK, needsVisitorReply(), clarifyRequest, getMyChatHistory, getMyJourney (+12 more)

### Community 55 - "Community 55"
Cohesion: 0.20
Nodes (27): addUpdate(), approveEditorial(), configured(), confirmation(), database(), editorialBody(), Entry, footer() (+19 more)

### Community 56 - "Community 56"
Cohesion: 0.11
Nodes (21): themedLogo(), boardCentres(), cableJoints(), TB_REST, transformPercent(), BANDS, Breakable(), easeInOut() (+13 more)

### Community 57 - "Community 57"
Cohesion: 0.15
Nodes (20): BrandLogo(), HeaderBrandLogo(), maskableNow(), behindSun(), depthIndex(), formatTDays(), formatTMinus(), idHue() (+12 more)

### Community 58 - "Community 58"
Cohesion: 0.12
Nodes (24): defaultDesignTheme, DESIGN_THEME_IDS, DesignThemeId, DesignThemeMeta, DesignThemeSetting, FONT_FAMILIES, fontsHrefFor(), isDesignThemeId() (+16 more)

### Community 59 - "Community 59"
Cohesion: 0.13
Nodes (21): listen(), textFor(), ArchyLauncher(), onToggle(), idleSequence, jokes, sessionStore(), atlasActions (+13 more)

### Community 60 - "Community 60"
Cohesion: 0.10
Nodes (22): areaGraph(), AreaLink, areaOf(), AreaSummary, buildGraph(), CodeGraph, CodeMapDiff, CodeMapSummary (+14 more)

### Community 61 - "Community 61"
Cohesion: 0.11
Nodes (23): AMOUNT_RANGES, base, CURRENCIES, FINANCIAL_KINDS, HOURS, httpsLink, OFFER_STATUSES, OFFER_TYPES (+15 more)

### Community 62 - "Community 62"
Cohesion: 0.14
Nodes (13): ArchyActions, finishArchyClip(), playArchyClip(), archyGestureClips(), Pose, poses, createArchyRig(), Finish (+5 more)

### Community 63 - "Community 63"
Cohesion: 0.12
Nodes (22): color(), onSave(), saveThemeCustomization, assetPath, cardRules(), clamp(), compactCustomization(), CUSTOM_COLOR_TOKENS (+14 more)

### Community 64 - "Community 64"
Cohesion: 0.11
Nodes (17): AffiliateRow, affiliatesQueryOptions, listAffiliates, CATALOG_TTL_MS, Entry, signed, SIGNED_URL_REUSE_MS, buildCatalog() (+9 more)

### Community 65 - "Community 65"
Cohesion: 0.18
Nodes (22): along(), AUTO_START_MS, backgroundMix(), corePoint(), elastic(), fileSlots(), FIX_TOTAL_MS, FixPhase (+14 more)

### Community 66 - "Community 66"
Cohesion: 0.22
Nodes (12): blobStore(), hmac(), asRole(), guessType(), safeObjectPath(), serveObject(), signature(), signedUrl() (+4 more)

### Community 67 - "Community 67"
Cohesion: 0.16
Nodes (15): IssueEditor(), TrialBrief(), CloudOption(), useWorkPolicy(), AskRecords(), search(), blank, Card (+7 more)

### Community 68 - "Community 68"
Cohesion: 0.16
Nodes (19): TeamTrials(), refresh(), TrialCard(), fail(), label(), remote(), save(), allTrials() (+11 more)

### Community 69 - "Community 69"
Cohesion: 0.18
Nodes (19): openAssistantWindow(), openToolRequestInChat(), explainComparison(), bestMatch(), CLEAR_MS, cycleMs(), DEFAULT_PROBLEMS, HOLD_MS (+11 more)

### Community 70 - "Community 70"
Cohesion: 0.14
Nodes (19): cleanField(), cleanString(), DraftRecord, DraftStatus, MAX, NON_SENSITIVE, parseRequestDraft(), PERSONAL (+11 more)

### Community 71 - "Community 71"
Cohesion: 0.14
Nodes (15): ArchyGuide(), ArchyOpenIntent, archyComparePrompt(), archyContext(), ARCHY_GREETING_MAX, ARCHY_GUIDE_DELAY_RANGE, ARCHY_PITCH_RANGE, ARCHY_RATE_RANGE (+7 more)

### Community 72 - "Community 72"
Cohesion: 0.17
Nodes (13): draftFrom(), Editor(), save(), emptyDraft(), Errors, lines(), ProductDraft, ProductsTab() (+5 more)

### Community 73 - "Community 73"
Cohesion: 0.17
Nodes (13): Catalog, current(), functionCandidates(), key(), load(), relationsFor(), tableInfo(), CatalogLookup (+5 more)

### Community 74 - "Community 74"
Cohesion: 0.19
Nodes (15): clusterCentres(), clusterTargets(), Formation, FORMATION_MS, formationAt(), FORMATIONS, gridTargets(), particleCount() (+7 more)

### Community 75 - "Community 75"
Cohesion: 0.18
Nodes (16): AdminResult, deleteTestimonial, listAllTestimonials, Row, saveTestimonial, testimonialsQueryOptions, Testimonial, TestimonialInput (+8 more)

### Community 76 - "Community 76"
Cohesion: 0.23
Nodes (15): fill2(), chipCode(), ChipInspectorBody(), CircuitCoreStage(), Line, useMobile(), ManuscriptBody(), ProductWindowBody() (+7 more)

### Community 77 - "Community 77"
Cohesion: 0.13
Nodes (18): FunctionInfo, Relation, ALLOWED_SCHEMAS, arrayLiteral(), Compiled, embeddedName(), encodeValue(), int() (+10 more)

### Community 78 - "Community 78"
Cohesion: 0.22
Nodes (13): dashboardQuery, DashboardSection(), Kpi(), MiniList(), Row(), CustomerFunnel(), WeeklyFunnel(), ApplicationHealth() (+5 more)

### Community 79 - "Community 79"
Cohesion: 0.14
Nodes (11): ContactInfo, contactInfoSchema, validateRestore(), DEFAULT_TERMS_AR, DEFAULT_TERMS_EN, TERMS_MAX, TermsBlock, TermsContent (+3 more)

### Community 80 - "Community 80"
Cohesion: 0.20
Nodes (15): bearer(), crossSite(), handleNeon(), health(), json(), readJson(), requestAuth(), Change (+7 more)

### Community 81 - "Community 81"
Cohesion: 0.22
Nodes (15): accentFor(), ACCENTS, deckSettledAt(), easeOut(), FAN_MS, fanPose(), FLIP_GAP_MS, FLIP_MS (+7 more)

### Community 82 - "Community 82"
Cohesion: 0.20
Nodes (10): authenticateCronRequest(), noStore, Route, runArchitectureSnapshot(), Route, runDailyCleanup(), Route, noStore (+2 more)

### Community 83 - "Community 83"
Cohesion: 0.22
Nodes (15): placedNavigation(), chooseDirection(), directionBootstrap, DirectionId, directions, read(), refresh(), subscribe() (+7 more)

### Community 84 - "Community 84"
Cohesion: 0.26
Nodes (14): EA_LAYERS, EaLayer, CATEGORY_LAYER, chipWidth(), CYCLE_MS, explodeAt(), groupByLayer(), iso() (+6 more)

### Community 85 - "Community 85"
Cohesion: 0.18
Nodes (11): clientIp(), schema, token, TrialCommand, trialFeedback, TrialReply, TrialResponse, handleFeedback() (+3 more)

### Community 86 - "Community 86"
Cohesion: 0.21
Nodes (11): defaultFrom(), installResendBridge(), bridged(), Mail, sendMail(), sendSmtp(), sendTestMail(), smtp() (+3 more)

### Community 87 - "Community 87"
Cohesion: 0.15
Nodes (11): ARCHY_GREETING_SESSION_KEY, ARCHY_GREETING_VISIBLE_MS, ARCHY_HOP_DELAY_MS, ARCHY_MODEL_WAIT_MS, ARCHY_MUTED_STORAGE_KEY, SessionReader, SessionWriter, pickArchyVoice() (+3 more)

### Community 88 - "Community 88"
Cohesion: 0.27
Nodes (11): chipSlots(), coverRadius(), easeInOut(), EXPAND_MS, IDLE_MS, LENS_RADIUS, lensRadius(), lissajous() (+3 more)

### Community 89 - "Community 89"
Cohesion: 0.37
Nodes (12): ARCHONE_ID, archoneSoonTarget(), calendarStamp(), launchDayLabel(), launchGoogleCalendarHref(), launchIcs(), launchInstantFor(), launchMonthGrid() (+4 more)

### Community 90 - "Community 90"
Cohesion: 0.31
Nodes (8): hasLaunched(), readNavigation(), hiddenMenuPaths(), SITEMAP_STATIC_PATHS, SitemapInput, sitemapPaths(), escapeXml(), Route

### Community 91 - "Community 91"
Cohesion: 0.27
Nodes (3): BlobStore, withContentPackage(), packaged()

### Community 92 - "Community 92"
Cohesion: 0.27
Nodes (9): COMMANDS, findProduct(), riyadhNow(), runCommand(), status(), TermAction, TermContext, TermProduct (+1 more)

### Community 93 - "Community 93"
Cohesion: 0.18
Nodes (3): SEEDED_SITE_LOGO, THEME_ART, ThemeArt

### Community 94 - "Community 94"
Cohesion: 0.31
Nodes (10): FocusDiagram(), column(), shown(), stroke(), FoldersCard(), linkItems(), node(), LinkList() (+2 more)

### Community 95 - "Community 95"
Cohesion: 0.31
Nodes (9): addRequestReply, composeNotice(), emailSendingConfigured(), notifyCustomer(), RequestNotice, RequestRow, sender(), STATUS_TEXT (+1 more)

### Community 96 - "Community 96"
Cohesion: 0.40
Nodes (9): SupportPage(), invalid(), k(), payload(), select(), submit(), text(), tr() (+1 more)

### Community 97 - "Community 97"
Cohesion: 0.31
Nodes (6): clamp(), DiagramViewer(), onKeyDown(), onPointerDown(), onPointerMove(), pair()

### Community 98 - "Community 98"
Cohesion: 0.22
Nodes (7): AdminActivityRow, ACTIVITY_GROUPS, ActivityGroup, AiUsageView, AssistantReplyRow, csvCell(), toCsv()

### Community 100 - "Community 100"
Cohesion: 0.29
Nodes (7): AnyClient, AuthApiError, AuthError, createClient(), PostgrestError, registerServerFactory(), SupabaseClient

### Community 101 - "Community 101"
Cohesion: 0.29
Nodes (3): ABOUT_IMAGE_URL, ABOUT_PATH_URL, ABOUT_STEPS_URL

### Community 102 - "Community 102"
Cohesion: 0.43
Nodes (4): readMigrationStatus(), JournalEntry, MigrationStatus, migrationStatus()

### Community 103 - "Community 103"
Cohesion: 0.33
Nodes (3): createServerClient(), exec(), role()

### Community 104 - "Community 104"
Cohesion: 0.53
Nodes (5): enc, encode(), key(), signRetentionPreview(), verifyRetentionPreview()

### Community 106 - "Community 106"
Cohesion: 0.67
Nodes (3): serviceDetails(), key(), label()

### Community 109 - "Community 109"
Cohesion: 0.50
Nodes (3): AnimationIntensity, INTENSITY_SCALE, readPrefs()

## Knowledge Gaps
- **1 isolated node(s):** `RFC-3986`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 895 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useLanguage()` connect `Community 1` to `Community 3`, `Community 4`, `Community 7`, `Community 8`, `Community 11`, `Community 12`, `Community 16`, `Community 17`, `Community 18`, `Community 19`, `Community 20`, `Community 25`, `Community 26`, `Community 29`, `Community 31`, `Community 33`, `Community 34`, `Community 44`, `Community 45`, `Community 47`, `Community 48`, `Community 54`, `Community 56`, `Community 57`, `Community 58`, `Community 59`, `Community 61`, `Community 65`, `Community 69`, `Community 71`, `Community 74`, `Community 75`, `Community 76`, `Community 81`, `Community 83`, `Community 84`, `Community 85`, `Community 88`, `Community 89`, `Community 96`?**
  _High betweenness centrality (0.108) - this node is a cross-community bridge._
- **What connects `RFC-3986` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.04412488919531173 - nodes in this community are weakly interconnected._
- **Why does `Button` connect `Community 31` to `Community 0`, `Community 1`, `Community 3`, `Community 5`, `Community 7`, `Community 8`, `Community 11`, `Community 12`, `Community 18`, `Community 19`, `Community 21`, `Community 25`, `Community 26`, `Community 29`, `Community 41`, `Community 45`, `Community 46`, `Community 47`, `Community 48`, `Community 53`, `Community 54`, `Community 59`, `Community 61`, `Community 67`, `Community 68`, `Community 71`, `Community 72`, `Community 75`, `Community 78`, `Community 85`, `Community 89`, `Community 96`, `Community 97`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.06894664842681258 - nodes in this community are weakly interconnected._
- **Why does `useAdminCopy()` connect `Community 12` to `Community 0`, `Community 97`, `Community 1`, `Community 3`, `Community 5`, `Community 72`, `Community 9`, `Community 41`, `Community 13`, `Community 78`, `Community 46`, `Community 19`, `Community 21`, `Community 94`, `Community 31`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.0456140350877193 - nodes in this community are weakly interconnected._