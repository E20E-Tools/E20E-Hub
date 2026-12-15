# Graph Report - src  (2026-12-15)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3412 nodes · 10872 edges · 123 communities (117 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 109 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6a422977`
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
- `keyLabel()` --calls--> `folderLabel()`  [EXTRACTED]
  components/admin/settings-code-map-views.tsx → lib/code-map-graph.ts
- `when()` --calls--> `formatDate()`  [EXTRACTED]
  components/chat-history.tsx → lib/format-date.ts
- `Route` --calls--> `pageUrl()`  [EXTRACTED]
  routes/about.tsx → lib/seo.ts
- `PrivacyPage()` --calls--> `useLanguage()`  [EXTRACTED]
  routes/privacy.tsx → lib/language.tsx
- `CommandSeparator` --calls--> `cn()`  [EXTRACTED]
  components/ui/command.tsx → lib/utils.ts

## Import Cycles
- None detected.

## Communities (123 total, 6 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (74): AffiliatesTab(), submit(), Draft, Preview(), slugId(), CategoriesTab(), Row, toRows() (+66 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (59): FactList(), HelpLinks(), Interactive(), Island(), JourneyLayout(), Lang, LayoutProps, MissionLayout() (+51 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (58): Appearance, AppearanceSettings(), save(), applyTheme(), fromSettings(), LEVELS, Percent(), SPEEDS (+50 more)

### Community 3 - "Community 3"
Cohesion: 0.07
Nodes (45): DashboardSection(), Kpi(), MiniList(), Row(), FaqReplies(), Draft, Faq, FeedbackSection() (+37 more)

### Community 4 - "Community 4"
Cohesion: 0.07
Nodes (57): JourneyRating(), MetricsPreference(), FieldError(), RequestDraftControls(), RequestReview(), RequestImages(), Frame(), FrameDescription() (+49 more)

### Community 5 - "Community 5"
Cohesion: 0.06
Nodes (61): save(), remove(), submit(), save(), save(), save(), createSupabaseAdminClient(), createSupabaseFetch() (+53 more)

### Community 6 - "Community 6"
Cohesion: 0.07
Nodes (46): ContentSection(), CustomersSection(), dashboardQuery, AssistantTab(), InboxSection(), Pager(), beep(), useLiveChatAlerts() (+38 more)

### Community 7 - "Community 7"
Cohesion: 0.05
Nodes (44): AiMessageRow, listAssistantReplies, toAssistantReplyRow(), BUDGET_ALERT_RATIO, CHAT_GLOBAL_BUCKET, CHAT_GLOBAL_DAY_LIMIT, ipEmailSubject(), RECOMMEND_GLOBAL_BUCKET (+36 more)

### Community 8 - "Community 8"
Cohesion: 0.10
Nodes (46): AdminAttrs, adminCreateUser(), adminDeleteUser(), adminGetUserById(), adminListUsers(), adminUpdateUserById(), allowAttempt(), AuthError (+38 more)

### Community 9 - "Community 9"
Cohesion: 0.07
Nodes (45): AREA_LABELS, AreaChips(), AreaDetail(), AreaDiagram(), size(), CardBoundary, CodeChecksCard, CodeMapOverview() (+37 more)

### Community 10 - "Community 10"
Cohesion: 0.08
Nodes (41): draftFrom(), Editor(), save(), emptyDraft(), Errors, lines(), ProductDraft, ProductsTab() (+33 more)

### Community 11 - "Community 11"
Cohesion: 0.07
Nodes (43): RateChat(), GuardContext, listTourVisits, deleteFaqAnswer, rateLiveChat, RateResult, readVisitorRating, saveFaqAnswer (+35 more)

### Community 12 - "Community 12"
Cohesion: 0.06
Nodes (35): LanguageContext, LanguageValue, pageUrl(), robotsText(), SITE_ORIGIN, siteOrigin(), languageFromSearch(), shareImageMeta() (+27 more)

### Community 13 - "Community 13"
Cohesion: 0.09
Nodes (34): FeatureOnly(), ProductCase(), ProductExercise(), change(), save(), start(), Exercise, exerciseKey() (+26 more)

