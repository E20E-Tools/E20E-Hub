# Graph Report - src  (2026-12-15)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3404 nodes · 10845 edges · 116 communities (109 shown, 7 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 109 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2b1d5e75`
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
- `ask()` --calls--> `openAssistantWindow()`  [EXTRACTED]
  themes/legacy-to-digital/mimari-scene.tsx → lib/assistant-events.ts
- `PrivacyPage()` --calls--> `useLanguage()`  [EXTRACTED]
  routes/privacy.tsx → lib/language.tsx
- `Route` --calls--> `pageUrl()`  [EXTRACTED]
  routes/about.tsx → lib/seo.ts
- `Route` --calls--> `pageUrl()`  [EXTRACTED]
  routes/my-requests.tsx → lib/seo.ts

## Import Cycles
- None detected.

## Communities (116 total, 7 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.04
Nodes (76): Box, CHIP_CODE_MAX, chipCode(), CircuitLayout, circuitLayout(), desktopLayout(), hTrace(), mobileLayout() (+68 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (53): Policy, PolicyRow(), RetentionManagement(), SettingsHistory(), Appearance, AppearanceSettings(), save(), applyTheme() (+45 more)

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (56): ChatProductPage(), fill(), useLanguage(), Product, LayoutPreviewBar(), ProductDetail(), ChipInspectorBody(), CircuitCoreStage() (+48 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (71): save(), remove(), change(), change(), submit(), save(), save(), save() (+63 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (57): Companion(), Props, WatchFilm(), WatchProps, WelcomeScene(), FactList(), HelpLinks(), Interactive() (+49 more)

### Community 5 - "Community 5"
Cohesion: 0.05
Nodes (44): CircuitCoreThumb(), Composition, f(), gridComposition(), khatam(), KHATAM_RATIO, P, pointedArch() (+36 more)

### Community 6 - "Community 6"
Cohesion: 0.07
Nodes (39): folderKey(), imagesQueryKey, MediaLibrary(), useAdminImages(), NavList(), selectClass, Request, useConfirm() (+31 more)

### Community 7 - "Community 7"
Cohesion: 0.08
Nodes (43): AffiliatesTab(), submit(), Draft, Preview(), slugId(), draftFrom(), Editor(), save() (+35 more)

### Community 8 - "Community 8"
Cohesion: 0.05
Nodes (51): cleanup(), save(), show(), restore(), show(), assistantRegistrationSchema, ContactInfo, contactInfoSchema (+43 more)

### Community 9 - "Community 9"
Cohesion: 0.06
Nodes (52): authenticateCronRequest(), ArchitectureActionResult, ArchitectureStatus, getArchitectureStatus, Guarded, rebuildCodeDiagrams, refreshArchitectureSnapshot, requireAdmin() (+44 more)

### Community 10 - "Community 10"
Cohesion: 0.06
Nodes (33): HeaderBrandLogo(), maskableNow(), CompareTray(), ABOUT_IMAGE_URL, ABOUT_PATH_URL, ABOUT_STEPS_URL, placedNavigation(), useFeature() (+25 more)

### Community 11 - "Community 11"
Cohesion: 0.07
Nodes (45): AREA_LABELS, AreaChips(), AreaDetail(), AreaDiagram(), size(), CardBoundary, CodeChecksCard, CodeMapOverview() (+37 more)

### Community 12 - "Community 12"
Cohesion: 0.09
Nodes (39): TestCase, ArchyOperations(), dashboardQuery, DashboardSection(), Kpi(), MiniList(), Row(), FaqReplies() (+31 more)

### Community 13 - "Community 13"
Cohesion: 0.08
Nodes (46): AcquisitionGuidePanel(), AcquisitionGuide, acquisitionGuide(), salesMailto(), archoneLaunchLabel(), allowed(), beneficiaryDetailsSchema, DISCOVERY_GOALS (+38 more)

### Community 14 - "Community 14"
Cohesion: 0.10
Nodes (42): EA_LAYERS, EaLayer, CATEGORY_LAYER, chipWidth(), CYCLE_MS, explodeAt(), groupByLayer(), iso() (+34 more)

### Community 15 - "Community 15"
Cohesion: 0.13
Nodes (41): ContentSection(), CustomersSection(), AssistantTab(), Detail(), downloadCsv(), Drawer(), EnterpriseSection(), Filters() (+33 more)

### Community 16 - "Community 16"
Cohesion: 0.08
Nodes (38): CopyDecision(), copy(), Decision, Item, SavedDecisions(), SaveDecision(), TeamTrial(), openAssistantWindow() (+30 more)

### Community 17 - "Community 17"
Cohesion: 0.08
Nodes (33): ProductMotion(), FooterContent(), SiteFooter(), Toaster(), ToasterProps, linkedFooterParts(), getLanguageCookie, savedLanguage() (+25 more)

### Community 18 - "Community 18"
Cohesion: 0.07
Nodes (39): TeamTrials(), refresh(), TrialCard(), fail(), label(), remote(), save(), TrialBrief() (+31 more)

### Community 19 - "Community 19"
Cohesion: 0.09
Nodes (29): ArchyLibrary(), EVENT_LABELS, JourneyOverview(), NewsletterPreview(), ProductQuality(), QualityField, DirtyContext, IMAGE_TYPES (+21 more)

### Community 20 - "Community 20"
Cohesion: 0.11
Nodes (43): areaName(), Branch(), BundleView(), cached(), clip(), ClusterView(), CodeChecksCard(), CodeMapViewsCard() (+35 more)

### Community 21 - "Community 21"
Cohesion: 0.13
Nodes (42): AdminAttrs, adminCreateUser(), adminDeleteUser(), adminGetUserById(), adminListUsers(), adminUpdateUserById(), allowAttempt(), AuthError (+34 more)

### Community 22 - "Community 22"
Cohesion: 0.09
Nodes (43): boxFaces(), P(), buildingFor(), BuildingKind, BuildingSpec, cityBounds(), Footprint, GPt (+35 more)

### Community 23 - "Community 23"
Cohesion: 0.08
Nodes (29): AdminShell(), Go, ICONS, Frame(), NotAdminScreen(), SIGN_IN_COOLDOWN_MS, SIGN_IN_MAX_FAILURES, SignInScreen() (+21 more)

### Community 24 - "Community 24"
Cohesion: 0.08
Nodes (34): SEARCH_GLOBAL_BUCKET, SEARCH_GLOBAL_DAY_LIMIT, SEARCH_IP_DAY_LIMIT, SemanticSearchResult, embeddingModel(), indexedDocs(), queryCache, queryVector() (+26 more)

### Community 25 - "Community 25"
Cohesion: 0.08
Nodes (33): choices, LanguageSwitcher(), isActivePath(), MAIN_NAV, NavItem, SEARCH_PAGES, showsIntroVideo(), SiteHeader() (+25 more)

### Community 26 - "Community 26"
Cohesion: 0.07
Nodes (22): clamp(), DiagramDownload, DiagramViewer(), onKeyDown(), onPointerDown(), onPointerMove(), pair(), DiagramViewerSource (+14 more)

### Community 27 - "Community 27"
Cohesion: 0.09
Nodes (27): attachSupabaseAuth, BodyTooLargeError, bodyTooLargeResponse, isBodyTooLarge(), limitRequestBody(), MAX_BODY_BYTES, tooLarge(), consumeLastCapturedError() (+19 more)

### Community 28 - "Community 28"
Cohesion: 0.10
Nodes (32): FormTermsNote(), RequestDraftControls(), RequestReview(), Receipt, RequestReceipt(), eventStorageKey(), trackJourney(), DraftStatus (+24 more)

### Community 29 - "Community 29"
Cohesion: 0.08
Nodes (3): clean(), QueryBuilder, rpcCall()

### Community 30 - "Community 30"
Cohesion: 0.08
Nodes (27): AffiliateRow, ALL_CATEGORIES, pageUrl(), robotsText(), SITE_ORIGIN, SITE_ORIGIN_META, shareImageMeta(), AffiliatesPage() (+19 more)

### Community 31 - "Community 31"
Cohesion: 0.09
Nodes (29): ASSET_BUCKET, bundledFonts, colorTokens, defaultSettings, fallbackCatalog, FilterChip, FontChoice, fontChoices (+21 more)

### Community 32 - "Community 32"
Cohesion: 0.08
Nodes (28): Guarded, buildCodeMap(), CODE_EXTENSIONS, CODE_MAP_COMPONENTS, CODE_MAP_KINDS, CODE_MAP_VERSION, CodeflowEnvelope, CodeMap (+20 more)

### Community 33 - "Community 33"
Cohesion: 0.09
Nodes (24): Draft, Faq, FeedbackSection(), key, load(), Rating, Stars(), beep() (+16 more)

### Community 34 - "Community 34"
Cohesion: 0.08
Nodes (29): ipEmailSubject(), archyPage(), ArchyPage, contextForAnswer(), kinds, pagePrompts(), pages, AssistantChallenge (+21 more)

### Community 35 - "Community 35"
Cohesion: 0.11
Nodes (32): Db, issueTourVisitToken(), recordTourSupport(), secret(), tourVisitorIdentity(), verifyTourVisitToken(), AccessPayload, b64u() (+24 more)

### Community 36 - "Community 36"
Cohesion: 0.13
Nodes (26): VisitTracker(), pending, listTourVisits, startTourVisit, updateTourVisit, TOUR_VISIT_SESSION, TourVisit, tourVisitPatch() (+18 more)

### Community 37 - "Community 37"
Cohesion: 0.11
Nodes (28): AnimationIntensity, defaultDesignTheme, DESIGN_THEME_IDS, DesignThemeId, DesignThemeMeta, DesignThemeSetting, FONT_FAMILIES, fontsHrefFor() (+20 more)

### Community 38 - "Community 38"
Cohesion: 0.10
Nodes (21): CatalogLookup, executeSpec(), liveCatalog, parseData(), PgError, statusFor(), AuthErr, AuthEvent (+13 more)

### Community 39 - "Community 39"
Cohesion: 0.12
Nodes (28): ARCHY_TOUR_HAND, ARCHY_TOUR_KEY, ARCHY_TOUR_MS, ARCHY_TOUR_PHASES, ARCHY_TOUR_SCALE, ARCHY_TOUR_SPEECH_CAP_MS, archyTour, archyTourNeedsRewind() (+20 more)

### Community 40 - "Community 40"
Cohesion: 0.13
Nodes (29): approvedAnswers(), chatInstructions(), chatSchema, ChatTurn, chatWithAssistant(), citeAnswer(), groqProvider(), instructions() (+21 more)

### Community 41 - "Community 41"
Cohesion: 0.08
Nodes (22): AdminActivityRow, AiMessageRow, listAssistantReplies, toAssistantReplyRow(), ACTIVITY_GROUPS, ActivityGroup, AiUsageView, AssistantReplyRow (+14 more)

### Community 42 - "Community 42"
Cohesion: 0.07
Nodes (24): CodeMapKind, CheckId, CodeCheck, ColorBy, flowLayout(), FlowLink, FlowNode, FolderInfo (+16 more)

### Community 43 - "Community 43"
Cohesion: 0.10
Nodes (27): AMOUNT_RANGES, base, csvCell(), CURRENCIES, FINANCIAL_KINDS, HOURS, httpsLink, OFFER_STATUSES (+19 more)

### Community 44 - "Community 44"
Cohesion: 0.13
Nodes (24): supabaseAdmin, LimitRule, authoritativeFeatureState(), serverFeatureEnabled(), Feature, features, issueCompletion, saveWorkPolicy (+16 more)

### Community 45 - "Community 45"
Cohesion: 0.10
Nodes (18): planningPhases(), Route, Route, Route, Route, Route, Route, Route (+10 more)

### Community 46 - "Community 46"
Cohesion: 0.26
Nodes (8): TableInfo, castType(), CompileError, Compiler, ident(), parseSelect(), Filter, QuerySpec

### Community 47 - "Community 47"
Cohesion: 0.10
Nodes (22): createSupabaseFetch(), isNewSupabaseApiKey(), requireSupabaseAuth, createSupabaseClient(), createSupabaseFetch(), isNewSupabaseApiKey(), serverSupabaseUrl(), CompositeTypes (+14 more)

### Community 48 - "Community 48"
Cohesion: 0.20
Nodes (27): addUpdate(), approveEditorial(), configured(), confirmation(), database(), editorialBody(), Entry, footer() (+19 more)

### Community 49 - "Community 49"
Cohesion: 0.12
Nodes (24): deleteFaqAnswer, adminChatVisitorSupport, adminCloseLiveChat, adminInput(), adminSendLiveMessage, adminTakeOverChat, endVisitorLiveChat, LiveResult (+16 more)

### Community 50 - "Community 50"
Cohesion: 0.10
Nodes (22): areaGraph(), AreaLink, areaOf(), AreaSummary, buildGraph(), CodeGraph, CodeMapDiff, CodeMapSummary (+14 more)

### Community 51 - "Community 51"
Cohesion: 0.18
Nodes (23): fill2(), along(), AUTO_START_MS, backgroundMix(), corePoint(), elastic(), fileSlots(), FIX_TOTAL_MS (+15 more)

### Community 52 - "Community 52"
Cohesion: 0.14
Nodes (13): ArchyActions, finishArchyClip(), playArchyClip(), archyGestureClips(), Pose, poses, createArchyRig(), Finish (+5 more)

### Community 53 - "Community 53"
Cohesion: 0.15
Nodes (22): importModels(), save(), aiConfigSchema, AiSettingsView, AiSpeed, applyChatEngine, getAiSettings, listOpenAiModels (+14 more)

### Community 54 - "Community 54"
Cohesion: 0.12
Nodes (22): color(), onSave(), saveThemeCustomization, assetPath, cardRules(), clamp(), compactCustomization(), CUSTOM_COLOR_TOKENS (+14 more)

### Community 55 - "Community 55"
Cohesion: 0.13
Nodes (22): Challenge, ChatMessage, GateSession, limitedDraft(), LiveMsg, AssistantTurn, ASSISTANT_SESSION_EVENT, ChatToolRequest (+14 more)

### Community 56 - "Community 56"
Cohesion: 0.13
Nodes (22): currentAuthUser(), currentOwner(), currentViewer(), tokenFor(), cleanField(), cleanString(), DraftRecord, MAX (+14 more)

### Community 57 - "Community 57"
Cohesion: 0.13
Nodes (18): needsVisitorReply(), REQUEST_STATUSES, clarifyRequest, getMyChatHistory, getMyJourney, historySchema, inputSchema, TrackedChat (+10 more)

### Community 58 - "Community 58"
Cohesion: 0.11
Nodes (12): Route, postgresStore, Row, filePath(), filesystemStore, s3SettingsFromEnv(), derive(), deriveServiceKey() (+4 more)

### Community 59 - "Community 59"
Cohesion: 0.19
Nodes (4): authErr(), BrowserAuth, call(), createBrowserClient()

### Community 60 - "Community 60"
Cohesion: 0.10
Nodes (16): appGradient(), appHue(), BOOT_STORAGE_KEY, BootStore, markBooted(), shouldBoot(), AppIcon(), E20eOsStage() (+8 more)

### Community 61 - "Community 61"
Cohesion: 0.15
Nodes (19): ArchyLauncher(), onToggle(), idleSequence, jokes, sessionStore(), atlasActions, AtlasPuppet(), objects (+11 more)

### Community 62 - "Community 62"
Cohesion: 0.13
Nodes (16): FeatureGate(), PlatformMark(), catalogQueryOptions, getCatalog, parseTerms(), termsText(), ConsultantContact, About() (+8 more)

### Community 63 - "Community 63"
Cohesion: 0.13
Nodes (20): band(), depthFactor(), DESKTOP, desktopPlan(), doorSwing(), FloorPlan, generateFloorPlan(), mirror() (+12 more)

### Community 64 - "Community 64"
Cohesion: 0.12
Nodes (14): AdminResult, affiliatesQueryOptions, listAffiliates, CATALOG_TTL_MS, Entry, signed, SIGNED_URL_REUSE_MS, publishableClient() (+6 more)

### Community 65 - "Community 65"
Cohesion: 0.22
Nodes (12): blobStore(), hmac(), asRole(), guessType(), safeObjectPath(), serveObject(), signature(), signedUrl() (+4 more)

### Community 66 - "Community 66"
Cohesion: 0.22
Nodes (15): CommandPalette(), isTypingTarget(), SearchPage, SiteSearch(), Command, CommandDialog(), CommandEmpty, CommandGroup (+7 more)

### Community 67 - "Community 67"
Cohesion: 0.19
Nodes (16): FeatureOnly(), legacyFileName(), openFrom(), OrbitalPortalStage(), orbitSpot(), MIGRATION_STAGES, TerminalMigrationStage(), clamp() (+8 more)

### Community 68 - "Community 68"
Cohesion: 0.14
Nodes (16): GuardContext, approveIssue, emailNewsletterPreview, getNewsletterPreview, joinNewsletter, manageNewsletter, monthSchema, newsletterAdmin (+8 more)

### Community 69 - "Community 69"
Cohesion: 0.13
Nodes (17): messageTimeKey(), OrderableMessage, orderChatMessages(), SENDER_RANK, Admin, adminClient(), appendMessages(), ASSISTANT_CONTEXT_LIMIT (+9 more)

### Community 70 - "Community 70"
Cohesion: 0.15
Nodes (20): branchGeometry(), buildBranch(), Dir, distanceTo(), fitLabel(), LABEL_FONT, labelWidth(), layoutBoxes() (+12 more)

### Community 71 - "Community 71"
Cohesion: 0.14
Nodes (15): ArchyGuide(), ArchyOpenIntent, archyComparePrompt(), archyContext(), ARCHY_GREETING_MAX, ARCHY_GUIDE_DELAY_RANGE, ARCHY_PITCH_RANGE, ARCHY_RATE_RANGE (+7 more)

### Community 72 - "Community 72"
Cohesion: 0.22
Nodes (17): BrandLogo(), behindSun(), depthIndex(), formatTDays(), formatTMinus(), idHue(), Orbit, orbitLayout() (+9 more)

### Community 73 - "Community 73"
Cohesion: 0.18
Nodes (15): ownedReplay(), RequestResult, submitRequest, normaliseRequest(), IMAGE_TYPES, imageDimensions(), matchesImageSignature(), MAX_ATTACHMENT_BYTES (+7 more)

### Community 74 - "Community 74"
Cohesion: 0.20
Nodes (12): ProductCase(), ProductExercise(), change(), save(), start(), Exercise, exerciseKey(), readExercise() (+4 more)

### Community 75 - "Community 75"
Cohesion: 0.23
Nodes (14): RFC-3986, s3Store(), k(), call(), encodeSegment(), fail(), hmacRaw(), objectUrl() (+6 more)

### Community 76 - "Community 76"
Cohesion: 0.18
Nodes (17): currentTourVisit(), DEFAULT_CONTACT_EMAIL, getPublicContactEmail, recommendTools, isPublicRequestType(), PublicRequestType, contactEmailQuery, hiddenTrap (+9 more)

### Community 77 - "Community 77"
Cohesion: 0.20
Nodes (16): filterCatalog(), localizedSettings(), quarterRanges, buildTechnologyRoadmap(), proposedPhase(), ROADMAP_PHASES, ROADMAP_YEARS, RoadmapPeriod (+8 more)

### Community 78 - "Community 78"
Cohesion: 0.19
Nodes (15): bearer(), crossSite(), handleNeon(), health(), json(), readJson(), requestAuth(), Change (+7 more)

### Community 79 - "Community 79"
Cohesion: 0.15
Nodes (16): ALLOWED_SCHEMAS, arrayLiteral(), Compiled, embeddedName(), encodeValue(), int(), isFilterOp(), OPS (+8 more)

### Community 80 - "Community 80"
Cohesion: 0.16
Nodes (15): CategoriesTab(), Row, toRows(), Choice(), MOBILE_STYLES, Nav, NavigationSettings(), remove() (+7 more)

### Community 81 - "Community 81"
Cohesion: 0.18
Nodes (15): ToolRequestDialog, FieldError(), RequestImages(), Frame(), FrameDescription(), FrameFooter(), FrameHeader(), FrameTitle() (+7 more)

### Community 82 - "Community 82"
Cohesion: 0.18
Nodes (14): checkLimits(), clientIp(), consumeLimits(), hashSubject(), LimitOutcome, noteBudgetUsage(), rateLimitSubjectKey(), SYSTEM_ACTOR_ID (+6 more)

### Community 83 - "Community 83"
Cohesion: 0.31
Nodes (12): JourneyRating(), MetricsPreference(), pending, browserPrivacySignal(), METRICS_OPT_OUT_KEY, METRICS_PREFERENCE_EVENT, metricsAllowed(), metricsOptedOut() (+4 more)

### Community 84 - "Community 84"
Cohesion: 0.22
Nodes (14): getJourneyOverview, recordJourneyEvent, recordJourney(), JOURNEY_EVENTS, JourneyAggregateRow, JourneyEvent, journeyEventSchema, monthlyRequestCount() (+6 more)

### Community 85 - "Community 85"
Cohesion: 0.15
Nodes (7): bearerOf(), createServerClient(), exec(), role(), Options, safeEqual(), fromTable()

### Community 86 - "Community 86"
Cohesion: 0.24
Nodes (14): accentFor(), ACCENTS, deckSettledAt(), easeOut(), FAN_MS, fanPose(), FLIP_GAP_MS, FLIP_MS (+6 more)

### Community 87 - "Community 87"
Cohesion: 0.13
Nodes (12): listen(), textFor(), ARCHY_GREETING_SESSION_KEY, ARCHY_GREETING_VISIBLE_MS, ARCHY_HOP_DELAY_MS, ARCHY_MODEL_WAIT_MS, ARCHY_MUTED_STORAGE_KEY, SessionReader (+4 more)

### Community 88 - "Community 88"
Cohesion: 0.20
Nodes (10): ReplyBody(), Chat, ChatHistory(), when(), Msg, RateChat(), ChatMarkdown(), readVisitorRating (+2 more)

### Community 89 - "Community 89"
Cohesion: 0.21
Nodes (11): defaultFrom(), installResendBridge(), bridged(), Mail, sendMail(), sendSmtp(), sendTestMail(), smtp() (+3 more)

### Community 90 - "Community 90"
Cohesion: 0.25
Nodes (11): testimonialsQueryOptions, Testimonial, TestimonialInput, TESTIMONIALS_URL, testimonialsForProduct(), testimonialsSeo(), testimonialText(), Avatar() (+3 more)

### Community 91 - "Community 91"
Cohesion: 0.17
Nodes (10): readMigrationStatus(), JournalEntry, MigrationStatus, migrationStatus(), ANON, DbRole, SERVICE, serviceRunsAsOwner() (+2 more)

### Community 92 - "Community 92"
Cohesion: 0.26
Nodes (13): openToolRequestInChat(), bestMatch(), CLEAR_MS, cycleMs(), DEFAULT_PROBLEMS, HOLD_MS, problemFor(), scoreProduct() (+5 more)

### Community 93 - "Community 93"
Cohesion: 0.19
Nodes (12): ar, Copy, en, COMMANDS, findProduct(), riyadhNow(), runCommand(), status() (+4 more)

### Community 94 - "Community 94"
Cohesion: 0.35
Nodes (11): AssistantChat(), ask(), expireSession(), live(), save(), startHuman(), stopHuman(), submit() (+3 more)

### Community 95 - "Community 95"
Cohesion: 0.21
Nodes (11): rateLiveChat, RateResult, saveFaqAnswer, cleanStars(), cleanText(), CommonQuestion, commonQuestions(), FAQ_PROMPT_LIMIT (+3 more)

### Community 96 - "Community 96"
Cohesion: 0.28
Nodes (12): aesKey(), decryptSecret(), decryptWith(), deriveSubkey(), encoder, encryptSecret(), fromB64(), isEncrypted() (+4 more)

### Community 97 - "Community 97"
Cohesion: 0.27
Nodes (8): applyNeonEnv(), Env, runtimeDatabaseUrl(), siteUrl(), neonFetch(), withApiSecurityHeaders(), fetch(), selfhostResponse()

### Community 98 - "Community 98"
Cohesion: 0.27
Nodes (3): BlobStore, withContentPackage(), packaged()

### Community 99 - "Community 99"
Cohesion: 0.29
Nodes (9): Catalog, current(), functionCandidates(), FunctionInfo, key(), load(), Relation, relationsFor() (+1 more)

### Community 100 - "Community 100"
Cohesion: 0.31
Nodes (10): FocusDiagram(), column(), shown(), stroke(), FoldersCard(), linkItems(), node(), LinkList() (+2 more)

### Community 101 - "Community 101"
Cohesion: 0.40
Nodes (9): SupportPage(), invalid(), k(), payload(), select(), submit(), text(), tr() (+1 more)

### Community 102 - "Community 102"
Cohesion: 0.36
Nodes (8): composeNotice(), emailSendingConfigured(), notifyCustomer(), RequestNotice, RequestRow, sender(), STATUS_TEXT, statusNeedsNotice()

### Community 103 - "Community 103"
Cohesion: 0.42
Nodes (7): CategoryShare, categoryShares(), donutArcs(), summarize(), WarmGlassSummary, WG_SERIES, WarmGlassStage()

### Community 104 - "Community 104"
Cohesion: 0.29
Nodes (7): AnyClient, AuthApiError, AuthError, createClient(), PostgrestError, registerServerFactory(), SupabaseClient

### Community 106 - "Community 106"
Cohesion: 0.40
Nodes (3): loadTurnstile(), TurnstileApi, TurnstileWidget()

### Community 107 - "Community 107"
Cohesion: 0.53
Nodes (5): enc, encode(), key(), signRetentionPreview(), verifyRetentionPreview()

### Community 110 - "Community 110"
Cohesion: 0.67
Nodes (3): serviceDetails(), key(), label()

### Community 113 - "Community 113"
Cohesion: 0.83
Nodes (3): ReplyRating(), rate(), rateArchyReply

## Knowledge Gaps
- **1 isolated node(s):** `RFC-3986`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 904 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useLanguage()` connect `Community 2` to `Community 0`, `Community 4`, `Community 5`, `Community 6`, `Community 10`, `Community 12`, `Community 13`, `Community 14`, `Community 15`, `Community 16`, `Community 17`, `Community 18`, `Community 19`, `Community 22`, `Community 25`, `Community 28`, `Community 30`, `Community 37`, `Community 43`, `Community 45`, `Community 51`, `Community 55`, `Community 57`, `Community 60`, `Community 61`, `Community 62`, `Community 66`, `Community 67`, `Community 68`, `Community 71`, `Community 72`, `Community 76`, `Community 77`, `Community 81`, `Community 83`, `Community 86`, `Community 88`, `Community 90`, `Community 92`, `Community 94`, `Community 101`, `Community 103`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **What connects `RFC-3986` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.039991754277468566 - nodes in this community are weakly interconnected._
- **Why does `useAdminCopy()` connect `Community 15` to `Community 33`, `Community 66`, `Community 1`, `Community 100`, `Community 2`, `Community 6`, `Community 7`, `Community 11`, `Community 12`, `Community 80`, `Community 19`, `Community 20`, `Community 23`, `Community 26`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.057703081232493 - nodes in this community are weakly interconnected._
- **Why does `Button` connect `Community 12` to `Community 1`, `Community 2`, `Community 4`, `Community 6`, `Community 7`, `Community 10`, `Community 13`, `Community 15`, `Community 16`, `Community 17`, `Community 18`, `Community 19`, `Community 23`, `Community 25`, `Community 26`, `Community 28`, `Community 30`, `Community 33`, `Community 43`, `Community 44`, `Community 45`, `Community 55`, `Community 57`, `Community 61`, `Community 62`, `Community 66`, `Community 68`, `Community 71`, `Community 74`, `Community 76`, `Community 77`, `Community 80`, `Community 81`, `Community 88`, `Community 90`, `Community 94`, `Community 101`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.07473684210526316 - nodes in this community are weakly interconnected._