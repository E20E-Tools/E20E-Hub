# Graph Report - src  (2026-12-18)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3718 nodes · 11745 edges · 119 communities (113 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 113 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `42119f45`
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

## God Nodes (most connected - your core abstractions)
1. `useLanguage()` - 188 edges
2. `Button` - 186 edges
3. `useAdminCopy()` - 147 edges
4. `cn()` - 71 edges
5. `Input` - 58 edges
6. `fill()` - 56 edges
7. `StudyLab()` - 48 edges
8. `Card()` - 47 edges
9. `AssistantChat()` - 42 edges
10. `QueryBuilder` - 41 edges

## Surprising Connections (you probably didn't know these)
- `keyLabel()` --calls--> `folderLabel()`  [EXTRACTED]
  components/admin/settings-code-map-views.tsx → lib/code-map-graph.ts
- `CommandShortcut()` --calls--> `cn()`  [EXTRACTED]
  components/ui/command.tsx → lib/utils.ts
- `PrivacyPage()` --calls--> `useLanguage()`  [EXTRACTED]
  routes/privacy.tsx → lib/language.tsx
- `CommandSeparator` --calls--> `cn()`  [EXTRACTED]
  components/ui/command.tsx → lib/utils.ts
- `read()` --indirect_call--> `secret()`  [INFERRED]
  studio/study.tsx → lib/archy-tour-visits.server.ts

## Import Cycles
- None detected.

## Communities (119 total, 6 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (77): ArchyOperations(), AffiliatesTab(), submit(), Draft, Preview(), slugId(), CategoriesTab(), Row (+69 more)

