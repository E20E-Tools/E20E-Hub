# Graph Report - src  (2026-12-03)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3150 nodes · 10243 edges · 109 communities (104 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 96 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a54336fd`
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

## God Nodes (most connected - your core abstractions)
1. `Button` - 184 edges
2. `useLanguage()` - 180 edges
3. `useAdminCopy()` - 125 edges
4. `cn()` - 71 edges
5. `Input` - 58 edges
6. `fill()` - 54 edges
7. `Card()` - 49 edges
8. `AssistantChat()` - 42 edges
9. `QueryBuilder` - 41 edges
10. `dictionaries` - 40 edges

## Surprising Connections (you probably didn't know these)
- `next()` --calls--> `trackJourney()`  [EXTRACTED]
  routes/discover.tsx → lib/journey-client.ts
- `Route` --calls--> `pageUrl()`  [EXTRACTED]
  routes/affiliates.tsx → lib/seo.ts
- `Route` --calls--> `pageUrl()`  [EXTRACTED]
  routes/my-requests.tsx → lib/seo.ts
- `Route` --calls--> `pageUrl()`  [EXTRACTED]
  routes/terms.tsx → lib/seo.ts
- `PrivacyPage()` --calls--> `useLanguage()`  [EXTRACTED]
  routes/privacy.tsx → lib/language.tsx

## Import Cycles
- None detected.

## Communities (109 total, 5 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.04
Nodes (76): Box, CHIP_CODE_MAX, CircuitLayout, circuitLayout(), desktopLayout(), hTrace(), mobileLayout(), row() (+68 more)

