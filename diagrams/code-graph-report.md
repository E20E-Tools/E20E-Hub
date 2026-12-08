# Graph Report - src  (2026-12-08)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3388 nodes · 10828 edges · 105 communities (98 shown, 7 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 108 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `463adeac`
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

## God Nodes (most connected - your core abstractions)
1. `Button` - 184 edges
2. `useLanguage()` - 181 edges
3. `useAdminCopy()` - 153 edges
4. `cn()` - 71 edges
5. `Input` - 58 edges
6. `fill()` - 56 edges
7. `Card()` - 49 edges
8. `AssistantChat()` - 42 edges
9. `QueryBuilder` - 41 edges
10. `useStageMotion()` - 41 edges

## Surprising Connections (you probably didn't know these)
- `PrivacyPage()` --calls--> `useLanguage()`  [EXTRACTED]
  routes/privacy.tsx → lib/language.tsx
- `CommandSeparator` --calls--> `cn()`  [EXTRACTED]
  components/ui/command.tsx → lib/utils.ts
- `CommandShortcut()` --calls--> `cn()`  [EXTRACTED]
  components/ui/command.tsx → lib/utils.ts
- `keyLabel()` --calls--> `folderLabel()`  [EXTRACTED]
  components/admin/settings-code-map-views.tsx → lib/code-map-graph.ts
- `Route` --calls--> `pageUrl()`  [EXTRACTED]
  routes/about.tsx → lib/seo.ts

## Import Cycles
- None detected.

## Communities (105 total, 7 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (76): ChatProductPage(), ar, en, fill(), fill2(), useLanguage(), Product, LibraryError() (+68 more)