### Community 14 - "Community 14"
Cohesion: 0.11
Nodes (43): areaName(), Branch(), BundleView(), cached(), clip(), ClusterView(), CodeChecksCard(), CodeMapViewsCard() (+35 more)

### Community 15 - "Community 15"
Cohesion: 0.11
Nodes (39): CopyDecision(), copy(), Decision, Item, SavedDecisions(), SaveDecision(), TeamTrial(), CompareTray() (+31 more)

### Community 16 - "Community 16"
Cohesion: 0.09
Nodes (43): boxFaces(), P(), buildingFor(), BuildingKind, BuildingSpec, cityBounds(), Footprint, GPt (+35 more)

### Community 17 - "Community 17"
Cohesion: 0.10
Nodes (31): ChatProductPage(), introVideo(), IntroVideoButton(), IntroVideoCard(), IntroVideoDialog(), PlatformMark(), Button, ButtonProps (+23 more)

### Community 18 - "Community 18"
Cohesion: 0.07
Nodes (38): Detail(), downloadCsv(), EnterpriseSection(), ListItem(), offerDetailText(), offersCsv(), OffersTab(), change() (+30 more)

### Community 19 - "Community 19"
Cohesion: 0.09
Nodes (37): HeaderBrandLogo(), choices, LanguageSwitcher(), isActivePath(), MAIN_NAV, NavItem, SEARCH_PAGES, showsIntroVideo() (+29 more)

### Community 20 - "Community 20"
Cohesion: 0.11
Nodes (28): Drawer(), AdminShell(), Go, ICONS, NavList(), Request, useConfirm(), AlertDialogAction (+20 more)

### Community 21 - "Community 21"
Cohesion: 0.08
Nodes (34): TeamTrials(), refresh(), TrialCard(), fail(), label(), remote(), save(), TrialBrief() (+26 more)

### Community 22 - "Community 22"
Cohesion: 0.08
Nodes (30): appGradient(), appHue(), BOOT_STORAGE_KEY, BootStore, markBooted(), shouldBoot(), AppIcon(), E20eOsStage() (+22 more)

### Community 23 - "Community 23"
Cohesion: 0.09
Nodes (36): flapGlyph(), hasArabic(), splitFlapUnits(), branchGeometry(), buildBranch(), Dir, distanceTo(), fitLabel() (+28 more)

### Community 24 - "Community 24"
Cohesion: 0.10
Nodes (28): CommandPalette(), DiagramDownload, DiagramViewerSource, View, folderKey(), ImagePicker(), imagesQueryKey, MediaLibrary() (+20 more)

### Community 25 - "Community 25"
Cohesion: 0.08
Nodes (36): cleanup(), save(), show(), restore(), show(), EMAIL_SENDING_ACTIVE, notifyContactSubmission(), admin() (+28 more)

### Community 26 - "Community 26"
Cohesion: 0.09
Nodes (36): SEARCH_GLOBAL_BUCKET, SEARCH_GLOBAL_DAY_LIMIT, SEARCH_IP_DAY_LIMIT, searchByMeaning, SemanticSearchResult, embeddingModel(), indexedDocs(), queryCache (+28 more)

### Community 27 - "Community 27"
Cohesion: 0.07
Nodes (20): CircuitCoreThumb(), GalaxyThumb(), E20eOsThumb(), EaLayersThumb(), MetropolisThumb(), FlipDeckThumb(), LegacyDigitalThumb(), BlueprintThumb() (+12 more)

### Community 28 - "Community 28"
Cohesion: 0.12
Nodes (31): fill(), fill2(), chipCode(), ChipInspectorBody(), CircuitCoreStage(), Line, useMobile(), ManuscriptBody() (+23 more)

### Community 29 - "Community 29"
Cohesion: 0.08
Nodes (26): ArchitectureOverview(), Diagram, DiagramCard(), DIAGRAMS, LiveSnapshot(), MermaidDiagram(), newTab, SERVICE_LABEL (+18 more)

### Community 30 - "Community 30"
Cohesion: 0.09
Nodes (27): attachSupabaseAuth, BodyTooLargeError, bodyTooLargeResponse, isBodyTooLarge(), limitRequestBody(), MAX_BODY_BYTES, tooLarge(), consumeLastCapturedError() (+19 more)

