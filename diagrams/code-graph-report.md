# Graph Report - src  (2026-12-15)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3407 nodes · 10861 edges · 115 communities (109 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 109 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `48702973`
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
- `PrivacyPage()` --calls--> `useLanguage()`  [EXTRACTED]
  routes/privacy.tsx → lib/language.tsx
- `ask()` --calls--> `openAssistantWindow()`  [EXTRACTED]
  themes/legacy-to-digital/mimari-scene.tsx → lib/assistant-events.ts
- `keyLabel()` --calls--> `folderLabel()`  [EXTRACTED]
  components/admin/settings-code-map-views.tsx → lib/code-map-graph.ts
- `next()` --calls--> `trackJourney()`  [EXTRACTED]
  routes/discover.tsx → lib/journey-client.ts

## Import Cycles
- None detected.

## Communities (115 total, 6 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (67): AffiliatesTab(), submit(), Draft, Preview(), slugId(), CategoriesTab(), Row, toRows() (+59 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (71): save(), remove(), change(), change(), submit(), save(), save(), save() (+63 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (50): Box, CHIP_CODE_MAX, CircuitLayout, circuitLayout(), desktopLayout(), hTrace(), mobileLayout(), row() (+42 more)

### Community 3 - "Community 3"
Cohesion: 0.08
Nodes (36): CommandPalette(), AdminShell(), Go, ICONS, NavList(), introVideo(), IntroVideoButton(), IntroVideoCard() (+28 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (46): ProductMotion(), Toaster(), ToasterProps, ALL_CATEGORIES, fontsHref(), isKnownFont(), siteFontStack(), SiteSettings (+38 more)

### Community 5 - "Community 5"
Cohesion: 0.11
Nodes (46): ContentSection(), CustomersSection(), AssistantTab(), Detail(), downloadCsv(), Drawer(), EnterpriseSection(), Filters() (+38 more)

### Community 6 - "Community 6"
Cohesion: 0.07
Nodes (45): AREA_LABELS, AreaChips(), AreaDetail(), AreaDiagram(), size(), CardBoundary, CodeChecksCard, CodeMapOverview() (+37 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (46): EA_LAYERS, EaLayer, CATEGORY_LAYER, chipWidth(), CYCLE_MS, explodeAt(), groupByLayer(), iso() (+38 more)

### Community 8 - "Community 8"
Cohesion: 0.07
Nodes (31): Draft, Faq, FeedbackSection(), key, load(), Rating, Stars(), DirtyContext (+23 more)

### Community 9 - "Community 9"
Cohesion: 0.06
Nodes (36): FooterContent(), SiteFooter(), ARCHY_GREETING_MAX, ARCHY_GUIDE_DELAY_RANGE, ARCHY_PITCH_RANGE, ARCHY_RATE_RANGE, archyGreetingSchema, ArchyGreetingSettings (+28 more)

### Community 10 - "Community 10"
Cohesion: 0.07
Nodes (44): AcquisitionGuidePanel(), AcquisitionGuide, acquisitionGuide(), salesMailto(), archoneLaunchLabel(), allowed(), beneficiaryDetailsSchema, DISCOVERY_GOALS (+36 more)

### Community 11 - "Community 11"
Cohesion: 0.11
Nodes (39): ChatProductPage(), RequestImages(), ar, en, fill(), useLanguage(), Product, LayoutPreviewBar() (+31 more)

### Community 12 - "Community 12"
Cohesion: 0.10
Nodes (38): FeatureGate(), FormTermsNote(), FieldError(), RequestDraftControls(), RequestReview(), Receipt, RequestReceipt(), Textarea (+30 more)

### Community 13 - "Community 13"
Cohesion: 0.08
Nodes (39): Companion(), Props, DependencyMap(), Desk(), ProductScene(), ask(), Props, cubicPath() (+31 more)

### Community 14 - "Community 14"
Cohesion: 0.11
Nodes (43): areaName(), Branch(), BundleView(), cached(), clip(), ClusterView(), CodeChecksCard(), CodeMapViewsCard() (+35 more)

### Community 15 - "Community 15"
Cohesion: 0.07
Nodes (37): dashboardQuery, beep(), useLiveChatAlerts(), Frame(), NotAdminScreen(), SIGN_IN_COOLDOWN_MS, SIGN_IN_MAX_FAILURES, SignInScreen() (+29 more)

### Community 16 - "Community 16"
Cohesion: 0.09
Nodes (43): boxFaces(), P(), buildingFor(), BuildingKind, BuildingSpec, cityBounds(), Footprint, GPt (+35 more)

### Community 17 - "Community 17"
Cohesion: 0.13
Nodes (41): AdminAttrs, adminCreateUser(), adminDeleteUser(), adminGetUserById(), adminListUsers(), adminUpdateUserById(), allowAttempt(), AuthError (+33 more)

### Community 18 - "Community 18"
Cohesion: 0.08
Nodes (33): draftFrom(), Editor(), save(), emptyDraft(), Errors, lines(), ProductDraft, ProductsTab() (+25 more)

### Community 19 - "Community 19"
Cohesion: 0.09
Nodes (42): ArchitectureActionResult, ArchitectureStatus, getArchitectureStatus, Guarded, rebuildCodeDiagrams, refreshArchitectureSnapshot, requireAdmin(), withinLimit() (+34 more)

### Community 20 - "Community 20"
Cohesion: 0.08
Nodes (36): SEARCH_GLOBAL_BUCKET, SEARCH_GLOBAL_DAY_LIMIT, SEARCH_IP_DAY_LIMIT, searchByMeaning, SemanticSearchResult, embeddingModel(), indexedDocs(), queryCache (+28 more)

### Community 21 - "Community 21"
Cohesion: 0.08
Nodes (34): choices, LanguageSwitcher(), isActivePath(), MAIN_NAV, NavItem, SEARCH_PAGES, showsIntroVideo(), SiteHeader() (+26 more)

### Community 22 - "Community 22"
Cohesion: 0.08
Nodes (30): appGradient(), appHue(), BOOT_STORAGE_KEY, BootStore, markBooted(), shouldBoot(), AppIcon(), E20eOsStage() (+22 more)

### Community 23 - "Community 23"
Cohesion: 0.09
Nodes (36): flapGlyph(), hasArabic(), splitFlapUnits(), branchGeometry(), buildBranch(), Dir, distanceTo(), fitLabel() (+28 more)

### Community 24 - "Community 24"
Cohesion: 0.07
Nodes (20): CircuitCoreThumb(), GalaxyThumb(), E20eOsThumb(), EaLayersThumb(), MetropolisThumb(), FlipDeckThumb(), LegacyDigitalThumb(), BlueprintThumb() (+12 more)

### Community 25 - "Community 25"
Cohesion: 0.07
Nodes (23): AffiliateRow, AffiliatesPage(), fallbackAffiliates(), Route, Route, Route, Route, Route (+15 more)

### Community 26 - "Community 26"
Cohesion: 0.10
Nodes (30): ArchyLibrary(), TestCase, ArchyOperations(), ProductQuality(), AI_PRESETS, AiDraft, ArchyComparison(), compare() (+22 more)

### Community 27 - "Community 27"
Cohesion: 0.08
Nodes (36): cleanup(), save(), show(), show(), admin(), cleanupRetention, getApplicationHealth, getRetentionPolicies (+28 more)

### Community 28 - "Community 28"
Cohesion: 0.12
Nodes (34): CopyDecision(), copy(), Decision, Item, SavedDecisions(), SaveDecision(), TeamTrial(), CompareTray() (+26 more)

### Community 29 - "Community 29"
Cohesion: 0.11
Nodes (30): PlatformMark(), filterCatalog(), localizedProduct(), localizedSettings(), quarterRanges, buildTechnologyRoadmap(), proposedPhase(), ROADMAP_PHASES (+22 more)

### Community 30 - "Community 30"
Cohesion: 0.12
Nodes (33): fill2(), chipSlots(), coverRadius(), easeInOut(), EXPAND_MS, IDLE_MS, LENS_RADIUS, lensRadius() (+25 more)

### Community 31 - "Community 31"
Cohesion: 0.13
Nodes (29): DashboardSection(), Kpi(), MiniList(), Row(), FaqReplies(), CustomerFunnel(), WeeklyFunnel(), Chat (+21 more)

### Community 32 - "Community 32"
Cohesion: 0.09
Nodes (27): attachSupabaseAuth, BodyTooLargeError, bodyTooLargeResponse, isBodyTooLarge(), limitRequestBody(), MAX_BODY_BYTES, tooLarge(), consumeLastCapturedError() (+19 more)

### Community 33 - "Community 33"
Cohesion: 0.08
Nodes (3): clean(), QueryBuilder, rpcCall()

### Community 34 - "Community 34"
Cohesion: 0.13
Nodes (30): JourneyRating(), MetricsPreference(), currentTourVisit(), DEFAULT_CONTACT_EMAIL, getPublicContactEmail, pending, browserPrivacySignal(), METRICS_OPT_OUT_KEY (+22 more)

### Community 35 - "Community 35"
Cohesion: 0.08
Nodes (28): Guarded, buildCodeMap(), CODE_EXTENSIONS, CODE_MAP_COMPONENTS, CODE_MAP_KINDS, CODE_MAP_VERSION, CodeflowEnvelope, CodeMap (+20 more)

### Community 36 - "Community 36"
Cohesion: 0.10
Nodes (27): RequestIdentity, resolveRequestIdentity(), verifiedRequestAccount(), ownedReplay(), RequestResult, submitRequest, normaliseRequest(), REQUEST_STATUSES (+19 more)

### Community 37 - "Community 37"
Cohesion: 0.15
Nodes (26): FactList(), HelpLinks(), Interactive(), Island(), JourneyLayout(), Lang, LayoutProps, MissionLayout() (+18 more)

### Community 38 - "Community 38"
Cohesion: 0.08
Nodes (27): ipEmailSubject(), archyPage(), ArchyPage, contextForAnswer(), kinds, pagePrompts(), pages, AssistantChallenge (+19 more)

### Community 39 - "Community 39"
Cohesion: 0.07
Nodes (19): clamp(), DiagramDownload, DiagramViewer(), onKeyDown(), onPointerDown(), onPointerMove(), pair(), DiagramViewerSource (+11 more)

### Community 40 - "Community 40"
Cohesion: 0.13
Nodes (27): VisitTracker(), pending, startBrowserTourVisit(), listTourVisits, startTourVisit, updateTourVisit, TOUR_VISIT_SESSION, TourVisit (+19 more)

### Community 41 - "Community 41"
Cohesion: 0.12
Nodes (27): AdminResult, affiliatesQueryOptions, listAffiliates, buildCatalog(), getProductScreenshots, optimizedImage(), productScreenshotsQuery(), publishableClient() (+19 more)

### Community 42 - "Community 42"
Cohesion: 0.10
Nodes (30): Db, issueTourVisitToken(), recordTourSupport(), secret(), tourVisitorIdentity(), verifyTourVisitToken(), AccessPayload, b64u() (+22 more)

### Community 43 - "Community 43"
Cohesion: 0.24
Nodes (8): TableInfo, castType(), CompileError, Compiler, ident(), parseSelect(), Filter, QuerySpec

### Community 44 - "Community 44"
Cohesion: 0.14
Nodes (5): authErr(), BrowserAuth, call(), Channel, createBrowserClient()

### Community 45 - "Community 45"
Cohesion: 0.13
Nodes (27): ARCHY_TOUR_HAND, ARCHY_TOUR_KEY, ARCHY_TOUR_MS, ARCHY_TOUR_PHASES, ARCHY_TOUR_SCALE, ARCHY_TOUR_SPEECH_CAP_MS, archyTour, archyTourNeedsRewind() (+19 more)

### Community 46 - "Community 46"
Cohesion: 0.07
Nodes (24): CodeMapKind, CheckId, CodeCheck, ColorBy, flowLayout(), FlowLink, FlowNode, FolderInfo (+16 more)

### Community 47 - "Community 47"
Cohesion: 0.09
Nodes (21): ContactInfo, contactInfoSchema, EMAIL_SENDING_ACTIVE, notifyContactSubmission(), contactSettingsSchema, ContactSettingsView, getContactSettings, saveContactSettings (+13 more)

### Community 48 - "Community 48"
Cohesion: 0.09
Nodes (22): AdminActivityRow, AiMessageRow, listAssistantReplies, toAssistantReplyRow(), ACTIVITY_GROUPS, ActivityGroup, AiUsageView, AssistantReplyRow (+14 more)

### Community 49 - "Community 49"
Cohesion: 0.12
Nodes (17): applyNeonEnv(), Env, runtimeDatabaseUrl(), siteUrl(), postgresStore, Row, neonFetch(), withApiSecurityHeaders() (+9 more)

### Community 50 - "Community 50"
Cohesion: 0.14
Nodes (20): FeatureOnly(), StageProps, THEME_STAGES, MIGRATION_STAGES, TerminalMigrationStage(), clamp(), crossAt(), SLOTS (+12 more)

### Community 51 - "Community 51"
Cohesion: 0.13
Nodes (21): ProductCase(), ProductExercise(), change(), save(), start(), Exercise, exerciseKey(), readExercise() (+13 more)

### Community 52 - "Community 52"
Cohesion: 0.11
Nodes (16): AuthErr, AuthEvent, ChangeHandler, exec(), send(), Session, User, Executor (+8 more)

### Community 53 - "Community 53"
Cohesion: 0.17
Nodes (24): Composition, f(), gridComposition(), khatam(), KHATAM_RATIO, P, pointedArch(), polygon() (+16 more)

### Community 54 - "Community 54"
Cohesion: 0.13
Nodes (20): NewsletterPreview(), IssueEditor(), GuardContext, approveIssue, emailNewsletterPreview, getNewsletterPreview, joinNewsletter, manageNewsletter (+12 more)

### Community 55 - "Community 55"
Cohesion: 0.13
Nodes (22): supabaseAdmin, LimitRule, authoritativeFeatureState(), serverFeatureEnabled(), Feature, features, workCompletion, workPolicy (+14 more)

### Community 56 - "Community 56"
Cohesion: 0.20
Nodes (27): addUpdate(), approveEditorial(), configured(), confirmation(), database(), editorialBody(), Entry, footer() (+19 more)

### Community 57 - "Community 57"
Cohesion: 0.15
Nodes (20): BrandLogo(), maskableNow(), behindSun(), depthIndex(), formatTDays(), formatTMinus(), idHue(), Orbit (+12 more)

### Community 58 - "Community 58"
Cohesion: 0.16
Nodes (25): approvedAnswers(), chatInstructions(), chatSchema, ChatTurn, chatWithAssistant(), citeAnswer(), groqProvider(), instructions() (+17 more)

### Community 59 - "Community 59"
Cohesion: 0.11
Nodes (24): AMOUNT_RANGES, base, csvCell(), CURRENCIES, FINANCIAL_KINDS, HOURS, httpsLink, OFFER_STATUSES (+16 more)

### Community 60 - "Community 60"
Cohesion: 0.10
Nodes (22): areaGraph(), AreaLink, areaOf(), AreaSummary, buildGraph(), CodeGraph, CodeMapDiff, CodeMapSummary (+14 more)

### Community 61 - "Community 61"
Cohesion: 0.18
Nodes (13): blobStore(), s3SettingsFromEnv(), hmac(), asRole(), guessType(), safeObjectPath(), serveObject(), signature() (+5 more)

### Community 62 - "Community 62"
Cohesion: 0.14
Nodes (13): ArchyActions, finishArchyClip(), playArchyClip(), archyGestureClips(), Pose, poses, createArchyRig(), Finish (+5 more)

### Community 63 - "Community 63"
Cohesion: 0.15
Nodes (22): importModels(), save(), aiConfigSchema, AiSettingsView, AiSpeed, applyChatEngine, getAiSettings, listOpenAiModels (+14 more)

### Community 64 - "Community 64"
Cohesion: 0.11
Nodes (16): readMigrationStatus(), JournalEntry, MigrationStatus, migrationStatus(), bearerOf(), createServerClient(), exec(), role() (+8 more)

### Community 65 - "Community 65"
Cohesion: 0.14
Nodes (17): authenticateCronRequest(), checkLimits(), consumeLimits(), hashSubject(), LimitOutcome, noteBudgetUsage(), rateLimitSubjectKey(), SYSTEM_ACTOR_ID (+9 more)

### Community 66 - "Community 66"
Cohesion: 0.15
Nodes (19): ArchyLauncher(), onToggle(), idleSequence, jokes, sessionStore(), atlasActions, AtlasPuppet(), objects (+11 more)

### Community 67 - "Community 67"
Cohesion: 0.15
Nodes (19): HeaderBrandLogo(), WatchFilm(), WatchProps, WelcomeScene(), placedNavigation(), chooseDirection(), directionBootstrap, DirectionId (+11 more)

### Community 68 - "Community 68"
Cohesion: 0.11
Nodes (18): createSupabaseFetch(), isNewSupabaseApiKey(), requireSupabaseAuth, CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema (+10 more)

### Community 69 - "Community 69"
Cohesion: 0.15
Nodes (18): toHex(), CustomizeSettings(), color(), onSave(), Drafts, formatSize(), fromCatalog(), readDesignColors() (+10 more)

### Community 70 - "Community 70"
Cohesion: 0.21
Nodes (19): ProductWaitlist(), waitlistCountText(), productSchema, ARCHONE_ID, archoneSoonTarget(), calendarStamp(), hasLaunched(), launchDayLabel() (+11 more)

### Community 71 - "Community 71"
Cohesion: 0.15
Nodes (19): ASSISTANT_SESSION_EVENT, ChatToolRequest, OPEN_ASSISTANT_EVENT, OpenAssistantDetail, openAssistantWindow(), openToolRequestInChat(), explainComparison(), bestMatch() (+11 more)

### Community 72 - "Community 72"
Cohesion: 0.16
Nodes (20): TeamTrials(), refresh(), TrialCard(), fail(), label(), remote(), save(), allTrials() (+12 more)

### Community 73 - "Community 73"
Cohesion: 0.13
Nodes (16): TrialBrief(), CloudOption(), useWorkPolicy(), AskRecords(), search(), blank, Card, cardSchema (+8 more)

### Community 74 - "Community 74"
Cohesion: 0.13
Nodes (20): adminCloseLiveChat, adminInput(), adminSendLiveMessage, endVisitorLiveChat, LiveResult, readVisitorChats, requestHumanChat, sameOrigin() (+12 more)

### Community 75 - "Community 75"
Cohesion: 0.17
Nodes (20): gateSecret(), enc, encode(), key(), signRetentionPreview(), verifyRetentionPreview(), aesKey(), decryptSecret() (+12 more)

### Community 76 - "Community 76"
Cohesion: 0.11
Nodes (18): pageUrl(), parseTerms(), termsText(), Route, Route, Route, Route, Route (+10 more)

### Community 77 - "Community 77"
Cohesion: 0.14
Nodes (19): Frame(), FrameDescription(), FrameFooter(), FrameHeader(), FrameTitle(), hiddenTrap, InlineContext, ToolRequestDialog() (+11 more)

### Community 78 - "Community 78"
Cohesion: 0.15
Nodes (14): Copy, currentAuthUser(), currentOwner(), currentViewer(), tokenFor(), needsVisitorReply(), clarifyRequest, getMyChatHistory (+6 more)

### Community 79 - "Community 79"
Cohesion: 0.14
Nodes (17): band(), depthFactor(), DESKTOP, desktopPlan(), FloorPlan, mirror(), mx(), rect() (+9 more)

### Community 80 - "Community 80"
Cohesion: 0.22
Nodes (15): RFC-3986, s3Store(), k(), call(), encodeSegment(), fail(), hmacRaw(), objectUrl() (+7 more)

### Community 81 - "Community 81"
Cohesion: 0.18
Nodes (16): bearer(), crossSite(), handleNeon(), health(), json(), readJson(), requestAuth(), Change (+8 more)

### Community 82 - "Community 82"
Cohesion: 0.17
Nodes (13): Catalog, current(), functionCandidates(), key(), load(), relationsFor(), tableInfo(), CatalogLookup (+5 more)

### Community 83 - "Community 83"
Cohesion: 0.18
Nodes (17): Challenge, ChatMessage, GateSession, LiveMsg, clearLegacy(), GUEST_CHAT_OWNER, historyKey(), KeyStore (+9 more)

### Community 84 - "Community 84"
Cohesion: 0.16
Nodes (15): RateChat(), deleteFaqAnswer, rateLiveChat, RateResult, readVisitorRating, saveFaqAnswer, cleanStars(), cleanText() (+7 more)

### Community 85 - "Community 85"
Cohesion: 0.16
Nodes (17): cleanField(), cleanString(), DraftRecord, DraftStatus, MAX, NON_SENSITIVE, parseRequestDraft(), PERSONAL (+9 more)

### Community 86 - "Community 86"
Cohesion: 0.13
Nodes (18): FunctionInfo, Relation, ALLOWED_SCHEMAS, arrayLiteral(), Compiled, embeddedName(), encodeValue(), int() (+10 more)

### Community 87 - "Community 87"
Cohesion: 0.13
Nodes (12): listen(), textFor(), ARCHY_GREETING_SESSION_KEY, ARCHY_GREETING_VISIBLE_MS, ARCHY_HOP_DELAY_MS, ARCHY_MODEL_WAIT_MS, ARCHY_MUTED_STORAGE_KEY, SessionReader (+4 more)

### Community 88 - "Community 88"
Cohesion: 0.17
Nodes (14): saveThemeCustomization, assetPath, cardRules(), clamp(), compactCustomization(), CUSTOM_COLOR_TOKENS, CustomColorToken, isEmptyCustomization() (+6 more)

### Community 89 - "Community 89"
Cohesion: 0.21
Nodes (14): DesignThemeId, fontsHrefFor(), themeFontsHref(), themeMeta(), PREVIEW_PARAM, PREVIEW_STORAGE_KEY, previewUrl(), resolvePreviewTheme() (+6 more)

### Community 90 - "Community 90"
Cohesion: 0.22
Nodes (14): getJourneyOverview, recordJourneyEvent, recordJourney(), JOURNEY_EVENTS, JourneyAggregateRow, JourneyEvent, journeyEventSchema, monthlyRequestCount() (+6 more)

### Community 91 - "Community 91"
Cohesion: 0.17
Nodes (13): messageTimeKey(), OrderableMessage, orderChatMessages(), SENDER_RANK, Admin, adminClient(), appendMessages(), ASSISTANT_CONTEXT_LIMIT (+5 more)

### Community 92 - "Community 92"
Cohesion: 0.14
Nodes (15): AnimationIntensity, defaultDesignTheme, DESIGN_THEME_IDS, DESIGN_THEMES, DesignThemeMeta, DesignThemeSetting, FONT_FAMILIES, INTENSITY_SCALE (+7 more)

### Community 93 - "Community 93"
Cohesion: 0.18
Nodes (11): clientIp(), schema, token, TrialCommand, trialFeedback, TrialReply, TrialResponse, handleFeedback() (+3 more)

### Community 94 - "Community 94"
Cohesion: 0.21
Nodes (11): defaultFrom(), installResendBridge(), bridged(), Mail, sendMail(), sendSmtp(), sendTestMail(), smtp() (+3 more)

### Community 95 - "Community 95"
Cohesion: 0.30
Nodes (12): AssistantChat(), ask(), expireSession(), live(), save(), startHuman(), stopHuman(), submit() (+4 more)

### Community 96 - "Community 96"
Cohesion: 0.15
Nodes (6): restore(), CATALOG_TTL_MS, Entry, signed, SIGNED_URL_REUSE_MS, restoreSettingsVersion

### Community 97 - "Community 97"
Cohesion: 0.27
Nodes (3): BlobStore, withContentPackage(), packaged()

### Community 98 - "Community 98"
Cohesion: 0.18
Nodes (3): THEME_ART, ThemeArt, themedImage()

### Community 99 - "Community 99"
Cohesion: 0.31
Nodes (10): FocusDiagram(), column(), shown(), stroke(), FoldersCard(), linkItems(), node(), LinkList() (+2 more)

### Community 100 - "Community 100"
Cohesion: 0.31
Nodes (6): ReplyBody(), ChatHistory(), when(), ChatMarkdown(), chatLinkTarget(), chatProductId()

### Community 101 - "Community 101"
Cohesion: 0.40
Nodes (9): SupportPage(), invalid(), k(), payload(), select(), submit(), text(), tr() (+1 more)

### Community 102 - "Community 102"
Cohesion: 0.36
Nodes (8): composeNotice(), emailSendingConfigured(), notifyCustomer(), RequestNotice, RequestRow, sender(), STATUS_TEXT, statusNeedsNotice()

### Community 103 - "Community 103"
Cohesion: 0.43
Nodes (5): ArchyGuide(), ArchyOpenIntent, archyComparePrompt(), archyContext(), suggestArchyRoute()

### Community 104 - "Community 104"
Cohesion: 0.29
Nodes (7): AnyClient, AuthApiError, AuthError, createClient(), PostgrestError, registerServerFactory(), SupabaseClient

### Community 105 - "Community 105"
Cohesion: 0.29
Nodes (3): ABOUT_IMAGE_URL, ABOUT_PATH_URL, ABOUT_STEPS_URL

### Community 106 - "Community 106"
Cohesion: 0.40
Nodes (3): loadTurnstile(), TurnstileApi, TurnstileWidget()

### Community 108 - "Community 108"
Cohesion: 0.67
Nodes (3): serviceDetails(), key(), label()

### Community 111 - "Community 111"
Cohesion: 0.83
Nodes (3): ReplyRating(), rate(), rateArchyReply

## Knowledge Gaps
- **1 isolated node(s):** `RFC-3986`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 904 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useLanguage()` connect `Community 11` to `Community 2`, `Community 3`, `Community 4`, `Community 5`, `Community 7`, `Community 8`, `Community 9`, `Community 10`, `Community 12`, `Community 13`, `Community 16`, `Community 21`, `Community 22`, `Community 23`, `Community 25`, `Community 28`, `Community 29`, `Community 30`, `Community 34`, `Community 37`, `Community 41`, `Community 50`, `Community 51`, `Community 53`, `Community 54`, `Community 57`, `Community 59`, `Community 66`, `Community 67`, `Community 70`, `Community 71`, `Community 76`, `Community 77`, `Community 78`, `Community 83`, `Community 84`, `Community 89`, `Community 93`, `Community 95`, `Community 100`, `Community 101`, `Community 103`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **What connects `RFC-3986` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05978705978705979 - nodes in this community are weakly interconnected._
- **Why does `useAdminCopy()` connect `Community 5` to `Community 0`, `Community 3`, `Community 99`, `Community 69`, `Community 6`, `Community 39`, `Community 8`, `Community 11`, `Community 14`, `Community 15`, `Community 18`, `Community 26`, `Community 31`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05117117117117117 - nodes in this community are weakly interconnected._
- **Why does `Button` connect `Community 31` to `Community 0`, `Community 3`, `Community 4`, `Community 5`, `Community 8`, `Community 10`, `Community 11`, `Community 12`, `Community 15`, `Community 18`, `Community 21`, `Community 25`, `Community 26`, `Community 28`, `Community 29`, `Community 34`, `Community 37`, `Community 39`, `Community 41`, `Community 51`, `Community 54`, `Community 55`, `Community 59`, `Community 66`, `Community 69`, `Community 70`, `Community 71`, `Community 72`, `Community 73`, `Community 77`, `Community 78`, `Community 83`, `Community 84`, `Community 93`, `Community 95`, `Community 100`, `Community 101`, `Community 103`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.051560379918588875 - nodes in this community are weakly interconnected._