### Community 1 - "Community 1"
Cohesion: 0.04
Nodes (77): Box, CHIP_CODE_MAX, chipCode(), CircuitLayout, circuitLayout(), desktopLayout(), hTrace(), mobileLayout() (+69 more)

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (56): AffiliatesTab(), submit(), Draft, Preview(), slugId(), CategoriesTab(), Row, toRows() (+48 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (67): JourneyRating(), MetricsPreference(), FieldError(), RequestDraftControls(), RequestReview(), RequestImages(), Receipt, RequestReceipt() (+59 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (57): dashboardQuery, DashboardSection(), Kpi(), MiniList(), Row(), FaqReplies(), CustomerFunnel(), WeeklyFunnel() (+49 more)

### Community 5 - "Community 5"
Cohesion: 0.08
Nodes (60): bearer(), crossSite(), handleNeon(), health(), json(), readJson(), requestAuth(), Change (+52 more)

### Community 6 - "Community 6"
Cohesion: 0.06
Nodes (53): CommandPalette(), Shot, isTypingTarget(), SearchPage, SiteSearch(), Command, CommandDialog(), CommandEmpty (+45 more)

### Community 7 - "Community 7"
Cohesion: 0.06
Nodes (55): Appearance, AppearanceSettings(), save(), applyTheme(), fromSettings(), LEVELS, SPEEDS, toHex() (+47 more)

### Community 8 - "Community 8"
Cohesion: 0.10
Nodes (50): ContentSection(), CustomersSection(), AssistantTab(), Detail(), downloadCsv(), Drawer(), EnterpriseSection(), Filters() (+42 more)

### Community 9 - "Community 9"
Cohesion: 0.06
Nodes (50): Chat, Msg, RateChat(), GuardContext, ipEmailSubject(), AssistantTurn, deleteFaqAnswer, rateLiveChat (+42 more)

### Community 10 - "Community 10"
Cohesion: 0.06
Nodes (52): authenticateCronRequest(), ArchitectureActionResult, ArchitectureStatus, getArchitectureStatus, Guarded, rebuildCodeDiagrams, refreshArchitectureSnapshot, requireAdmin() (+44 more)

### Community 11 - "Community 11"
Cohesion: 0.06
Nodes (49): EVENT_LABELS, JourneyOverview(), ArchitectureOverview, CodeMapOverview, DESCRIPTIONS, FeatureStatus(), groupIcons, icons (+41 more)

### Community 12 - "Community 12"
Cohesion: 0.07
Nodes (45): AREA_LABELS, AreaChips(), AreaDetail(), AreaDiagram(), size(), CardBoundary, CodeChecksCard, CodeMapOverview() (+37 more)

### Community 13 - "Community 13"
Cohesion: 0.08
Nodes (30): AdminShell(), Go, ICONS, NavList(), DirtyContext, Request, useConfirm(), AlertDialogAction (+22 more)

### Community 14 - "Community 14"
Cohesion: 0.08
Nodes (45): AcquisitionGuidePanel(), AcquisitionGuide, acquisitionGuide(), salesMailto(), archoneLaunchLabel(), allowed(), BeneficiaryDetails, DISCOVERY_GOALS (+37 more)

### Community 15 - "Community 15"
Cohesion: 0.07
Nodes (49): Db, issueTourVisitToken(), recordTourSupport(), secret(), tourVisitorIdentity(), verifyTourVisitToken(), AccessPayload, b64u() (+41 more)

### Community 16 - "Community 16"
Cohesion: 0.06
Nodes (39): AiMessageRow, listAssistantReplies, toAssistantReplyRow(), BUDGET_ALERT_RATIO, CHAT_GLOBAL_BUCKET, CHAT_GLOBAL_DAY_LIMIT, RECOMMEND_GLOBAL_BUCKET, RECOMMEND_GLOBAL_DAY_LIMIT (+31 more)

### Community 17 - "Community 17"
Cohesion: 0.09
Nodes (44): openToolRequestInChat(), EA_LAYERS, EaLayer, CATEGORY_LAYER, chipWidth(), CYCLE_MS, explodeAt(), groupByLayer() (+36 more)

### Community 18 - "Community 18"
Cohesion: 0.08
Nodes (38): accentFor(), ACCENTS, deckSettledAt(), easeOut(), FAN_MS, fanPose(), FLIP_GAP_MS, FLIP_MS (+30 more)

### Community 19 - "Community 19"
Cohesion: 0.10
Nodes (42): CopyDecision(), copy(), Decision, Item, SavedDecisions(), SaveDecision(), TeamTrial(), FeatureOnly() (+34 more)

### Community 20 - "Community 20"
Cohesion: 0.13
Nodes (25): Relation, TableInfo, ALLOWED_SCHEMAS, arrayLiteral(), castType(), Compiled, CompileError, Compiler (+17 more)

### Community 21 - "Community 21"
Cohesion: 0.06
Nodes (4): clean(), fromTable(), QueryBuilder, rpcCall()

### Community 22 - "Community 22"
Cohesion: 0.11
Nodes (43): areaName(), Branch(), BundleView(), cached(), clip(), ClusterView(), CodeChecksCard(), CodeMapViewsCard() (+35 more)

### Community 23 - "Community 23"
Cohesion: 0.07
Nodes (37): cleanup(), save(), show(), restore(), show(), assistantRegistrationSchema, admin(), cleanupRetention (+29 more)

### Community 24 - "Community 24"
Cohesion: 0.07
Nodes (24): RFC-3986, Route, postgresStore, Row, BlobStore, filePath(), filesystemStore, s3SettingsFromEnv() (+16 more)

### Community 25 - "Community 25"
Cohesion: 0.09
Nodes (43): boxFaces(), P(), buildingFor(), BuildingKind, BuildingSpec, cityBounds(), Footprint, GPt (+35 more)

### Community 26 - "Community 26"
Cohesion: 0.09
Nodes (31): draftFrom(), Editor(), save(), emptyDraft(), Errors, lines(), ProductDraft, ProductsTab() (+23 more)

### Community 27 - "Community 27"
Cohesion: 0.12
Nodes (34): FactList(), HelpLinks(), Interactive(), Island(), JourneyLayout(), Lang, LayoutProps, MissionLayout() (+26 more)

### Community 28 - "Community 28"
Cohesion: 0.08
Nodes (35): SiteFooter(), ALL_CATEGORIES, ASSET_BUCKET, bundledFonts, colorTokens, defaultSettings, FilterChip, FontChoice (+27 more)

### Community 29 - "Community 29"
Cohesion: 0.11
Nodes (26): blobStore(), Options, derive(), deriveServiceKey(), rootSecret(), SelfhostConfig, selfhostConfig(), hmac() (+18 more)

### Community 30 - "Community 30"
Cohesion: 0.12
Nodes (29): FeatureGate(), FormTermsNote(), PlatformMark(), catalogQueryOptions, FeatureStatusRow, FEATURE_KEYS, FEATURE_PATHS, featureEnabled() (+21 more)

### Community 31 - "Community 31"
Cohesion: 0.07
Nodes (20): CircuitCoreThumb(), GalaxyThumb(), E20eOsThumb(), EaLayersThumb(), MetropolisThumb(), FlipDeckThumb(), LegacyDigitalThumb(), BlueprintThumb() (+12 more)

### Community 32 - "Community 32"
Cohesion: 0.12
Nodes (33): chipSlots(), coverRadius(), easeInOut(), EXPAND_MS, IDLE_MS, LENS_RADIUS, lensRadius(), lissajous() (+25 more)

### Community 33 - "Community 33"
Cohesion: 0.09
Nodes (27): attachSupabaseAuth, BodyTooLargeError, bodyTooLargeResponse, isBodyTooLarge(), limitRequestBody(), MAX_BODY_BYTES, tooLarge(), consumeLastCapturedError() (+19 more)

### Community 34 - "Community 34"
Cohesion: 0.09
Nodes (29): Catalog, current(), functionCandidates(), FunctionInfo, key(), load(), relationsFor(), tableInfo() (+21 more)

### Community 35 - "Community 35"
Cohesion: 0.10
Nodes (32): importModels(), save(), createSupabaseAdminClient(), createSupabaseFetch(), isNewSupabaseApiKey(), aiConfigSchema, AiSettingsView, AiSpeed (+24 more)

### Community 36 - "Community 36"
Cohesion: 0.10
Nodes (33): HeaderBrandLogo(), IntroVideoButton(), LanguageSwitcher(), isActivePath(), MAIN_NAV, NavItem, SEARCH_PAGES, showsIntroVideo() (+25 more)

### Community 37 - "Community 37"
Cohesion: 0.10
Nodes (30): band(), depthFactor(), DESKTOP, desktopPlan(), doorSwing(), FloorPlan, generateFloorPlan(), mirror() (+22 more)

### Community 38 - "Community 38"
Cohesion: 0.08
Nodes (28): Guarded, buildCodeMap(), CODE_EXTENSIONS, CODE_MAP_COMPONENTS, CODE_MAP_KINDS, CODE_MAP_VERSION, CodeflowEnvelope, CodeMap (+20 more)

### Community 39 - "Community 39"
Cohesion: 0.09
Nodes (24): Testimonial, TestimonialInput, testimonialInputSchema, TESTIMONIALS_URL, testimonialsForProduct(), testimonialsSeo(), testimonialText(), Route (+16 more)

### Community 40 - "Community 40"
Cohesion: 0.06
Nodes (33): submit(), activityQuerySchema, ADMIN_PASSWORD_MIN, ADMIN_UPLOAD_FOLDERS, AdminAccountRow, AdminContext, AdminDashboard, affiliateIdSchema (+25 more)

### Community 41 - "Community 41"
Cohesion: 0.07
Nodes (19): clamp(), DiagramDownload, DiagramViewer(), onKeyDown(), onPointerDown(), onPointerMove(), pair(), DiagramViewerSource (+11 more)

### Community 42 - "Community 42"
Cohesion: 0.13
Nodes (27): VisitTracker(), pending, startBrowserTourVisit(), listTourVisits, startTourVisit, updateTourVisit, TOUR_VISIT_SESSION, TourVisit (+19 more)

### Community 43 - "Community 43"
Cohesion: 0.12
Nodes (23): ProductCase(), ProductExercise(), change(), save(), start(), Exercise, exerciseKey(), readExercise() (+15 more)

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
Cohesion: 0.10
Nodes (22): ASSISTANT_SESSION_EVENT, ChatToolRequest, OPEN_ASSISTANT_EVENT, OpenAssistantDetail, needsVisitorReply(), REQUEST_STATUSES, clarifyRequest, getMyChatHistory (+14 more)

### Community 48 - "Community 48"
Cohesion: 0.10
Nodes (29): save(), remove(), change(), change(), save(), save(), save(), deleteAffiliate (+21 more)

### Community 49 - "Community 49"
Cohesion: 0.17
Nodes (24): Composition, f(), gridComposition(), khatam(), KHATAM_RATIO, P, pointedArch(), polygon() (+16 more)

### Community 50 - "Community 50"
Cohesion: 0.12
Nodes (19): ProductMotion(), Toaster(), ToasterProps, getLanguageCookie, savedLanguage(), directionOf(), effectiveLanguage(), languageFromCookie() (+11 more)

### Community 51 - "Community 51"
Cohesion: 0.20
Nodes (27): addUpdate(), approveEditorial(), configured(), confirmation(), database(), editorialBody(), Entry, footer() (+19 more)

### Community 52 - "Community 52"
Cohesion: 0.11
Nodes (18): pageUrl(), SITE_ORIGIN, shareImageMeta(), AffiliatesPage(), fallbackAffiliates(), Route, Route, Route (+10 more)

### Community 53 - "Community 53"
Cohesion: 0.16
Nodes (25): approvedAnswers(), chatInstructions(), chatSchema, ChatTurn, chatWithAssistant(), citeAnswer(), groqProvider(), instructions() (+17 more)

### Community 54 - "Community 54"
Cohesion: 0.10
Nodes (24): AMOUNT_RANGES, base, csvCell(), CURRENCIES, FINANCIAL_KINDS, HOURS, httpsLink, OFFER_STATUSES (+16 more)

### Community 55 - "Community 55"
Cohesion: 0.15
Nodes (19): BrandLogo(), maskableNow(), behindSun(), depthIndex(), formatTDays(), formatTMinus(), idHue(), Orbit (+11 more)

### Community 56 - "Community 56"
Cohesion: 0.15
Nodes (21): supabaseAdmin, LimitRule, Feature, features, issueCompletion, saveWorkPolicy, workPolicy, initialPolicy (+13 more)

### Community 57 - "Community 57"
Cohesion: 0.10
Nodes (22): areaGraph(), AreaLink, areaOf(), AreaSummary, buildGraph(), CodeGraph, CodeMapDiff, CodeMapSummary (+14 more)

### Community 58 - "Community 58"
Cohesion: 0.12
Nodes (23): AnimationIntensity, defaultDesignTheme, DesignThemeId, DesignThemeMeta, DesignThemeSetting, FONT_FAMILIES, fontsHrefFor(), INTENSITY_SCALE (+15 more)

### Community 59 - "Community 59"
Cohesion: 0.14
Nodes (19): ArchyLauncher(), onToggle(), idleSequence, jokes, sessionStore(), atlasActions, AtlasPuppet(), objects (+11 more)

### Community 60 - "Community 60"
Cohesion: 0.14
Nodes (13): ArchyActions, finishArchyClip(), playArchyClip(), archyGestureClips(), Pose, poses, createArchyRig(), Finish (+5 more)

### Community 61 - "Community 61"
Cohesion: 0.15
Nodes (18): ArchyLibrary(), TestCase, ArchyOperations(), ProductQuality(), QualityField, ArchyComparison(), compare(), evaluate() (+10 more)

### Community 62 - "Community 62"
Cohesion: 0.14
Nodes (19): uploadAdminImage, RequestIdentity, resolveRequestIdentity(), verifiedRequestAccount(), ownedReplay(), RequestResult, submitRequest, normaliseRequest() (+11 more)

### Community 63 - "Community 63"
Cohesion: 0.13
Nodes (22): currentAuthUser(), currentOwner(), currentViewer(), tokenFor(), cleanField(), cleanString(), DraftRecord, MAX (+14 more)

### Community 64 - "Community 64"
Cohesion: 0.11
Nodes (18): createSupabaseFetch(), isNewSupabaseApiKey(), requireSupabaseAuth, CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema (+10 more)

### Community 65 - "Community 65"
Cohesion: 0.16
Nodes (20): TeamTrials(), refresh(), TrialCard(), fail(), label(), remote(), save(), allTrials() (+12 more)

### Community 66 - "Community 66"
Cohesion: 0.16
Nodes (15): IssueEditor(), TrialBrief(), CloudOption(), useWorkPolicy(), AskRecords(), search(), blank, Card (+7 more)

### Community 67 - "Community 67"
Cohesion: 0.15
Nodes (15): applyNeonEnv(), Env, runtimeDatabaseUrl(), siteUrl(), neonFetch(), withApiSecurityHeaders(), fetch(), selfhostResponse() (+7 more)

### Community 68 - "Community 68"
Cohesion: 0.15
Nodes (20): branchGeometry(), buildBranch(), Dir, distanceTo(), fitLabel(), LABEL_FONT, labelWidth(), layoutBoxes() (+12 more)

### Community 69 - "Community 69"
Cohesion: 0.16
Nodes (18): Challenge, ChatMessage, GateSession, limitedDraft(), LiveMsg, ToolRequestDialog, clearLegacy(), GUEST_CHAT_OWNER (+10 more)

### Community 70 - "Community 70"
Cohesion: 0.15
Nodes (15): ArchyGuide(), ArchyOpenIntent, archyComparePrompt(), archyContext(), ARCHY_GREETING_MAX, ARCHY_GUIDE_DELAY_RANGE, ARCHY_PITCH_RANGE, ARCHY_RATE_RANGE (+7 more)

### Community 71 - "Community 71"
Cohesion: 0.16
Nodes (15): checkLimits(), consumeLimits(), hashSubject(), LimitOutcome, noteBudgetUsage(), rateLimitSubjectKey(), SYSTEM_ACTOR_ID, offerRow() (+7 more)

### Community 72 - "Community 72"
Cohesion: 0.18
Nodes (11): choices, Direction, Language, LANGUAGE_COOKIE, LANGUAGE_STORAGE_KEY, languageCookie(), pickList(), resolveLanguage() (+3 more)

### Community 73 - "Community 73"
Cohesion: 0.27
Nodes (15): productSchema, ARCHONE_ID, archoneSoonTarget(), calendarStamp(), hasLaunched(), launchDayLabel(), launchGoogleCalendarHref(), launchIcs() (+7 more)

### Community 74 - "Community 74"
Cohesion: 0.20
Nodes (13): NewsletterPreview(), emailNewsletterPreview, getNewsletterPreview, joinNewsletter, manageNewsletter, monthSchema, newsletterPreferences, prefsSchema (+5 more)

### Community 75 - "Community 75"
Cohesion: 0.22
Nodes (14): getJourneyOverview, recordJourneyEvent, recordJourney(), JOURNEY_EVENTS, JourneyAggregateRow, JourneyEvent, journeyEventSchema, monthlyRequestCount() (+6 more)

### Community 76 - "Community 76"
Cohesion: 0.19
Nodes (11): Draft, Faq, FeedbackSection(), key, load(), Rating, Stars(), useLeaveGuard() (+3 more)

### Community 77 - "Community 77"
Cohesion: 0.13
Nodes (12): listen(), textFor(), ARCHY_GREETING_SESSION_KEY, ARCHY_GREETING_VISIBLE_MS, ARCHY_HOP_DELAY_MS, ARCHY_MODEL_WAIT_MS, ARCHY_MUTED_STORAGE_KEY, SessionReader (+4 more)

### Community 78 - "Community 78"
Cohesion: 0.21
Nodes (11): defaultFrom(), installResendBridge(), bridged(), Mail, sendMail(), sendSmtp(), sendTestMail(), smtp() (+3 more)

### Community 79 - "Community 79"
Cohesion: 0.23
Nodes (13): AdminResult, AffiliateRow, affiliatesQueryOptions, listAffiliates, publishableClient(), resolveAsset(), deleteTestimonial, listAllTestimonials (+5 more)

### Community 80 - "Community 80"
Cohesion: 0.25
Nodes (13): filterCatalog(), quarterRanges, buildTechnologyRoadmap(), proposedPhase(), ROADMAP_PHASES, ROADMAP_YEARS, RoadmapPeriod, roadmapPeriods() (+5 more)

### Community 81 - "Community 81"
Cohesion: 0.20
Nodes (11): clientIp(), schema, token, TrialCommand, trialFeedback, TrialReply, TrialResponse, handleFeedback() (+3 more)

### Community 82 - "Community 82"
Cohesion: 0.18
Nodes (11): DEFAULT_TERMS_AR, DEFAULT_TERMS_EN, parseTerms(), TERMS_MAX, TermsBlock, TermsContent, termsSchema, termsText() (+3 more)

### Community 83 - "Community 83"
Cohesion: 0.35
Nodes (11): AssistantChat(), ask(), expireSession(), live(), save(), startHuman(), stopHuman(), submit() (+3 more)

### Community 84 - "Community 84"
Cohesion: 0.18
Nodes (4): CATALOG_TTL_MS, Entry, signed, SIGNED_URL_REUSE_MS

### Community 85 - "Community 85"
Cohesion: 0.31
Nodes (10): FocusDiagram(), column(), shown(), stroke(), FoldersCard(), linkItems(), node(), LinkList() (+2 more)

### Community 86 - "Community 86"
Cohesion: 0.31
Nodes (9): addRequestReply, composeNotice(), emailSendingConfigured(), notifyCustomer(), RequestNotice, RequestRow, sender(), STATUS_TEXT (+1 more)

### Community 87 - "Community 87"
Cohesion: 0.31
Nodes (7): hiddenMenuPaths(), SITEMAP_STATIC_PATHS, SitemapInput, sitemapPaths(), keep(), escapeXml(), Route

### Community 88 - "Community 88"
Cohesion: 0.40
Nodes (9): SupportPage(), invalid(), k(), payload(), select(), submit(), text(), tr() (+1 more)

### Community 91 - "Community 91"
Cohesion: 0.29
Nodes (6): ChatHistory(), when(), messageTimeKey(), OrderableMessage, orderChatMessages(), SENDER_RANK

### Community 92 - "Community 92"
Cohesion: 0.29
Nodes (3): ABOUT_IMAGE_URL, ABOUT_PATH_URL, ABOUT_STEPS_URL

### Community 93 - "Community 93"
Cohesion: 0.43
Nodes (3): introVideo(), IntroVideoCard(), IntroVideoDialog()

### Community 94 - "Community 94"
Cohesion: 0.52
Nodes (4): ReplyBody(), ChatMarkdown(), chatLinkTarget(), chatProductId()

### Community 95 - "Community 95"
Cohesion: 0.43
Nodes (4): readMigrationStatus(), JournalEntry, MigrationStatus, migrationStatus()

### Community 96 - "Community 96"
Cohesion: 0.29
Nodes (5): AdminActivityRow, ACTIVITY_GROUPS, ActivityGroup, AiUsageView, AssistantReplyRow

### Community 97 - "Community 97"
Cohesion: 0.33
Nodes (6): ArchyPage, contextForAnswer(), kinds, pagePrompts(), pages, scopeDetails()

### Community 98 - "Community 98"
Cohesion: 0.40
Nodes (3): loadTurnstile(), TurnstileApi, TurnstileWidget()

### Community 102 - "Community 102"
Cohesion: 0.83
Nodes (3): ReplyRating(), rate(), rateArchyReply

## Knowledge Gaps
- **1 isolated node(s):** `RFC-3986`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 903 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useLanguage()` connect `Community 0` to `Community 1`, `Community 3`, `Community 4`, `Community 6`, `Community 8`, `Community 9`, `Community 14`, `Community 17`, `Community 18`, `Community 19`, `Community 25`, `Community 27`, `Community 28`, `Community 30`, `Community 32`, `Community 36`, `Community 37`, `Community 39`, `Community 43`, `Community 47`, `Community 49`, `Community 50`, `Community 52`, `Community 54`, `Community 55`, `Community 58`, `Community 59`, `Community 69`, `Community 70`, `Community 72`, `Community 73`, `Community 74`, `Community 76`, `Community 80`, `Community 81`, `Community 82`, `Community 83`, `Community 88`, `Community 91`, `Community 93`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **What connects `RFC-3986` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.04798356982823002 - nodes in this community are weakly interconnected._
- **Why does `useAdminCopy()` connect `Community 8` to `Community 0`, `Community 2`, `Community 4`, `Community 6`, `Community 7`, `Community 41`, `Community 11`, `Community 76`, `Community 12`, `Community 13`, `Community 85`, `Community 22`, `Community 26`, `Community 61`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.039595959595959594 - nodes in this community are weakly interconnected._
- **Why does `Button` connect `Community 4` to `Community 0`, `Community 2`, `Community 3`, `Community 6`, `Community 7`, `Community 8`, `Community 9`, `Community 11`, `Community 13`, `Community 14`, `Community 19`, `Community 26`, `Community 27`, `Community 30`, `Community 36`, `Community 39`, `Community 41`, `Community 43`, `Community 47`, `Community 50`, `Community 52`, `Community 54`, `Community 56`, `Community 59`, `Community 61`, `Community 65`, `Community 66`, `Community 69`, `Community 70`, `Community 73`, `Community 74`, `Community 76`, `Community 80`, `Community 81`, `Community 83`, `Community 88`, `Community 91`, `Community 93`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.06929824561403508 - nodes in this community are weakly interconnected._