### Community 31 - "Community 31"
Cohesion: 0.08
Nodes (3): clean(), QueryBuilder, rpcCall()

### Community 32 - "Community 32"
Cohesion: 0.08
Nodes (28): Guarded, buildCodeMap(), CODE_EXTENSIONS, CODE_MAP_COMPONENTS, CODE_MAP_KINDS, CODE_MAP_VERSION, CodeflowEnvelope, CodeMap (+20 more)

### Community 33 - "Community 33"
Cohesion: 0.11
Nodes (30): InfinityHub(), infinityLink(), cubicPath(), HubBox, hubU(), L2DItem, l2dLayout(), LEGACY_DESKTOP_FILES (+22 more)

### Community 34 - "Community 34"
Cohesion: 0.11
Nodes (29): CommonQuestion, FAQ_PROMPT_LIMIT, MAX_STARS, MIN_STARS, approvedAnswers(), chatInstructions(), chatSchema, ChatTurn (+21 more)

### Community 35 - "Community 35"
Cohesion: 0.11
Nodes (27): FeatureGate(), FormTermsNote(), Receipt, RequestReceipt(), scopeDetails(), ConsultantContact, consultantContact(), whatsappUrl() (+19 more)

### Community 36 - "Community 36"
Cohesion: 0.11
Nodes (32): Db, issueTourVisitToken(), recordTourSupport(), secret(), tourVisitorIdentity(), verifyTourVisitToken(), AccessPayload, b64u() (+24 more)

### Community 37 - "Community 37"
Cohesion: 0.13
Nodes (27): IssueEditor(), CloudOption(), useWorkPolicy(), WorkControls(), AskRecords(), supabaseAdmin, approveIssue, Feature (+19 more)

### Community 38 - "Community 38"
Cohesion: 0.14
Nodes (26): VisitTracker(), pending, startBrowserTourVisit(), startTourVisit, updateTourVisit, TOUR_VISIT_SESSION, TourVisit, tourVisitPatch() (+18 more)

### Community 39 - "Community 39"
Cohesion: 0.10
Nodes (25): ArchyLauncher(), onToggle(), idleSequence, jokes, sessionStore(), atlasActions, AtlasPuppet(), objects (+17 more)

### Community 40 - "Community 40"
Cohesion: 0.11
Nodes (19): RFC-3986, Route, postgresStore, Row, filesystemStore, s3Store(), k(), call() (+11 more)

### Community 41 - "Community 41"
Cohesion: 0.10
Nodes (27): AcquisitionGuidePanel(), acquisitionGuide(), DISCOVERY_GOALS, DiscoveryGoal, MATURITY_LEVELS, MaturityLevel, ORGANIZATION_SIZES, OrganizationSize (+19 more)

### Community 42 - "Community 42"
Cohesion: 0.10
Nodes (24): Box, CHIP_CODE_MAX, CircuitLayout, circuitLayout(), desktopLayout(), hTrace(), mobileLayout(), row() (+16 more)

### Community 43 - "Community 43"
Cohesion: 0.13
Nodes (29): admin(), buildArchitectureSnapshot(), currentDeploymentId(), ensureDeploymentSnapshot(), latestArchitectureSnapshot(), Row, saveArchitectureSnapshot(), toSnapshot() (+21 more)

### Community 44 - "Community 44"
Cohesion: 0.07
Nodes (24): CodeMapKind, CheckId, CodeCheck, ColorBy, flowLayout(), FlowLink, FlowNode, FolderInfo (+16 more)

### Community 45 - "Community 45"
Cohesion: 0.14
Nodes (26): ARCHY_TOUR_HAND, ARCHY_TOUR_MS, ARCHY_TOUR_PHASES, ARCHY_TOUR_SCALE, ARCHY_TOUR_SPEECH_CAP_MS, archyTour, archyTourNeedsRewind(), ArchyTourPhase (+18 more)

### Community 46 - "Community 46"
Cohesion: 0.11
Nodes (14): ArchyActions, finishArchyClip(), playArchyClip(), archyGestureClips(), Pose, poses, createArchyRig(), Finish (+6 more)

