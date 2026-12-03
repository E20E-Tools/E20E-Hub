# Graph Report - src  (2026-12-03)

## Corpus Check
- Large corpus: 580 files · ~367,246 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder.

## Summary
- 3111 nodes · 10183 edges · 91 communities (87 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 96 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Admin content editors
- Routes & API endpoints
- Transformation stage themes
- Semantic search & AI
- Archy guide & assistant chat
- Admin server functions
- Navigation, footer & features
- Admin dashboard & KPIs
- EA layers & chaos themes
- Catalog & Archy settings
- Discovery & acquisition guide
- Archy library & quality
- Live chat
- Work assistant & rate limits
- My tools & comparison
- Admin sections
- AI model settings & recommend
- Language & root layout
- Supabase integration & auth
- Assistant gate & server keys
- Roadmap & about assets
- Product pages & blueprints
- themes/ea-metropolis (small)
- selfhost/server (small)
- components/ui (small)
- selfhost/supabase-js (small)
- components/admin (small)
- lib (small)
- themes/e20e-os (small)
- themes/transformation-metro (small)
- lib (small)
- lib (small)
- themes/flip-deck (small)
- lib (small)
- themes/ea-metropolis (small)
- lib (small)
- routes (small)
- components/product-layouts (small)
- lib (small)
- lib (small)
- selfhost/supabase-js (small)
- routes (small)
- components (small)
- selfhost/server (small)
- lib (small)
- lib (small)
- lib (small)
- components (small)
- routes (small)
- selfhost/supabase-js (small)
- themes/digital-mashrabiya (small)
- selfhost/neon (small)
- lib (small)
- selfhost/server (small)
- lib (small)
- themes/living-blueprint (small)
- themes/e20e-galaxy (small)
- routes (small)
- selfhost/server (small)
- selfhost/server (small)
- components/admin (small)
- selfhost/neon (small)
- lib (small)
- lib (small)
- lib (small)
- components (small)
- lib (small)
- themes/particle-forge (small)
- lib (small)
- lib (small)
- selfhost/server (small)
- themes/problem-to-tool (small)
- routes (small)
- lib (small)
- . (small)
- lib (small)
- selfhost/server (small)
- lib (small)
- lib (small)
- routes (small)
- selfhost/server (small)
- lib (small)
- themes (small)
- . (small)
- selfhost/server (small)
- selfhost/supabase-js (small)
- components/admin (small)
- themes/transformation-board (small)
- components/admin (small)
- components/admin (small)
- selfhost/server (small)

## God Nodes (most connected - your core abstractions)
1. `useLanguage()` - 180 edges
2. `Button` - 177 edges
3. `useAdminCopy()` - 117 edges
4. `cn()` - 71 edges
5. `Input` - 58 edges
6. `fill()` - 54 edges
7. `Card()` - 49 edges
8. `AssistantChat()` - 42 edges
9. `QueryBuilder` - 41 edges
10. `dictionaries` - 40 edges

## Surprising Connections (you probably didn't know these)
- `when()` --calls--> `formatDate()`  [EXTRACTED]
  components/chat-history.tsx → lib/format-date.ts
- `CommandSeparator` --calls--> `cn()`  [EXTRACTED]
  components/ui/command.tsx → lib/utils.ts
- `CommandShortcut()` --calls--> `cn()`  [EXTRACTED]
  components/ui/command.tsx → lib/utils.ts
- `next()` --calls--> `trackJourney()`  [EXTRACTED]
  routes/discover.tsx → lib/journey-client.ts
- `PrivacyPage()` --calls--> `useLanguage()`  [EXTRACTED]
  routes/privacy.tsx → lib/language.tsx

## Import Cycles
- None detected.

## Communities (91 total, 4 thin omitted)

### Community 0 - "Admin content editors"
Cohesion: 0.05
Nodes (78): Draft, CategoriesTab(), Row, toRows(), Policy, PolicyRow(), RetentionManagement(), Appearance (+70 more)

### Community 1 - "Routes & API endpoints"
Cohesion: 0.03
Nodes (89): authenticateCronRequest(), ALL_CATEGORIES, pageUrl(), SITE_ORIGIN, shareImageMeta(), getRouter(), requestNonce(), Route (+81 more)

### Community 2 - "Transformation stage themes"
Cohesion: 0.04
Nodes (74): Box, CHIP_CODE_MAX, CircuitLayout, circuitLayout(), desktopLayout(), hTrace(), mobileLayout(), row() (+66 more)

### Community 3 - "Semantic search & AI"
Cohesion: 0.05
Nodes (57): CommandPalette(), introVideo(), IntroVideoButton(), IntroVideoCard(), IntroVideoDialog(), Shot, isTypingTarget(), SearchPage (+49 more)

### Community 4 - "Archy guide & assistant chat"
Cohesion: 0.06
Nodes (58): ArchyGuide(), ArchyOpenIntent, AssistantChat(), ask(), expireSession(), live(), save(), startHuman() (+50 more)

### Community 5 - "Admin server functions"
Cohesion: 0.04
Nodes (69): save(), save(), lines(), remove(), validate(), change(), change(), submit() (+61 more)

### Community 6 - "Navigation, footer & features"
Cohesion: 0.06
Nodes (52): choices, LanguageSwitcher(), SiteFooter(), isActivePath(), MAIN_NAV, NavItem, SEARCH_PAGES, showsIntroVideo() (+44 more)

### Community 7 - "Admin dashboard & KPIs"
Cohesion: 0.07
Nodes (43): dashboardQuery, DashboardSection(), Kpi(), MiniList(), Row(), FaqReplies(), Draft, Faq (+35 more)

### Community 8 - "EA layers & chaos themes"
Cohesion: 0.09
Nodes (51): EA_LAYERS, EaLayer, fill2(), CATEGORY_LAYER, chipWidth(), CYCLE_MS, explodeAt(), groupByLayer() (+43 more)

### Community 9 - "Catalog & Archy settings"
Cohesion: 0.06
Nodes (48): featureFlagsSchema, ARCHY_GREETING_MAX, ARCHY_GUIDE_DELAY_RANGE, ARCHY_PITCH_RANGE, ARCHY_RATE_RANGE, archyGreetingSchema, ArchyGreetingSettings, ArchyRoute (+40 more)

### Community 10 - "Discovery & acquisition guide"
Cohesion: 0.08
Nodes (48): AcquisitionGuidePanel(), AcquisitionGuide, acquisitionGuide(), salesMailto(), archoneLaunchLabel(), allowed(), BeneficiaryDetails, DISCOVERY_GOALS (+40 more)

### Community 11 - "Archy library & quality"
Cohesion: 0.07
Nodes (43): ArchyLibrary(), TestCase, ArchyOperations(), EVENT_LABELS, JourneyOverview(), NewsletterPreview(), ProductQuality(), QualityField (+35 more)

### Community 12 - "Live chat"
Cohesion: 0.06
Nodes (43): Chat, ChatHistory(), when(), Msg, RateChat(), GuardContext, deleteFaqAnswer, rateLiveChat (+35 more)

### Community 13 - "Work assistant & rate limits"
Cohesion: 0.07
Nodes (43): IssueEditor(), CloudOption(), useWorkPolicy(), AskRecords(), search(), blank, Card, cardSchema (+35 more)

### Community 14 - "My tools & comparison"
Cohesion: 0.10
Nodes (43): CopyDecision(), copy(), Decision, Item, SavedDecisions(), SaveDecision(), TeamTrial(), FeatureOnly() (+35 more)

### Community 15 - "Admin sections"
Cohesion: 0.13
Nodes (41): ContentSection(), CustomersSection(), AssistantTab(), Detail(), downloadCsv(), Drawer(), EnterpriseSection(), Filters() (+33 more)

### Community 16 - "AI model settings & recommend"
Cohesion: 0.09
Nodes (47): importModels(), save(), aiConfigSchema, AiSettingsView, AiSpeed, applyChatEngine, getAiSettings, listOpenAiModels (+39 more)

### Community 17 - "Language & root layout"
Cohesion: 0.08
Nodes (34): ProductMotion(), Toaster(), ToasterProps, fontsHref(), isKnownFont(), siteFontStack(), themeCss(), defaultDesignTheme (+26 more)

### Community 18 - "Supabase integration & auth"
Cohesion: 0.07
Nodes (37): createSupabaseFetch(), isNewSupabaseApiKey(), requireSupabaseAuth, createSupabaseAdminClient(), createSupabaseFetch(), isNewSupabaseApiKey(), supabaseAdmin, CompositeTypes (+29 more)

### Community 19 - "Assistant gate & server keys"
Cohesion: 0.08
Nodes (44): Db, issueTourVisitToken(), recordTourSupport(), secret(), tourVisitorIdentity(), verifyTourVisitToken(), AccessPayload, b64u() (+36 more)

### Community 20 - "Roadmap & about assets"
Cohesion: 0.07
Nodes (29): PlatformMark(), ABOUT_IMAGE_URL, ABOUT_PATH_URL, ABOUT_STEPS_URL, filterCatalog(), catalogQueryOptions, localizedProduct(), quarterRanges (+21 more)

### Community 21 - "Product pages & blueprints"
Cohesion: 0.12
Nodes (35): ChatProductPage(), RequestImages(), ar, en, fill(), useLanguage(), Product, chipCode() (+27 more)

### Community 22 - "themes/ea-metropolis (small)"
Cohesion: 0.09
Nodes (43): boxFaces(), P(), buildingFor(), BuildingKind, BuildingSpec, cityBounds(), Footprint, GPt (+35 more)

### Community 23 - "selfhost/server (small)"
Cohesion: 0.13
Nodes (41): AdminAttrs, adminCreateUser(), adminDeleteUser(), adminGetUserById(), adminListUsers(), adminUpdateUserById(), allowAttempt(), AuthError (+33 more)

### Community 24 - "components/ui (small)"
Cohesion: 0.10
Nodes (26): AdminShell(), ICONS, NavList(), Request, useConfirm(), AlertDialogAction, AlertDialogCancel, AlertDialogContent (+18 more)

### Community 25 - "selfhost/supabase-js (small)"
Cohesion: 0.06
Nodes (3): clean(), QueryBuilder, rpcCall()

### Community 26 - "components/admin (small)"
Cohesion: 0.09
Nodes (31): draftFrom(), Editor(), emptyDraft(), Errors, ProductDraft, ProductsTab(), folderKey(), ImagePicker() (+23 more)

### Community 27 - "lib (small)"
Cohesion: 0.08
Nodes (39): cleanup(), save(), show(), restore(), show(), admin(), cleanupRetention, getApplicationHealth (+31 more)

### Community 28 - "themes/e20e-os (small)"
Cohesion: 0.08
Nodes (30): appGradient(), appHue(), BOOT_STORAGE_KEY, BootStore, markBooted(), shouldBoot(), AppIcon(), E20eOsStage() (+22 more)

### Community 29 - "themes/transformation-metro (small)"
Cohesion: 0.09
Nodes (36): flapGlyph(), hasArabic(), splitFlapUnits(), branchGeometry(), buildBranch(), Dir, distanceTo(), fitLabel() (+28 more)

### Community 30 - "lib (small)"
Cohesion: 0.12
Nodes (37): joinNewsletter, manageNewsletter, monthSchema, newsletterPreferences, prefsSchema, productIdSchema, waitlistInputSchema, addUpdate() (+29 more)

### Community 31 - "lib (small)"
Cohesion: 0.09
Nodes (30): TeamTrials(), refresh(), TrialCard(), fail(), label(), remote(), save(), TrialBrief() (+22 more)

### Community 32 - "themes/flip-deck (small)"
Cohesion: 0.11
Nodes (30): accentFor(), ACCENTS, deckSettledAt(), easeOut(), FAN_MS, fanPose(), FLIP_GAP_MS, FLIP_MS (+22 more)

### Community 33 - "lib (small)"
Cohesion: 0.09
Nodes (27): attachSupabaseAuth, BodyTooLargeError, bodyTooLargeResponse, isBodyTooLarge(), limitRequestBody(), MAX_BODY_BYTES, tooLarge(), consumeLastCapturedError() (+19 more)

### Community 34 - "themes/ea-metropolis (small)"
Cohesion: 0.07
Nodes (19): CircuitCoreThumb(), GalaxyThumb(), E20eOsThumb(), EaLayersThumb(), MetropolisThumb(), FlipDeckThumb(), LegacyDigitalThumb(), BlueprintThumb() (+11 more)

### Community 35 - "lib (small)"
Cohesion: 0.09
Nodes (29): AssistantTurn, Admin, adminClient(), appendMessages(), ASSISTANT_CONTEXT_LIMIT, ContextRow, openChatContext(), openChatFor() (+21 more)

### Community 36 - "routes (small)"
Cohesion: 0.09
Nodes (26): beep(), useLiveChatAlerts(), Frame(), NotAdminScreen(), SIGN_IN_COOLDOWN_MS, SIGN_IN_MAX_FAILURES, SignInScreen(), DirtyProvider() (+18 more)

### Community 37 - "components/product-layouts (small)"
Cohesion: 0.15
Nodes (27): FactList(), HelpLinks(), Interactive(), Island(), JourneyLayout(), Lang, LayoutProps, MissionLayout() (+19 more)

### Community 38 - "lib (small)"
Cohesion: 0.13
Nodes (27): VisitTracker(), pending, startBrowserTourVisit(), listTourVisits, startTourVisit, updateTourVisit, TOUR_VISIT_SESSION, TourVisit (+19 more)

### Community 39 - "lib (small)"
Cohesion: 0.09
Nodes (25): Database, ipEmailSubject(), archyPage(), AssistantChallenge, AssistantRegistration, AssistantResult, CHALLENGE_IP_HOURLY_LIMIT, CHALLENGE_REUSE_WINDOW_SECONDS (+17 more)

### Community 40 - "selfhost/supabase-js (small)"
Cohesion: 0.13
Nodes (6): authErr(), BrowserAuth, call(), Channel, createBrowserClient(), send()

### Community 41 - "routes (small)"
Cohesion: 0.12
Nodes (24): FormTermsNote(), Receipt, RequestReceipt(), isDesignThemeId(), ServiceKind, ConsultantContact, consultantContact(), whatsappUrl() (+16 more)

### Community 42 - "components (small)"
Cohesion: 0.11
Nodes (22): ProductCase(), ProductExercise(), change(), save(), start(), Exercise, exerciseKey(), readExercise() (+14 more)

### Community 43 - "selfhost/server (small)"
Cohesion: 0.12
Nodes (19): RFC-3986, postgresStore, Row, filesystemStore, s3SettingsFromEnv(), s3Store(), k(), call() (+11 more)

### Community 44 - "lib (small)"
Cohesion: 0.09
Nodes (22): AdminActivityRow, AiMessageRow, listAssistantReplies, toAssistantReplyRow(), ACTIVITY_GROUPS, ActivityGroup, AiUsageView, AssistantReplyRow (+14 more)

### Community 45 - "lib (small)"
Cohesion: 0.14
Nodes (26): ARCHY_TOUR_HAND, ARCHY_TOUR_KEY, ARCHY_TOUR_MS, ARCHY_TOUR_PHASES, ARCHY_TOUR_SCALE, archyTour, archyTourNeedsRewind(), ArchyTourPhase (+18 more)

### Community 46 - "lib (small)"
Cohesion: 0.10
Nodes (22): ASSISTANT_SESSION_EVENT, ChatToolRequest, OPEN_ASSISTANT_EVENT, OpenAssistantDetail, needsVisitorReply(), REQUEST_STATUSES, clarifyRequest, getMyChatHistory (+14 more)

### Community 47 - "components (small)"
Cohesion: 0.11
Nodes (14): ArchyActions, finishArchyClip(), playArchyClip(), archyGestureClips(), Pose, poses, createArchyRig(), Finish (+6 more)

### Community 48 - "routes (small)"
Cohesion: 0.11
Nodes (20): FeatureGate(), parseTerms(), termsText(), testimonialsQueryOptions, Testimonial, TestimonialInput, testimonialInputSchema, TESTIMONIALS_URL (+12 more)

### Community 49 - "selfhost/supabase-js (small)"
Cohesion: 0.13
Nodes (22): bearerOf(), Options, executeSpec(), liveCatalog, parseData(), PgError, statusFor(), AuthErr (+14 more)

### Community 50 - "themes/digital-mashrabiya (small)"
Cohesion: 0.17
Nodes (24): Composition, f(), gridComposition(), khatam(), KHATAM_RATIO, P, pointedArch(), polygon() (+16 more)

### Community 51 - "selfhost/neon (small)"
Cohesion: 0.12
Nodes (23): clientIp(), bearer(), crossSite(), handleNeon(), health(), json(), readJson(), requestAuth() (+15 more)

### Community 52 - "lib (small)"
Cohesion: 0.10
Nodes (24): Copy, AMOUNT_RANGES, base, csvCell(), CURRENCIES, FINANCIAL_KINDS, HOURS, httpsLink (+16 more)

### Community 53 - "selfhost/server (small)"
Cohesion: 0.27
Nodes (6): Relation, TableInfo, Compiler, ident(), Filter, QuerySpec

### Community 54 - "lib (small)"
Cohesion: 0.12
Nodes (22): color(), onSave(), saveThemeCustomization, assetPath, cardRules(), clamp(), compactCustomization(), CUSTOM_COLOR_TOKENS (+14 more)

### Community 55 - "themes/living-blueprint (small)"
Cohesion: 0.13
Nodes (20): band(), depthFactor(), DESKTOP, desktopPlan(), FloorPlan, generateFloorPlan(), mirror(), mx() (+12 more)

### Community 56 - "themes/e20e-galaxy (small)"
Cohesion: 0.19
Nodes (19): BrandLogo(), maskableNow(), behindSun(), depthIndex(), formatTDays(), formatTMinus(), idHue(), Orbit (+11 more)

### Community 57 - "routes (small)"
Cohesion: 0.16
Nodes (20): FieldError(), RequestDraftControls(), RequestReview(), currentTourVisit(), DEFAULT_CONTACT_EMAIL, getPublicContactEmail, recommendTools, DraftStatus (+12 more)

### Community 58 - "selfhost/server (small)"
Cohesion: 0.22
Nodes (12): blobStore(), hmac(), asRole(), guessType(), safeObjectPath(), serveObject(), signature(), signedUrl() (+4 more)

### Community 59 - "selfhost/server (small)"
Cohesion: 0.15
Nodes (19): ALLOWED_SCHEMAS, arrayLiteral(), castType(), Compiled, CompileError, embeddedName(), encodeValue(), int() (+11 more)

### Community 60 - "components/admin (small)"
Cohesion: 0.13
Nodes (17): SettingsHistory(), CommandConsole(), ControlCenter(), identityScore(), isLayout(), LayoutSwitcher(), SETTINGS_LAYOUT_NAMES, SETTINGS_LAYOUTS (+9 more)

### Community 61 - "selfhost/neon (small)"
Cohesion: 0.16
Nodes (14): applyNeonEnv(), Env, runtimeDatabaseUrl(), siteUrl(), neonFetch(), withApiSecurityHeaders(), fetch(), filePath() (+6 more)

### Community 62 - "lib (small)"
Cohesion: 0.11
Nodes (18): SiteSettings, AnimationIntensity, DESIGN_THEME_IDS, DesignThemeId, DesignThemeMeta, DesignThemeSetting, FONT_FAMILIES, fontsHrefFor() (+10 more)

### Community 63 - "lib (small)"
Cohesion: 0.17
Nodes (15): ArchyLauncher(), onToggle(), idleSequence, jokes, sessionStore(), ARCHY_LIGHTWEIGHT_KEY, archyLightweightChoice(), browserSaveData() (+7 more)

### Community 64 - "lib (small)"
Cohesion: 0.25
Nodes (17): ProductWaitlist(), waitlistCountText(), ARCHONE_ID, archoneSoonTarget(), calendarStamp(), hasLaunched(), launchDayLabel(), launchGoogleCalendarHref() (+9 more)

### Community 65 - "components (small)"
Cohesion: 0.16
Nodes (17): Frame(), FrameDescription(), FrameFooter(), FrameHeader(), FrameTitle(), hiddenTrap, InlineContext, ToolRequestDialog() (+9 more)

### Community 66 - "lib (small)"
Cohesion: 0.16
Nodes (17): cleanField(), cleanString(), DraftRecord, MAX, NON_SENSITIVE, parseRequestDraft(), PERSONAL, requestDraftKey() (+9 more)

### Community 67 - "themes/particle-forge (small)"
Cohesion: 0.24
Nodes (14): clusterCentres(), clusterTargets(), Formation, FORMATION_MS, formationAt(), FORMATIONS, gridTargets(), particleCount() (+6 more)

### Community 68 - "lib (small)"
Cohesion: 0.30
Nodes (11): JourneyRating(), MetricsPreference(), pending, PublicJourneyEvent, browserPrivacySignal(), METRICS_OPT_OUT_KEY, METRICS_PREFERENCE_EVENT, metricsOptedOut() (+3 more)

### Community 69 - "lib (small)"
Cohesion: 0.24
Nodes (13): getJourneyOverview, recordJourneyEvent, recordJourney(), JOURNEY_EVENTS, JourneyAggregateRow, JourneyEvent, journeyEventSchema, monthlyRequestCount() (+5 more)

### Community 70 - "selfhost/server (small)"
Cohesion: 0.21
Nodes (11): defaultFrom(), installResendBridge(), bridged(), Mail, sendMail(), sendSmtp(), sendTestMail(), smtp() (+3 more)

### Community 71 - "themes/problem-to-tool (small)"
Cohesion: 0.26
Nodes (13): openToolRequestInChat(), bestMatch(), CLEAR_MS, cycleMs(), DEFAULT_PROBLEMS, HOLD_MS, problemFor(), scoreProduct() (+5 more)

### Community 72 - "routes (small)"
Cohesion: 0.30
Nodes (13): currentVisitorAccess(), eventStorageKey(), trackJourney(), metricsAllowed(), trackProductEvent(), ContactForm(), onSubmit(), ServiceRequestContent() (+5 more)

### Community 73 - "lib (small)"
Cohesion: 0.27
Nodes (11): AdminResult, AffiliateRow, affiliatesQueryOptions, listAffiliates, publishableClient(), resolveAsset(), listAllTestimonials, listTestimonials (+3 more)

### Community 74 - ". (small)"
Cohesion: 0.20
Nodes (4): atlasActions, AtlasPuppet(), Limb(), objects

### Community 75 - "lib (small)"
Cohesion: 0.18
Nodes (4): CATALOG_TTL_MS, Entry, signed, SIGNED_URL_REUSE_MS

### Community 76 - "selfhost/server (small)"
Cohesion: 0.27
Nodes (3): BlobStore, withContentPackage(), packaged()

### Community 77 - "lib (small)"
Cohesion: 0.24
Nodes (8): listen(), textFor(), ARCHY_MUTED_STORAGE_KEY, archyGreetingText(), pickArchyVoice(), ArchySpeechStatus, ArchyVoiceOptions, useArchySpeech()

### Community 78 - "lib (small)"
Cohesion: 0.31
Nodes (9): addRequestReply, composeNotice(), emailSendingConfigured(), notifyCustomer(), RequestNotice, RequestRow, sender(), STATUS_TEXT (+1 more)

### Community 79 - "routes (small)"
Cohesion: 0.40
Nodes (9): SupportPage(), invalid(), k(), payload(), select(), submit(), text(), tr() (+1 more)

### Community 80 - "selfhost/server (small)"
Cohesion: 0.33
Nodes (8): Catalog, current(), functionCandidates(), FunctionInfo, key(), load(), relationsFor(), tableInfo()

### Community 81 - "lib (small)"
Cohesion: 0.22
Nodes (6): ARCHY_GREETING_SESSION_KEY, ARCHY_GREETING_VISIBLE_MS, ARCHY_HOP_DELAY_MS, ARCHY_MODEL_WAIT_MS, SessionReader, SessionWriter

### Community 82 - "themes (small)"
Cohesion: 0.39
Nodes (7): PREVIEW_PARAM, PREVIEW_STORAGE_KEY, resolvePreviewTheme(), stripPreviewParam(), readStored(), ThemePreview(), end()

### Community 84 - "selfhost/server (small)"
Cohesion: 0.29
Nodes (4): createServerClient(), exec(), role(), safeEqual()

### Community 85 - "selfhost/supabase-js (small)"
Cohesion: 0.29
Nodes (7): AnyClient, AuthApiError, AuthError, createClient(), PostgrestError, registerServerFactory(), SupabaseClient

### Community 86 - "components/admin (small)"
Cohesion: 0.33
Nodes (4): AffiliatesTab(), submit(), Preview(), slugId()

### Community 88 - "components/admin (small)"
Cohesion: 0.67
Nodes (3): serviceDetails(), key(), label()

## Knowledge Gaps
- **513 isolated node(s):** `Draft`, `Row`, `ProductDraft`, `Errors`, `Rating` (+508 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 826 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `recordJourneyEvent` connect `lib (small)` to `Work assistant & rate limits`, `lib (small)`?**
  _High betweenness centrality (0.000) - this node is a cross-community bridge._
- **What connects `Draft`, `Row`, `ProductDraft` to the rest of the system?**
  _513 weakly-connected nodes found - possible missing edges._
- **Should `Admin content editors` be split into smaller, more focused modules?**
  _Cohesion score 0.05437992125984252 - nodes in this community are weakly interconnected._
- **Why does `trackJourney()` connect `routes (small)` to `lib (small)`?**
  _High betweenness centrality (0.000) - this node is a cross-community bridge._
- **Should `Routes & API endpoints` be split into smaller, more focused modules?**
  _Cohesion score 0.02730739893211289 - nodes in this community are weakly interconnected._
- **Why does `WorkControls()` connect `Admin content editors` to `Archy library & quality`, `Work assistant & rate limits`?**
  _High betweenness centrality (0.000) - this node is a cross-community bridge._
- **Should `Transformation stage themes` be split into smaller, more focused modules?**
  _Cohesion score 0.04059278350515464 - nodes in this community are weakly interconnected._