### Community 1 - "Community 1"
Cohesion: 0.08
Nodes (43): Draft, Row, DiagramDownload, DiagramViewerSource, View, Policy, PolicyRow(), Appearance (+35 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (57): AiMessageRow, listAssistantReplies, toAssistantReplyRow(), BUDGET_ALERT_RATIO, CHAT_GLOBAL_BUCKET, CHAT_GLOBAL_DAY_LIMIT, ipEmailSubject(), RECOMMEND_GLOBAL_BUCKET (+49 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (69): save(), remove(), change(), change(), submit(), save(), save(), save() (+61 more)

### Community 4 - "Community 4"
Cohesion: 0.08
Nodes (47): AffiliatesTab(), submit(), Preview(), slugId(), CategoriesTab(), toRows(), ContentSection(), draftFrom() (+39 more)

### Community 5 - "Community 5"
Cohesion: 0.06
Nodes (50): AssistantChat(), ask(), expireSession(), live(), save(), startHuman(), stopHuman(), submit() (+42 more)

### Community 6 - "Community 6"
Cohesion: 0.06
Nodes (46): ASSET_BUCKET, bundledFonts, colorTokens, defaultSettings, fallbackCatalog, FilterChip, FontChoice, fontChoices (+38 more)

### Community 7 - "Community 7"
Cohesion: 0.10
Nodes (42): ChatProductPage(), RequestImages(), fill(), useLanguage(), Product, chipCode(), ChipInspectorBody(), CircuitCoreStage() (+34 more)

### Community 8 - "Community 8"
Cohesion: 0.09
Nodes (46): EA_LAYERS, EaLayer, CATEGORY_LAYER, chipWidth(), CYCLE_MS, explodeAt(), groupByLayer(), iso() (+38 more)

### Community 9 - "Community 9"
Cohesion: 0.08
Nodes (40): DashboardSection(), Kpi(), MiniList(), Row(), FaqReplies(), Draft, Faq, FeedbackSection() (+32 more)

### Community 10 - "Community 10"
Cohesion: 0.06
Nodes (42): ArchitectureOverview, ContactSettings(), DESCRIPTIONS, FeatureStatus(), groupIcons, icons, CommandConsole(), ControlCenter() (+34 more)

### Community 11 - "Community 11"
Cohesion: 0.08
Nodes (43): AcquisitionGuide, acquisitionGuide(), salesMailto(), archoneLaunchLabel(), allowed(), beneficiaryDetailsSchema, DISCOVERY_GOALS, DiscoveryGoal (+35 more)

### Community 12 - "Community 12"
Cohesion: 0.08
Nodes (33): ProductMotion(), Toaster(), ToasterProps, pickArchyVoice(), fontsHref(), getLanguageCookie, savedLanguage(), Direction (+25 more)

### Community 13 - "Community 13"
Cohesion: 0.07
Nodes (35): ar, Copy, en, fill2(), appGradient(), appHue(), BOOT_STORAGE_KEY, BootStore (+27 more)

### Community 14 - "Community 14"
Cohesion: 0.13
Nodes (42): AdminAttrs, adminCreateUser(), adminDeleteUser(), adminGetUserById(), adminListUsers(), adminUpdateUserById(), allowAttempt(), AuthError (+34 more)

### Community 15 - "Community 15"
Cohesion: 0.12
Nodes (37): AcquisitionGuidePanel(), FactList(), HelpLinks(), Interactive(), Island(), JourneyLayout(), Lang, LayoutProps (+29 more)

### Community 16 - "Community 16"
Cohesion: 0.09
Nodes (43): boxFaces(), P(), buildingFor(), BuildingKind, BuildingSpec, cityBounds(), Footprint, GPt (+35 more)

### Community 17 - "Community 17"
Cohesion: 0.09
Nodes (35): CopyDecision(), copy(), Decision, Item, SavedDecisions(), SaveDecision(), TeamTrial(), openAssistantWindow() (+27 more)

### Community 18 - "Community 18"
Cohesion: 0.09
Nodes (36): importModels(), save(), createSupabaseAdminClient(), createSupabaseFetch(), isNewSupabaseApiKey(), aiConfigSchema, AiSettingsView, AiSpeed (+28 more)

### Community 19 - "Community 19"
Cohesion: 0.12
Nodes (36): AssistantTab(), Detail(), downloadCsv(), Drawer(), EnterpriseSection(), Filters(), InboxSection(), ListItem() (+28 more)

### Community 20 - "Community 20"
Cohesion: 0.08
Nodes (33): GuardContext, listTourVisits, deleteFaqAnswer, rateLiveChat, RateResult, saveFaqAnswer, cleanStars(), cleanText() (+25 more)

### Community 21 - "Community 21"
Cohesion: 0.08
Nodes (32): createSupabaseFetch(), isNewSupabaseApiKey(), requireSupabaseAuth, CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema (+24 more)

### Community 22 - "Community 22"
Cohesion: 0.11
Nodes (32): CustomizeSettings(), color(), onSave(), Drafts, formatSize(), fromCatalog(), readDesignColors(), SIZE_DEFAULT (+24 more)

### Community 23 - "Community 23"
Cohesion: 0.08
Nodes (34): ALL_CATEGORIES, quarterRanges, pageUrl(), SITE_ORIGIN, languageFromSearch(), shareImageMeta(), buildTechnologyRoadmap(), proposedPhase() (+26 more)

### Community 24 - "Community 24"
Cohesion: 0.08
Nodes (28): dashboardQuery, Frame(), NotAdminScreen(), SIGN_IN_COOLDOWN_MS, SIGN_IN_MAX_FAILURES, SignInScreen(), DirtyProvider(), useLeaveGuard() (+20 more)

### Community 25 - "Community 25"
Cohesion: 0.09
Nodes (27): attachSupabaseAuth, BodyTooLargeError, bodyTooLargeResponse, isBodyTooLarge(), limitRequestBody(), MAX_BODY_BYTES, tooLarge(), consumeLastCapturedError() (+19 more)

### Community 26 - "Community 26"
Cohesion: 0.07
Nodes (19): CircuitCoreThumb(), GalaxyThumb(), E20eOsThumb(), EaLayersThumb(), MetropolisThumb(), FlipDeckThumb(), LegacyDigitalThumb(), BlueprintThumb() (+11 more)

### Community 27 - "Community 27"
Cohesion: 0.12
Nodes (32): chipSlots(), coverRadius(), easeInOut(), EXPAND_MS, IDLE_MS, LENS_RADIUS, lensRadius(), lissajous() (+24 more)

### Community 29 - "Community 29"
Cohesion: 0.09
Nodes (20): CompareTray(), useFeature(), AffiliatesPage(), fallbackAffiliates(), Route, Route, Route, Route (+12 more)

### Community 30 - "Community 30"
Cohesion: 0.11
Nodes (29): PlatformMark(), SiteFooter(), localizedSettings(), isDesignThemeId(), footerLinksSchema, linkedFooterParts(), placedNavigation(), CatalogWorkbench() (+21 more)

### Community 31 - "Community 31"
Cohesion: 0.10
Nodes (29): band(), depthFactor(), DESKTOP, desktopPlan(), doorSwing(), FloorPlan, generateFloorPlan(), mirror() (+21 more)

### Community 32 - "Community 32"
Cohesion: 0.09
Nodes (28): AssistantTurn, Admin, adminClient(), appendMessages(), ASSISTANT_CONTEXT_LIMIT, ContextRow, openChatContext(), openChatFor() (+20 more)

### Community 33 - "Community 33"
Cohesion: 0.10
Nodes (16): AdminShell(), Go, ICONS, NavList(), Calendar(), Label, labelVariants, SheetContent (+8 more)

### Community 34 - "Community 34"
Cohesion: 0.10
Nodes (20): RFC-3986, Route, postgresStore, Row, filesystemStore, s3SettingsFromEnv(), s3Store(), k() (+12 more)

### Community 35 - "Community 35"
Cohesion: 0.10
Nodes (24): AffiliateRow, affiliatesQueryOptions, listAffiliates, assistantRegistrationSchema, publishableClient(), resolveAsset(), listAllTestimonials, listTestimonials (+16 more)

### Community 36 - "Community 36"
Cohesion: 0.13
Nodes (27): IssueEditor(), CloudOption(), useWorkPolicy(), WorkControls(), supabaseAdmin, approveIssue, LimitRule, Feature (+19 more)

### Community 37 - "Community 37"
Cohesion: 0.12
Nodes (28): FormTermsNote(), Receipt, RequestReceipt(), submit(), tr(), currentVisitorAccess(), metricsAllowed(), trackProductEvent() (+20 more)

### Community 38 - "Community 38"
Cohesion: 0.13
Nodes (27): VisitTracker(), currentTourVisit(), pending, updateBrowserTourVisit(), startTourVisit, updateTourVisit, TOUR_VISIT_SESSION, TourVisit (+19 more)

### Community 39 - "Community 39"
Cohesion: 0.11
Nodes (23): applyNeonEnv(), Env, runtimeDatabaseUrl(), siteUrl(), neonFetch(), withApiSecurityHeaders(), fetch(), filePath() (+15 more)

### Community 40 - "Community 40"
Cohesion: 0.10
Nodes (25): choices, LanguageSwitcher(), isActivePath(), MAIN_NAV, NavItem, SEARCH_PAGES, showsIntroVideo(), SiteHeader() (+17 more)

### Community 41 - "Community 41"
Cohesion: 0.08
Nodes (27): AdminActivityRow, ACTIVITY_GROUPS, ActivityGroup, AiUsageView, AssistantReplyRow, AMOUNT_RANGES, base, csvCell() (+19 more)

### Community 42 - "Community 42"
Cohesion: 0.13
Nodes (29): approvedAnswers(), chatInstructions(), chatSchema, ChatTurn, chatWithAssistant(), citeAnswer(), groqProvider(), instructions() (+21 more)

### Community 43 - "Community 43"
Cohesion: 0.13
Nodes (20): ArchyLibrary(), TestCase, EVENT_LABELS, ProductQuality(), QualityField, actionLabel(), AdminCopyKey, adminDictionaries (+12 more)

### Community 44 - "Community 44"
Cohesion: 0.10
Nodes (27): applyTheme(), AnimationIntensity, defaultDesignTheme, DESIGN_THEMES, DesignThemeId, DesignThemeMeta, DesignThemeSetting, FONT_FAMILIES (+19 more)

### Community 45 - "Community 45"
Cohesion: 0.13
Nodes (27): ARCHY_TOUR_HAND, ARCHY_TOUR_KEY, ARCHY_TOUR_MS, ARCHY_TOUR_PHASES, ARCHY_TOUR_SCALE, ARCHY_TOUR_SPEECH_CAP_MS, archyTour, archyTourNeedsRewind() (+19 more)

### Community 46 - "Community 46"
Cohesion: 0.11
Nodes (22): messageTimeKey(), OrderableMessage, orderChatMessages(), SENDER_RANK, needsVisitorReply(), REQUEST_STATUSES, clarifyRequest, getMyChatHistory (+14 more)

### Community 47 - "Community 47"
Cohesion: 0.26
Nodes (8): TableInfo, castType(), CompileError, Compiler, ident(), parseSelect(), Filter, QuerySpec

### Community 48 - "Community 48"
Cohesion: 0.11
Nodes (14): ArchyActions, finishArchyClip(), playArchyClip(), archyGestureClips(), Pose, poses, createArchyRig(), Finish (+6 more)

### Community 49 - "Community 49"
Cohesion: 0.17
Nodes (24): Composition, f(), gridComposition(), khatam(), KHATAM_RATIO, P, pointedArch(), polygon() (+16 more)

### Community 50 - "Community 50"
Cohesion: 0.12
Nodes (22): folderKey(), imagesQueryKey, MediaLibrary(), useAdminImages(), AI_PRESETS, AiDraft, AiSettings(), ArchyComparison() (+14 more)

### Community 51 - "Community 51"
Cohesion: 0.20
Nodes (27): addUpdate(), approveEditorial(), configured(), confirmation(), database(), editorialBody(), Entry, footer() (+19 more)

### Community 52 - "Community 52"
Cohesion: 0.11
Nodes (18): Diagram, DIAGRAMS, newTab, SERVICE_LABEL, SKILLS, SOURCE_LABEL, STATUS_KEY, ArchitectureActionResult (+10 more)

### Community 53 - "Community 53"
Cohesion: 0.16
Nodes (18): FeatureOnly(), BoardFrame(), legacyFileName(), OrbitalPortalStage(), orbitSpot(), StageProps, THEME_STAGES, MIGRATION_STAGES (+10 more)

### Community 54 - "Community 54"
Cohesion: 0.13
Nodes (23): cleanup(), save(), show(), restore(), show(), admin(), cleanupRetention, getApplicationHealth (+15 more)

### Community 55 - "Community 55"
Cohesion: 0.15
Nodes (20): TeamTrials(), refresh(), TrialCard(), fail(), label(), remote(), save(), TrialBrief() (+12 more)

### Community 56 - "Community 56"
Cohesion: 0.11
Nodes (13): AuthErr, AuthEvent, ChangeHandler, Session, User, Executor, fromTable(), rpcCall() (+5 more)

### Community 57 - "Community 57"
Cohesion: 0.13
Nodes (22): AccessPayload, b64u(), CHALLENGE_KEY_LABEL, challengeKey(), ChallengePayload, fromBase64Url(), GATE_KEY_LABEL, gateSecret() (+14 more)

### Community 58 - "Community 58"
Cohesion: 0.13
Nodes (21): currentAuthUser(), currentOwner(), currentViewer(), tokenFor(), cleanField(), cleanString(), DraftRecord, MAX (+13 more)

### Community 59 - "Community 59"
Cohesion: 0.15
Nodes (18): listen(), textFor(), ArchyLauncher(), onToggle(), idleSequence, jokes, sessionStore(), ARCHY_LIGHTWEIGHT_KEY (+10 more)

### Community 60 - "Community 60"
Cohesion: 0.21
Nodes (15): CommandPalette(), isTypingTarget(), SearchPage, SiteSearch(), Command, CommandDialog(), CommandEmpty, CommandGroup (+7 more)

### Community 61 - "Community 61"
Cohesion: 0.19
Nodes (16): FeatureGate(), filterCatalog(), catalogQueryOptions, FeatureStatusRow, featureStatusRows(), FEATURE_KEYS, FEATURE_LABELS, FEATURE_PATHS (+8 more)

### Community 62 - "Community 62"
Cohesion: 0.18
Nodes (16): ProductCase(), ProductExercise(), change(), save(), start(), Exercise, exerciseKey(), readExercise() (+8 more)

### Community 63 - "Community 63"
Cohesion: 0.11
Nodes (20): SEARCH_GLOBAL_BUCKET, SEARCH_GLOBAL_DAY_LIMIT, SEARCH_IP_DAY_LIMIT, SemanticSearchResult, buildSources(), clean(), cosine(), FaqSourceRow (+12 more)

### Community 64 - "Community 64"
Cohesion: 0.22
Nodes (12): blobStore(), hmac(), asRole(), guessType(), safeObjectPath(), serveObject(), signature(), signedUrl() (+4 more)

### Community 65 - "Community 65"
Cohesion: 0.19
Nodes (18): BrandLogo(), maskableNow(), behindSun(), depthIndex(), formatTDays(), formatTMinus(), idHue(), Orbit (+10 more)

### Community 66 - "Community 66"
Cohesion: 0.15
Nodes (18): RequestDraftControls(), RequestReview(), DEFAULT_CONTACT_EMAIL, getPublicContactEmail, DraftStatus, isPublicRequestType(), PublicRequestType, requestSchema (+10 more)

### Community 67 - "Community 67"
Cohesion: 0.13
Nodes (18): FunctionInfo, Relation, ALLOWED_SCHEMAS, arrayLiteral(), Compiled, embeddedName(), encodeValue(), int() (+10 more)

### Community 68 - "Community 68"
Cohesion: 0.24
Nodes (3): authErr(), BrowserAuth, call()

### Community 69 - "Community 69"
Cohesion: 0.14
Nodes (16): ArchyOperations(), NewsletterPreview(), emailNewsletterPreview, getNewsletterPreview, getWaitlistCount, manageNewsletter, monthSchema, newsletterAdmin (+8 more)

### Community 70 - "Community 70"
Cohesion: 0.15
Nodes (14): embeddingModel(), indexedDocs(), queryCache, queryVector(), ReindexResult, reindexSemantic(), semanticConfigured(), semanticContext() (+6 more)

### Community 71 - "Community 71"
Cohesion: 0.15
Nodes (15): ArchyGuide(), ArchyOpenIntent, archyComparePrompt(), archyContext(), ARCHY_GREETING_MAX, ARCHY_GUIDE_DELAY_RANGE, ARCHY_PITCH_RANGE, ARCHY_RATE_RANGE (+7 more)

### Community 72 - "Community 72"
Cohesion: 0.16
Nodes (18): ArchitectureCatalog, backendOf(), buildSnapshotData(), CatalogForeignKey, CatalogTable, commitSha(), ConfiguredServices, configuredServices() (+10 more)

### Community 73 - "Community 73"
Cohesion: 0.19
Nodes (16): Catalog, current(), functionCandidates(), key(), load(), relationsFor(), tableInfo(), executeSpec() (+8 more)

### Community 74 - "Community 74"
Cohesion: 0.13
Nodes (9): Channel, createBrowserClient(), AnyClient, AuthApiError, AuthError, createClient(), PostgrestError, registerServerFactory() (+1 more)

### Community 75 - "Community 75"
Cohesion: 0.15
Nodes (18): branchGeometry(), buildBranch(), Dir, distanceTo(), fitLabel(), LABEL_FONT, labelWidth(), LayoutBranch (+10 more)

### Community 76 - "Community 76"
Cohesion: 0.20
Nodes (15): bearer(), crossSite(), handleNeon(), health(), json(), readJson(), requestAuth(), Change (+7 more)

### Community 77 - "Community 77"
Cohesion: 0.20
Nodes (10): authenticateCronRequest(), noStore, Route, runArchitectureSnapshot(), Route, runDailyCleanup(), Route, noStore (+2 more)

### Community 78 - "Community 78"
Cohesion: 0.30
Nodes (11): JourneyRating(), MetricsPreference(), eventStorageKey(), pending, browserPrivacySignal(), METRICS_OPT_OUT_KEY, METRICS_PREFERENCE_EVENT, metricsOptedOut() (+3 more)

### Community 79 - "Community 79"
Cohesion: 0.32
Nodes (13): waitlistCountText(), ARCHONE_ID, archoneSoonTarget(), calendarStamp(), launchDayLabel(), launchGoogleCalendarHref(), launchIcs(), launchInstantFor() (+5 more)

### Community 80 - "Community 80"
Cohesion: 0.18
Nodes (11): clientIp(), schema, token, TrialCommand, trialFeedback, TrialReply, TrialResponse, handleFeedback() (+3 more)

### Community 81 - "Community 81"
Cohesion: 0.21
Nodes (11): defaultFrom(), installResendBridge(), bridged(), Mail, sendMail(), sendSmtp(), sendTestMail(), smtp() (+3 more)

### Community 82 - "Community 82"
Cohesion: 0.22
Nodes (13): FieldError(), Frame(), FrameDescription(), FrameFooter(), FrameHeader(), FrameTitle(), hiddenTrap, InlineContext (+5 more)

### Community 83 - "Community 83"
Cohesion: 0.26
Nodes (13): openToolRequestInChat(), bestMatch(), CLEAR_MS, cycleMs(), DEFAULT_PROBLEMS, HOLD_MS, problemFor(), scoreProduct() (+5 more)

### Community 84 - "Community 84"
Cohesion: 0.14
Nodes (13): AI_FAILURE_MIN_SAMPLES, AI_FAILURE_RATE, AI_FAILURE_STREAK, AI_OPERATIONS, aiChatHealth(), AiChatHealthAlert, BudgetAlert, CHAT_HEALTH_MIN_SAMPLES (+5 more)

### Community 85 - "Community 85"
Cohesion: 0.26
Nodes (8): introVideo(), IntroVideoButton(), IntroVideoCard(), IntroVideoDialog(), Shot, DialogContent, DialogOverlay, DialogTitle

### Community 86 - "Community 86"
Cohesion: 0.18
Nodes (10): AskRecords(), search(), blank, Card, cardSchema, Hit, kinds, read() (+2 more)

### Community 87 - "Community 87"
Cohesion: 0.25
Nodes (13): admin(), buildArchitectureSnapshot(), currentDeploymentId(), ensureDeploymentSnapshot(), latestArchitectureSnapshot(), Row, saveArchitectureSnapshot(), toSnapshot() (+5 more)

### Community 88 - "Community 88"
Cohesion: 0.28
Nodes (12): aesKey(), decryptSecret(), decryptWith(), deriveSubkey(), encoder, encryptSecret(), fromB64(), isEncrypted() (+4 more)

### Community 89 - "Community 89"
Cohesion: 0.32
Nodes (11): Db, issueTourVisitToken(), recordTourSupport(), secret(), tourVisitorIdentity(), verifyTourVisitToken(), gateSecrets(), issueAccessToken() (+3 more)

### Community 90 - "Community 90"
Cohesion: 0.20
Nodes (4): atlasActions, AtlasPuppet(), Limb(), objects

### Community 91 - "Community 91"
Cohesion: 0.18
Nodes (4): CATALOG_TTL_MS, Entry, signed, SIGNED_URL_REUSE_MS

### Community 92 - "Community 92"
Cohesion: 0.27
Nodes (3): BlobStore, withContentPackage(), packaged()

### Community 93 - "Community 93"
Cohesion: 0.20
Nodes (7): ARCHY_GREETING_SESSION_KEY, ARCHY_GREETING_VISIBLE_MS, ARCHY_HOP_DELAY_MS, ARCHY_MODEL_WAIT_MS, ARCHY_MUTED_STORAGE_KEY, SessionReader, SessionWriter

### Community 94 - "Community 94"
Cohesion: 0.40
Nodes (9): SupportPage(), invalid(), k(), payload(), select(), submit(), text(), tr() (+1 more)

### Community 96 - "Community 96"
Cohesion: 0.31
Nodes (6): clamp(), DiagramViewer(), onKeyDown(), onPointerDown(), onPointerMove(), pair()

### Community 97 - "Community 97"
Cohesion: 0.36
Nodes (8): composeNotice(), emailSendingConfigured(), notifyCustomer(), RequestNotice, RequestRow, sender(), STATUS_TEXT, statusNeedsNotice()

### Community 98 - "Community 98"
Cohesion: 0.28
Nodes (7): ConsultantContact, Route, disciplines, EnterpriseContent(), startSelection(), steps, StudioEnterprise()

### Community 99 - "Community 99"
Cohesion: 0.29
Nodes (3): ABOUT_IMAGE_URL, ABOUT_PATH_URL, ABOUT_STEPS_URL

### Community 100 - "Community 100"
Cohesion: 0.38
Nodes (6): blank(), TestimonialsSettings(), refresh(), removeRow(), submit(), toInput()

### Community 101 - "Community 101"
Cohesion: 0.33
Nodes (3): createServerClient(), exec(), role()

### Community 102 - "Community 102"
Cohesion: 0.33
Nodes (5): save(), lines(), validate(), productSchema, isPublicationDate()

### Community 103 - "Community 103"
Cohesion: 0.53
Nodes (5): enc, encode(), key(), signRetentionPreview(), verifyRetentionPreview()

### Community 105 - "Community 105"
Cohesion: 0.67
Nodes (3): serviceDetails(), key(), label()

### Community 108 - "Community 108"
Cohesion: 0.67
Nodes (3): save(), toHex(), isValidColor()

## Knowledge Gaps
- **1 isolated node(s):** `RFC-3986`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 827 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useLanguage()` connect `Community 7` to `Community 0`, `Community 5`, `Community 6`, `Community 8`, `Community 11`, `Community 12`, `Community 13`, `Community 15`, `Community 16`, `Community 17`, `Community 19`, `Community 23`, `Community 24`, `Community 27`, `Community 29`, `Community 30`, `Community 31`, `Community 35`, `Community 37`, `Community 40`, `Community 41`, `Community 43`, `Community 44`, `Community 46`, `Community 49`, `Community 53`, `Community 59`, `Community 60`, `Community 61`, `Community 62`, `Community 65`, `Community 66`, `Community 69`, `Community 71`, `Community 78`, `Community 79`, `Community 80`, `Community 82`, `Community 83`, `Community 85`, `Community 94`, `Community 98`?**
  _High betweenness centrality (0.115) - this node is a cross-community bridge._
- **What connects `RFC-3986` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.0393733250876108 - nodes in this community are weakly interconnected._
- **Why does `Button` connect `Community 19` to `Community 1`, `Community 4`, `Community 5`, `Community 7`, `Community 9`, `Community 10`, `Community 11`, `Community 12`, `Community 15`, `Community 17`, `Community 22`, `Community 23`, `Community 24`, `Community 29`, `Community 33`, `Community 35`, `Community 36`, `Community 37`, `Community 40`, `Community 41`, `Community 43`, `Community 46`, `Community 50`, `Community 52`, `Community 55`, `Community 59`, `Community 60`, `Community 61`, `Community 62`, `Community 66`, `Community 69`, `Community 71`, `Community 79`, `Community 80`, `Community 82`, `Community 85`, `Community 86`, `Community 94`, `Community 96`, `Community 100`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.07911392405063292 - nodes in this community are weakly interconnected._
- **Why does `useAdminCopy()` connect `Community 19` to `Community 96`, `Community 1`, `Community 33`, `Community 4`, `Community 69`, `Community 100`, `Community 7`, `Community 9`, `Community 10`, `Community 43`, `Community 50`, `Community 52`, `Community 22`, `Community 24`, `Community 60`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.04832572298325723 - nodes in this community are weakly interconnected._