### Community 1 - "Community 1"
Cohesion: 0.04
Nodes (85): Companion(), Props, Box, CHIP_CODE_MAX, chipCode(), CircuitLayout, circuitLayout(), desktopLayout() (+77 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (44): CircuitCoreThumb(), Composition, f(), gridComposition(), khatam(), KHATAM_RATIO, P, pointedArch() (+36 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (52): HeaderBrandLogo(), FeatureGate(), WatchFilm(), WatchProps, LanguageSwitcher(), isActivePath(), MAIN_NAV, NavItem (+44 more)

### Community 4 - "Community 4"
Cohesion: 0.05
Nodes (63): save(), save(), lines(), remove(), validate(), submit(), save(), save() (+55 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (49): AssistantChat(), ask(), expireSession(), live(), save(), startHuman(), stopHuman(), submit() (+41 more)

### Community 6 - "Community 6"
Cohesion: 0.08
Nodes (53): CopyDecision(), copy(), Decision, Item, SavedDecisions(), SaveDecision(), TeamTrial(), FeatureOnly() (+45 more)

### Community 7 - "Community 7"
Cohesion: 0.08
Nodes (48): ContentSection(), CustomersSection(), AssistantTab(), Detail(), downloadCsv(), Drawer(), EnterpriseSection(), Filters() (+40 more)

### Community 8 - "Community 8"
Cohesion: 0.06
Nodes (50): Chat, ChatHistory(), when(), Msg, RateChat(), ipEmailSubject(), AssistantTurn, deleteFaqAnswer (+42 more)

### Community 9 - "Community 9"
Cohesion: 0.05
Nodes (41): dashboardQuery, AdminShell(), Go, ICONS, NavList(), Frame(), NotAdminScreen(), SignInScreen() (+33 more)

### Community 10 - "Community 10"
Cohesion: 0.07
Nodes (41): newStudy(), finance(), labour(), products, project(), readProject(), reverse(), department (+33 more)

### Community 11 - "Community 11"
Cohesion: 0.07
Nodes (47): AcquisitionGuidePanel(), AcquisitionGuide, acquisitionGuide(), salesMailto(), allowed(), beneficiaryDetailsSchema, DISCOVERY_GOALS, DiscoveryGoal (+39 more)

### Community 12 - "Community 12"
Cohesion: 0.07
Nodes (45): AREA_LABELS, AreaChips(), AreaDetail(), AreaDiagram(), size(), CardBoundary, CodeChecksCard, CodeMapOverview() (+37 more)

### Community 13 - "Community 13"
Cohesion: 0.07
Nodes (34): AdminResult, AffiliateRow, affiliatesQueryOptions, listAffiliates, CATALOG_TTL_MS, Entry, signed, SIGNED_URL_REUSE_MS (+26 more)

### Community 14 - "Community 14"
Cohesion: 0.08
Nodes (35): choices, ProductMotion(), FooterContent(), SiteFooter(), Toaster(), ToasterProps, linkedFooterParts(), getLanguageCookie (+27 more)

### Community 15 - "Community 15"
Cohesion: 0.08
Nodes (39): IssueEditor(), CloudOption(), useWorkPolicy(), WorkControls(), AskRecords(), search(), blank, Card (+31 more)

### Community 16 - "Community 16"
Cohesion: 0.08
Nodes (36): CustomizeSettings(), color(), onSave(), Drafts, formatSize(), fromCatalog(), readDesignColors(), SIZE_DEFAULT (+28 more)

### Community 17 - "Community 17"
Cohesion: 0.10
Nodes (31): CommandPalette(), folderKey(), ImagePicker(), imagesQueryKey, MediaLibrary(), useAdminImages(), introVideo(), IntroVideoButton() (+23 more)

### Community 18 - "Community 18"
Cohesion: 0.11
Nodes (43): areaName(), Branch(), BundleView(), cached(), clip(), ClusterView(), CodeChecksCard(), CodeMapViewsCard() (+35 more)

### Community 19 - "Community 19"
Cohesion: 0.09
Nodes (34): VisitTracker(), createSupabaseFetch(), isNewSupabaseApiKey(), requireSupabaseAuth, pending, updateBrowserTourVisit(), startTourVisit, updateTourVisit (+26 more)

### Community 20 - "Community 20"
Cohesion: 0.09
Nodes (43): boxFaces(), P(), buildingFor(), BuildingKind, BuildingSpec, cityBounds(), Footprint, GPt (+35 more)

### Community 21 - "Community 21"
Cohesion: 0.06
Nodes (32): featureFlagsSchema, ASSET_BUCKET, englishFooter(), FilterChip, FontChoice, fontChoices, buildCatalog(), optimizedImage() (+24 more)

### Community 22 - "Community 22"
Cohesion: 0.07
Nodes (41): cleanup(), save(), show(), restore(), show(), admin(), cleanupRetention, getApplicationHealth (+33 more)

### Community 23 - "Community 23"
Cohesion: 0.13
Nodes (40): AdminAttrs, adminCreateUser(), adminDeleteUser(), adminGetUserById(), adminListUsers(), adminUpdateUserById(), allowAttempt(), AuthError (+32 more)

### Community 24 - "Community 24"
Cohesion: 0.13
Nodes (35): readiness(), advise(), examples, features(), intent(), training, excel(), analysis() (+27 more)

### Community 25 - "Community 25"
Cohesion: 0.08
Nodes (30): appGradient(), appHue(), BOOT_STORAGE_KEY, BootStore, markBooted(), shouldBoot(), AppIcon(), E20eOsStage() (+22 more)

### Community 26 - "Community 26"
Cohesion: 0.09
Nodes (36): flapGlyph(), hasArabic(), splitFlapUnits(), branchGeometry(), buildBranch(), Dir, distanceTo(), fitLabel() (+28 more)

### Community 27 - "Community 27"
Cohesion: 0.08
Nodes (34): SEARCH_GLOBAL_BUCKET, SEARCH_GLOBAL_DAY_LIMIT, SEARCH_IP_DAY_LIMIT, SemanticSearchResult, embeddingModel(), indexedDocs(), queryCache, queryVector() (+26 more)

### Community 28 - "Community 28"
Cohesion: 0.11
Nodes (32): DashboardSection(), Kpi(), MiniList(), Row(), FaqReplies(), CustomerFunnel(), WeeklyFunnel(), beep() (+24 more)

### Community 29 - "Community 29"
Cohesion: 0.14
Nodes (32): fill(), useLanguage(), ChipInspectorBody(), CircuitCoreStage(), Line, useMobile(), ManuscriptBody(), ProductWindowBody() (+24 more)

### Community 30 - "Community 30"
Cohesion: 0.12
Nodes (34): fill2(), chipSlots(), coverRadius(), easeInOut(), EXPAND_MS, IDLE_MS, LENS_RADIUS, lensRadius() (+26 more)

### Community 31 - "Community 31"
Cohesion: 0.10
Nodes (27): ProductCase(), ProductExercise(), change(), save(), start(), Exercise, exerciseKey(), readExercise() (+19 more)

### Community 32 - "Community 32"
Cohesion: 0.09
Nodes (27): attachSupabaseAuth, BodyTooLargeError, bodyTooLargeResponse, isBodyTooLarge(), limitRequestBody(), MAX_BODY_BYTES, tooLarge(), consumeLastCapturedError() (+19 more)

### Community 33 - "Community 33"
Cohesion: 0.08
Nodes (3): clean(), QueryBuilder, rpcCall()

### Community 34 - "Community 34"
Cohesion: 0.08
Nodes (28): Guarded, buildCodeMap(), CODE_EXTENSIONS, CODE_MAP_COMPONENTS, CODE_MAP_KINDS, CODE_MAP_VERSION, CodeflowEnvelope, CodeMap (+20 more)

### Community 35 - "Community 35"
Cohesion: 0.12
Nodes (22): input(), Request, useConfirm(), AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter() (+14 more)

### Community 36 - "Community 36"
Cohesion: 0.10
Nodes (33): Db, issueTourVisitToken(), recordTourSupport(), secret(), tourVisitorIdentity(), verifyTourVisitToken(), AccessPayload, b64u() (+25 more)

### Community 37 - "Community 37"
Cohesion: 0.15
Nodes (26): FactList(), HelpLinks(), Interactive(), Island(), JourneyLayout(), Lang, LayoutProps, MissionLayout() (+18 more)

### Community 38 - "Community 38"
Cohesion: 0.11
Nodes (20): RFC-3986, Route, postgresStore, Row, filesystemStore, s3SettingsFromEnv(), s3Store(), k() (+12 more)

### Community 39 - "Community 39"
Cohesion: 0.10
Nodes (23): createSupabaseAdminClient(), createSupabaseFetch(), isNewSupabaseApiKey(), supabaseAdmin, contactSettingsSchema, ContactSettingsView, getContactSettings, saveContactSettings (+15 more)

### Community 40 - "Community 40"
Cohesion: 0.12
Nodes (30): openToolRequestInChat(), EA_LAYERS, EaLayer, Product, CATEGORY_LAYER, chipWidth(), CYCLE_MS, explodeAt() (+22 more)

### Community 41 - "Community 41"
Cohesion: 0.11
Nodes (26): FormTermsNote(), Receipt, RequestReceipt(), Textarea, SERVICE_KINDS, SERVICE_TIMELINES, ServiceKind, TEAM_SIZES (+18 more)

### Community 42 - "Community 42"
Cohesion: 0.09
Nodes (26): archyPage(), contextForAnswer(), isChatGreeting(), isSiteQuestion(), normalize(), scopeReply(), AssistantChallenge, AssistantRegistration (+18 more)

### Community 43 - "Community 43"
Cohesion: 0.12
Nodes (24): legacyFileName(), openFrom(), OrbitalPortalStage(), orbitSpot(), StageProps, THEME_STAGES, MIGRATION_STAGES, TerminalMigrationStage() (+16 more)

### Community 44 - "Community 44"
Cohesion: 0.10
Nodes (22): book(), download(), inventory(), keys, readSheet(), sampleRows, Sheet, convert() (+14 more)

### Community 45 - "Community 45"
Cohesion: 0.10
Nodes (27): ToolRequestDialog, FieldError(), RequestDraftControls(), RequestReview(), Frame(), FrameDescription(), FrameFooter(), FrameHeader() (+19 more)

### Community 46 - "Community 46"
Cohesion: 0.14
Nodes (26): ProductWaitlist(), waitlistCountText(), ARCHONE_ID, archoneLaunchLabel(), archoneSoonTarget(), calendarStamp(), hasLaunched(), launchDayLabel() (+18 more)

### Community 47 - "Community 47"
Cohesion: 0.12
Nodes (21): draftFrom(), Editor(), emptyDraft(), Errors, ProductDraft, ProductsTab(), useImageUpload(), ProductFitFields() (+13 more)

### Community 48 - "Community 48"
Cohesion: 0.12
Nodes (25): TeamTrials(), refresh(), TrialCard(), fail(), label(), remote(), save(), TrialBrief() (+17 more)

### Community 49 - "Community 49"
Cohesion: 0.13
Nodes (27): ARCHY_TOUR_HAND, ARCHY_TOUR_KEY, ARCHY_TOUR_MS, ARCHY_TOUR_PHASES, ARCHY_TOUR_SCALE, ARCHY_TOUR_SPEECH_CAP_MS, archyTour, archyTourNeedsRewind() (+19 more)

### Community 50 - "Community 50"
Cohesion: 0.07
Nodes (24): CodeMapKind, CheckId, CodeCheck, ColorBy, flowLayout(), FlowLink, FlowNode, FolderInfo (+16 more)

### Community 51 - "Community 51"
Cohesion: 0.14
Nodes (29): products, approvedAnswers(), chatInstructions(), chatSchema, ChatTurn, chatWithAssistant(), citeAnswer(), groqProvider() (+21 more)

### Community 52 - "Community 52"
Cohesion: 0.10
Nodes (23): pageUrl(), robotsText(), SITE_ORIGIN, shareImageMeta(), parseTerms(), termsText(), Route, Route (+15 more)

### Community 53 - "Community 53"
Cohesion: 0.24
Nodes (9): Relation, TableInfo, castType(), CompileError, Compiler, ident(), parseSelect(), Filter (+1 more)

### Community 54 - "Community 54"
Cohesion: 0.14
Nodes (19): ArchyLibrary(), TestCase, NewsletterPreview(), ProductQuality(), QualityField, ButtonProps, actionLabel(), adminDictionaries (+11 more)

### Community 55 - "Community 55"
Cohesion: 0.12
Nodes (25): Appearance, AppearanceSettings(), save(), applyTheme(), fromSettings(), LEVELS, Percent(), SPEEDS (+17 more)

### Community 56 - "Community 56"
Cohesion: 0.12
Nodes (24): ChatProductPage(), PlatformMark(), ALL_CATEGORIES, filterCatalog(), localizedProduct(), localizedSettings(), quarterRanges, buildTechnologyRoadmap() (+16 more)

### Community 57 - "Community 57"
Cohesion: 0.11
Nodes (27): defaultDesignTheme, DESIGN_THEME_IDS, DESIGN_THEMES, DesignThemeId, DesignThemeMeta, DesignThemeSetting, FONT_FAMILIES, fontsHrefFor() (+19 more)

### Community 58 - "Community 58"
Cohesion: 0.10
Nodes (17): outlook(), readAmount(), scenarios, currencies, level, money, Plan, review() (+9 more)

### Community 59 - "Community 59"
Cohesion: 0.10
Nodes (26): AMOUNT_RANGES, base, csvCell(), CURRENCIES, FINANCIAL_KINDS, HOURS, httpsLink, OFFER_STATUSES (+18 more)

### Community 60 - "Community 60"
Cohesion: 0.12
Nodes (21): applyNeonEnv(), Env, runtimeDatabaseUrl(), siteUrl(), neonFetch(), withApiSecurityHeaders(), fetch(), filePath() (+13 more)

### Community 61 - "Community 61"
Cohesion: 0.13
Nodes (23): importModels(), save(), aiConfigSchema, AiSettingsView, AiSpeed, applyChatEngine, getAiSettings, listOpenAiModels (+15 more)

### Community 62 - "Community 62"
Cohesion: 0.11
Nodes (16): AuthErr, AuthEvent, ChangeHandler, exec(), send(), Session, User, Executor (+8 more)

### Community 63 - "Community 63"
Cohesion: 0.10
Nodes (19): Draft, Faq, FeedbackSection(), key, load(), Rating, Stars(), IMAGE_TYPES (+11 more)

### Community 64 - "Community 64"
Cohesion: 0.10
Nodes (17): slides(), redact(), maskStudio(), Lab(), Route, StudyLab(), advisor(), ask() (+9 more)

### Community 65 - "Community 65"
Cohesion: 0.20
Nodes (27): addUpdate(), approveEditorial(), configured(), confirmation(), database(), editorialBody(), Entry, footer() (+19 more)

### Community 66 - "Community 66"
Cohesion: 0.09
Nodes (20): RequestIdentity, resolveRequestIdentity(), verifiedRequestAccount(), needsVisitorReply(), REQUEST_STATUSES, clarifyRequest, getMyChatHistory, getMyJourney (+12 more)

### Community 67 - "Community 67"
Cohesion: 0.15
Nodes (20): BrandLogo(), maskableNow(), behindSun(), depthIndex(), formatTDays(), formatTMinus(), idHue(), Orbit (+12 more)

### Community 68 - "Community 68"
Cohesion: 0.10
Nodes (22): areaGraph(), AreaLink, areaOf(), AreaSummary, buildGraph(), CodeGraph, CodeMapDiff, CodeMapSummary (+14 more)

### Community 69 - "Community 69"
Cohesion: 0.14
Nodes (21): bearer(), crossSite(), handleNeon(), health(), json(), readJson(), requestAuth(), Change (+13 more)

### Community 70 - "Community 70"
Cohesion: 0.14
Nodes (13): ArchyActions, finishArchyClip(), playArchyClip(), archyGestureClips(), Pose, poses, createArchyRig(), Finish (+5 more)

### Community 71 - "Community 71"
Cohesion: 0.15
Nodes (22): addRequestReply, Channel, mailConfigured(), Message, resendConfigured(), resendFrom(), savedSmtp(), sendApplicationMail() (+14 more)

### Community 72 - "Community 72"
Cohesion: 0.11
Nodes (19): AiMessageRow, listAssistantReplies, toAssistantReplyRow(), BUDGET_ALERT_RATIO, CHAT_GLOBAL_BUCKET, CHAT_GLOBAL_DAY_LIMIT, RECOMMEND_GLOBAL_BUCKET, RECOMMEND_GLOBAL_DAY_LIMIT (+11 more)

### Community 73 - "Community 73"
Cohesion: 0.11
Nodes (14): Route, Route, Route, Route, Route, Route, Route, Route (+6 more)

### Community 74 - "Community 74"
Cohesion: 0.15
Nodes (19): ArchyLauncher(), onToggle(), idleSequence, jokes, sessionStore(), atlasActions, AtlasPuppet(), objects (+11 more)

### Community 75 - "Community 75"
Cohesion: 0.22
Nodes (12): blobStore(), hmac(), asRole(), guessType(), safeObjectPath(), serveObject(), signature(), signedUrl() (+4 more)

### Community 76 - "Community 76"
Cohesion: 0.16
Nodes (16): RequestImages(), ownedReplay(), RequestResult, submitRequest, normaliseRequest(), IMAGE_TYPES, imageDimensions(), matchesImageSignature() (+8 more)

### Community 77 - "Community 77"
Cohesion: 0.14
Nodes (16): GuardContext, listTourVisits, emailNewsletterPreview, getNewsletterPreview, joinNewsletter, manageNewsletter, monthSchema, newsletterAdmin (+8 more)

### Community 78 - "Community 78"
Cohesion: 0.18
Nodes (16): affected(), dependencies(), portfolioSchema, crisis(), sum(), trust(), unit(), Designer() (+8 more)

### Community 79 - "Community 79"
Cohesion: 0.15
Nodes (14): allocation(), bots, debt(), forecast(), frameworks, insights(), mean(), cash (+6 more)

### Community 80 - "Community 80"
Cohesion: 0.24
Nodes (3): authErr(), BrowserAuth, call()

### Community 81 - "Community 81"
Cohesion: 0.14
Nodes (17): band(), depthFactor(), DESKTOP, desktopPlan(), FloorPlan, mirror(), mx(), rect() (+9 more)

### Community 82 - "Community 82"
Cohesion: 0.14
Nodes (15): ArchyGuide(), ArchyOpenIntent, archyComparePrompt(), archyContext(), ARCHY_GREETING_MAX, ARCHY_GUIDE_DELAY_RANGE, ARCHY_PITCH_RANGE, ARCHY_RATE_RANGE (+7 more)

### Community 83 - "Community 83"
Cohesion: 0.10
Nodes (9): Diagram, DIAGRAMS, newTab, SERVICE_LABEL, SKILLS, SOURCE_LABEL, STATUS_KEY, useOpenDiagram() (+1 more)

### Community 84 - "Community 84"
Cohesion: 0.16
Nodes (18): ArchitectureCatalog, ArchitectureSnapshotData, backendOf(), buildSnapshotData(), CatalogForeignKey, CatalogTable, commitSha(), configuredServices() (+10 more)

### Community 85 - "Community 85"
Cohesion: 0.17
Nodes (14): checkLimits(), clientIp(), consumeLimits(), hashSubject(), LimitOutcome, noteBudgetUsage(), rateLimitSubjectKey(), SYSTEM_ACTOR_ID (+6 more)

### Community 86 - "Community 86"
Cohesion: 0.15
Nodes (16): ALLOWED_SCHEMAS, arrayLiteral(), Compiled, embeddedName(), encodeValue(), int(), isFilterOp(), OPS (+8 more)

### Community 87 - "Community 87"
Cohesion: 0.13
Nodes (9): Channel, createBrowserClient(), AnyClient, AuthApiError, AuthError, createClient(), PostgrestError, registerServerFactory() (+1 more)

### Community 88 - "Community 88"
Cohesion: 0.22
Nodes (15): accentFor(), ACCENTS, deckSettledAt(), easeOut(), FAN_MS, fanPose(), FLIP_GAP_MS, FLIP_MS (+7 more)

### Community 89 - "Community 89"
Cohesion: 0.27
Nodes (12): JourneyRating(), MetricsPreference(), eventStorageKey(), pending, PublicJourneyEvent, browserPrivacySignal(), METRICS_OPT_OUT_KEY, METRICS_PREFERENCE_EVENT (+4 more)

### Community 90 - "Community 90"
Cohesion: 0.24
Nodes (14): clusterCentres(), clusterTargets(), Formation, FORMATION_MS, formationAt(), FORMATIONS, gridTargets(), particleCount() (+6 more)

### Community 91 - "Community 91"
Cohesion: 0.13
Nodes (12): listen(), textFor(), ARCHY_GREETING_SESSION_KEY, ARCHY_GREETING_VISIBLE_MS, ARCHY_HOP_DELAY_MS, ARCHY_MODEL_WAIT_MS, ARCHY_MUTED_STORAGE_KEY, SessionReader (+4 more)

### Community 92 - "Community 92"
Cohesion: 0.24
Nodes (13): getJourneyOverview, recordJourneyEvent, recordJourney(), JOURNEY_EVENTS, JourneyAggregateRow, JourneyEvent, journeyEventSchema, monthlyRequestCount() (+5 more)

### Community 93 - "Community 93"
Cohesion: 0.22
Nodes (14): studySchema, decode(), derive(), encode(), Revision, revisions(), saveLocal(), seal() (+6 more)

### Community 94 - "Community 94"
Cohesion: 0.20
Nodes (14): cleanField(), cleanString(), DraftRecord, DraftStatus, MAX, NON_SENSITIVE, parseRequestDraft(), PERSONAL (+6 more)

### Community 95 - "Community 95"
Cohesion: 0.21
Nodes (11): defaultFrom(), installResendBridge(), bridged(), Mail, sendMail(), sendSmtp(), sendTestMail(), smtp() (+3 more)

### Community 96 - "Community 96"
Cohesion: 0.19
Nodes (9): clamp(), DiagramDownload, DiagramViewer(), onKeyDown(), onPointerDown(), onPointerMove(), pair(), DiagramViewerSource (+1 more)

### Community 97 - "Community 97"
Cohesion: 0.26
Nodes (7): authenticateCronRequest(), noStore, Route, runArchitectureSnapshot(), Route, runDailyCleanup(), Route

### Community 98 - "Community 98"
Cohesion: 0.28
Nodes (12): admin(), buildArchitectureSnapshot(), currentDeploymentId(), ensureDeploymentSnapshot(), latestArchitectureSnapshot(), Row, saveArchitectureSnapshot(), toSnapshot() (+4 more)

### Community 99 - "Community 99"
Cohesion: 0.31
Nodes (13): currentTourVisit(), currentVisitorAccess(), metricsAllowed(), trackProductEvent(), isPublicRequestType(), onSubmit(), submit(), RequestPage() (+5 more)

### Community 100 - "Community 100"
Cohesion: 0.28
Nodes (12): aesKey(), decryptSecret(), decryptWith(), deriveSubkey(), encoder, encryptSecret(), fromB64(), isEncrypted() (+4 more)

### Community 101 - "Community 101"
Cohesion: 0.27
Nodes (10): Catalog, current(), functionCandidates(), FunctionInfo, key(), load(), relationsFor(), tableInfo() (+2 more)

### Community 102 - "Community 102"
Cohesion: 0.26
Nodes (11): ArchitectureActionResult, ArchitectureStatus, getArchitectureStatus, Guarded, rebuildCodeDiagrams, refreshArchitectureSnapshot, requireAdmin(), withinLimit() (+3 more)

### Community 103 - "Community 103"
Cohesion: 0.24
Nodes (8): Command(), calc(), field(), fields(), modify(), replace(), update(), Grid()

### Community 104 - "Community 104"
Cohesion: 0.18
Nodes (10): CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables (+2 more)

### Community 105 - "Community 105"
Cohesion: 0.27
Nodes (3): BlobStore, withContentPackage(), packaged()

### Community 106 - "Community 106"
Cohesion: 0.18
Nodes (3): THEME_ART, ThemeArt, themedImage()

### Community 107 - "Community 107"
Cohesion: 0.31
Nodes (10): FocusDiagram(), column(), shown(), stroke(), FoldersCard(), linkItems(), node(), LinkList() (+2 more)

### Community 108 - "Community 108"
Cohesion: 0.40
Nodes (9): SupportPage(), invalid(), k(), payload(), select(), submit(), text(), tr() (+1 more)

### Community 109 - "Community 109"
Cohesion: 0.29
Nodes (6): CommonQuestion, commonQuestions(), FAQ_PROMPT_LIMIT, MAX_STARS, MIN_STARS, normalizeQuestion()

### Community 110 - "Community 110"
Cohesion: 0.29
Nodes (4): bearerOf(), createServerClient(), exec(), role()

### Community 111 - "Community 111"
Cohesion: 0.43
Nodes (4): readMigrationStatus(), JournalEntry, MigrationStatus, migrationStatus()

### Community 113 - "Community 113"
Cohesion: 0.67
Nodes (4): ArchyComparison(), compare(), evaluate(), ExpectationResult()

## Knowledge Gaps
- **1 isolated node(s):** `RFC-3986`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 996 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useLanguage()` connect `Community 29` to `Community 0`, `Community 1`, `Community 2`, `Community 3`, `Community 5`, `Community 6`, `Community 8`, `Community 11`, `Community 13`, `Community 14`, `Community 17`, `Community 20`, `Community 25`, `Community 26`, `Community 30`, `Community 31`, `Community 37`, `Community 40`, `Community 41`, `Community 43`, `Community 45`, `Community 46`, `Community 48`, `Community 52`, `Community 56`, `Community 57`, `Community 58`, `Community 59`, `Community 63`, `Community 64`, `Community 66`, `Community 67`, `Community 73`, `Community 74`, `Community 76`, `Community 77`, `Community 82`, `Community 88`, `Community 89`, `Community 90`, `Community 99`, `Community 108`?**
  _High betweenness centrality (0.081) - this node is a cross-community bridge._
- **What connects `RFC-3986` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05815873015873016 - nodes in this community are weakly interconnected._
- **Why does `useAdminCopy()` connect `Community 0` to `Community 96`, `Community 7`, `Community 9`, `Community 107`, `Community 12`, `Community 47`, `Community 16`, `Community 17`, `Community 113`, `Community 83`, `Community 18`, `Community 54`, `Community 55`, `Community 28`, `Community 29`, `Community 63`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.036036036036036036 - nodes in this community are weakly interconnected._
- **Why does `QuerySpec` connect `Community 53` to `Community 33`, `Community 101`, `Community 69`, `Community 86`, `Community 60`, `Community 62`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.053830227743271224 - nodes in this community are weakly interconnected._