### Community 47 - "Community 47"
Cohesion: 0.12
Nodes (21): ProductMotion(), SiteFooter(), Toaster(), ToasterProps, ARCHY_TOUR_KEY, defaultDesignTheme, getLanguageCookie, savedLanguage() (+13 more)

### Community 48 - "Community 48"
Cohesion: 0.11
Nodes (16): AuthErr, AuthEvent, ChangeHandler, exec(), send(), Session, User, Executor (+8 more)

### Community 49 - "Community 49"
Cohesion: 0.17
Nodes (24): Composition, f(), gridComposition(), khatam(), KHATAM_RATIO, P, pointedArch(), polygon() (+16 more)

### Community 50 - "Community 50"
Cohesion: 0.12
Nodes (22): bundledFonts, colorTokens, defaultSettings, englishFooter(), FilterChip, FontChoice, fontChoices, mapProduct() (+14 more)

### Community 51 - "Community 51"
Cohesion: 0.20
Nodes (27): addUpdate(), approveEditorial(), configured(), confirmation(), database(), editorialBody(), Entry, footer() (+19 more)

### Community 52 - "Community 52"
Cohesion: 0.11
Nodes (21): boardCentres(), cableJoints(), TB_REST, TbBoard, transformPercent(), BANDS, Breakable(), easeInOut() (+13 more)

### Community 53 - "Community 53"
Cohesion: 0.11
Nodes (16): Route, Route, Route, Route, Route, Route, Avatar(), TestimonialsContent() (+8 more)

### Community 54 - "Community 54"
Cohesion: 0.16
Nodes (19): BrandLogo(), maskableNow(), behindSun(), depthIndex(), formatTDays(), formatTMinus(), idHue(), Orbit (+11 more)

### Community 55 - "Community 55"
Cohesion: 0.11
Nodes (19): ArchyOperations(), EVENT_LABELS, IMAGE_TYPES, imageProblem(), MAX_IMAGE_BYTES, actionLabel(), AdminCopyKey, adminDictionaries (+11 more)

### Community 56 - "Community 56"
Cohesion: 0.10
Nodes (22): areaGraph(), AreaLink, areaOf(), AreaSummary, buildGraph(), CodeGraph, CodeMapDiff, CodeMapSummary (+14 more)

### Community 57 - "Community 57"
Cohesion: 0.14
Nodes (20): FunctionInfo, ALLOWED_SCHEMAS, arrayLiteral(), castType(), Compiled, CompileError, embeddedName(), encodeValue() (+12 more)

### Community 58 - "Community 58"
Cohesion: 0.15
Nodes (22): importModels(), save(), aiConfigSchema, AiSettingsView, AiSpeed, applyChatEngine, getAiSettings, listOpenAiModels (+14 more)

### Community 59 - "Community 59"
Cohesion: 0.13
Nodes (22): DesignThemeId, DesignThemeMeta, DesignThemeSetting, FONT_FAMILIES, fontsHrefFor(), isDesignThemeId(), isProductLayout(), normalizeDesignTheme() (+14 more)

### Community 60 - "Community 60"
Cohesion: 0.09
Nodes (22): AMOUNT_RANGES, base, CURRENCIES, FINANCIAL_KINDS, HOURS, httpsLink, OFFER_TYPES, offerRow() (+14 more)

### Community 61 - "Community 61"
Cohesion: 0.29
Nodes (6): Relation, TableInfo, Compiler, ident(), Filter, QuerySpec

### Community 62 - "Community 62"
Cohesion: 0.18
Nodes (22): along(), AUTO_START_MS, backgroundMix(), corePoint(), elastic(), fileSlots(), FIX_TOTAL_MS, FixPhase (+14 more)

### Community 63 - "Community 63"
Cohesion: 0.11
Nodes (18): listen(), textFor(), pickArchyVoice(), Direction, Language, LANGUAGE_COOKIE, LANGUAGE_STORAGE_KEY, languageCookie() (+10 more)

### Community 64 - "Community 64"
Cohesion: 0.11
Nodes (16): RequestIdentity, resolveRequestIdentity(), verifiedRequestAccount(), needsVisitorReply(), clarifyRequest, getMyJourney, historySchema, inputSchema (+8 more)

