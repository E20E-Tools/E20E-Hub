# Graph Report - src  (2026-12-15)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3382 nodes · 10798 edges · 108 communities (101 shown, 7 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 109 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1c6a009e`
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
- `CommandSeparator` --calls--> `cn()`  [EXTRACTED]
  components/ui/command.tsx → lib/utils.ts
- `CommandShortcut()` --calls--> `cn()`  [EXTRACTED]
  components/ui/command.tsx → lib/utils.ts
- `when()` --calls--> `formatDate()`  [EXTRACTED]
  components/chat-history.tsx → lib/format-date.ts
- `keyLabel()` --calls--> `folderLabel()`  [EXTRACTED]
  components/admin/settings-code-map-views.tsx → lib/code-map-graph.ts
- `PrivacyPage()` --calls--> `useLanguage()`  [EXTRACTED]
  routes/privacy.tsx → lib/language.tsx

## Import Cycles
- None detected.

## Communities (108 total, 7 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (57): AffiliatesTab(), submit(), Draft, Preview(), slugId(), CategoriesTab(), Row, toRows() (+49 more)

### Community 1 - "Community 1"
Cohesion: 0.04
Nodes (71): Companion(), Props, cubicPath(), HubBox, hubLink(), hubU(), L2DItem, l2dLayout() (+63 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (67): FormTermsNote(), IntroVideoButton(), choices, LanguageSwitcher(), PlatformMark(), CompareTray(), SiteFooter(), isActivePath() (+59 more)

### Community 3 - "Community 3"
Cohesion: 0.04
Nodes (83): save(), save(), lines(), remove(), validate(), change(), change(), submit() (+75 more)

### Community 4 - "Community 4"
Cohesion: 0.05
Nodes (44): CircuitCoreThumb(), Composition, f(), gridComposition(), khatam(), KHATAM_RATIO, P, pointedArch() (+36 more)

### Community 5 - "Community 5"
Cohesion: 0.05
Nodes (55): cleanup(), save(), show(), restore(), show(), ContactInfo, contactInfoSchema, EMAIL_SENDING_ACTIVE (+47 more)

### Community 6 - "Community 6"
Cohesion: 0.06
Nodes (46): FeatureGate(), ProductCase(), ProductExercise(), change(), save(), start(), Receipt, RequestReceipt() (+38 more)

### Community 7 - "Community 7"
Cohesion: 0.06
Nodes (52): authenticateCronRequest(), ArchitectureActionResult, ArchitectureStatus, getArchitectureStatus, Guarded, rebuildCodeDiagrams, refreshArchitectureSnapshot, requireAdmin() (+44 more)

### Community 8 - "Community 8"
Cohesion: 0.09
Nodes (49): EaLayer, CATEGORY_LAYER, chipWidth(), CYCLE_MS, explodeAt(), groupByLayer(), iso(), layerFor() (+41 more)

### Community 9 - "Community 9"
Cohesion: 0.07
Nodes (47): AcquisitionGuidePanel(), toggle(), AcquisitionGuide, acquisitionGuide(), salesMailto(), archoneLaunchLabel(), allowed(), BeneficiaryDetails (+39 more)

### Community 10 - "Community 10"
Cohesion: 0.08
Nodes (30): AdminShell(), Go, ICONS, NavList(), Request, useConfirm(), AlertDialogAction, AlertDialogCancel (+22 more)

### Community 11 - "Community 11"
Cohesion: 0.10
Nodes (43): ContentSection(), CustomersSection(), AssistantTab(), Detail(), downloadCsv(), Drawer(), EnterpriseSection(), Filters() (+35 more)

### Community 12 - "Community 12"
Cohesion: 0.08
Nodes (38): CopyDecision(), copy(), Decision, Item, SavedDecisions(), SaveDecision(), TeamTrial(), AskRecords() (+30 more)

### Community 13 - "Community 13"
Cohesion: 0.06
Nodes (37): dashboardQuery, Draft, Faq, FeedbackSection(), key, load(), Rating, Stars() (+29 more)

### Community 14 - "Community 14"
Cohesion: 0.11
Nodes (39): DashboardSection(), Kpi(), MiniList(), Row(), FaqReplies(), CustomerFunnel(), WeeklyFunnel(), beep() (+31 more)

### Community 15 - "Community 15"
Cohesion: 0.08
Nodes (44): AREA_LABELS, AreaChips(), AreaDetail(), AreaDiagram(), size(), CardBoundary, CodeChecksCard, CodeMapView() (+36 more)

### Community 16 - "Community 16"
Cohesion: 0.07
Nodes (34): fill2(), Product, appGradient(), appHue(), BOOT_STORAGE_KEY, BootStore, markBooted(), shouldBoot() (+26 more)

### Community 17 - "Community 17"
Cohesion: 0.07
Nodes (35): EVENT_LABELS, JourneyOverview(), NewsletterPreview(), RetentionManagement(), SettingsHistory(), ArchitectureOverview, CodeMapOverview, DESCRIPTIONS (+27 more)

### Community 18 - "Community 18"
Cohesion: 0.11
Nodes (41): areaName(), Branch(), BundleView(), cached(), clip(), ClusterView(), CodeChecksCard(), COLOURED (+33 more)

### Community 19 - "Community 19"
Cohesion: 0.07
Nodes (37): featureFlagsSchema, ASSET_BUCKET, bundledFonts, colorTokens, defaultSettings, fallbackCatalog, FilterChip, FontChoice (+29 more)

### Community 20 - "Community 20"
Cohesion: 0.09
Nodes (43): boxFaces(), P(), buildingFor(), BuildingKind, BuildingSpec, cityBounds(), Footprint, GPt (+35 more)

### Community 21 - "Community 21"
Cohesion: 0.13
Nodes (41): AdminAttrs, adminCreateUser(), adminDeleteUser(), adminGetUserById(), adminListUsers(), adminUpdateUserById(), allowAttempt(), AuthError (+33 more)

### Community 22 - "Community 22"
Cohesion: 0.09
Nodes (36): toHex(), CustomizeSettings(), color(), onSave(), Drafts, formatSize(), fromCatalog(), readDesignColors() (+28 more)

### Community 23 - "Community 23"
Cohesion: 0.09
Nodes (30): AdminResult, CATALOG_TTL_MS, Entry, signed, SIGNED_URL_REUSE_MS, buildCatalog(), getProductScreenshots, optimizedImage() (+22 more)

### Community 24 - "Community 24"
Cohesion: 0.09
Nodes (36): flapGlyph(), hasArabic(), splitFlapUnits(), branchGeometry(), buildBranch(), Dir, distanceTo(), fitLabel() (+28 more)

### Community 25 - "Community 25"
Cohesion: 0.08
Nodes (34): SEARCH_GLOBAL_BUCKET, SEARCH_GLOBAL_DAY_LIMIT, SEARCH_IP_DAY_LIMIT, SemanticSearchResult, embeddingModel(), indexedDocs(), queryCache, queryVector() (+26 more)

### Community 26 - "Community 26"
Cohesion: 0.12
Nodes (32): ChatProductPage(), RequestImages(), fill(), useLanguage(), chipCode(), ChipInspectorBody(), CircuitCoreStage(), Line (+24 more)

### Community 27 - "Community 27"
Cohesion: 0.07
Nodes (31): getCodeMap, Guarded, buildCodeMap(), CODE_EXTENSIONS, CODE_MAP_COMPONENTS, CODE_MAP_KINDS, CODE_MAP_VERSION, CodeflowEnvelope (+23 more)

### Community 28 - "Community 28"
Cohesion: 0.12
Nodes (37): joinNewsletter, manageNewsletter, monthSchema, newsletterPreferences, prefsSchema, productIdSchema, waitlistInputSchema, addUpdate() (+29 more)

### Community 29 - "Community 29"
Cohesion: 0.11
Nodes (35): FieldError(), RequestDraftControls(), RequestReview(), currentTourVisit(), DEFAULT_CONTACT_EMAIL, getPublicContactEmail, currentVisitorAccess(), metricsAllowed() (+27 more)

### Community 30 - "Community 30"
Cohesion: 0.12
Nodes (28): VisitTracker(), GuardContext, pending, startBrowserTourVisit(), listTourVisits, startTourVisit, updateTourVisit, TOUR_VISIT_SESSION (+20 more)

### Community 31 - "Community 31"
Cohesion: 0.09
Nodes (27): attachSupabaseAuth, BodyTooLargeError, bodyTooLargeResponse, isBodyTooLarge(), limitRequestBody(), MAX_BODY_BYTES, tooLarge(), consumeLastCapturedError() (+19 more)

### Community 32 - "Community 32"
Cohesion: 0.08
Nodes (30): Hotspots(), areaGraph(), byWeight(), AreaLink, areaOf(), AreaSummary, buildGraph(), CodeGraph (+22 more)

### Community 33 - "Community 33"
Cohesion: 0.11
Nodes (33): RECOMMEND_GLOBAL_BUCKET, RECOMMEND_GLOBAL_DAY_LIMIT, RecommendResult, recommendTools, TEXT, guardRecommendation, RECOMMEND_LIMIT_MESSAGE, approvedAnswers() (+25 more)

### Community 34 - "Community 34"
Cohesion: 0.09
Nodes (33): adminChatVisitorSupport, adminCloseLiveChat, adminInput(), adminSendLiveMessage, adminTakeOverChat, endVisitorLiveChat, LiveResult, readVisitorChats (+25 more)

### Community 35 - "Community 35"
Cohesion: 0.08
Nodes (3): clean(), QueryBuilder, rpcCall()

### Community 36 - "Community 36"
Cohesion: 0.13
Nodes (22): CommandPalette(), introVideo(), IntroVideoCard(), IntroVideoDialog(), Shot, isTypingTarget(), SearchPage, SiteSearch() (+14 more)

### Community 37 - "Community 37"
Cohesion: 0.11
Nodes (23): draftFrom(), Editor(), emptyDraft(), Errors, ProductDraft, ProductsTab(), folderKey(), ImagePicker() (+15 more)

### Community 38 - "Community 38"
Cohesion: 0.16
Nodes (28): FactList(), HelpLinks(), Interactive(), Island(), JourneyLayout(), Lang, LayoutProps, MissionLayout() (+20 more)

### Community 39 - "Community 39"
Cohesion: 0.10
Nodes (27): isProductLayout(), architecture, Practice, productPractice, pageUrl(), robotsText(), SITE_ORIGIN, SITE_ORIGIN_META (+19 more)

### Community 40 - "Community 40"
Cohesion: 0.13
Nodes (23): FeatureOnly(), ar, en, OrbitalPortalStage(), orbitSpot(), StageProps, MIGRATION_STAGES, TerminalMigrationStage() (+15 more)

### Community 41 - "Community 41"
Cohesion: 0.12
Nodes (24): ArchyLibrary(), TestCase, ArchyOperations(), ProductQuality(), QualityField, AI_PRESETS, AiDraft, ArchyComparison() (+16 more)

### Community 42 - "Community 42"
Cohesion: 0.07
Nodes (17): clamp(), DiagramDownload, DiagramViewer(), onKeyDown(), onPointerDown(), onPointerMove(), pair(), DiagramViewerSource (+9 more)

### Community 43 - "Community 43"
Cohesion: 0.09
Nodes (28): Copy, AMOUNT_RANGES, base, csvCell(), CURRENCIES, FINANCIAL_KINDS, HOURS, httpsLink (+20 more)

### Community 44 - "Community 44"
Cohesion: 0.24
Nodes (8): TableInfo, castType(), CompileError, Compiler, ident(), parseSelect(), Filter, QuerySpec

### Community 45 - "Community 45"
Cohesion: 0.14
Nodes (5): authErr(), BrowserAuth, call(), Channel, createBrowserClient()

### Community 46 - "Community 46"
Cohesion: 0.13
Nodes (27): ARCHY_TOUR_HAND, ARCHY_TOUR_KEY, ARCHY_TOUR_MS, ARCHY_TOUR_PHASES, ARCHY_TOUR_SCALE, ARCHY_TOUR_SPEECH_CAP_MS, archyTour, archyTourNeedsRewind() (+19 more)

### Community 47 - "Community 47"
Cohesion: 0.09
Nodes (22): ipEmailSubject(), archyPage(), AssistantChallenge, AssistantRegistration, AssistantResult, CHALLENGE_IP_HOURLY_LIMIT, CHALLENGE_REUSE_WINDOW_SECONDS, CHAT_LIMIT_MESSAGE (+14 more)

### Community 48 - "Community 48"
Cohesion: 0.12
Nodes (17): applyNeonEnv(), Env, runtimeDatabaseUrl(), siteUrl(), postgresStore, Row, neonFetch(), withApiSecurityHeaders() (+9 more)

### Community 49 - "Community 49"
Cohesion: 0.11
Nodes (16): AuthErr, AuthEvent, ChangeHandler, exec(), send(), Session, User, Executor (+8 more)

### Community 50 - "Community 50"
Cohesion: 0.11
Nodes (19): applyTheme(), ProductMotion(), Toaster(), ToasterProps, fontsHref(), isKnownFont(), siteFontStack(), themeCss() (+11 more)

### Community 51 - "Community 51"
Cohesion: 0.08
Nodes (26): CodeMapViewsCard(), keyLabel(), CodeMapKind, CheckId, CodeCheck, ColorBy, colorScale(), FlowLink (+18 more)

### Community 52 - "Community 52"
Cohesion: 0.15
Nodes (22): WorkControls(), supabaseAdmin, Feature, features, issueCompletion, saveWorkPolicy, workCompletion, workPolicy (+14 more)

### Community 53 - "Community 53"
Cohesion: 0.11
Nodes (20): currentAuthUser(), currentOwner(), currentViewer(), tokenFor(), needsVisitorReply(), clarifyRequest, getMyChatHistory, getMyJourney (+12 more)

### Community 54 - "Community 54"
Cohesion: 0.12
Nodes (24): AnimationIntensity, DESIGN_THEMES, DesignThemeId, DesignThemeMeta, DesignThemeSetting, FONT_FAMILIES, fontsHrefFor(), INTENSITY_SCALE (+16 more)

### Community 55 - "Community 55"
Cohesion: 0.13
Nodes (23): TeamTrials(), refresh(), TrialCard(), fail(), label(), remote(), save(), allTrials() (+15 more)

### Community 56 - "Community 56"
Cohesion: 0.15
Nodes (19): getLanguageCookie, savedLanguage(), Direction, directionOf(), effectiveLanguage(), Language, LANGUAGE_COOKIE, LANGUAGE_STORAGE_KEY (+11 more)

### Community 57 - "Community 57"
Cohesion: 0.15
Nodes (19): BrandLogo(), HeaderBrandLogo(), maskableNow(), behindSun(), depthIndex(), formatTDays(), formatTMinus(), idHue() (+11 more)

### Community 58 - "Community 58"
Cohesion: 0.12
Nodes (23): Challenge, ChatMessage, GateSession, limitedDraft(), LiveMsg, ToolRequestDialog, AssistantTurn, ASSISTANT_SESSION_EVENT (+15 more)

### Community 59 - "Community 59"
Cohesion: 0.18
Nodes (13): blobStore(), s3SettingsFromEnv(), hmac(), asRole(), guessType(), safeObjectPath(), serveObject(), signature() (+5 more)

### Community 60 - "Community 60"
Cohesion: 0.14
Nodes (13): ArchyActions, finishArchyClip(), playArchyClip(), archyGestureClips(), Pose, poses, createArchyRig(), Finish (+5 more)

### Community 61 - "Community 61"
Cohesion: 0.15
Nodes (22): importModels(), save(), aiConfigSchema, AiSettingsView, AiSpeed, applyChatEngine, getAiSettings, listOpenAiModels (+14 more)

### Community 62 - "Community 62"
Cohesion: 0.11
Nodes (16): readMigrationStatus(), JournalEntry, MigrationStatus, migrationStatus(), bearerOf(), createServerClient(), exec(), role() (+8 more)

### Community 63 - "Community 63"
Cohesion: 0.16
Nodes (23): Db, issueTourVisitToken(), recordTourSupport(), secret(), tourVisitorIdentity(), verifyTourVisitToken(), gateSecrets(), issueAccessToken() (+15 more)

### Community 64 - "Community 64"
Cohesion: 0.14
Nodes (19): RequestIdentity, resolveRequestIdentity(), verifiedRequestAccount(), ownedReplay(), RequestResult, submitRequest, normaliseRequest(), IMAGE_TYPES (+11 more)

### Community 65 - "Community 65"
Cohesion: 0.13
Nodes (19): checkLimits(), clientIp(), consumeLimits(), hashSubject(), LimitOutcome, LimitRule, noteBudgetUsage(), rateLimitSubjectKey() (+11 more)

### Community 66 - "Community 66"
Cohesion: 0.15
Nodes (19): ArchyLauncher(), onToggle(), idleSequence, jokes, sessionStore(), atlasActions, AtlasPuppet(), objects (+11 more)

### Community 67 - "Community 67"
Cohesion: 0.11
Nodes (18): createSupabaseFetch(), isNewSupabaseApiKey(), requireSupabaseAuth, CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema (+10 more)

### Community 68 - "Community 68"
Cohesion: 0.13
Nodes (21): AccessPayload, b64u(), CHALLENGE_KEY_LABEL, challengeKey(), ChallengePayload, fromBase64Url(), GATE_KEY_LABEL, gateSecret() (+13 more)

### Community 69 - "Community 69"
Cohesion: 0.15
Nodes (18): band(), depthFactor(), DESKTOP, desktopPlan(), FloorPlan, generateFloorPlan(), mirror(), mx() (+10 more)

### Community 70 - "Community 70"
Cohesion: 0.10
Nodes (8): ABOUT_IMAGE_URL, ABOUT_PATH_URL, ABOUT_STEPS_URL, SEEDED_SITE_LOGO, THEME_ART, ThemeArt, themedImage(), ArtProduct

### Community 71 - "Community 71"
Cohesion: 0.15
Nodes (14): ReplyBody(), Chat, ChatHistory(), when(), Msg, RateChat(), ChatMarkdown(), readVisitorRating (+6 more)

### Community 72 - "Community 72"
Cohesion: 0.12
Nodes (16): AdminActivityRow, AiMessageRow, listAssistantReplies, toAssistantReplyRow(), ACTIVITY_GROUPS, ActivityGroup, AiUsageView, AssistantReplyRow (+8 more)

### Community 73 - "Community 73"
Cohesion: 0.14
Nodes (15): ArchyGuide(), ArchyOpenIntent, archyComparePrompt(), archyContext(), ARCHY_GREETING_MAX, ARCHY_GUIDE_DELAY_RANGE, ARCHY_PITCH_RANGE, ARCHY_RATE_RANGE (+7 more)

### Community 74 - "Community 74"
Cohesion: 0.25
Nodes (17): ProductWaitlist(), waitlistCountText(), ARCHONE_ID, archoneSoonTarget(), calendarStamp(), hasLaunched(), launchDayLabel(), launchGoogleCalendarHref() (+9 more)

### Community 75 - "Community 75"
Cohesion: 0.22
Nodes (15): RFC-3986, s3Store(), k(), call(), encodeSegment(), fail(), hmacRaw(), objectUrl() (+7 more)

### Community 76 - "Community 76"
Cohesion: 0.18
Nodes (16): bearer(), crossSite(), handleNeon(), health(), json(), readJson(), requestAuth(), Change (+8 more)

### Community 77 - "Community 77"
Cohesion: 0.17
Nodes (13): Catalog, current(), functionCandidates(), key(), load(), relationsFor(), tableInfo(), CatalogLookup (+5 more)

### Community 78 - "Community 78"
Cohesion: 0.16
Nodes (17): Frame(), FrameDescription(), FrameFooter(), FrameHeader(), FrameTitle(), hiddenTrap, InlineContext, ToolRequestDialog() (+9 more)

### Community 79 - "Community 79"
Cohesion: 0.16
Nodes (17): cleanField(), cleanString(), DraftRecord, DraftStatus, MAX, NON_SENSITIVE, parseRequestDraft(), PERSONAL (+9 more)

### Community 80 - "Community 80"
Cohesion: 0.13
Nodes (18): FunctionInfo, Relation, ALLOWED_SCHEMAS, arrayLiteral(), Compiled, embeddedName(), encodeValue(), int() (+10 more)

### Community 81 - "Community 81"
Cohesion: 0.18
Nodes (12): TrialBrief(), CloudOption(), useWorkPolicy(), search(), blank, Card, cardSchema, Hit (+4 more)

### Community 82 - "Community 82"
Cohesion: 0.22
Nodes (15): openAssistantWindow(), openToolRequestInChat(), explainComparison(), bestMatch(), CLEAR_MS, cycleMs(), DEFAULT_PROBLEMS, HOLD_MS (+7 more)

### Community 83 - "Community 83"
Cohesion: 0.22
Nodes (14): getJourneyOverview, recordJourneyEvent, recordJourney(), JOURNEY_EVENTS, JourneyAggregateRow, JourneyEvent, journeyEventSchema, monthlyRequestCount() (+6 more)

### Community 84 - "Community 84"
Cohesion: 0.24
Nodes (14): accentFor(), ACCENTS, deckSettledAt(), easeOut(), FAN_MS, fanPose(), FLIP_GAP_MS, FLIP_MS (+6 more)

### Community 85 - "Community 85"
Cohesion: 0.24
Nodes (14): clusterCentres(), clusterTargets(), Formation, FORMATION_MS, formationAt(), FORMATIONS, gridTargets(), particleCount() (+6 more)

### Community 86 - "Community 86"
Cohesion: 0.13
Nodes (12): listen(), textFor(), ARCHY_GREETING_SESSION_KEY, ARCHY_GREETING_VISIBLE_MS, ARCHY_HOP_DELAY_MS, ARCHY_MODEL_WAIT_MS, ARCHY_MUTED_STORAGE_KEY, SessionReader (+4 more)

### Community 87 - "Community 87"
Cohesion: 0.21
Nodes (11): defaultFrom(), installResendBridge(), bridged(), Mail, sendMail(), sendSmtp(), sendTestMail(), smtp() (+3 more)

### Community 88 - "Community 88"
Cohesion: 0.33
Nodes (10): JourneyRating(), MetricsPreference(), pending, browserPrivacySignal(), METRICS_OPT_OUT_KEY, METRICS_PREFERENCE_EVENT, metricsOptedOut(), setMetricsOptOut() (+2 more)

### Community 89 - "Community 89"
Cohesion: 0.24
Nodes (13): ALL_CATEGORIES, quarterRanges, buildTechnologyRoadmap(), proposedPhase(), ROADMAP_PHASES, ROADMAP_YEARS, RoadmapPeriod, roadmapPeriods() (+5 more)

### Community 90 - "Community 90"
Cohesion: 0.35
Nodes (11): AssistantChat(), ask(), expireSession(), live(), save(), startHuman(), stopHuman(), submit() (+3 more)

### Community 91 - "Community 91"
Cohesion: 0.22
Nodes (10): deleteFaqAnswer, rateLiveChat, RateResult, saveFaqAnswer, cleanStars(), cleanText(), CommonQuestion, FAQ_PROMPT_LIMIT (+2 more)

### Community 92 - "Community 92"
Cohesion: 0.23
Nodes (6): AffiliateRow, affiliatesQueryOptions, listAffiliates, AffiliatesPage(), fallbackAffiliates(), Route

### Community 93 - "Community 93"
Cohesion: 0.23
Nodes (9): ArchyPage, contextForAnswer(), kinds, pagePrompts(), pages, cases, CaseStudy, Pair (+1 more)

### Community 94 - "Community 94"
Cohesion: 0.24
Nodes (11): Box, CHIP_CODE_MAX, CircuitLayout, circuitLayout(), desktopLayout(), hTrace(), mobileLayout(), row() (+3 more)

### Community 95 - "Community 95"
Cohesion: 0.27
Nodes (3): BlobStore, withContentPackage(), packaged()

### Community 96 - "Community 96"
Cohesion: 0.40
Nodes (9): SupportPage(), invalid(), k(), payload(), select(), submit(), text(), tr() (+1 more)

### Community 97 - "Community 97"
Cohesion: 0.29
Nodes (7): AnyClient, AuthApiError, AuthError, createClient(), PostgrestError, registerServerFactory(), SupabaseClient

### Community 98 - "Community 98"
Cohesion: 0.40
Nodes (3): loadTurnstile(), TurnstileApi, TurnstileWidget()

### Community 102 - "Community 102"
Cohesion: 0.67
Nodes (3): serviceDetails(), key(), label()

### Community 105 - "Community 105"
Cohesion: 0.83
Nodes (3): ReplyRating(), rate(), rateArchyReply

## Knowledge Gaps
- **1 isolated node(s):** `RFC-3986`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 896 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useLanguage()` connect `Community 26` to `Community 1`, `Community 2`, `Community 4`, `Community 6`, `Community 8`, `Community 9`, `Community 12`, `Community 13`, `Community 14`, `Community 16`, `Community 17`, `Community 20`, `Community 23`, `Community 24`, `Community 28`, `Community 29`, `Community 36`, `Community 38`, `Community 39`, `Community 40`, `Community 43`, `Community 50`, `Community 53`, `Community 54`, `Community 55`, `Community 56`, `Community 57`, `Community 58`, `Community 66`, `Community 71`, `Community 73`, `Community 74`, `Community 78`, `Community 82`, `Community 84`, `Community 85`, `Community 88`, `Community 89`, `Community 90`, `Community 92`, `Community 96`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **What connects `RFC-3986` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.070446735395189 - nodes in this community are weakly interconnected._
- **Why does `Button` connect `Community 14` to `Community 0`, `Community 2`, `Community 6`, `Community 9`, `Community 10`, `Community 11`, `Community 12`, `Community 13`, `Community 17`, `Community 22`, `Community 23`, `Community 26`, `Community 28`, `Community 29`, `Community 36`, `Community 37`, `Community 38`, `Community 39`, `Community 41`, `Community 42`, `Community 43`, `Community 50`, `Community 52`, `Community 53`, `Community 55`, `Community 58`, `Community 66`, `Community 71`, `Community 73`, `Community 74`, `Community 78`, `Community 81`, `Community 89`, `Community 90`, `Community 92`, `Community 96`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.04278197208876687 - nodes in this community are weakly interconnected._
- **Why does `useAdminCopy()` connect `Community 14` to `Community 0`, `Community 32`, `Community 36`, `Community 37`, `Community 41`, `Community 42`, `Community 11`, `Community 9`, `Community 13`, `Community 10`, `Community 15`, `Community 17`, `Community 18`, `Community 51`, `Community 22`, `Community 26`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.050436953807740326 - nodes in this community are weakly interconnected._