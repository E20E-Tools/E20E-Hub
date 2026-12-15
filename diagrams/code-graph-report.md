# Graph Report - src  (2026-12-15)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3388 nodes · 10817 edges · 103 communities (98 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 109 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b564fc66`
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
- `keyLabel()` --calls--> `folderLabel()`  [EXTRACTED]
  components/admin/settings-code-map-views.tsx → lib/code-map-graph.ts
- `when()` --calls--> `formatDate()`  [EXTRACTED]
  components/chat-history.tsx → lib/format-date.ts
- `PrivacyPage()` --calls--> `useLanguage()`  [EXTRACTED]
  routes/privacy.tsx → lib/language.tsx
- `Route` --calls--> `pageUrl()`  [EXTRACTED]
  routes/affiliates.tsx → lib/seo.ts
- `Route` --calls--> `pageUrl()`  [EXTRACTED]
  routes/request.tsx → lib/seo.ts

## Import Cycles
- None detected.

## Communities (103 total, 5 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (74): AffiliatesTab(), submit(), Draft, Preview(), slugId(), CategoriesTab(), Row, toRows() (+66 more)

### Community 1 - "Community 1"
Cohesion: 0.04
Nodes (68): cubicPath(), HubBox, hubLink(), hubU(), L2DItem, l2dLayout(), LEGACY_DESKTOP_FILES, LEGACY_FILENAMES (+60 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (68): Chat, ChatHistory(), when(), Msg, RateChat(), GuardContext, ipEmailSubject(), listTourVisits (+60 more)

### Community 3 - "Community 3"
Cohesion: 0.07
Nodes (49): FeatureGate(), PlatformMark(), SiteFooter(), catalogQueryOptions, getCatalog, PublishableClient, localizedSettings(), dictionaries (+41 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (58): ArchyGuide(), ArchyOpenIntent, AssistantChat(), ask(), expireSession(), live(), save(), startHuman() (+50 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (59): openAssistantWindow(), openToolRequestInChat(), EA_LAYERS, EaLayer, explainComparison(), CATEGORY_LAYER, chipWidth(), CYCLE_MS (+51 more)

### Community 6 - "Community 6"
Cohesion: 0.09
Nodes (54): ContentSection(), CustomersSection(), AssistantTab(), Detail(), downloadCsv(), Drawer(), EnterpriseSection(), Filters() (+46 more)

### Community 7 - "Community 7"
Cohesion: 0.08
Nodes (38): CommandPalette(), AdminShell(), Go, ICONS, NavList(), introVideo(), IntroVideoButton(), IntroVideoCard() (+30 more)

### Community 8 - "Community 8"
Cohesion: 0.06
Nodes (50): Diagram, DIAGRAMS, newTab, SERVICE_LABEL, SKILLS, SOURCE_LABEL, STATUS_KEY, useOpenDiagram() (+42 more)

### Community 9 - "Community 9"
Cohesion: 0.05
Nodes (60): save(), remove(), submit(), save(), save(), save(), save(), activityQuerySchema (+52 more)

### Community 10 - "Community 10"
Cohesion: 0.06
Nodes (50): HeaderBrandLogo(), choices, LanguageSwitcher(), CompareTray(), isActivePath(), MAIN_NAV, NavItem, SEARCH_PAGES (+42 more)

### Community 11 - "Community 11"
Cohesion: 0.07
Nodes (45): ArchyLibrary(), TestCase, ArchyOperations(), NewsletterPreview(), ProductQuality(), QualityField, AI_PRESETS, AiDraft (+37 more)

### Community 12 - "Community 12"
Cohesion: 0.10
Nodes (47): FactList(), HelpLinks(), Interactive(), Island(), JourneyLayout(), Lang, LayoutProps, MissionLayout() (+39 more)

### Community 13 - "Community 13"
Cohesion: 0.07
Nodes (41): fill(), fill2(), appGradient(), appHue(), BOOT_STORAGE_KEY, BootStore, markBooted(), shouldBoot() (+33 more)

### Community 14 - "Community 14"
Cohesion: 0.07
Nodes (37): ProductMotion(), Toaster(), ToasterProps, defaultDesignTheme, getLanguageCookie, savedLanguage(), Direction, directionOf() (+29 more)

### Community 15 - "Community 15"
Cohesion: 0.07
Nodes (49): Db, issueTourVisitToken(), recordTourSupport(), secret(), tourVisitorIdentity(), verifyTourVisitToken(), AccessPayload, b64u() (+41 more)

### Community 16 - "Community 16"
Cohesion: 0.08
Nodes (44): AcquisitionGuidePanel(), toggle(), AcquisitionGuide, acquisitionGuide(), salesMailto(), allowed(), BeneficiaryDetails, beneficiaryDetailsSchema (+36 more)

### Community 17 - "Community 17"
Cohesion: 0.06
Nodes (38): ALL_CATEGORIES, ASSET_BUCKET, fallbackCatalog, filterCatalog(), FilterChip, FontChoice, fontChoices, fontsHref() (+30 more)

### Community 18 - "Community 18"
Cohesion: 0.09
Nodes (43): AREA_LABELS, AreaChips(), AreaDetail(), AreaDiagram(), size(), CardBoundary, CodeChecksCard, CodeMapView() (+35 more)

### Community 19 - "Community 19"
Cohesion: 0.09
Nodes (44): boxFaces(), P(), buildingFor(), BuildingKind, BuildingSpec, cityBounds(), Footprint, GPt (+36 more)

### Community 20 - "Community 20"
Cohesion: 0.13
Nodes (42): AdminAttrs, adminCreateUser(), adminDeleteUser(), adminGetUserById(), adminListUsers(), adminUpdateUserById(), allowAttempt(), AuthError (+34 more)

### Community 21 - "Community 21"
Cohesion: 0.09
Nodes (36): BrandLogo(), maskableNow(), Box, CHIP_CODE_MAX, chipCode(), CircuitLayout, circuitLayout(), desktopLayout() (+28 more)

### Community 22 - "Community 22"
Cohesion: 0.11
Nodes (40): areaName(), Branch(), BundleView(), cached(), clip(), ClusterView(), CodeChecksCard(), COLOURED (+32 more)

### Community 23 - "Community 23"
Cohesion: 0.08
Nodes (36): TeamTrials(), refresh(), TrialCard(), fail(), label(), remote(), save(), TrialBrief() (+28 more)

### Community 24 - "Community 24"
Cohesion: 0.06
Nodes (3): clean(), QueryBuilder, rpcCall()

### Community 25 - "Community 25"
Cohesion: 0.07
Nodes (32): RequestIdentity, resolveRequestIdentity(), verifiedRequestAccount(), ownedReplay(), RequestResult, submitRequest, needsVisitorReply(), normaliseRequest() (+24 more)

### Community 26 - "Community 26"
Cohesion: 0.12
Nodes (32): DashboardSection(), Kpi(), MiniList(), Row(), FaqReplies(), CustomerFunnel(), WeeklyFunnel(), beep() (+24 more)

### Community 27 - "Community 27"
Cohesion: 0.09
Nodes (36): flapGlyph(), hasArabic(), splitFlapUnits(), branchGeometry(), buildBranch(), Dir, distanceTo(), fitLabel() (+28 more)

### Community 28 - "Community 28"
Cohesion: 0.08
Nodes (34): SEARCH_GLOBAL_BUCKET, SEARCH_GLOBAL_DAY_LIMIT, SEARCH_IP_DAY_LIMIT, SemanticSearchResult, embeddingModel(), indexedDocs(), queryCache, queryVector() (+26 more)

### Community 29 - "Community 29"
Cohesion: 0.09
Nodes (29): draftFrom(), Editor(), emptyDraft(), Errors, ProductDraft, ProductsTab(), folderKey(), ImagePicker() (+21 more)

### Community 30 - "Community 30"
Cohesion: 0.09
Nodes (36): Policy, cleanup(), save(), show(), SettingsHistory(), restore(), show(), admin() (+28 more)

### Community 31 - "Community 31"
Cohesion: 0.12
Nodes (35): CopyDecision(), copy(), Decision, Item, SavedDecisions(), SaveDecision(), TeamTrial(), FeatureOnly() (+27 more)

### Community 32 - "Community 32"
Cohesion: 0.07
Nodes (20): CircuitCoreThumb(), GalaxyThumb(), E20eOsThumb(), EaLayersThumb(), MetropolisThumb(), FlipDeckThumb(), LegacyDigitalThumb(), BlueprintThumb() (+12 more)

### Community 33 - "Community 33"
Cohesion: 0.10
Nodes (34): importModels(), save(), createSupabaseAdminClient(), createSupabaseFetch(), isNewSupabaseApiKey(), aiConfigSchema, AiSettingsView, AiSpeed (+26 more)

### Community 34 - "Community 34"
Cohesion: 0.08
Nodes (31): Hotspots(), areaGraph(), byWeight(), AreaLink, areaOf(), AreaSummary, buildGraph(), byDistance() (+23 more)

### Community 35 - "Community 35"
Cohesion: 0.11
Nodes (30): VisitTracker(), pending, startBrowserTourVisit(), startTourVisit, updateTourVisit, TOUR_VISIT_SESSION, TourVisit, tourVisitPatch() (+22 more)

### Community 36 - "Community 36"
Cohesion: 0.09
Nodes (27): attachSupabaseAuth, BodyTooLargeError, bodyTooLargeResponse, isBodyTooLarge(), limitRequestBody(), MAX_BODY_BYTES, tooLarge(), consumeLastCapturedError() (+19 more)

### Community 37 - "Community 37"
Cohesion: 0.09
Nodes (31): formatLaunchDate(), band(), depthFactor(), DESKTOP, desktopPlan(), doorSwing(), FloorPlan, generateFloorPlan() (+23 more)

### Community 38 - "Community 38"
Cohesion: 0.10
Nodes (26): ChatProductPage(), ProductCase(), ProductExercise(), change(), save(), start(), Exercise, exerciseKey() (+18 more)

### Community 39 - "Community 39"
Cohesion: 0.09
Nodes (28): dashboardQuery, Frame(), NotAdminScreen(), SIGN_IN_COOLDOWN_MS, SIGN_IN_MAX_FAILURES, SignInScreen(), DirtyProvider(), getAdminAccess (+20 more)

### Community 40 - "Community 40"
Cohesion: 0.08
Nodes (28): buildCodeMap(), CODE_EXTENSIONS, CODE_MAP_COMPONENTS, CODE_MAP_KINDS, CODE_MAP_VERSION, CodeflowEnvelope, CodeMapComponent, CodeMapEdge (+20 more)

### Community 41 - "Community 41"
Cohesion: 0.09
Nodes (23): Testimonial, TestimonialInput, testimonialInputSchema, TESTIMONIALS_URL, testimonialsForProduct(), testimonialsSeo(), testimonialText(), useFeature() (+15 more)

### Community 42 - "Community 42"
Cohesion: 0.10
Nodes (20): RFC-3986, Route, postgresStore, Row, filesystemStore, s3SettingsFromEnv(), s3Store(), k() (+12 more)

### Community 43 - "Community 43"
Cohesion: 0.15
Nodes (32): getWaitlistCount, joinNewsletter, manageNewsletter, newsletterPreferences, addUpdate(), approveEditorial(), configured(), confirmation() (+24 more)

### Community 44 - "Community 44"
Cohesion: 0.23
Nodes (10): TableInfo, castType(), CompileError, Compiler, ident(), parseList(), parseSelect(), splitTop() (+2 more)

### Community 45 - "Community 45"
Cohesion: 0.12
Nodes (25): supabaseAdmin, joinWaitlist, LimitRule, authoritativeFeatureState(), serverFeatureEnabled(), Feature, features, issueCompletion (+17 more)

### Community 46 - "Community 46"
Cohesion: 0.13
Nodes (27): ARCHY_TOUR_HAND, ARCHY_TOUR_KEY, ARCHY_TOUR_MS, ARCHY_TOUR_PHASES, ARCHY_TOUR_SCALE, ARCHY_TOUR_SPEECH_CAP_MS, archyTour, archyTourNeedsRewind() (+19 more)

### Community 47 - "Community 47"
Cohesion: 0.12
Nodes (22): Options, CatalogLookup, executeSpec(), liveCatalog, parseData(), PgError, statusFor(), AuthErr (+14 more)

### Community 48 - "Community 48"
Cohesion: 0.14
Nodes (27): chatInstructions(), chatSchema, ChatTurn, chatWithAssistant(), citeAnswer(), instructions(), liveCatalog(), localRecommendation() (+19 more)

### Community 49 - "Community 49"
Cohesion: 0.08
Nodes (27): AMOUNT_RANGES, base, CURRENCIES, FINANCIAL_KINDS, HOURS, httpsLink, OFFER_STATUSES, OFFER_TYPES (+19 more)

### Community 50 - "Community 50"
Cohesion: 0.17
Nodes (25): Composition, f(), gridComposition(), khatam(), KHATAM_RATIO, P, pointedArch(), polygon() (+17 more)

### Community 51 - "Community 51"
Cohesion: 0.11
Nodes (14): ArchyActions, finishArchyClip(), playArchyClip(), archyGestureClips(), Pose, poses, createArchyRig(), Finish (+6 more)

### Community 52 - "Community 52"
Cohesion: 0.08
Nodes (27): CodeMapViewsCard(), keyLabel(), CodeMapKind, CheckId, CodeCheck, ColorBy, colorScale(), FlowLink (+19 more)

### Community 53 - "Community 53"
Cohesion: 0.09
Nodes (23): AdminActivityRow, AiMessageRow, listAssistantReplies, toAssistantReplyRow(), ACTIVITY_GROUPS, activityCsv(), ActivityGroup, AiUsageView (+15 more)

### Community 54 - "Community 54"
Cohesion: 0.09
Nodes (23): archyPage(), ArchyPage, contextForAnswer(), kinds, pagePrompts(), pages, AssistantChallenge, AssistantRegistration (+15 more)

### Community 55 - "Community 55"
Cohesion: 0.15
Nodes (25): FormTermsNote(), RequestReceipt(), currentTourVisit(), currentVisitorAccess(), metricsAllowed(), trackProductEvent(), recommendTools, isPublicRequestType() (+17 more)

### Community 56 - "Community 56"
Cohesion: 0.13
Nodes (22): bearer(), crossSite(), handleNeon(), health(), json(), readJson(), requestAuth(), Change (+14 more)

### Community 57 - "Community 57"
Cohesion: 0.11
Nodes (23): Catalog, current(), functionCandidates(), FunctionInfo, key(), load(), Relation, relationsFor() (+15 more)

### Community 58 - "Community 58"
Cohesion: 0.10
Nodes (19): createSupabaseFetch(), isNewSupabaseApiKey(), requireSupabaseAuth, CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema (+11 more)

### Community 59 - "Community 59"
Cohesion: 0.16
Nodes (14): DirtyContext, Request, useConfirm(), AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter() (+6 more)

### Community 60 - "Community 60"
Cohesion: 0.10
Nodes (23): productScreenshotsQuery(), Copy, pageUrl(), shareImageMeta(), getMyChatHistory, Route, Route, Route (+15 more)

### Community 61 - "Community 61"
Cohesion: 0.18
Nodes (22): along(), AUTO_START_MS, backgroundMix(), corePoint(), elastic(), fileSlots(), FIX_TOTAL_MS, FixPhase (+14 more)

### Community 62 - "Community 62"
Cohesion: 0.14
Nodes (19): toHex(), CustomizeSettings(), color(), onSave(), Drafts, formatSize(), fromCatalog(), readDesignColors() (+11 more)

### Community 63 - "Community 63"
Cohesion: 0.14
Nodes (20): listen(), textFor(), ArchyLauncher(), onToggle(), idleSequence, jokes, sessionStore(), AtlasPuppet() (+12 more)

### Community 64 - "Community 64"
Cohesion: 0.22
Nodes (12): blobStore(), hmac(), asRole(), guessType(), safeObjectPath(), serveObject(), signature(), signedUrl() (+4 more)

### Community 65 - "Community 65"
Cohesion: 0.22
Nodes (4): authErr(), BrowserAuth, call(), send()

### Community 66 - "Community 66"
Cohesion: 0.18
Nodes (14): applyNeonEnv(), Env, runtimeDatabaseUrl(), siteUrl(), neonFetch(), withApiSecurityHeaders(), fetch(), filePath() (+6 more)

### Community 67 - "Community 67"
Cohesion: 0.17
Nodes (18): AdminResult, AffiliateRow, affiliatesQueryOptions, listAffiliates, buildCatalog(), getProductScreenshots, optimizedImage(), publishableClient() (+10 more)

### Community 68 - "Community 68"
Cohesion: 0.11
Nodes (12): assistantRegistrationSchema, ContactInfo, contactInfoSchema, validateRestore(), DEFAULT_TERMS_AR, DEFAULT_TERMS_EN, TERMS_MAX, TermsBlock (+4 more)

### Community 69 - "Community 69"
Cohesion: 0.12
Nodes (9): Channel, createBrowserClient(), AnyClient, AuthApiError, AuthError, createClient(), PostgrestError, registerServerFactory() (+1 more)

### Community 70 - "Community 70"
Cohesion: 0.16
Nodes (11): Draft, Faq, FeedbackSection(), key, load(), Rating, Stars(), Label (+3 more)

### Community 71 - "Community 71"
Cohesion: 0.18
Nodes (16): FieldError(), RequestImages(), Frame(), FrameDescription(), FrameFooter(), FrameHeader(), FrameTitle(), hiddenTrap (+8 more)

### Community 72 - "Community 72"
Cohesion: 0.17
Nodes (15): saveThemeCustomization, isDesignThemeId(), assetPath, cardRules(), clamp(), compactCustomization(), CUSTOM_COLOR_TOKENS, CustomColorToken (+7 more)

### Community 73 - "Community 73"
Cohesion: 0.15
Nodes (13): RequestDraftControls(), RequestReview(), Receipt, DEFAULT_CONTACT_EMAIL, getPublicContactEmail, DraftStatus, PUBLIC_REQUEST_TYPES, PublicRequestType (+5 more)

### Community 74 - "Community 74"
Cohesion: 0.20
Nodes (10): authenticateCronRequest(), noStore, Route, runArchitectureSnapshot(), Route, runDailyCleanup(), Route, noStore (+2 more)

### Community 75 - "Community 75"
Cohesion: 0.21
Nodes (14): DesignThemeId, fontsHrefFor(), themeFontsHref(), themeMeta(), PREVIEW_PARAM, PREVIEW_STORAGE_KEY, previewUrl(), resolvePreviewTheme() (+6 more)

### Community 76 - "Community 76"
Cohesion: 0.22
Nodes (14): getJourneyOverview, recordJourneyEvent, recordJourney(), JOURNEY_EVENTS, JourneyAggregateRow, JourneyEvent, journeyEventSchema, monthlyRequestCount() (+6 more)

### Community 77 - "Community 77"
Cohesion: 0.18
Nodes (15): cleanField(), cleanString(), DraftRecord, MAX, NON_SENSITIVE, parseRequestDraft(), PERSONAL, requestDraftKey() (+7 more)

### Community 78 - "Community 78"
Cohesion: 0.24
Nodes (14): accentFor(), ACCENTS, deckSettledAt(), easeOut(), FAN_MS, fanPose(), FLIP_GAP_MS, FLIP_MS (+6 more)

### Community 79 - "Community 79"
Cohesion: 0.30
Nodes (11): JourneyRating(), MetricsPreference(), eventStorageKey(), pending, browserPrivacySignal(), METRICS_OPT_OUT_KEY, METRICS_PREFERENCE_EVENT, metricsOptedOut() (+3 more)

### Community 80 - "Community 80"
Cohesion: 0.21
Nodes (11): defaultFrom(), installResendBridge(), bridged(), Mail, sendMail(), sendSmtp(), sendTestMail(), smtp() (+3 more)

### Community 81 - "Community 81"
Cohesion: 0.19
Nodes (9): clamp(), DiagramDownload, DiagramViewer(), onKeyDown(), onPointerDown(), onPointerMove(), pair(), DiagramViewerSource (+1 more)

### Community 82 - "Community 82"
Cohesion: 0.14
Nodes (13): AnimationIntensity, DESIGN_THEME_IDS, DESIGN_THEMES, DesignThemeMeta, DesignThemeSetting, FONT_FAMILIES, INTENSITY_SCALE, PRODUCT_LAYOUT_META (+5 more)

### Community 83 - "Community 83"
Cohesion: 0.17
Nodes (9): ARCHY_GREETING_SESSION_KEY, ARCHY_GREETING_VISIBLE_MS, ARCHY_HOP_DELAY_MS, ARCHY_MODEL_WAIT_MS, ARCHY_MUTED_STORAGE_KEY, SessionReader, SessionWriter, ArchySpeechStatus (+1 more)

### Community 84 - "Community 84"
Cohesion: 0.26
Nodes (9): StageProps, THEME_STAGES, CategoryShare, categoryShares(), donutArcs(), summarize(), WarmGlassSummary, WG_SERIES (+1 more)

### Community 85 - "Community 85"
Cohesion: 0.24
Nodes (8): atlasActions, objects, Companion(), Props, FamilyFilms(), WatchFilm(), WatchProps, WelcomeScene()

### Community 86 - "Community 86"
Cohesion: 0.18
Nodes (10): ARCHY_GREETING_MAX, ARCHY_GUIDE_DELAY_RANGE, ARCHY_PITCH_RANGE, ARCHY_RATE_RANGE, archyGreetingSchema, ArchyGreetingSettings, ArchyRoute, clamp() (+2 more)

### Community 87 - "Community 87"
Cohesion: 0.21
Nodes (7): clientIp(), schema, token, TrialCommand, TrialReply, TrialResponse, handleFeedback()

### Community 88 - "Community 88"
Cohesion: 0.17
Nodes (4): SEEDED_SITE_LOGO, THEME_ART, ThemeArt, themedImage()

### Community 89 - "Community 89"
Cohesion: 0.18
Nodes (4): CATALOG_TTL_MS, Entry, signed, SIGNED_URL_REUSE_MS

### Community 90 - "Community 90"
Cohesion: 0.27
Nodes (3): BlobStore, withContentPackage(), packaged()

### Community 91 - "Community 91"
Cohesion: 0.31
Nodes (9): addRequestReply, composeNotice(), emailSendingConfigured(), notifyCustomer(), RequestNotice, RequestRow, sender(), STATUS_TEXT (+1 more)

### Community 92 - "Community 92"
Cohesion: 0.40
Nodes (9): SupportPage(), invalid(), k(), payload(), select(), submit(), text(), tr() (+1 more)

### Community 93 - "Community 93"
Cohesion: 0.25
Nodes (4): bearerOf(), createServerClient(), exec(), role()

### Community 94 - "Community 94"
Cohesion: 0.29
Nodes (3): ABOUT_IMAGE_URL, ABOUT_PATH_URL, ABOUT_STEPS_URL

### Community 95 - "Community 95"
Cohesion: 0.43
Nodes (4): readMigrationStatus(), JournalEntry, MigrationStatus, migrationStatus()

### Community 96 - "Community 96"
Cohesion: 0.43
Nodes (6): clamp(), crossAt(), SLOTS, TimeScannerStage(), fromPointer(), onKey()

### Community 97 - "Community 97"
Cohesion: 0.33
Nodes (5): save(), lines(), validate(), productSchema, isPublicationDate()

## Knowledge Gaps
- **1 isolated node(s):** `RFC-3986`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 898 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useLanguage()` connect `Community 3` to `Community 0`, `Community 1`, `Community 2`, `Community 4`, `Community 5`, `Community 6`, `Community 7`, `Community 10`, `Community 12`, `Community 13`, `Community 14`, `Community 16`, `Community 17`, `Community 19`, `Community 21`, `Community 25`, `Community 26`, `Community 27`, `Community 31`, `Community 37`, `Community 38`, `Community 41`, `Community 43`, `Community 49`, `Community 50`, `Community 55`, `Community 60`, `Community 61`, `Community 63`, `Community 70`, `Community 71`, `Community 73`, `Community 75`, `Community 78`, `Community 79`, `Community 84`, `Community 92`, `Community 96`?**
  _High betweenness centrality (0.101) - this node is a cross-community bridge._
- **What connects `RFC-3986` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05371836671324329 - nodes in this community are weakly interconnected._
- **Why does `useAdminCopy()` connect `Community 6` to `Community 0`, `Community 34`, `Community 3`, `Community 70`, `Community 7`, `Community 8`, `Community 39`, `Community 11`, `Community 16`, `Community 81`, `Community 18`, `Community 52`, `Community 22`, `Community 62`, `Community 26`, `Community 59`, `Community 29`, `Community 30`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._
- **Why does `Button` connect `Community 26` to `Community 0`, `Community 2`, `Community 3`, `Community 4`, `Community 6`, `Community 7`, `Community 8`, `Community 10`, `Community 11`, `Community 12`, `Community 14`, `Community 16`, `Community 17`, `Community 23`, `Community 25`, `Community 29`, `Community 30`, `Community 31`, `Community 38`, `Community 39`, `Community 41`, `Community 43`, `Community 45`, `Community 49`, `Community 55`, `Community 59`, `Community 60`, `Community 62`, `Community 63`, `Community 70`, `Community 71`, `Community 73`, `Community 81`, `Community 92`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.04561101549053356 - nodes in this community are weakly interconnected._