### Community 65 - "Community 65"
Cohesion: 0.11
Nodes (16): ContactInfo, contactInfoSchema, contactSettingsSchema, ContactSettingsView, getContactSettings, saveContactSettings, verify(), validateRestore() (+8 more)

### Community 66 - "Community 66"
Cohesion: 0.17
Nodes (18): filePath(), Options, derive(), deriveServiceKey(), rootSecret(), SelfhostConfig, selfhostConfig(), hmac() (+10 more)

### Community 67 - "Community 67"
Cohesion: 0.15
Nodes (18): band(), depthFactor(), DESKTOP, desktopPlan(), FloorPlan, generateFloorPlan(), mirror(), mx() (+10 more)

### Community 68 - "Community 68"
Cohesion: 0.19
Nodes (9): SearchPage, ALL_CATEGORIES, catalogQueryOptions, getCatalog, PublishableClient, Copy, ProductCategory, products (+1 more)

### Community 69 - "Community 69"
Cohesion: 0.18
Nodes (16): bearer(), crossSite(), handleNeon(), health(), json(), readJson(), requestAuth(), Change (+8 more)

### Community 70 - "Community 70"
Cohesion: 0.24
Nodes (3): authErr(), BrowserAuth, call()

### Community 71 - "Community 71"
Cohesion: 0.16
Nodes (18): AssistantTurn, clearLegacy(), GUEST_CHAT_OWNER, historyKey(), KeyStore, LEGACY_KEYS, loadAccountState(), parse() (+10 more)

### Community 72 - "Community 72"
Cohesion: 0.22
Nodes (17): EA_LAYERS, EaLayer, CATEGORY_LAYER, chipWidth(), CYCLE_MS, explodeAt(), groupByLayer(), iso() (+9 more)

### Community 73 - "Community 73"
Cohesion: 0.18
Nodes (15): ownedReplay(), RequestResult, submitRequest, normaliseRequest(), IMAGE_TYPES, imageDimensions(), matchesImageSignature(), MAX_ATTACHMENT_BYTES (+7 more)

### Community 74 - "Community 74"
Cohesion: 0.16
Nodes (15): checkLimits(), clientIp(), consumeLimits(), hashSubject(), LimitOutcome, LimitRule, noteBudgetUsage(), rateLimitSubjectKey() (+7 more)

### Community 75 - "Community 75"
Cohesion: 0.20
Nodes (9): blobStore(), s3SettingsFromEnv(), asRole(), serviceRunsAsOwner(), guessType(), safeObjectPath(), StorageBucket, storageError() (+1 more)

### Community 76 - "Community 76"
Cohesion: 0.18
Nodes (17): AdminResult, AffiliateRow, affiliatesQueryOptions, listAffiliates, buildCatalog(), getProductScreenshots, optimizedImage(), productScreenshotsQuery() (+9 more)

### Community 77 - "Community 77"
Cohesion: 0.13
Nodes (9): Channel, createBrowserClient(), AnyClient, AuthApiError, AuthError, createClient(), PostgrestError, registerServerFactory() (+1 more)

### Community 78 - "Community 78"
Cohesion: 0.16
Nodes (14): openAssistantWindow(), explainComparison(), Diagram(), ProductArt(), familyStories, FamilyStory, StoryCopy, DependencyMap() (+6 more)

### Community 79 - "Community 79"
Cohesion: 0.17
Nodes (16): cleanField(), cleanString(), DraftRecord, DraftStatus, MAX, NON_SENSITIVE, parseRequestDraft(), PERSONAL (+8 more)

### Community 80 - "Community 80"
Cohesion: 0.17
Nodes (12): Catalog, current(), functionCandidates(), key(), load(), relationsFor(), tableInfo(), CatalogLookup (+4 more)

### Community 81 - "Community 81"
Cohesion: 0.16
Nodes (14): Challenge, ChatMessage, GateSession, limitedDraft(), LiveMsg, ToolRequestDialog, ArchyPage, kinds (+6 more)

### Community 82 - "Community 82"
Cohesion: 0.20
Nodes (10): authenticateCronRequest(), noStore, Route, runArchitectureSnapshot(), Route, runDailyCleanup(), Route, noStore (+2 more)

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
Cohesion: 0.26
Nodes (11): ArchyLibrary(), TestCase, ProductQuality(), QualityField, admin(), archyHealth, archyQuality, getProductReviews (+3 more)

