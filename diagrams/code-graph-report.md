# Graph Report - src  (2026-12-03)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3152 nodes · 10246 edges · 118 communities (112 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 96 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4ad657f4`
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
- `when()` --calls--> `formatDate()`  [EXTRACTED]
  components/chat-history.tsx → lib/format-date.ts
- `CommandSeparator` --calls--> `cn()`  [EXTRACTED]
  components/ui/command.tsx → lib/utils.ts
- `CommandShortcut()` --calls--> `cn()`  [EXTRACTED]
  components/ui/command.tsx → lib/utils.ts
- `Route` --calls--> `pageUrl()`  [EXTRACTED]
  routes/affiliates.tsx → lib/seo.ts
- `Route` --calls--> `pageUrl()`  [EXTRACTED]
  routes/discover.tsx → lib/seo.ts

## Import Cycles
- None detected.

## Communities (118 total, 6 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (73): fill(), fill2(), Product, ChipInspectorBody(), CircuitCoreStage(), Line, useMobile(), ManuscriptBody() (+65 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (56): AffiliatesTab(), submit(), Draft, Preview(), slugId(), CategoriesTab(), Row, toRows() (+48 more)

### Community 2 - "Community 2"
Cohesion: 0.09
Nodes (53): ContentSection(), draftFrom(), Editor(), emptyDraft(), Errors, ProductDraft, ProductsTab(), CustomersSection() (+45 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (43): CircuitCoreThumb(), Composition, f(), gridComposition(), khatam(), KHATAM_RATIO, P, pointedArch() (+35 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (51): CommandPalette(), isTypingTarget(), SearchPage, SiteSearch(), Command, CommandDialog(), CommandEmpty, CommandGroup (+43 more)

### Community 5 - "Community 5"
Cohesion: 0.05
Nodes (62): save(), save(), lines(), remove(), validate(), change(), change(), save() (+54 more)

### Community 6 - "Community 6"
Cohesion: 0.09
Nodes (36): EVENT_LABELS, JourneyOverview(), ApplicationHealth(), Policy, RetentionManagement(), SettingsHistory(), ArchitectureOverview, Notify (+28 more)

### Community 7 - "Community 7"
Cohesion: 0.07
Nodes (46): folderKey(), ImagePicker(), imagesQueryKey, MediaLibrary(), useAdminImages(), useImageUpload(), Preview(), ProductScreenshotsField() (+38 more)

### Community 8 - "Community 8"
Cohesion: 0.06
Nodes (52): authenticateCronRequest(), ArchitectureActionResult, ArchitectureStatus, getArchitectureStatus, Guarded, rebuildCodeDiagrams, refreshArchitectureSnapshot, requireAdmin() (+44 more)

### Community 9 - "Community 9"
Cohesion: 0.06
Nodes (41): AdminShell(), Go, ICONS, NavList(), Frame(), NotAdminScreen(), SIGN_IN_COOLDOWN_MS, SIGN_IN_MAX_FAILURES (+33 more)

### Community 10 - "Community 10"
Cohesion: 0.08
Nodes (42): FeatureGate(), FeatureOnly(), PlatformMark(), SiteFooter(), buildCatalog(), catalogQueryOptions, getCatalog, optimizedImage() (+34 more)

### Community 11 - "Community 11"
Cohesion: 0.07
Nodes (42): BrandLogo(), maskableNow(), introVideo(), IntroVideoButton(), IntroVideoCard(), IntroVideoDialog(), choices, LanguageSwitcher() (+34 more)

### Community 12 - "Community 12"
Cohesion: 0.09
Nodes (25): DirtyContext, Request, useConfirm(), AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter() (+17 more)

### Community 13 - "Community 13"
Cohesion: 0.09
Nodes (39): AssistantChat(), ask(), expireSession(), live(), save(), startHuman(), stopHuman(), submit() (+31 more)

### Community 14 - "Community 14"
Cohesion: 0.09
Nodes (43): boxFaces(), P(), buildingFor(), BuildingKind, BuildingSpec, cityBounds(), Footprint, GPt (+35 more)

### Community 15 - "Community 15"
Cohesion: 0.13
Nodes (41): AdminAttrs, adminCreateUser(), adminDeleteUser(), adminGetUserById(), adminListUsers(), adminUpdateUserById(), allowAttempt(), AuthError (+33 more)

### Community 16 - "Community 16"
Cohesion: 0.09
Nodes (36): FormTermsNote(), ProductCase(), ProductExercise(), change(), start(), FieldError(), RequestDraftControls(), RequestReview() (+28 more)

### Community 17 - "Community 17"
Cohesion: 0.08
Nodes (37): cleanup(), save(), show(), show(), admin(), cleanupRetention, getApplicationHealth, getRetentionPolicies (+29 more)

### Community 18 - "Community 18"
Cohesion: 0.08
Nodes (33): ALL_CATEGORIES, filterCatalog(), quarterRanges, pageUrl(), SITE_ORIGIN, languageFromSearch(), shareImageMeta(), buildTechnologyRoadmap() (+25 more)

### Community 19 - "Community 19"
Cohesion: 0.14
Nodes (29): ChatProductPage(), CompareTray(), ProductToolsActions(), DISCOVERY_GOALS, localizedProduct(), discoveryCriteria(), useLanguage(), useMyTools() (+21 more)

### Community 20 - "Community 20"
Cohesion: 0.09
Nodes (27): attachSupabaseAuth, BodyTooLargeError, bodyTooLargeResponse, isBodyTooLarge(), limitRequestBody(), MAX_BODY_BYTES, tooLarge(), consumeLastCapturedError() (+19 more)

### Community 21 - "Community 21"
Cohesion: 0.09
Nodes (20): RFC-3986, Route, postgresStore, Row, filesystemStore, s3SettingsFromEnv(), s3Store(), k() (+12 more)

### Community 22 - "Community 22"
Cohesion: 0.10
Nodes (31): GuardContext, ipEmailSubject(), listTourVisits, deleteFaqAnswer, rateLiveChat, RateResult, saveFaqAnswer, cleanStars() (+23 more)

### Community 24 - "Community 24"
Cohesion: 0.07
Nodes (22): clamp(), DiagramDownload, DiagramViewer(), onKeyDown(), onPointerDown(), onPointerMove(), pair(), DiagramViewerSource (+14 more)

### Community 25 - "Community 25"
Cohesion: 0.13
Nodes (29): JourneyRating(), MetricsPreference(), currentTourVisit(), DEFAULT_CONTACT_EMAIL, getPublicContactEmail, pending, browserPrivacySignal(), METRICS_OPT_OUT_KEY (+21 more)

### Community 26 - "Community 26"
Cohesion: 0.10
Nodes (22): save(), Exercise, exerciseKey(), readExercise(), SavedExercises(), sizes, ar, Copy (+14 more)

### Community 27 - "Community 27"
Cohesion: 0.09
Nodes (25): ReplyBody(), Chat, ChatHistory(), when(), Msg, RateChat(), ChatMarkdown(), readVisitorRating (+17 more)

### Community 28 - "Community 28"
Cohesion: 0.12
Nodes (30): CopyDecision(), copy(), Decision, Item, SavedDecisions(), SaveDecision(), TeamTrial(), decodeComparisonIds() (+22 more)

### Community 29 - "Community 29"
Cohesion: 0.12
Nodes (23): ArchyLibrary(), TestCase, ArchyOperations(), NewsletterPreview(), ProductQuality(), QualityField, actionLabel(), adminDictionaries (+15 more)

### Community 30 - "Community 30"
Cohesion: 0.14
Nodes (25): VisitTracker(), pending, startTourVisit, updateTourVisit, TOUR_VISIT_SESSION, TourVisit, tourVisitPatch(), distinctKeys() (+17 more)

### Community 31 - "Community 31"
Cohesion: 0.08
Nodes (25): archyPage(), ArchyPage, contextForAnswer(), kinds, pagePrompts(), pages, AssistantChallenge, AssistantRegistration (+17 more)

### Community 32 - "Community 32"
Cohesion: 0.12
Nodes (27): cubicPath(), HubBox, hubLink(), hubU(), L2DItem, l2dLayout(), LEGACY_DESKTOP_FILES, LEGACY_FILENAMES (+19 more)

### Community 33 - "Community 33"
Cohesion: 0.11
Nodes (23): submit(), createSupabaseFetch(), isNewSupabaseApiKey(), requireSupabaseAuth, createSupabaseAdminClient(), createSupabaseFetch(), isNewSupabaseApiKey(), changeAdminPassword (+15 more)

### Community 34 - "Community 34"
Cohesion: 0.09
Nodes (22): AdminActivityRow, AiMessageRow, listAssistantReplies, toAssistantReplyRow(), ACTIVITY_GROUPS, ActivityGroup, AiUsageView, AssistantReplyRow (+14 more)

### Community 35 - "Community 35"
Cohesion: 0.10
Nodes (26): AMOUNT_RANGES, base, csvCell(), CURRENCIES, FINANCIAL_KINDS, HOURS, httpsLink, OFFER_STATUSES (+18 more)

### Community 36 - "Community 36"
Cohesion: 0.11
Nodes (18): Route, Route, Route, Route, Route, legacyFileName(), OrbitalPortalStage(), orbitSpot() (+10 more)

### Community 37 - "Community 37"
Cohesion: 0.26
Nodes (8): TableInfo, castType(), CompileError, Compiler, ident(), parseSelect(), Filter, QuerySpec

### Community 38 - "Community 38"
Cohesion: 0.11
Nodes (14): ArchyActions, finishArchyClip(), playArchyClip(), archyGestureClips(), Pose, poses, createArchyRig(), Finish (+6 more)

### Community 39 - "Community 39"
Cohesion: 0.13
Nodes (22): dashboardQuery, DashboardSection(), Kpi(), MiniList(), Row(), FaqReplies(), CustomerFunnel(), WeeklyFunnel() (+14 more)

### Community 40 - "Community 40"
Cohesion: 0.18
Nodes (22): FactList(), HelpLinks(), Interactive(), Island(), JourneyLayout(), Lang, LayoutProps, MissionLayout() (+14 more)

### Community 41 - "Community 41"
Cohesion: 0.10
Nodes (27): allowed(), beneficiaryDetailsSchema, DiscoveryGoal, EMPTY_BENEFICIARY_DETAILS, list, LocalizedBeneficiaryDetails, LocalList, localList() (+19 more)

### Community 42 - "Community 42"
Cohesion: 0.10
Nodes (22): boardCentres(), cableAt(), cableJoints(), TB_REST, transformPercent(), BANDS, Breakable(), easeInOut() (+14 more)

### Community 43 - "Community 43"
Cohesion: 0.20
Nodes (27): addUpdate(), approveEditorial(), configured(), confirmation(), database(), editorialBody(), Entry, footer() (+19 more)

### Community 44 - "Community 44"
Cohesion: 0.16
Nodes (25): approvedAnswers(), chatInstructions(), chatSchema, ChatTurn, chatWithAssistant(), citeAnswer(), groqProvider(), instructions() (+17 more)

### Community 45 - "Community 45"
Cohesion: 0.12
Nodes (23): color(), onSave(), saveThemeCustomization, DESIGN_THEME_IDS, assetPath, cardRules(), clamp(), compactCustomization() (+15 more)

### Community 46 - "Community 46"
Cohesion: 0.14
Nodes (21): TeamTrials(), refresh(), TrialCard(), fail(), label(), remote(), save(), TrialBrief() (+13 more)

### Community 47 - "Community 47"
Cohesion: 0.15
Nodes (21): supabaseAdmin, LimitRule, Feature, features, issueCompletion, saveWorkPolicy, workPolicy, initialPolicy (+13 more)

### Community 48 - "Community 48"
Cohesion: 0.13
Nodes (20): listen(), textFor(), ArchyLauncher(), onToggle(), idleSequence, jokes, sessionStore(), ARCHY_LIGHTWEIGHT_KEY (+12 more)

### Community 49 - "Community 49"
Cohesion: 0.15
Nodes (22): importModels(), save(), aiConfigSchema, AiSettingsView, AiSpeed, applyChatEngine, getAiSettings, listOpenAiModels (+14 more)

### Community 50 - "Community 50"
Cohesion: 0.11
Nodes (20): ASSET_BUCKET, bundledFonts, colorTokens, defaultSettings, FilterChip, FontChoice, fontChoices, mapProduct() (+12 more)

### Community 51 - "Community 51"
Cohesion: 0.12
Nodes (22): AnimationIntensity, defaultDesignTheme, DesignThemeId, DesignThemeMeta, DesignThemeSetting, FONT_FAMILIES, fontsHrefFor(), INTENSITY_SCALE (+14 more)

### Community 52 - "Community 52"
Cohesion: 0.10
Nodes (17): RequestIdentity, resolveRequestIdentity(), verifiedRequestAccount(), needsVisitorReply(), REQUEST_STATUSES, clarifyRequest, getMyJourney, historySchema (+9 more)

### Community 53 - "Community 53"
Cohesion: 0.19
Nodes (13): blobStore(), hmac(), asRole(), serviceRunsAsOwner(), guessType(), safeObjectPath(), serveObject(), signature() (+5 more)

### Community 54 - "Community 54"
Cohesion: 0.11
Nodes (13): AuthErr, AuthEvent, ChangeHandler, Session, User, Executor, fromTable(), rpcCall() (+5 more)

### Community 55 - "Community 55"
Cohesion: 0.18
Nodes (22): along(), AUTO_START_MS, backgroundMix(), corePoint(), elastic(), fileSlots(), FIX_TOTAL_MS, FixPhase (+14 more)

### Community 56 - "Community 56"
Cohesion: 0.14
Nodes (21): Frame(), FrameDescription(), FrameFooter(), FrameHeader(), FrameTitle(), hiddenTrap, InlineContext, ToolRequestDialog() (+13 more)

### Community 57 - "Community 57"
Cohesion: 0.13
Nodes (21): AccessPayload, b64u(), CHALLENGE_KEY_LABEL, challengeKey(), ChallengePayload, fromBase64Url(), GATE_KEY_LABEL, gateSecret() (+13 more)

### Community 58 - "Community 58"
Cohesion: 0.15
Nodes (19): bearer(), crossSite(), handleNeon(), health(), json(), readJson(), requestAuth(), Change (+11 more)

### Community 59 - "Community 59"
Cohesion: 0.15
Nodes (16): ProductMotion(), Toaster(), ToasterProps, SiteSettings, directionOf(), effectiveLanguage(), resolveLanguage(), LanguageProvider() (+8 more)

### Community 60 - "Community 60"
Cohesion: 0.18
Nodes (14): applyNeonEnv(), Env, runtimeDatabaseUrl(), siteUrl(), neonFetch(), withApiSecurityHeaders(), fetch(), filePath() (+6 more)

### Community 61 - "Community 61"
Cohesion: 0.13
Nodes (18): FunctionInfo, Relation, ALLOWED_SCHEMAS, arrayLiteral(), Compiled, embeddedName(), encodeValue(), int() (+10 more)

### Community 62 - "Community 62"
Cohesion: 0.24
Nodes (3): authErr(), BrowserAuth, call()

### Community 63 - "Community 63"
Cohesion: 0.14
Nodes (17): band(), depthFactor(), DESKTOP, desktopPlan(), FloorPlan, mirror(), mx(), rect() (+9 more)

### Community 64 - "Community 64"
Cohesion: 0.25
Nodes (17): ProductWaitlist(), waitlistCountText(), ARCHONE_ID, archoneSoonTarget(), calendarStamp(), hasLaunched(), launchDayLabel(), launchGoogleCalendarHref() (+9 more)

### Community 65 - "Community 65"
Cohesion: 0.18
Nodes (16): RequestImages(), ownedReplay(), RequestResult, submitRequest, normaliseRequest(), IMAGE_TYPES, imageDimensions(), matchesImageSignature() (+8 more)

### Community 66 - "Community 66"
Cohesion: 0.19
Nodes (17): openAssistantWindow(), openToolRequestInChat(), explainComparison(), bestMatch(), CLEAR_MS, cycleMs(), DEFAULT_PROBLEMS, HOLD_MS (+9 more)

### Community 67 - "Community 67"
Cohesion: 0.18
Nodes (14): IssueEditor(), CloudOption(), useWorkPolicy(), AskRecords(), search(), blank, Card, cardSchema (+6 more)

### Community 68 - "Community 68"
Cohesion: 0.15
Nodes (15): ArchyGuide(), ArchyOpenIntent, archyComparePrompt(), archyContext(), ARCHY_GREETING_MAX, ARCHY_GUIDE_DELAY_RANGE, ARCHY_PITCH_RANGE, ARCHY_RATE_RANGE (+7 more)

### Community 69 - "Community 69"
Cohesion: 0.17
Nodes (14): checkLimits(), clientIp(), consumeLimits(), hashSubject(), LimitOutcome, noteBudgetUsage(), rateLimitSubjectKey(), SYSTEM_ACTOR_ID (+6 more)

### Community 70 - "Community 70"
Cohesion: 0.16
Nodes (17): cleanField(), cleanString(), DraftRecord, DraftStatus, MAX, NON_SENSITIVE, parseRequestDraft(), PERSONAL (+9 more)

### Community 71 - "Community 71"
Cohesion: 0.19
Nodes (16): Catalog, current(), functionCandidates(), key(), load(), relationsFor(), tableInfo(), executeSpec() (+8 more)

### Community 72 - "Community 72"
Cohesion: 0.13
Nodes (9): Channel, createBrowserClient(), AnyClient, AuthApiError, AuthError, createClient(), PostgrestError, registerServerFactory() (+1 more)

### Community 73 - "Community 73"
Cohesion: 0.23
Nodes (16): behindSun(), depthIndex(), formatTDays(), formatTMinus(), idHue(), Orbit, orbitLayout(), placeLabel() (+8 more)

### Community 74 - "Community 74"
Cohesion: 0.13
Nodes (12): morphAt(), noise(), onlineCount(), polylineToCubic(), spaghetti(), subdivide(), tbBoard(), TbCable (+4 more)

### Community 75 - "Community 75"
Cohesion: 0.15
Nodes (18): branchGeometry(), buildBranch(), Dir, distanceTo(), fitLabel(), LABEL_FONT, labelWidth(), LayoutBranch (+10 more)

### Community 76 - "Community 76"
Cohesion: 0.14
Nodes (11): ContactInfo, contactInfoSchema, validateRestore(), DEFAULT_TERMS_AR, DEFAULT_TERMS_EN, TERMS_MAX, TermsBlock, TermsContent (+3 more)

### Community 77 - "Community 77"
Cohesion: 0.22
Nodes (15): accentFor(), ACCENTS, deckSettledAt(), easeOut(), FAN_MS, fanPose(), FLIP_GAP_MS, FLIP_MS (+7 more)

### Community 78 - "Community 78"
Cohesion: 0.18
Nodes (15): ProductFitFields(), bilingual(), bilingualList(), toggle(), Choice(), MOBILE_STYLES, Nav, NavigationSettings() (+7 more)

### Community 79 - "Community 79"
Cohesion: 0.18
Nodes (13): operationRows(), StepHelp(), architecture, Practice, productPractice, allowed(), BeneficiaryFact(), ClassicProductDetail() (+5 more)

### Community 80 - "Community 80"
Cohesion: 0.19
Nodes (15): ARCHY_TOUR_HAND, ARCHY_TOUR_KEY, ARCHY_TOUR_MS, ARCHY_TOUR_PHASES, ARCHY_TOUR_SCALE, archyTour, ArchyTourPhase, ArchyTourSnapshot (+7 more)

### Community 81 - "Community 81"
Cohesion: 0.22
Nodes (14): getJourneyOverview, recordJourneyEvent, recordJourney(), JOURNEY_EVENTS, JourneyAggregateRow, JourneyEvent, journeyEventSchema, monthlyRequestCount() (+6 more)

### Community 82 - "Community 82"
Cohesion: 0.24
Nodes (14): clusterCentres(), clusterTargets(), Formation, FORMATION_MS, formationAt(), FORMATIONS, gridTargets(), particleCount() (+6 more)

### Community 83 - "Community 83"
Cohesion: 0.16
Nodes (14): createSupabaseClient(), createSupabaseFetch(), isNewSupabaseApiKey(), serverSupabaseUrl(), CompositeTypes, Constants, Database, DatabaseWithoutInternals (+6 more)

### Community 84 - "Community 84"
Cohesion: 0.18
Nodes (11): getLanguageCookie, savedLanguage(), Direction, Language, LANGUAGE_COOKIE, LANGUAGE_STORAGE_KEY, languageCookie(), languageFromCookie() (+3 more)

### Community 85 - "Community 85"
Cohesion: 0.26
Nodes (14): EA_LAYERS, EaLayer, CATEGORY_LAYER, chipWidth(), CYCLE_MS, explodeAt(), groupByLayer(), iso() (+6 more)

### Community 86 - "Community 86"
Cohesion: 0.21
Nodes (11): defaultFrom(), installResendBridge(), bridged(), Mail, sendMail(), sendSmtp(), sendTestMail(), smtp() (+3 more)

### Community 87 - "Community 87"
Cohesion: 0.26
Nodes (11): ProductTestimonial(), Testimonial, TestimonialInput, TESTIMONIALS_URL, testimonialsForProduct(), testimonialsSeo(), testimonialText(), Avatar() (+3 more)

### Community 88 - "Community 88"
Cohesion: 0.27
Nodes (11): chipSlots(), coverRadius(), easeInOut(), EXPAND_MS, IDLE_MS, LENS_RADIUS, lensRadius(), lissajous() (+3 more)

### Community 89 - "Community 89"
Cohesion: 0.27
Nodes (12): archyTourNeedsRewind(), archyTourStorage(), markArchyTourDone(), requestArchyTourClip(), resetArchyTour(), setArchyTourPhase(), shouldRunArchyTour(), startBrowserTourVisit() (+4 more)

### Community 90 - "Community 90"
Cohesion: 0.19
Nodes (11): joinNewsletter, manageNewsletter, monthSchema, newsletterPreferences, prefsSchema, productIdSchema, waitlistInputSchema, authoritativeFeatureState() (+3 more)

### Community 91 - "Community 91"
Cohesion: 0.21
Nodes (11): TerminalBody(), COMMANDS, completeCommand(), findProduct(), riyadhNow(), runCommand(), status(), TermAction (+3 more)

### Community 92 - "Community 92"
Cohesion: 0.22
Nodes (7): AffiliateRow, affiliatesQueryOptions, listAffiliates, resolveAsset(), AffiliatesPage(), fallbackAffiliates(), Route

### Community 93 - "Community 93"
Cohesion: 0.31
Nodes (9): AcquisitionGuidePanel(), AcquisitionGuide, acquisitionGuide(), salesMailto(), archoneLaunchLabel(), localizeBeneficiaryDetails(), pick(), ProductCategory (+1 more)

### Community 94 - "Community 94"
Cohesion: 0.15
Nodes (6): restore(), CATALOG_TTL_MS, Entry, signed, SIGNED_URL_REUSE_MS, restoreSettingsVersion

### Community 95 - "Community 95"
Cohesion: 0.17
Nodes (9): ARCHY_GREETING_SESSION_KEY, ARCHY_GREETING_VISIBLE_MS, ARCHY_HOP_DELAY_MS, ARCHY_MODEL_WAIT_MS, ARCHY_MUTED_STORAGE_KEY, SessionReader, SessionWriter, ArchySpeechStatus (+1 more)

### Community 96 - "Community 96"
Cohesion: 0.28
Nodes (12): aesKey(), decryptSecret(), decryptWith(), deriveSubkey(), encoder, encryptSecret(), fromB64(), isEncrypted() (+4 more)

### Community 97 - "Community 97"
Cohesion: 0.21
Nodes (8): verifiedClaims(), bearerOf(), createServerClient(), exec(), role(), Options, safeEqual(), SERVICE

### Community 98 - "Community 98"
Cohesion: 0.22
Nodes (12): Box, CHIP_CODE_MAX, chipCode(), CircuitLayout, circuitLayout(), desktopLayout(), hTrace(), mobileLayout() (+4 more)

### Community 99 - "Community 99"
Cohesion: 0.32
Nodes (11): Db, issueTourVisitToken(), recordTourSupport(), secret(), tourVisitorIdentity(), verifyTourVisitToken(), gateSecrets(), issueAccessToken() (+3 more)

### Community 100 - "Community 100"
Cohesion: 0.20
Nodes (4): atlasActions, AtlasPuppet(), Limb(), objects

### Community 101 - "Community 101"
Cohesion: 0.27
Nodes (10): AdminResult, publishableClient(), deleteTestimonial, listAllTestimonials, listTestimonials, Row, saveTestimonial, testimonialsQueryOptions (+2 more)

### Community 102 - "Community 102"
Cohesion: 0.27
Nodes (3): BlobStore, withContentPackage(), packaged()

### Community 103 - "Community 103"
Cohesion: 0.18
Nodes (3): THEME_ART, ThemeArt, themedLogo()

### Community 104 - "Community 104"
Cohesion: 0.31
Nodes (9): addRequestReply, composeNotice(), emailSendingConfigured(), notifyCustomer(), RequestNotice, RequestRow, sender(), STATUS_TEXT (+1 more)

### Community 105 - "Community 105"
Cohesion: 0.40
Nodes (9): SupportPage(), invalid(), k(), payload(), select(), submit(), text(), tr() (+1 more)

### Community 107 - "Community 107"
Cohesion: 0.29
Nodes (6): CommonQuestion, commonQuestions(), FAQ_PROMPT_LIMIT, MAX_STARS, MIN_STARS, normalizeQuestion()

### Community 108 - "Community 108"
Cohesion: 0.29
Nodes (3): ABOUT_IMAGE_URL, ABOUT_PATH_URL, ABOUT_STEPS_URL

### Community 109 - "Community 109"
Cohesion: 0.38
Nodes (7): save(), fontsHref(), isKnownFont(), isValidColor(), siteFontStack(), themeCss(), SiteTheme()

### Community 110 - "Community 110"
Cohesion: 0.29
Nodes (5): DEFAULT_NAVIGATION, internalPaths, NavigationItem, navigationItemSchema, navigationSchema

### Community 111 - "Community 111"
Cohesion: 0.40
Nodes (4): journeyStops(), near(), restPosition(), settlePosition()

### Community 113 - "Community 113"
Cohesion: 0.60
Nodes (4): measured(), noteAiFailures(), Operation, recordTelemetry()

### Community 114 - "Community 114"
Cohesion: 0.60
Nodes (4): trialFeedback, FeedbackPage(), InvitationForm(), Route

## Knowledge Gaps
- **1 isolated node(s):** `RFC-3986`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 828 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useLanguage()` connect `Community 19` to `Community 0`, `Community 1`, `Community 2`, `Community 3`, `Community 4`, `Community 10`, `Community 11`, `Community 13`, `Community 14`, `Community 16`, `Community 18`, `Community 25`, `Community 26`, `Community 27`, `Community 28`, `Community 29`, `Community 32`, `Community 35`, `Community 36`, `Community 40`, `Community 42`, `Community 48`, `Community 51`, `Community 52`, `Community 55`, `Community 56`, `Community 59`, `Community 64`, `Community 65`, `Community 66`, `Community 68`, `Community 73`, `Community 77`, `Community 79`, `Community 82`, `Community 85`, `Community 87`, `Community 88`, `Community 90`, `Community 91`, `Community 92`, `Community 93`, `Community 105`, `Community 114`?**
  _High betweenness centrality (0.102) - this node is a cross-community bridge._
- **What connects `RFC-3986` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.04909090909090909 - nodes in this community are weakly interconnected._
- **Why does `Button` connect `Community 1` to `Community 2`, `Community 4`, `Community 6`, `Community 7`, `Community 9`, `Community 10`, `Community 11`, `Community 12`, `Community 13`, `Community 16`, `Community 18`, `Community 19`, `Community 24`, `Community 25`, `Community 26`, `Community 27`, `Community 28`, `Community 29`, `Community 35`, `Community 39`, `Community 46`, `Community 47`, `Community 48`, `Community 52`, `Community 56`, `Community 59`, `Community 64`, `Community 65`, `Community 67`, `Community 68`, `Community 78`, `Community 79`, `Community 87`, `Community 90`, `Community 92`, `Community 93`, `Community 105`, `Community 114`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05630834086118639 - nodes in this community are weakly interconnected._
- **Why does `QuerySpec` connect `Community 37` to `Community 97`, `Community 71`, `Community 54`, `Community 23`, `Community 58`, `Community 61`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.08571428571428572 - nodes in this community are weakly interconnected._