### Community 87 - "Community 87"
Cohesion: 0.18
Nodes (10): Frame(), NotAdminScreen(), SIGN_IN_COOLDOWN_MS, SIGN_IN_MAX_FAILURES, SignInScreen(), Companion(), Props, WatchFilm() (+2 more)

### Community 88 - "Community 88"
Cohesion: 0.24
Nodes (14): openToolRequestInChat(), bestMatch(), CLEAR_MS, cycleMs(), DEFAULT_PROBLEMS, HOLD_MS, problemFor(), scoreProduct() (+6 more)

### Community 89 - "Community 89"
Cohesion: 0.21
Nodes (11): defaultFrom(), installResendBridge(), bridged(), Mail, sendMail(), sendSmtp(), sendTestMail(), smtp() (+3 more)

### Community 90 - "Community 90"
Cohesion: 0.19
Nodes (12): NewsletterPreview(), emailNewsletterPreview, getNewsletterPreview, getWaitlistCount, joinNewsletter, manageNewsletter, monthSchema, newsletterPreferences (+4 more)

### Community 91 - "Community 91"
Cohesion: 0.23
Nodes (11): AnimationIntensity, INTENSITY_SCALE, readPrefs(), useStageMotion(), CategoryShare, categoryShares(), donutArcs(), summarize() (+3 more)

### Community 92 - "Community 92"
Cohesion: 0.29
Nodes (10): chipSlots(), coverRadius(), easeInOut(), EXPAND_MS, IDLE_MS, LENS_RADIUS, lensRadius(), lissajous() (+2 more)

### Community 93 - "Community 93"
Cohesion: 0.38
Nodes (10): AssistantChat(), ask(), expireSession(), live(), save(), startHuman(), stopHuman(), submit() (+2 more)

### Community 94 - "Community 94"
Cohesion: 0.23
Nodes (8): createSupabaseFetch(), isNewSupabaseApiKey(), requireSupabaseAuth, ArchyVisitorSummary, getMyArchySummary, listVisitorProfiles, summarizeVisitors(), VisitorProfile

### Community 95 - "Community 95"
Cohesion: 0.29
Nodes (11): quarterRanges, buildTechnologyRoadmap(), proposedPhase(), ROADMAP_PHASES, ROADMAP_YEARS, RoadmapPeriod, roadmapPeriods(), RoadmapPhase (+3 more)

### Community 96 - "Community 96"
Cohesion: 0.28
Nodes (12): aesKey(), decryptSecret(), decryptWith(), deriveSubkey(), encoder, encryptSecret(), fromB64(), isEncrypted() (+4 more)

### Community 97 - "Community 97"
Cohesion: 0.27
Nodes (8): applyNeonEnv(), Env, runtimeDatabaseUrl(), siteUrl(), neonFetch(), withApiSecurityHeaders(), fetch(), selfhostResponse()

### Community 98 - "Community 98"
Cohesion: 0.18
Nodes (10): ARCHY_GREETING_MAX, ARCHY_GUIDE_DELAY_RANGE, ARCHY_PITCH_RANGE, ARCHY_RATE_RANGE, archyGreetingSchema, ArchyGreetingSettings, ArchyRoute, clamp() (+2 more)

### Community 99 - "Community 99"
Cohesion: 0.18
Nodes (10): CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables (+2 more)

### Community 100 - "Community 100"
Cohesion: 0.18
Nodes (4): CATALOG_TTL_MS, Entry, signed, SIGNED_URL_REUSE_MS

### Community 101 - "Community 101"
Cohesion: 0.27
Nodes (3): BlobStore, withContentPackage(), packaged()

### Community 102 - "Community 102"
Cohesion: 0.18
Nodes (3): SEEDED_SITE_LOGO, THEME_ART, ThemeArt

### Community 103 - "Community 103"
Cohesion: 0.31
Nodes (10): FocusDiagram(), column(), shown(), stroke(), FoldersCard(), linkItems(), node(), LinkList() (+2 more)

### Community 104 - "Community 104"
Cohesion: 0.31
Nodes (6): ReplyBody(), ChatHistory(), when(), ChatMarkdown(), chatLinkTarget(), chatProductId()

### Community 105 - "Community 105"
Cohesion: 0.40
Nodes (9): SupportPage(), invalid(), k(), payload(), select(), submit(), text(), tr() (+1 more)

### Community 106 - "Community 106"
Cohesion: 0.31
Nodes (6): clamp(), DiagramViewer(), onKeyDown(), onPointerDown(), onPointerMove(), pair()

### Community 107 - "Community 107"
Cohesion: 0.36
Nodes (8): composeNotice(), emailSendingConfigured(), notifyCustomer(), RequestNotice, RequestRow, sender(), STATUS_TEXT, statusNeedsNotice()

### Community 109 - "Community 109"
Cohesion: 0.43
Nodes (5): ArchyGuide(), ArchyOpenIntent, archyComparePrompt(), archyContext(), suggestArchyRoute()

### Community 110 - "Community 110"
Cohesion: 0.29
Nodes (3): ABOUT_IMAGE_URL, ABOUT_PATH_URL, ABOUT_STEPS_URL

### Community 111 - "Community 111"
Cohesion: 0.43
Nodes (4): readMigrationStatus(), JournalEntry, MigrationStatus, migrationStatus()

### Community 112 - "Community 112"
Cohesion: 0.40
Nodes (3): loadTurnstile(), TurnstileApi, TurnstileWidget()

### Community 113 - "Community 113"
Cohesion: 0.53
Nodes (5): enc, encode(), key(), signRetentionPreview(), verifyRetentionPreview()

### Community 114 - "Community 114"
Cohesion: 0.40
Nodes (4): journeyStops(), near(), restPosition(), settlePosition()

### Community 116 - "Community 116"
Cohesion: 0.70
Nodes (4): createSupabaseClient(), createSupabaseFetch(), isNewSupabaseApiKey(), serverSupabaseUrl()

### Community 117 - "Community 117"
Cohesion: 0.60
Nodes (4): measured(), noteAiFailures(), Operation, recordTelemetry()

### Community 119 - "Community 119"
Cohesion: 0.83
Nodes (3): ReplyRating(), rate(), rateArchyReply

## Knowledge Gaps
- **1 isolated node(s):** `RFC-3986`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 904 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useLanguage()` connect `Community 17` to `Community 0`, `Community 1`, `Community 3`, `Community 4`, `Community 11`, `Community 12`, `Community 13`, `Community 15`, `Community 16`, `Community 19`, `Community 22`, `Community 23`, `Community 24`, `Community 28`, `Community 33`, `Community 35`, `Community 39`, `Community 41`, `Community 47`, `Community 49`, `Community 52`, `Community 53`, `Community 54`, `Community 55`, `Community 59`, `Community 62`, `Community 64`, `Community 68`, `Community 72`, `Community 78`, `Community 81`, `Community 84`, `Community 85`, `Community 88`, `Community 90`, `Community 91`, `Community 92`, `Community 93`, `Community 95`, `Community 104`, `Community 105`, `Community 109`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **What connects `RFC-3986` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05694980694980695 - nodes in this community are weakly interconnected._
- **Why does `Button` connect `Community 17` to `Community 0`, `Community 1`, `Community 2`, `Community 3`, `Community 4`, `Community 6`, `Community 10`, `Community 11`, `Community 12`, `Community 13`, `Community 15`, `Community 18`, `Community 19`, `Community 20`, `Community 21`, `Community 24`, `Community 29`, `Community 35`, `Community 37`, `Community 39`, `Community 41`, `Community 47`, `Community 53`, `Community 55`, `Community 64`, `Community 68`, `Community 81`, `Community 86`, `Community 87`, `Community 90`, `Community 93`, `Community 95`, `Community 104`, `Community 105`, `Community 106`, `Community 109`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.062342342342342344 - nodes in this community are weakly interconnected._
- **Why does `useAdminCopy()` connect `Community 0` to `Community 2`, `Community 3`, `Community 6`, `Community 103`, `Community 9`, `Community 10`, `Community 106`, `Community 14`, `Community 17`, `Community 18`, `Community 20`, `Community 87`, `Community 55`, `Community 24`, `Community 29`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.06237424547283702 - nodes in this community are weakly interconnected._