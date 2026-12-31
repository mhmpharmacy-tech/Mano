package com.example.ui

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import com.example.ui.theme.ManoMotion
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.HelpOutline
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.Help
import androidx.compose.material.icons.outlined.ChildCare
import androidx.compose.material.icons.outlined.HealthAndSafety
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.LocalPharmacy
import androidx.compose.material.icons.outlined.MedicalServices
import androidx.compose.material.icons.outlined.Spa
import androidx.compose.material.icons.automirrored.rounded.Assignment
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.BrightnessAuto
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.DeviceThermostat
import androidx.compose.material.icons.rounded.GridView
import androidx.compose.material.icons.rounded.HealthAndSafety
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Language
import androidx.compose.material.icons.rounded.LightMode
import androidx.compose.material.icons.rounded.LocalPharmacy
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.Menu
import androidx.compose.material.icons.rounded.PersonOutline
import androidx.compose.material.icons.rounded.Print
import androidx.compose.material.icons.rounded.QrCodeScanner
import androidx.compose.material.icons.rounded.Restaurant
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material.icons.rounded.Vaccines
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.NavigationDrawerItem
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SuggestionChip
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.material3.rememberDrawerState
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.core.view.WindowCompat
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.credentials.CredentialManager
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.ViewModelProvider.AndroidViewModelFactory.Companion.APPLICATION_KEY
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import androidx.navigation.NavDestination
import androidx.navigation.NavDestination.Companion.hasRoute
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.toRoute
import com.example.R
import com.example.data.FeverLogCloud
import com.example.data.FirebaseFunctionsConsultationGateway
import com.example.data.ManoCloudRepository
import com.example.data.ManoPreferencesRepository
import com.example.data.ManoThemeMode
import com.example.data.MedicationDoseLogCloud
import com.example.domain.model.AgeBand
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.ConsultationCategory
import com.example.domain.model.MascotPose
import com.example.domain.model.ProfileSyncDiagnostic
import com.example.domain.model.TopicCategory
import com.example.domain.model.TreatmentPlanFormatter
import com.example.domain.model.VaccineRecord
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.HighFeverClinicalAlert
import com.example.domain.util.ManoDeepLinkParser
import com.example.domain.util.PersianNormalizer
import com.example.domain.util.VaccinationScheduleEngine
import com.example.notifications.BottleDiscardReminderScheduler
import com.example.notifications.HighFeverNotificationHelper
import com.example.notifications.TreatmentPlanNotificationHelper
import com.example.notifications.TreatmentPlanReminderScheduler
import com.example.notifications.VaccineNotificationHelper
import com.example.notifications.VaccineReminderScheduler
import com.example.ui.components.AcademyPrefsStore
import com.example.ui.components.SuspensionDiscardTrackerEngine
import com.example.ui.auth.attemptAutoSignIn
import com.example.ui.auth.authStateFlow
import com.example.ui.components.AlertSeverity
import com.example.ui.components.EmptyState
import com.example.ui.components.HighFeverUrgentAlertDialog
import com.example.ui.components.CatalogCategoryIcon
import com.example.ui.components.CatalogIconSpec
import com.example.ui.components.rememberManoFeatureGlyphs
import com.example.ui.components.ManoAtmosphericBackdrop
import com.example.ui.components.ManoBrandCrest
import com.example.ui.components.ManoComponentDefaults
import com.example.ui.components.ManoDayNightCapsule
import com.example.ui.components.ManoDeviceTiltProvider
import com.example.ui.components.ManoIconButton
import com.example.ui.components.ManoIconMedallion
import com.example.ui.components.ManoIconScale
import com.example.ui.components.ManoInput
import com.example.ui.components.ManoKidWordmark
import com.example.ui.components.ManoOnboardingOverlay
import com.example.ui.components.PediatricIconKind
import com.example.ui.components.SeverityAlert
import com.example.ui.components.TopicAccentRole
import com.example.ui.components.VisitDraftModalBottomSheet
import com.example.ui.components.resolveAccentColor
import com.example.ui.util.ManoSensitiveCacheCleaner
import com.example.ui.theme.CoralCare
import com.example.ui.theme.DarkBorder
import com.example.ui.theme.DarkSurface
import com.example.ui.theme.HairlineBorder
import com.example.ui.theme.LocalManoDarkTheme
import com.example.ui.theme.MangoCare
import com.example.ui.theme.ManoKidsTheme
import com.example.ui.theme.ManoTheme
import com.example.ui.theme.MinimalGoldDark
import com.example.ui.theme.PlumCare
import com.example.ui.theme.PureWhite
import com.example.ui.theme.SageCare
import com.example.ui.theme.ShadowSlate
import com.example.ui.theme.SkyCare
import com.example.ui.navigation.AskPharmacistRoute
import com.example.ui.navigation.CareCardsRoute
import com.example.ui.navigation.ClinicalVisitSheetRoute
import com.example.ui.navigation.DevicesRoute
import com.example.ui.navigation.FaqRoute
import com.example.ui.navigation.FeverDoseCalculatorRoute
import com.example.domain.model.PreviousCare
import com.example.ui.navigation.GrowthRoute
import com.example.ui.navigation.HomeRoute
import com.example.ui.navigation.InfoRoute
import com.example.ui.navigation.LabsRoute
import com.example.ui.navigation.MedicineDetailRoute
import com.example.ui.navigation.MedicinesRoute
import com.example.ui.navigation.ProductAtlasRoute
import com.example.ui.screens.ProductAtlasNativeScreen
import com.example.ui.navigation.MyChildRoute
import com.example.ui.navigation.NutritionRoute
import com.example.ui.navigation.Pediatric3DStudioRoute
import com.example.ui.navigation.PharmacistPortalRoute
import com.example.ui.navigation.SkinRoute
import com.example.ui.navigation.SupplementsHygieneRoute
import com.example.ui.navigation.SymptomsRoute
import com.example.ui.navigation.SyrupScannerRoute
import com.example.ui.navigation.TopicDetailRoute
import com.example.ui.navigation.TopicsRoute
import com.example.ui.navigation.TreatmentPlanRoute
import com.example.ui.navigation.VaccinesRoute
import com.example.ui.screens.AskPharmacistScreen
import com.example.ui.screens.CareCardsScreen
import com.example.ui.screens.ClinicalVisitSheetScreen
import com.example.ui.screens.DevicesScreen
import com.example.ui.screens.FaqScreen
import com.example.ui.screens.FeverDoseCalculatorScreen
import com.example.ui.screens.GrowthScreen
import com.example.ui.screens.HomeScreen
import com.example.ui.screens.InfoScreen
import com.example.ui.screens.LabsScreen
import com.example.ui.screens.MedicineDetailScreen
import com.example.ui.screens.MedicinesScreen
import com.example.ui.screens.MyChildScreen
import com.example.ui.screens.NutritionAdvisorScreen
import com.example.ui.screens.Pediatric3DStudioScreen
import com.example.ui.screens.PharmacistPortalScreen
import com.example.ui.screens.SkinScreen
import com.example.ui.screens.SupplementsHygieneScreen
import com.example.ui.screens.SymptomNavigatorScreen
import com.example.ui.screens.SyrupScannerScreen
import com.example.ui.screens.TopicDetailScreen
import com.example.ui.screens.TopicsScreen
import com.example.ui.screens.TreatmentPlanScreen
import com.example.ui.screens.VaccinesScreen
import com.example.ui.viewmodel.CloudDataState
import com.example.ui.viewmodel.ManoCloudSyncViewModel
import com.example.ui.viewmodel.ManoNutritionViewModel
import com.example.ui.viewmodel.ManoSafetyTriageAiViewModel
import com.example.ui.viewmodel.ManoSyrupScannerViewModel
import com.example.ui.viewmodel.ManoViewModel
import com.example.ui.viewmodel.ManoVisitDraftViewModel
import com.example.widget.FeverTimelineWidgetStore
import com.google.firebase.Firebase
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.auth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.functions.FirebaseFunctions
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

enum class ManoWorkspaceRole {
  FAMILY,
  PHARMACIST,
}

private data class NavTab(
  val label: String,
  val glyphKey: String,
  val route: Any,
  val tag: String,
  val accentRole: TopicAccentRole,
  val opensDrawer: Boolean = false,
  val exitsToFamily: Boolean = false,
)

private data class DrawerNavItem(
  val label: String,
  val icon: ImageVector,
  val route: Any,
  val accentRole: TopicAccentRole,
  val iconKind: PediatricIconKind? = null,
  val testTag: String? = null,
)

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun ManoApp(
  viewModel: ManoViewModel = viewModel(),
  openTimelineOnLaunch: Boolean = false,
  onConsumedTimelineLaunch: () -> Unit = {},
  openVaccinesOnLaunch: Boolean = false,
  onConsumedVaccinesLaunch: () -> Unit = {},
  openTreatmentPlanOnLaunch: Boolean = false,
  onConsumedTreatmentPlanLaunch: () -> Unit = {},
  openMedicationAcademyOnLaunch: Boolean = false,
  onConsumedMedicationAcademyLaunch: () -> Unit = {},
  pendingDeepLinkUri: String? = null,
  onConsumedDeepLinkUri: () -> Unit = {},
  forceShowOnboarding: Boolean = false,
) {
  val context = LocalContext.current
  val navGlyphs = rememberManoFeatureGlyphs()
  var auth by remember(context) { mutableStateOf<FirebaseAuth?>(null) }
  LaunchedEffect(context) {
    val resolvedAuth =
      withContext(Dispatchers.IO) {
        runCatching {
          if (FirebaseApp.getApps(context).isEmpty()) {
            FirebaseApp.initializeApp(context)
          }
          Firebase.auth
        }.getOrNull()
      }
    auth = resolvedAuth
  }
  val currentUser: FirebaseUser? by
    (auth?.authStateFlow() ?: remember { flowOf<FirebaseUser?>(null) })
.collectAsStateWithLifecycle(initialValue = auth?.currentUser)

  val navController = rememberNavController()
  val uiState by viewModel.uiState.collectAsStateWithLifecycle()
  val themeMode by viewModel.themeMode.collectAsStateWithLifecycle()
  val localChildProfile by viewModel.localChildProfile.collectAsStateWithLifecycle()
  val childG6pdStatus by viewModel.childG6pdStatus.collectAsStateWithLifecycle()
  val effectiveG6pdShieldEnabled =
    childG6pdStatus == com.example.domain.util.ChildG6pdStatus.CONFIRMED_DEFICIENT ||
      (childG6pdStatus == com.example.domain.util.ChildG6pdStatus.UNKNOWN &&
        com.example.ui.components.G6pdActiveShieldEngine.isEnabled(context))
  fun toggleG6pdShieldSynced(enabled: Boolean) {
    com.example.ui.components.G6pdActiveShieldEngine.setEnabled(context, enabled)
    viewModel.setChildG6pdStatus(
      if (enabled) com.example.domain.util.ChildG6pdStatus.CONFIRMED_DEFICIENT
      else com.example.domain.util.ChildG6pdStatus.UNKNOWN,
    )
    viewModel.showToast(
      if (enabled) {
        "سپر فعال فاویسم (G6PD) روشن شد — هشدار خودکار در خانه، کمد دارویی و برگه ویزیت فعال است."
      } else {
        "سپر فعال فاویسم (G6PD) غیرفعال شد."
      },
    )
  }
  val localFeverLogs by viewModel.localFeverLogs.collectAsStateWithLifecycle()
  val localDoseLogs by viewModel.localDoseLogs.collectAsStateWithLifecycle()
  val checkedMilestoneIds by viewModel.checkedMilestoneIds.collectAsStateWithLifecycle()
  val localBookmarkedSlugs by viewModel.bookmarkedSlugs.collectAsStateWithLifecycle()
  val selectedAgeBand by viewModel.selectedAgeBand.collectAsStateWithLifecycle()
  val localVisitDrafts by viewModel.localVisitDrafts.collectAsStateWithLifecycle()
  val savedNutritionPlans by viewModel.savedNutritionPlans.collectAsStateWithLifecycle()
  val childHeightCm by viewModel.childHeightCm.collectAsStateWithLifecycle()
  val checkedMedSafetyIds by viewModel.checkedMedSafetyIds.collectAsStateWithLifecycle()
  val childBirthDateEpochMs by viewModel.childBirthDateEpochMs.collectAsStateWithLifecycle()
  val localVaccineRecords by viewModel.localVaccineRecords.collectAsStateWithLifecycle()
  val vaccineReminderSettings by viewModel.vaccineReminderSettings.collectAsStateWithLifecycle()
  val notifiedVaccineReminderKeys by viewModel.notifiedVaccineReminderKeys.collectAsStateWithLifecycle()
  val savedGalacticSelection by viewModel.savedGalacticSelection.collectAsStateWithLifecycle()
  val localSyrupScans by viewModel.savedSyrupScans.collectAsStateWithLifecycle()
  val hapticIntensity by viewModel.hapticIntensity.collectAsStateWithLifecycle()
  val webGlQuality by viewModel.webGlQuality.collectAsStateWithLifecycle()
  val treatmentPlan by viewModel.treatmentPlan.collectAsStateWithLifecycle()

  val snackbarHostState = remember { SnackbarHostState() }
  val drawerState = rememberDrawerState(DrawerValue.Closed)
  val scope = rememberCoroutineScope()
  var showGlobalSearchSheet by remember { mutableStateOf(false) }
  var showVisitDraftSheet by remember { mutableStateOf(false) }
  var pendingAcademyGuideId by rememberSaveable { mutableStateOf<String?>(null) }
  var manualOnboardingOpen by remember { mutableStateOf(forceShowOnboarding) }
  var isPreviewBannerDismissed by remember { mutableStateOf(false) }
  var localEraseEpoch by remember { mutableIntStateOf(0) }
  val caregiverSessionKey = "${currentUser?.uid ?: "guest"}_$localEraseEpoch"

  // Discard ephemeral clinical drafts when the caregiver/account changes. Persistent
  // offline records remain on this device until the caregiver explicitly erases them.
  // Cloud and feature ViewModels below are separately keyed by caregiverSessionKey / UID.
  var observedCaregiverUid by remember { mutableStateOf(currentUser?.uid) }
  LaunchedEffect(currentUser?.uid) {
    val newUid = currentUser?.uid
    if (observedCaregiverUid != newUid) {
      viewModel.clearTransientHealthSession()
      showVisitDraftSheet = false
      val cleaned = withContext(Dispatchers.IO) { runCatching { ManoSensitiveCacheCleaner.clear(context) }.getOrDefault(true) }
      if (!cleaned) {
        viewModel.showToast("فایل‌های موقت حساب قبلی کامل پاک نشدند؛ برای حذف کامل، حافظه برنامه را از تنظیمات دستگاه پاک کنید.")
      }
    }
    observedCaregiverUid = newUid
  }

  // Strictly auth-gated Cloud Sync ViewModel: only instantiated and observed while currentUser != null
  val activeAuth = auth
  val activeUid = currentUser?.uid
  val cloudVm: ManoCloudSyncViewModel? =
    if (activeAuth != null && activeUid != null) {
      key(activeUid) {
        viewModel(
          key = activeUid,
          factory =
            viewModelFactory {
              initializer {
                val app = checkNotNull(this[APPLICATION_KEY]) { "APPLICATION_KEY missing" }
                val databaseId = app.getString(R.string.firestore_database_id)
                val db = FirebaseFirestore.getInstance(databaseId)
                val functionsGateway =
                  runCatching { FirebaseFunctionsConsultationGateway(FirebaseFunctions.getInstance("us-central1")) }.getOrNull()
                ManoCloudSyncViewModel(
                  repository = ManoCloudRepository(db, activeAuth, functionsGateway),
                  currentUserId = activeUid,
                  prefs = ManoPreferencesRepository(app.applicationContext),
                )
              }
            },
        )
      }
    } else {
      null
    }

  val lifecycleOwner = LocalLifecycleOwner.current
  DisposableEffect(lifecycleOwner, cloudVm) {
    val observer = LifecycleEventObserver { _, event ->
      if (event == Lifecycle.Event.ON_RESUME) {
        cloudVm?.syncPendingOfflineQueue(silent = true)
      }
    }
    lifecycleOwner.lifecycle.addObserver(observer)
    onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
  }

  val cloudToast by cloudVm?.cloudToastFa?.collectAsStateWithLifecycle() ?: remember { mutableStateOf(null) }
  val cloudProfileState by cloudVm?.childProfileState?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf<CloudDataState<ChildProfileDemo?>>(CloudDataState.Success(null)) }
  val cloudDoseLogsState by cloudVm?.doseLogsState?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf<CloudDataState<List<MedicationDoseLogCloud>>>(CloudDataState.Success(emptyList())) }
  val cloudFeverLogsState by cloudVm?.feverLogsState?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf<CloudDataState<List<FeverLogCloud>>>(CloudDataState.Success(emptyList())) }
  val cloudConsultationsState by cloudVm?.consultationsState?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf<CloudDataState<List<com.example.domain.model.ConsultationRequestDemo>>>(CloudDataState.Success(emptyList())) }
  val serverConsultations by cloudVm?.serverConsultations?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(emptyList()) }
  val acceptingPharmacies by cloudVm?.acceptingPharmacies?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(emptyList()) }
  val selectedPharmacyId by cloudVm?.selectedPharmacyId?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(null) }
  val pendingInvitationPharmacyId by cloudVm?.pendingInvitationPharmacyId?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(null) }
  val isSubmittingConsultation by cloudVm?.isSubmittingConsultation?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(false) }
  val serverConsultationErrorFa by cloudVm?.serverConsultationErrorFa?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(null) }
  val staffAccessStatus by cloudVm?.staffAccessStatus?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(com.example.domain.model.StaffAccessStatus()) }
  val staffInboxCases by cloudVm?.staffInboxCases?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(emptyList()) }
  val isLoadingStaffInbox by cloudVm?.isLoadingStaffInbox?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(false) }
  val staffActionInFlightCaseId by cloudVm?.staffActionInFlightCaseId?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(null) }
  val staffErrorFa by cloudVm?.staffErrorFa?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(null) }
  val cloudBookmarks by cloudVm?.bookmarkedSlugsState?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(emptySet<String>()) }
  val cloudVisitDraftsState by cloudVm?.visitDraftsState?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf<CloudDataState<List<com.example.domain.model.DoctorVisitDraft>>>(CloudDataState.Success(emptyList())) }
  val cloudVaccineRecordsState by cloudVm?.vaccineRecordsState?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf<CloudDataState<List<VaccineRecord>>>(CloudDataState.Success(emptyList())) }
  val cloudSyrupScansState by cloudVm?.syrupScansState?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf<CloudDataState<List<com.example.domain.model.SavedSyrupScan>>>(CloudDataState.Success(emptyList())) }
  val scopedLocalProfileRecord by cloudVm?.scopedLocalProfileRecord?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(null) }
  val scopedPendingConsultations by cloudVm?.scopedPendingConsultations?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(emptyList()) }
  val scopedPendingDoseLogs by cloudVm?.scopedPendingDoseLogs?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(emptyList()) }
  val isSyncingOfflineQueue by cloudVm?.isSyncingOfflineQueue?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(false) }
  val profileSyncDiagnostic by cloudVm?.profileSyncDiagnostic?.collectAsStateWithLifecycle()
    ?: remember { mutableStateOf(ProfileSyncDiagnostic()) }

  val effectiveBookmarks = if (currentUser != null) cloudBookmarks else localBookmarkedSlugs
  val cloudProfile = (cloudProfileState as? CloudDataState.Success)?.data
  val pendingProfileSync = currentUser != null && scopedLocalProfileRecord?.pendingCloudSync == true
  val effectiveChildProfile =
    if (currentUser != null) {
      val localScoped = scopedLocalProfileRecord
      if (pendingProfileSync && localScoped != null) {
        localScoped.profile
      } else {
        cloudProfile ?: localScoped?.profile
      }
    } else {
      localChildProfile
    }
  val offlineQuestions by viewModel.offlineQuestions.collectAsStateWithLifecycle(initialValue = emptyList())
  val savedLabReviews by viewModel.savedLabReviews.collectAsStateWithLifecycle(initialValue = emptyList())
  val savedCareFollowUps by viewModel.savedCareFollowUps.collectAsStateWithLifecycle(initialValue = emptyList())
  val scheduledCareReminders by viewModel.scheduledCareReminders.collectAsStateWithLifecycle(initialValue = emptyList())
  val effectiveConsultations =
    if (currentUser != null) {
      val legacyList = (cloudConsultationsState as? CloudDataState.Success)?.data ?: emptyList()
      val merged = (scopedPendingConsultations + serverConsultations + legacyList).distinctBy { it.id }
      uiState.askPharmacist.copy(requests = merged)
    } else {
      uiState.askPharmacist.copy(requests = offlineQuestions)
    }

  val activeCloudDoseLogs =
    if (currentUser != null) (cloudDoseLogsState as? CloudDataState.Success)?.data ?: emptyList() else emptyList()
  val activeCloudFeverLogs =
    if (currentUser != null) (cloudFeverLogsState as? CloudDataState.Success)?.data ?: emptyList() else emptyList()
  val activeCloudVisitDrafts =
    if (currentUser != null) (cloudVisitDraftsState as? CloudDataState.Success)?.data ?: emptyList() else emptyList()
  val activeCloudVaccineRecords =
    if (currentUser != null) (cloudVaccineRecordsState as? CloudDataState.Success)?.data ?: emptyList() else emptyList()
  val activeCloudSyrupScans =
    if (currentUser != null) (cloudSyrupScansState as? CloudDataState.Success)?.data ?: emptyList() else emptyList()
  // Never combine offline scans from one caregiver with another signed-in account.
  val effectiveSyrupScans =
    if (currentUser != null) activeCloudSyrupScans else localSyrupScans

  // Sensitive offline data MUST NOT be copied to any newly signed-in Google account
  // without an explicit caregiver-approved migration flow. Global DataStore is not
  // partitioned by UID. Cloud data is read directly; mirroring is disabled.
  // A future migration UI must show source profile, destination UID and item counts.
  LaunchedEffect(effectiveChildProfile?.aliasFa) {
    viewModel.setChildAliasFa(effectiveChildProfile?.aliasFa)
  }
  // Height currently lives in global offline DataStore; never attribute it to a cloud child.
  val effectiveChildHeightCm = if (currentUser == null) childHeightCm else ""
  val resolvedChildBirthDateEpochMs = if (currentUser != null) {
    // Do not reuse a previous offline child's birth date for a different Google UID.
    com.example.domain.util.VaccinationScheduleEngine.parseFlexibleDateToEpochMs(
      effectiveChildProfile?.birthDateOrAgeFa.orEmpty()
    )
  } else {
    childBirthDateEpochMs
      ?: com.example.domain.util.VaccinationScheduleEngine.parseFlexibleDateToEpochMs(
        effectiveChildProfile?.birthDateOrAgeFa.orEmpty()
      )
  }
  val vaccineSummary =
    remember(activeCloudVaccineRecords, localVaccineRecords, resolvedChildBirthDateEpochMs, vaccineReminderSettings, currentUser?.uid) {
      VaccinationScheduleEngine.resolveSchedule(
        cloudRecords = activeCloudVaccineRecords,
        localRecords = if (currentUser == null) localVaccineRecords else emptyList(),
        birthDateEpochMs = resolvedChildBirthDateEpochMs,
        reminderSettings = vaccineReminderSettings,
      )
    }
  val effectiveSavedVisitDrafts =
    if (currentUser != null) activeCloudVisitDrafts else localVisitDrafts
  val activeSymptomFlow =
    remember(uiState.symptomWizard.selectedSymptomId) {
      viewModel.allSymptomFlows.firstOrNull { it.id == uiState.symptomWizard.selectedSymptomId }
    }
  val timelineSnapshot =
    remember(activeCloudFeverLogs, localFeverLogs, activeCloudDoseLogs, localDoseLogs, scopedPendingDoseLogs, currentUser?.uid) {
      FeverDoseTimelineEngine.buildSnapshot(
        cloudFeverLogs = activeCloudFeverLogs,
        localFeverLogs = if (currentUser == null) localFeverLogs else emptyList(),
        cloudDoseLogs = activeCloudDoseLogs,
        localDoseLogs = if (currentUser == null) localDoseLogs else scopedPendingDoseLogs,
      )
    }

  var openMedicinesTimelineTab by remember { mutableStateOf(openTimelineOnLaunch) }
  var openMedicinesChecklistTab by remember { mutableStateOf(false) }
  var requestedMedicinesTabKey by remember { mutableStateOf<String?>(null) }

  val validArticleSlugs = remember(viewModel.allArticles) { viewModel.allArticles.map { it.slug }.toSet() }
  val validMedicationSlugs = remember(viewModel.allMedications) { viewModel.allMedications.map { it.slug }.toSet() }
  val validSymptomIds = remember(viewModel.allSymptomFlows) { viewModel.allSymptomFlows.map { it.id }.toSet() }

  fun handleDomainDeepLink(rawUri: String) {
    val resolution =
      ManoDeepLinkParser.resolve(
        rawUriString = rawUri,
        validArticleSlugs = validArticleSlugs,
        validMedicationSlugs = validMedicationSlugs,
        validSymptomIds = validSymptomIds,
      ) ?: return

    if (resolution.resetTopicFilters) {
      viewModel.setTopicSearchQuery(resolution.topicQuery.orEmpty())
      viewModel.setTopicCategory(
        resolution.topicCategoryId?.let { catId -> TopicCategory.entries.firstOrNull { it.id == catId } }
      )
    } else {
      resolution.topicQuery?.let { viewModel.setTopicSearchQuery(it) }
      resolution.topicCategoryId?.let { catId ->
        viewModel.setTopicCategory(TopicCategory.entries.firstOrNull { it.id == catId })
      }
    }
    if (resolution.resetFaqFilters) {
      viewModel.setFaqSearchQuery(resolution.faqQuery.orEmpty())
      viewModel.setFaqCategory(null)
    } else {
      resolution.faqQuery?.let { viewModel.setFaqSearchQuery(it) }
    }
    resolution.symptomId?.let { viewModel.startSymptomFlow(it) }
    resolution.medicineTabKey?.let { tabKey -> requestedMedicinesTabKey = tabKey }

    navController.navigate(resolution.route) { launchSingleTop = true }
    resolution.fallbackNoticeFa?.let { notice -> viewModel.showToast(notice) }
  }

  LaunchedEffect(openTimelineOnLaunch) {
    if (openTimelineOnLaunch) {
      viewModel.startSymptomFlow("fever")
      navController.navigate(SymptomsRoute("fever")) { launchSingleTop = true }
      onConsumedTimelineLaunch()
    }
  }

  LaunchedEffect(openVaccinesOnLaunch) {
    if (openVaccinesOnLaunch) {
      navController.navigate(VaccinesRoute) { launchSingleTop = true }
      onConsumedVaccinesLaunch()
    }
  }

  LaunchedEffect(openTreatmentPlanOnLaunch) {
    if (openTreatmentPlanOnLaunch) {
      navController.navigate(TreatmentPlanRoute) { launchSingleTop = true }
      onConsumedTreatmentPlanLaunch()
    }
  }

  LaunchedEffect(openMedicationAcademyOnLaunch) {
    if (openMedicationAcademyOnLaunch) {
      navController.navigate(DevicesRoute) { launchSingleTop = true }
      onConsumedMedicationAcademyLaunch()
    }
  }

  LaunchedEffect(Unit) {
    withContext(Dispatchers.IO) {
      runCatching {
        val academyRecords = AcademyPrefsStore.loadOpened(context)
        BottleDiscardReminderScheduler.syncAcademyBottles(context, academyRecords)
        val suspensions = SuspensionDiscardTrackerEngine.loadFromPreferences(context)
        BottleDiscardReminderScheduler.syncSuspensions(context, suspensions)
      }
    }
  }

  LaunchedEffect(pendingDeepLinkUri) {
    val uri = pendingDeepLinkUri
    if (!uri.isNullOrBlank()) {
      handleDomainDeepLink(uri)
      onConsumedDeepLinkUri()
    }
  }

  LaunchedEffect(timelineSnapshot) {
    delay(600L)
    withContext(Dispatchers.IO) {
      runCatching { FeverTimelineWidgetStore.saveAndUpdateWidgets(context, timelineSnapshot) }
    }
  }

  var activeHighFeverDialog by remember { mutableStateOf<HighFeverClinicalAlert?>(null) }
  var lastTriggeredHighFeverKey by remember { mutableStateOf<String?>(null) }
  var hasNotificationPermission by remember {
    mutableStateOf(HighFeverNotificationHelper.hasNotificationPermission(context))
  }

  val notificationPermissionLauncher =
    rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
      hasNotificationPermission = granted
      if (granted) {
        activeHighFeverDialog?.let { alert ->
          HighFeverNotificationHelper.postHighFeverAlertNotification(context, alert)
        }
        val pendingVaccines =
          VaccinationScheduleEngine.findUnnotifiedReminders(
            summary = vaccineSummary,
            settings = vaccineReminderSettings,
            alreadyNotifiedKeys = notifiedVaccineReminderKeys,
          )
        if (pendingVaccines.isNotEmpty()) {
          val posted =
            VaccineNotificationHelper.postVaccineReminderNotification(
              context = context,
              dueItems = pendingVaccines,
              childAliasFa = effectiveChildProfile?.aliasFa,
            )
          if (posted) {
            val keys = pendingVaccines.mapNotNull { VaccinationScheduleEngine.reminderKeyFor(it) }.toSet()
            viewModel.markVaccineReminderKeysNotified(keys)
          }
        }
        viewModel.showToast("اعلان‌های فوری و یادآوری واکسیناسیون فعال شد.")
      }
    }

  val treatmentReminderPermissionLauncher =
    rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
      hasNotificationPermission = granted
      viewModel.setTreatmentSmartRemindersEnabled(true)
      if (granted) {
        runCatching {
          TreatmentPlanNotificationHelper.postReminderNotification(
            context = context,
            plan = treatmentPlan.copy(smartRemindersEnabled = true),
            childDisplayFa = TreatmentPlanFormatter.resolveChildDisplaySummary(treatmentPlan, effectiveChildProfile),
            isActivationPreview = true,
          )
        }
      } else {
        viewModel.showToast("یادآور برنامه درمانی ذخیره شد؛ برای نمایش اعلان روی نوار بالا، مجوز اعلان سیستم را فعال کنید.")
      }
    }

  LaunchedEffect(treatmentPlan.smartRemindersEnabled, treatmentPlan.medications) {
    delay(700L)
    withContext(Dispatchers.IO) {
      runCatching {
        TreatmentPlanReminderScheduler.syncReminders(context, treatmentPlan)
      }
    }
  }

  LaunchedEffect(vaccineSummary, vaccineReminderSettings, notifiedVaccineReminderKeys, hasNotificationPermission) {
    delay(800L)
    withContext(Dispatchers.IO) {
      runCatching {
        VaccineReminderScheduler.syncSchedule(
          context = context,
          summary = vaccineSummary,
          settings = vaccineReminderSettings,
          alreadyNotifiedKeys = notifiedVaccineReminderKeys,
          hasNotificationPermission = hasNotificationPermission,
        )
      }
    }
    if (hasNotificationPermission) {
      val pendingVaccines =
        VaccinationScheduleEngine.findUnnotifiedReminders(
          summary = vaccineSummary,
          settings = vaccineReminderSettings,
          alreadyNotifiedKeys = notifiedVaccineReminderKeys,
        )
      if (pendingVaccines.isNotEmpty()) {
        val posted =
          runCatching {
            VaccineNotificationHelper.postVaccineReminderNotification(
              context = context,
              dueItems = pendingVaccines,
              childAliasFa = effectiveChildProfile?.aliasFa,
            )
          }.getOrDefault(false)
        if (posted) {
          val keys = pendingVaccines.mapNotNull { VaccinationScheduleEngine.reminderKeyFor(it) }.toSet()
          viewModel.markVaccineReminderKeysNotified(keys)
        }
      }
    }
  }

  LaunchedEffect(timelineSnapshot.tempPoints, effectiveChildProfile) {
    val latestPoint = timelineSnapshot.tempPoints.lastOrNull()
    val alert = FeverDoseTimelineEngine.evaluateHighFeverAlert(timelineSnapshot, effectiveChildProfile)
    val exactAgeMonths = effectiveChildProfile?.ageMonthsExact
      ?: com.example.domain.util.LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(effectiveChildProfile)
    val possibleUnderThreeMonths =
      (exactAgeMonths != null && exactAgeMonths < 3) ||
        (exactAgeMonths == null && effectiveChildProfile?.ageBand == AgeBand.NEWBORN)
    // Only the *newest* measurement can generate a new dialog. A previous high
    // reading must not be re-announced when a normal temperature is subsequently logged.
    val latestNeedsUrgentAlert =
      latestPoint != null &&
        (latestPoint.tempCelsius > FeverDoseTimelineEngine.HIGH_FEVER_ALERT_THRESHOLD_C ||
          (possibleUnderThreeMonths && latestPoint.tempCelsius >= 38.0f))
    if (latestNeedsUrgentAlert && latestPoint != null && alert != null) {
      val eventKey = "${latestPoint.id}_${latestPoint.timestampMs}"
      if (eventKey != lastTriggeredHighFeverKey) {
        lastTriggeredHighFeverKey = eventKey
        activeHighFeverDialog = alert
        HighFeverNotificationHelper.postHighFeverAlertNotification(context, alert)
      }
    }
  }

  fun toggleBookmarkSynced(slug: String) {
    val isCurrentlyBookmarked = slug in effectiveBookmarks
    viewModel.toggleBookmark(slug)
    if (currentUser != null) {
      cloudVm?.setBookmark(slug, !isCurrentlyBookmarked)
    }
  }

  LaunchedEffect(uiState.toastMessageFa) {
    val msg = uiState.toastMessageFa
    if (msg != null) {
      snackbarHostState.showSnackbar(msg)
      viewModel.clearToast()
    }
  }

  LaunchedEffect(cloudToast) {
    val msg = cloudToast
    if (msg != null) {
      snackbarHostState.showSnackbar(msg)
      cloudVm?.clearCloudToast()
    }
  }

  val navBackStackEntry by navController.currentBackStackEntryAsState()
  val currentDest = navBackStackEntry?.destination
  val isHome = currentDest?.hasRoute<HomeRoute>() != false
  var activeWorkspace by rememberSaveable { mutableStateOf(ManoWorkspaceRole.FAMILY) }
  val isPharmacistWorkspace = activeWorkspace == ManoWorkspaceRole.PHARMACIST

  LaunchedEffect(currentDest) {
    if (currentDest?.hasRoute<PharmacistPortalRoute>() == true) {
      activeWorkspace = ManoWorkspaceRole.PHARMACIST
    }
  }

  val primaryTabs =
    remember {
      listOf(
        NavTab("خانه", "Home", HomeRoute, "nav_home", TopicAccentRole.TEAL),
        NavTab("علائم", "Stethoscope", SymptomsRoute(), "nav_symptoms", TopicAccentRole.CORAL),
        NavTab("تب‌بر", "Calculator", FeverDoseCalculatorRoute(), "nav_fever", TopicAccentRole.TEAL),
        NavTab("پروفایل", "Baby", MyChildRoute, "nav_profile", TopicAccentRole.PLUM),
        NavTab("همه", "GridView", HomeRoute, "nav_all", TopicAccentRole.PLUM, opensDrawer = true),
      )
    }

  val pharmacistTabs =
    remember {
      listOf(
        NavTab(
          label = "میز کار",
          glyphKey = "NotebookPen",
          route = PharmacistPortalRoute,
          tag = "nav_ph_desk",
          accentRole = TopicAccentRole.PLUM,
        ),
        NavTab(
          label = "کارت مراقبت",
          glyphKey = "FileText",
          route = CareCardsRoute,
          tag = "nav_ph_cards",
          accentRole = TopicAccentRole.TEAL,
        ),
        NavTab(
          label = "مرجع دارو",
          glyphKey = "Pill",
          route = MedicinesRoute,
          tag = "nav_ph_medicines",
          accentRole = TopicAccentRole.SKY,
        ),
        NavTab(
          label = "اسکنر",
          glyphKey = "ScanLine",
          route = SyrupScannerRoute,
          tag = "nav_ph_scanner",
          accentRole = TopicAccentRole.SAGE,
        ),
        NavTab(
          label = "خانواده",
          glyphKey = "Home",
          route = HomeRoute,
          tag = "nav_ph_exit_family",
          accentRole = TopicAccentRole.CORAL,
          exitsToFamily = true,
        ),
      )
    }

  val activeTabs = if (isPharmacistWorkspace) pharmacistTabs else primaryTabs

  var homeScrollToTopTrigger by remember { mutableIntStateOf(0) }

  fun navigateTopLevel(route: Any) {
    if (route is HomeRoute) {
      homeScrollToTopTrigger++
      val poppedToHome = navController.popBackStack<HomeRoute>(inclusive = false)
      if (!poppedToHome) {
        navController.navigate(HomeRoute) {
          popUpTo(navController.graph.findStartDestination().id) { inclusive = true }
          launchSingleTop = true
        }
      }
      return
    }
    val poppedWithinTab =
      when {
        route is FeverDoseCalculatorRoute &&
          (currentDest?.hasRoute<MedicinesRoute>() == true || currentDest?.hasRoute<MedicineDetailRoute>() == true) ->
          navController.popBackStack<FeverDoseCalculatorRoute>(inclusive = false)
        route is GrowthRoute &&
          (currentDest?.hasRoute<NutritionRoute>() == true || currentDest?.hasRoute<VaccinesRoute>() == true) ->
          navController.popBackStack<GrowthRoute>(inclusive = false)
        else -> false
      }
    if (!poppedWithinTab) {
      navController.navigate(route) {
        popUpTo<HomeRoute> { saveState = true }
        launchSingleTop = true
        restoreState = true
      }
    }
  }

  fun enterPharmacistWorkspace() {
    activeWorkspace = ManoWorkspaceRole.PHARMACIST
    navController.navigate(PharmacistPortalRoute) {
      launchSingleTop = true
    }
  }

  fun returnToFamilyWorkspace() {
    activeWorkspace = ManoWorkspaceRole.FAMILY
    navigateTopLevel(HomeRoute)
  }

  val inheritedDark = LocalManoDarkTheme.current
  val systemDark = isSystemInDarkTheme()
  val resolvedDarkTheme =
    when (themeMode) {
      ManoThemeMode.SYSTEM -> systemDark || inheritedDark
      ManoThemeMode.LIGHT -> false
      ManoThemeMode.DARK -> true
    }

  val hostView = LocalView.current
  if (!hostView.isInEditMode) {
    SideEffect {
      val window = (hostView.context as? Activity)?.window
      if (window != null) {
        val controller = WindowCompat.getInsetsController(window, hostView)
        controller.isAppearanceLightStatusBars = !resolvedDarkTheme
        controller.isAppearanceLightNavigationBars = !resolvedDarkTheme
      }
    }
  }

  ManoKidsTheme(darkTheme = resolvedDarkTheme) {
  ModalNavigationDrawer(
    drawerState = drawerState,
    drawerContent = {
      ModalDrawerSheet {
        Column(modifier = Modifier.padding(16.dp).verticalScroll(rememberScrollState())) {
          val isDrawerDark = LocalManoDarkTheme.current
          Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Surface(
              color = ManoTheme.colors.elevated,
              shape = ManoTheme.shapes.chip,
              border = BorderStroke(1.2.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.40f)),
              shadowElevation = 0.dp,
              modifier = Modifier.size(48.dp),
            ) {
              Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize().padding(4.dp)) {
                ManoBrandCrest(size = 38.dp, isDark = isDrawerDark)
              }
            }
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
              ManoKidWordmark(isDark = isDrawerDark, fontSize = 17.sp)
              Text("همراه مطمئن سلامت کودک و خانواده", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
          }
          Spacer(Modifier.height(12.dp))
          HorizontalDivider()
          Spacer(Modifier.height(8.dp))

          val drawerLinks =
            listOf(
              DrawerNavItem("برگه قابل چاپ ویزیت کودک (G6PD و حساسیت)", Icons.Rounded.Print, ClinicalVisitSheetRoute, TopicAccentRole.CORAL, PediatricIconKind.SAFETY_SHIELD, testTag = "drawer_visit_sheet_item"),
              DrawerNavItem("کارت مراقبت داروخانه (MANO Care Card)", Icons.AutoMirrored.Rounded.Assignment, CareCardsRoute, TopicAccentRole.GOLD, PediatricIconKind.FOLLOW_UP, testTag = "drawer_care_card_item"),
              DrawerNavItem("بررسی ساختاریافته آزمایش کودک", Icons.AutoMirrored.Rounded.Assignment, LabsRoute, TopicAccentRole.SKY, PediatricIconKind.COMPARE_LAB, testTag = "drawer_labs_item"),
              DrawerNavItem("برنامه درمانی کودک (نسخه)", Icons.AutoMirrored.Rounded.Assignment, TreatmentPlanRoute, TopicAccentRole.PLUM, PediatricIconKind.FOLLOW_UP, testTag = "drawer_treatment_plan_item"),
              DrawerNavItem("اطلس محصولات مانو", Icons.Rounded.MedicalServices, ProductAtlasRoute, TopicAccentRole.SKY, PediatricIconKind.MEDICINE, testTag = "drawer_product_atlas_item"),
              DrawerNavItem("داروهای کودک و سرنگ دوز", Icons.Rounded.MedicalServices, MedicinesRoute, TopicAccentRole.SKY, PediatricIconKind.MEDICINE, testTag = "drawer_medicines_item"),
              DrawerNavItem("مکمل‌ها و بهداشت کودک", Icons.Rounded.Spa, SupplementsHygieneRoute, TopicAccentRole.GOLD, PediatricIconKind.SUPPLEMENTS, testTag = "drawer_supplements_item"),
              DrawerNavItem("سوال از داروساز (مشاوره دارویی)", Icons.Rounded.LocalPharmacy, AskPharmacistRoute(), TopicAccentRole.PLUM, PediatricIconKind.SAFETY_SHIELD, testTag = "drawer_pharmacist_item"),
              DrawerNavItem("موضوعات سلامت", Icons.Rounded.HealthAndSafety, TopicsRoute(), TopicAccentRole.CORAL, PediatricIconKind.URGENT),
              DrawerNavItem("پوست و پوشک", Icons.Rounded.Spa, SkinRoute, TopicAccentRole.SAGE, PediatricIconKind.DIAPER),
              DrawerNavItem("وسایل مراقبتی (نبولایزر/بخور)", Icons.Rounded.MedicalServices, DevicesRoute, TopicAccentRole.SKY, PediatricIconKind.DEVICE),
              DrawerNavItem("رشد و تکامل", Icons.Rounded.ChildCare, GrowthRoute, TopicAccentRole.SAGE, PediatricIconKind.GROWTH),
              DrawerNavItem("برنامه واکسیناسیون و یادآور", Icons.Rounded.Vaccines, VaccinesRoute, TopicAccentRole.PLUM, PediatricIconKind.VACCINE),
              DrawerNavItem("غذای سالم و مقوی کودک", Icons.Rounded.Restaurant, NutritionRoute, TopicAccentRole.SAGE, PediatricIconKind.SUPPLEMENTS),
              DrawerNavItem("پرسش‌های پرتکرار (FAQ)", Icons.AutoMirrored.Rounded.Help, FaqRoute(), TopicAccentRole.GOLD, PediatricIconKind.FAQ),
              DrawerNavItem("فرزند من", Icons.Rounded.PersonOutline, MyChildRoute, TopicAccentRole.TEAL, PediatricIconKind.CHILD_HEALTH),
              DrawerNavItem("منابع علمی و حریم خصوصی", Icons.Rounded.HealthAndSafety, InfoRoute("sources"), TopicAccentRole.SKY, PediatricIconKind.COMPARE_LAB),
              DrawerNavItem("اتصال دامنه (manokid.ir)", Icons.Rounded.Language, InfoRoute("domain"), TopicAccentRole.SKY, PediatricIconKind.FOLLOW_UP),
              DrawerNavItem("تنظیمات دستگاه و انتشار", Icons.Rounded.Tune, InfoRoute("release"), TopicAccentRole.TEAL, PediatricIconKind.REMINDERS),
              DrawerNavItem("پرتال اختصاصی داروسازان (ورود داروخانه)", Icons.Rounded.LocalPharmacy, PharmacistPortalRoute, TopicAccentRole.PLUM, PediatricIconKind.SAFETY_SHIELD, testTag = "drawer_pharmacist_portal"),
            )

          drawerLinks.forEach { item ->
            val isItemSelected =
              when (item.route) {
                is ClinicalVisitSheetRoute -> currentDest?.hasRoute<ClinicalVisitSheetRoute>() == true
                is CareCardsRoute -> currentDest?.hasRoute<CareCardsRoute>() == true
                is LabsRoute -> currentDest?.hasRoute<LabsRoute>() == true
                is TreatmentPlanRoute -> currentDest?.hasRoute<TreatmentPlanRoute>() == true
                is ProductAtlasRoute -> currentDest?.hasRoute<ProductAtlasRoute>() == true
                is MedicinesRoute -> currentDest?.hasRoute<MedicinesRoute>() == true
                is SupplementsHygieneRoute -> currentDest?.hasRoute<SupplementsHygieneRoute>() == true
                is TopicsRoute -> currentDest?.hasRoute<TopicsRoute>() == true
                is SkinRoute -> currentDest?.hasRoute<SkinRoute>() == true
                is DevicesRoute -> currentDest?.hasRoute<DevicesRoute>() == true
                is GrowthRoute -> currentDest?.hasRoute<GrowthRoute>() == true
                is VaccinesRoute -> currentDest?.hasRoute<VaccinesRoute>() == true
                is NutritionRoute -> currentDest?.hasRoute<NutritionRoute>() == true
                is FaqRoute -> currentDest?.hasRoute<FaqRoute>() == true
                is AskPharmacistRoute -> currentDest?.hasRoute<AskPharmacistRoute>() == true
                is PharmacistPortalRoute -> currentDest?.hasRoute<PharmacistPortalRoute>() == true
                is MyChildRoute -> currentDest?.hasRoute<MyChildRoute>() == true
                is InfoRoute -> currentDest?.hasRoute<InfoRoute>() == true
                else -> false
              }
            NavigationDrawerItem(
              label = {
                Text(
                  text = item.label,
                  style = MaterialTheme.typography.labelLarge,
                  fontWeight = if (isItemSelected) FontWeight.Bold else FontWeight.Medium,
                )
              },
              icon = {
                ManoIconMedallion(
                  icon = item.icon,
                  accentColor = item.accentRole.resolveAccentColor(),
                  iconKind = item.iconKind,
                  containerSize = ManoIconScale.MedallionSm,
                  iconSize = ManoIconScale.Sm,
                  cornerRadius = 11.dp,
                )
              },
              selected = isItemSelected,
              onClick = {
                scope.launch { drawerState.close() }
                navController.navigate(item.route) { launchSingleTop = true }
              },
              modifier = item.testTag?.let { Modifier.testTag(it) } ?: Modifier,
            )
          }

          NavigationDrawerItem(
            label = {
              Text(
                text = "راه‌اندازی سریع کودک (۳ مرحله)",
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.SemiBold,
              )
            },
            icon = {
              ManoIconMedallion(
                icon = Icons.Rounded.AutoAwesome,
                accentColor = TopicAccentRole.TEAL.resolveAccentColor(),
                iconKind = PediatricIconKind.FAMILY,
                containerSize = ManoIconScale.MedallionSm,
                iconSize = ManoIconScale.Sm,
                cornerRadius = 11.dp,
              )
            },
            selected = false,
            onClick = {
              scope.launch { drawerState.close() }
              manualOnboardingOpen = true
            },
            modifier = Modifier.testTag("drawer_onboarding_item"),
          )

          Spacer(Modifier.height(ManoTheme.spacing.sm))
          HorizontalDivider()
          Spacer(Modifier.height(ManoTheme.spacing.sm))
          Text(
            text = "ظاهر برنامه (روز و شب کم‌نور)",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.primary,
            modifier = Modifier.padding(horizontal = ManoTheme.spacing.xs, vertical = ManoTheme.spacing.xxs),
          )
          Row(
            modifier =
              Modifier
.fillMaxWidth()
.padding(horizontal = ManoTheme.spacing.xxs, vertical = ManoTheme.spacing.xs)
.testTag("drawer_theme_selector"),
            horizontalArrangement = Arrangement.spacedBy(ManoTheme.spacing.xs),
          ) {
            listOf(
              Triple(ManoThemeMode.SYSTEM, Icons.Rounded.BrightnessAuto, "drawer_theme_system"),
              Triple(ManoThemeMode.LIGHT, Icons.Rounded.LightMode, "drawer_theme_light"),
              Triple(ManoThemeMode.DARK, Icons.Rounded.DarkMode, "drawer_theme_dark"),
            ).forEach { (mode, icon, tag) ->
              val selected = themeMode == mode
              val chipColor =
                if (selected) MaterialTheme.colorScheme.primary.copy(alpha = 0.16f)
                else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)
              val chipBorder =
                if (selected) MaterialTheme.colorScheme.primary
                else MaterialTheme.colorScheme.outline.copy(alpha = 0.5f)
              val contentColor =
                if (selected) MaterialTheme.colorScheme.primary
                else MaterialTheme.colorScheme.onSurfaceVariant
              Surface(
                onClick = { viewModel.setThemeMode(mode) },
                color = chipColor,
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(if (selected) 1.5.dp else 1.dp, chipBorder),
                modifier = Modifier.weight(1f).minimumInteractiveComponentSize().testTag(tag),
              ) {
                Column(
                  modifier = Modifier.padding(horizontal = 4.dp, vertical = 8.dp),
                  horizontalAlignment = Alignment.CenterHorizontally,
                  verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                  Icon(icon, contentDescription = mode.labelFa, tint = contentColor, modifier = Modifier.size(18.dp))
                  Text(
                    text = when (mode) {
                      ManoThemeMode.SYSTEM -> "سیستم"
                      ManoThemeMode.LIGHT -> "روز"
                      ManoThemeMode.DARK -> "شب"
                    },
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                    color = contentColor,
                    maxLines = 1,
                  )
                }
              }
            }
          }
        }
      }
    },
  ) {
    ManoDeviceTiltProvider {
      ManoAtmosphericBackdrop {
        BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val useNavigationRail = maxWidth >= 720.dp
        val isDark = LocalManoDarkTheme.current
        val colors = ManoTheme.colors
        val topChipBg = colors.card
        val topChipBorder = colors.border

        Scaffold(
          containerColor = Color.Transparent,
          contentWindowInsets = WindowInsets.safeDrawing,
          snackbarHost = { SnackbarHost(snackbarHostState) },
          topBar = {
            Column(modifier = Modifier.fillMaxWidth()) {
              TopAppBar(
                colors =
                  TopAppBarDefaults.topAppBarColors(
                    containerColor =
                      if (isPharmacistWorkspace) {
                        colors.lavender.container.copy(alpha = if (isDark) 0.88f else 0.96f)
                      } else {
                        colors.background.copy(alpha = if (isDark) 0.92f else 0.88f)
                      },
                    titleContentColor = colors.ink,
                  ),
                navigationIcon = {
                  val isWorkspaceLanding =
                    if (isPharmacistWorkspace) {
                      currentDest?.hasRoute<PharmacistPortalRoute>() == true
                    } else {
                      isHome
                    }
                  if (!isWorkspaceLanding) {
                    ManoIconButton(
                      icon = Icons.AutoMirrored.Rounded.ArrowBack,
                      contentDescription = "بازگشت",
                      onClick = { navController.popBackStack() },
                      testTag = "topbar_back",
                    )
                  }
                },
                title = {
                  if (isPharmacistWorkspace) {
                    Row(
                      verticalAlignment = Alignment.CenterVertically,
                      horizontalArrangement = Arrangement.spacedBy(8.dp),
                      modifier =
                        Modifier
.clip(RoundedCornerShape(14.dp))
.clickable { enterPharmacistWorkspace() }
.padding(vertical = 4.dp, horizontal = 2.dp)
.testTag("topbar_pharmacist_brand"),
                    ) {
                      Box(
                        modifier =
                          Modifier
.size(32.dp)
.clip(RoundedCornerShape(10.dp))
.background(colors.lavender.accent),
                        contentAlignment = Alignment.Center,
                      ) {
                        Icon(
                          imageVector = Icons.Rounded.VerifiedUser,
                          contentDescription = null,
                          tint = if (isDark) colors.heroDeepStart else colors.onPrimary,
                          modifier = Modifier.size(18.dp),
                        )
                      }
                      Column(verticalArrangement = Arrangement.spacedBy(1.dp)) {
                        Text(
                          text = "پرتال داروسازان",
                          style = MaterialTheme.typography.titleMedium,
                          fontWeight = FontWeight.ExtraBold,
                          color = colors.lavender.accentInk,
                          maxLines = 1,
                        )
                        Text(
                          text = "میز کار کلینیکی مانو",
                          style = MaterialTheme.typography.labelSmall,
                          color = colors.muted,
                          maxLines = 1,
                        )
                      }
                    }
                  } else {
                    Row(
                      verticalAlignment = Alignment.CenterVertically,
                      horizontalArrangement = Arrangement.spacedBy(8.dp),
                      modifier =
                        Modifier
.clip(RoundedCornerShape(14.dp))
.clickable { returnToFamilyWorkspace() }
.padding(vertical = 4.dp, horizontal = 2.dp),
                    ) {
                      Image(
                        painter = painterResource(R.drawable.img_mano_orbit_hero),
                        contentDescription = "نشان مانو کید",
                        contentScale = ContentScale.Fit,
                        modifier = Modifier.size(ManoIconScale.BrandHeader),
                      )
                      Text(
                        text = "مانو کید",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.ExtraBold,
                        color = if (isDark) colors.ink else MaterialTheme.colorScheme.primary,
                        maxLines = 1,
                      )
                    }
                  }
                },
                actions = {
                  ManoDayNightCapsule(
                    isDark = isDark,
                    onToggle = { viewModel.toggleDayNightTheme(isDark) },
                    showLabels = useNavigationRail,
                    modifier = Modifier.padding(end = 4.dp),
                    testTag = "topbar_theme_toggle",
                  )
                  if (isPharmacistWorkspace) {
                    Surface(
                      onClick = ::returnToFamilyWorkspace,
                      color = colors.card,
                      border = BorderStroke(1.dp, colors.lavender.border),
                      shape = RoundedCornerShape(50),
                      modifier =
                        Modifier
.padding(end = 6.dp)
.minimumInteractiveComponentSize()
.testTag("topbar_return_family_btn"),
                    ) {
                      Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(5.dp),
                      ) {
                        Icon(
                          imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                          contentDescription = null,
                          tint = colors.lavender.accentInk,
                          modifier = Modifier.size(ManoIconScale.Xs),
                        )
                        Text(
                          text = if (useNavigationRail) "بازگشت به خانواده" else "خانواده",
                          style = MaterialTheme.typography.labelLarge,
                          fontWeight = FontWeight.Bold,
                          color = colors.lavender.accentInk,
                          maxLines = 1,
                        )
                      }
                    }
                  } else {
                    Surface(
                      onClick = ::enterPharmacistWorkspace,
                      color = colors.lavender.container,
                      border = BorderStroke(1.dp, colors.lavender.border),
                      shape = RoundedCornerShape(50),
                      modifier =
                        Modifier
.padding(end = 4.dp)
.minimumInteractiveComponentSize()
.testTag("topbar_pharmacist_portal_btn"),
                    ) {
                      Row(
                        modifier = Modifier.padding(
                          horizontal = if (useNavigationRail) 12.dp else 9.dp,
                          vertical = 9.dp,
                        ),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(5.dp),
                      ) {
                        Icon(
                          imageVector = Icons.Rounded.LocalPharmacy,
                          contentDescription = null,
                          tint = colors.lavender.accentInk,
                          modifier = Modifier.size(ManoIconScale.Sm),
                        )
                        Text(
                          text = if (useNavigationRail) "پرتال داروسازان" else "داروسازان",
                          style = MaterialTheme.typography.labelMedium,
                          fontWeight = FontWeight.ExtraBold,
                          color = colors.lavender.accentInk,
                          maxLines = 1,
                        )
                      }
                    }
                    Surface(
                      onClick = { scope.launch { drawerState.open() } },
                      color = MaterialTheme.colorScheme.primary,
                      shape = RoundedCornerShape(50),
                      modifier =
                        Modifier
.padding(end = 4.dp)
.minimumInteractiveComponentSize()
.testTag("topbar_menu"),
                    ) {
                      Row(
                        modifier = Modifier.padding(
                          horizontal = if (useNavigationRail) 13.dp else 10.dp,
                          vertical = 9.dp,
                        ),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(5.dp),
                      ) {
                        Icon(
                          imageVector = Icons.Rounded.GridView,
                          contentDescription = null,
                          tint = MaterialTheme.colorScheme.onPrimary,
                          modifier = Modifier.size(ManoIconScale.Sm),
                        )
                        Text(
                          text = if (useNavigationRail) "ابزارها و پرونده" else "ابزارها",
                          style = MaterialTheme.typography.labelLarge,
                          fontWeight = FontWeight.Bold,
                          color = MaterialTheme.colorScheme.onPrimary,
                          maxLines = 1,
                        )
                      }
                    }
                    if (useNavigationRail) {
                      ManoIconButton(
                        icon = Icons.Rounded.Search,
                        contentDescription = "جست‌وجوی سراسری",
                        onClick = { showGlobalSearchSheet = true },
                        testTag = "topbar_search",
                      )
                    }
                  }
                },
              )
              HorizontalDivider(
                thickness = if (isPharmacistWorkspace) 1.dp else 0.75.dp,
                color = if (isPharmacistWorkspace) colors.lavender.border else colors.border,
              )
              AnimatedVisibility(
                visible = !isPreviewBannerDismissed,
                enter = fadeIn() + expandVertically(),
                exit = fadeOut() + shrinkVertically(),
              ) {
                Surface(
                  color = colors.previewBanner.container,
                  modifier = Modifier.fillMaxWidth().testTag("preview_notice_banner"),
                ) {
                  Column(modifier = Modifier.fillMaxWidth()) {
                    Row(
                      modifier =
                        Modifier
.fillMaxWidth()
.padding(start = 14.dp, end = 6.dp, top = 6.dp, bottom = 6.dp),
                      verticalAlignment = Alignment.CenterVertically,
                      horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                      Text(
                        text = "همراه آموزشی مراقبت کودک مانو کید؛ جایگزین معاینه پزشک، نسخه رسمی یا اورژانس اطفال نیست.",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Medium,
                        color = colors.previewBanner.accentInk,
                        modifier = Modifier.weight(1f),
                      )
                      ManoIconButton(
                        icon = Icons.Rounded.Close,
                        contentDescription = "بستن پیام آموزشی",
                        onClick = { isPreviewBannerDismissed = true },
                        tint = colors.previewBanner.accentInk,
                        testTag = "preview_notice_dismiss_btn",
                      )
                    }
                    HorizontalDivider(thickness = 0.75.dp, color = colors.previewBanner.border)
                  }
                }
              }
            }
          },
          bottomBar = {
            if (!useNavigationRail) {
              ManoFloatingBottomNavBar(
                tabs = activeTabs,
                glyphs = navGlyphs,
                isTabSelected = { tab ->
                  when {
                    tab.exitsToFamily -> false
                    tab.opensDrawer -> drawerState.isOpen
                    tab.route is PharmacistPortalRoute ->
                      currentDest?.hasRoute<PharmacistPortalRoute>() == true
                    tab.route is CareCardsRoute ->
                      currentDest?.hasRoute<CareCardsRoute>() == true
                    tab.route is MedicinesRoute ->
                      currentDest?.hasRoute<MedicinesRoute>() == true ||
                        currentDest?.hasRoute<MedicineDetailRoute>() == true
                    tab.route is SyrupScannerRoute ->
                      currentDest?.hasRoute<SyrupScannerRoute>() == true
                    tab.route is HomeRoute -> currentDest?.hasRoute<HomeRoute>() == true
                    tab.route is SymptomsRoute -> currentDest?.hasRoute<SymptomsRoute>() == true
                    tab.route is FeverDoseCalculatorRoute ->
                      currentDest?.hasRoute<FeverDoseCalculatorRoute>() == true ||
                        currentDest?.hasRoute<MedicinesRoute>() == true ||
                        currentDest?.hasRoute<MedicineDetailRoute>() == true
                    tab.route is MyChildRoute ->
                      currentDest?.hasRoute<MyChildRoute>() == true ||
                        currentDest?.hasRoute<ClinicalVisitSheetRoute>() == true
                    else -> false
                  }
                },
                onSelectTab = { tab ->
                  when {
                    tab.exitsToFamily -> returnToFamilyWorkspace()
                    tab.opensDrawer -> scope.launch { drawerState.open() }
                    isPharmacistWorkspace -> {
                      navController.navigate(tab.route) { launchSingleTop = true }
                    }
                    else -> navigateTopLevel(tab.route)
                  }
                },
              )
            }
          },
        ) { innerPadding ->
          Row(modifier = Modifier.fillMaxSize().padding(innerPadding)) {
            if (useNavigationRail) {
              val railHaptic = LocalHapticFeedback.current
              NavigationRail(
                containerColor = if (isPharmacistWorkspace) colors.lavender.container else colors.card,
                modifier = Modifier.fillMaxHeight(),
              ) {
                activeTabs.forEach { tab ->
                  val selected =
                    when {
                      tab.exitsToFamily -> false
                      tab.opensDrawer -> drawerState.isOpen
                      tab.route is PharmacistPortalRoute ->
                        currentDest?.hasRoute<PharmacistPortalRoute>() == true
                      tab.route is CareCardsRoute ->
                        currentDest?.hasRoute<CareCardsRoute>() == true
                      tab.route is MedicinesRoute ->
                        currentDest?.hasRoute<MedicinesRoute>() == true ||
                          currentDest?.hasRoute<MedicineDetailRoute>() == true
                      tab.route is SyrupScannerRoute ->
                        currentDest?.hasRoute<SyrupScannerRoute>() == true
                      tab.route is HomeRoute -> currentDest?.hasRoute<HomeRoute>() == true
                      tab.route is SymptomsRoute -> currentDest?.hasRoute<SymptomsRoute>() == true
                      tab.route is FeverDoseCalculatorRoute ->
                        currentDest?.hasRoute<FeverDoseCalculatorRoute>() == true ||
                          currentDest?.hasRoute<MedicinesRoute>() == true ||
                          currentDest?.hasRoute<MedicineDetailRoute>() == true
                      tab.route is MyChildRoute ->
                        currentDest?.hasRoute<MyChildRoute>() == true ||
                          currentDest?.hasRoute<ClinicalVisitSheetRoute>() == true
                      else -> false
                    }
                  val railAccent =
                    if (isPharmacistWorkspace) colors.lavender.accent else MaterialTheme.colorScheme.primary
                  val railIconTint by
                    animateColorAsState(
                      targetValue = if (selected) railAccent else MaterialTheme.colorScheme.onSurfaceVariant,
                      animationSpec = tween(240, easing = ManoMotion.FluidTab),
                      label = "railTint_${tab.tag}",
                    )
                  val railIconScale by
                    animateFloatAsState(
                      targetValue = if (selected) 1.12f else 0.98f,
                      animationSpec = ManoMotion.TabIconSpring,
                      label = "railScale_${tab.tag}",
                    )
                  NavigationRailItem(
                    selected = selected,
                    onClick = {
                      railHaptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                      when {
                        tab.exitsToFamily -> returnToFamilyWorkspace()
                        tab.opensDrawer -> scope.launch { drawerState.open() }
                        isPharmacistWorkspace -> {
                          navController.navigate(tab.route) { launchSingleTop = true }
                        }
                        else -> navigateTopLevel(tab.route)
                      }
                    },
                    icon = {
                      val glyph = navGlyphs[tab.glyphKey]
                      if (glyph != null) {
                        CatalogCategoryIcon(glyph, Modifier.size(24.dp).scale(railIconScale), tint = railIconTint)
                      } else {
                        Icon(
                          Icons.Rounded.AutoAwesome,
                          contentDescription = null,
                          tint = railIconTint,
                          modifier = Modifier.size(24.dp).scale(railIconScale),
                        )
                      }
                    },
                    label = { Text(tab.label) },
                    colors =
                      NavigationRailItemDefaults.colors(
                        selectedIconColor = MaterialTheme.colorScheme.primary,
                        selectedTextColor = MaterialTheme.colorScheme.primary,
                        indicatorColor = MaterialTheme.colorScheme.primaryContainer,
                        unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
                        unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant,
                      ),
                    modifier = Modifier.testTag(tab.tag),
                  )
                }
              }
            }

          Box(modifier = Modifier.weight(1f).fillMaxHeight()) {
            NavHost(
              navController = navController,
              startDestination = HomeRoute,
              enterTransition = {
                val fromTab = topLevelTabOrder(initialState.destination)
                val toTab = topLevelTabOrder(targetState.destination)
                if (fromTab >= 0 && toTab >= 0 && fromTab != toTab) {
                  val rtlDir = if (toTab > fromTab) -1 else 1
                  fadeIn(animationSpec = ManoMotion.fadeEnterSpec(260)) +
                    slideInHorizontally(animationSpec = ManoMotion.slideSpec(320)) { rtlDir * (it / 10) } +
                    scaleIn(animationSpec = ManoMotion.scaleEnterSpec(320), initialScale = 0.986f)
                } else {
                  fadeIn(animationSpec = ManoMotion.fadeEnterSpec(260)) +
                    slideInHorizontally(animationSpec = ManoMotion.slideSpec(320)) { -it / 11 } +
                    scaleIn(animationSpec = ManoMotion.scaleEnterSpec(320), initialScale = 0.984f)
                }
              },
              exitTransition = {
                val fromTab = topLevelTabOrder(initialState.destination)
                val toTab = topLevelTabOrder(targetState.destination)
                if (fromTab >= 0 && toTab >= 0 && fromTab != toTab) {
                  val rtlDir = if (toTab > fromTab) -1 else 1
                  fadeOut(animationSpec = ManoMotion.fadeExitSpec(180)) +
                    slideOutHorizontally(animationSpec = ManoMotion.exitSlideSpec(210)) { -rtlDir * (it / 14) } +
                    scaleOut(
                      animationSpec = tween(200, easing = ManoMotion.EmphasizedAccelerate),
                      targetScale = 0.992f,
                    )
                } else {
                  fadeOut(animationSpec = ManoMotion.fadeExitSpec(180)) +
                    scaleOut(
                      animationSpec = tween(210, easing = ManoMotion.EmphasizedAccelerate),
                      targetScale = 0.992f,
                    )
                }
              },
              popEnterTransition = {
                fadeIn(animationSpec = ManoMotion.fadeEnterSpec(250)) +
                  slideInHorizontally(animationSpec = ManoMotion.slideSpec(300)) { it / 12 } +
                  scaleIn(animationSpec = ManoMotion.scaleEnterSpec(300), initialScale = 0.988f)
              },
              popExitTransition = {
                fadeOut(animationSpec = ManoMotion.fadeExitSpec(170)) +
                  slideOutHorizontally(animationSpec = ManoMotion.exitSlideSpec(210)) { -it / 11 }
              },
            ) {
              composable<CareCardsRoute> {
                CareCardsScreen(
                  uid = currentUser?.uid,
                  savedCareFollowUps = savedCareFollowUps,
                  onSaveCareFollowUp = viewModel::saveCareFollowUpRecord,
                  onDeleteCareFollowUp = viewModel::deleteCareFollowUpRecord,
                  onSendFollowUpToPharmacistQueue = { record ->
                    viewModel.saveCareFollowUpRecord(record)
                    viewModel.submitFollowUpToOfflinePharmacistQueue(
                      com.example.domain.model.ConsultationRequestDemo(
                        id = "followup_q_${record.id}",
                        category = com.example.domain.model.ConsultationCategory.SYMPTOMS,
                        childAgeBand = effectiveChildProfile?.ageBand ?: com.example.domain.model.AgeBand.TODDLER_1_3Y,
                        questionSummaryFa = record.handoffSummaryFa,
                        hasUrgentFlag = record.actionLevel == "URGENT_ESCALATION",
                        status = com.example.domain.model.ConsultationStatus.PENDING,
                        createdAtLabelFa = record.createdAtLabelFa,
                      ),
                    )
                  },
                  scheduledCareReminders = scheduledCareReminders,
                  onScheduleCareReminder = viewModel::scheduleCareReminder,
                  onCancelCareReminder = viewModel::cancelCareReminder,
                  onAskPharmacist = { navController.navigate(AskPharmacistRoute()) { launchSingleTop = true } },
                  onShowFeedback = viewModel::showToast,
                )
              }
              composable<HomeRoute> {
                val uid = currentUser?.uid
                val history = key(uid) {
                  remember(uid) { viewModel.growthHistory(uid) }.collectAsStateWithLifecycle(initialValue = emptyList()).value
                }
                val previousCare = remember(uid, localFeverLogs, activeCloudFeverLogs, history) {
                  PreviousCare.latest(uid, localFeverLogs, activeCloudFeverLogs, history)
                }
                HomeScreen(
                  useCareHomeDesign = true,
                  childProfile = effectiveChildProfile,
                  onCareCards = { navController.navigate(CareCardsRoute) { launchSingleTop = true } },
                  previousCare = previousCare,
                  onContinueCare = { care ->
                    if (care is PreviousCare.Temperature) {
                      openMedicinesTimelineTab = true
                      navController.navigate(MedicinesRoute) { launchSingleTop = true }
                    } else {
                      navController.navigate(GrowthRoute) { launchSingleTop = true }
                      navController.currentBackStackEntry?.savedStateHandle?.set("open_growth_history", true)
                    }
                  },
                  selectedAgeBand = selectedAgeBand,
                  bookmarkedSlugs = effectiveBookmarks,
                  articles = viewModel.allArticles,
                  onSelectAgeBand = viewModel::selectAgeBand,
                  onToggleBookmark = ::toggleBookmarkSynced,
                  onNavigateSymptoms = { id ->
                    viewModel.startSymptomFlow(id)
                    navController.navigate(SymptomsRoute(id))
                  },
                  onNavigateTopics = { catId, q ->
                    viewModel.setTopicSearchQuery(q)
                    viewModel.setTopicCategory(catId?.let { id -> TopicCategory.entries.firstOrNull { it.id == id } })
                    navController.navigate(TopicsRoute(catId, q))
                  },
                  onNavigateTopicDetail = { slug -> navController.navigate(TopicDetailRoute(slug)) },
                  onNavigateMedicines = { navController.navigate(MedicinesRoute) { launchSingleTop = true } },
                  onNavigateProductAtlas = { navController.navigate(ProductAtlasRoute) { launchSingleTop = true } },
                  onNavigateGrowth = { navController.navigate(GrowthRoute) },
                  onNavigateSkin = { navController.navigate(SkinRoute) },
                  onNavigateDevices = { navController.navigate(DevicesRoute) },
                  onNavigateAskPharmacist = { navController.navigate(AskPharmacistRoute()) { launchSingleTop = true } },
                  onNavigateAskPharmacistCategory = { categoryId ->
                    navController.navigate(AskPharmacistRoute(categoryId = categoryId)) { launchSingleTop = true }
                  },
                  onNavigateSupplementsHygiene = { navController.navigate(SupplementsHygieneRoute) { launchSingleTop = true } },
                  onNavigateMyChild = { navController.navigate(MyChildRoute) },
                  onNavigateInfo = { section -> navController.navigate(InfoRoute(section)) },
                  onOpenGlobalSearch = { showGlobalSearchSheet = true },
                  hasPlayedHeroIntro = uiState.hasPlayedHeroIntro,
                  onHeroIntroPlayed = viewModel::markHeroIntroPlayed,
                  onNavigateFeverCalculator = { navController.navigate(FeverDoseCalculatorRoute()) { launchSingleTop = true } },
                  onNavigate3DStudio = { navController.navigate(FeverDoseCalculatorRoute()) { launchSingleTop = true } },
                  timelineSnapshot = timelineSnapshot,
                  onQuickSaveFever = { tempC, caregiver ->
                    val timeNow = FeverDoseTimelineEngine.formatHourMinute(System.currentTimeMillis())
                    val activeCloudVm = cloudVm
                    if (currentUser != null && activeCloudVm != null) {
                      activeCloudVm.addFeverLog(tempC.toDouble(), "زیربغلی", timeNow, caregiver, "ثبت سریع از صفحه خانه") {}
                    } else {
                      viewModel.addLocalFeverLog(tempC, "زیربغلی", timeNow, caregiver, "ثبت سریع از صفحه خانه")
                    }
                  },
                  onOpenFeverTimeline = {
                    openMedicinesTimelineTab = true
                    navController.navigate(MedicinesRoute) { launchSingleTop = true }
                  },
                  onNavigateNutrition = { navController.navigate(NutritionRoute) { launchSingleTop = true } },
                  checkedMedSafetyCount = checkedMedSafetyIds.size,
                  totalMedSafetyCount = com.example.domain.model.MedicationSafetyChecklistCatalog.items.size,
                  isMedSafetyCriticalReady =
                    remember(checkedMedSafetyIds) {
                      com.example.domain.model.MedicationSafetyChecklistCatalog.evaluateProgress(checkedMedSafetyIds).isAllCriticalReady
                    },
                  onOpenMedicationChecklist = {
                    openMedicinesChecklistTab = true
                    navController.navigate(MedicinesRoute) { launchSingleTop = true }
                  },
                  vaccineBadgeLabelFa =
                    vaccineSummary.nextUpcoming?.let { next ->
                      "${next.definition.milestoneLabelFa} • ${VaccinationScheduleEngine.formatRelativeDueLabelFa(next)}"
                    } ?: "",
                  vaccineAdministeredCount = vaccineSummary.administeredCoreCount,
                  vaccineTotalCoreCount = vaccineSummary.totalCoreCount,
                  onNavigateVaccines = { navController.navigate(VaccinesRoute) { launchSingleTop = true } },
                  milestonesCheckedCount =
                    remember(selectedAgeBand, checkedMilestoneIds) {
                      val visible = viewModel.milestonesForAge(selectedAgeBand)
                      visible.count { it.id in checkedMilestoneIds }
                    },
                  milestonesTotalCount =
                    remember(selectedAgeBand) {
                      viewModel.milestonesForAge(selectedAgeBand).size
                    },
                  savedGalacticRingName = savedGalacticSelection?.ringName,
                  savedGalacticTopicId = savedGalacticSelection?.topicId,
                  onSaveGalacticSelection = viewModel::saveGalacticOrbitSelection,
                  onNavigateSyrupScanner = { navController.navigate(SyrupScannerRoute) { launchSingleTop = true } },
                  savedSyrupScansCount = effectiveSyrupScans.size,
                  onNavigateEcosystemPillar = { pillar ->
                    when (pillar) {
                      com.example.ui.components.ManoEcosystemPillar.DOCUMENTED_QA -> {
                        navController.navigate(FaqRoute()) { launchSingleTop = true }
                      }
                      com.example.ui.components.ManoEcosystemPillar.MANO_SAFETY -> {
                        requestedMedicinesTabKey = "overlap"
                        navController.navigate(MedicinesRoute) { launchSingleTop = true }
                      }
                      com.example.ui.components.ManoEcosystemPillar.PRODUCT_COMPARISON -> {
                        navController.navigate(SupplementsHygieneRoute) { launchSingleTop = true }
                      }
                      com.example.ui.components.ManoEcosystemPillar.MANO_CONNECT -> {
                        navController.navigate(AskPharmacistRoute(initialMode = "parent")) { launchSingleTop = true }
                      }
                      com.example.ui.components.ManoEcosystemPillar.MANO_FOLLOW_UP -> {
                        navController.navigate(CareCardsRoute) { launchSingleTop = true }
                      }
                      com.example.ui.components.ManoEcosystemPillar.MANO_PHARMACY -> {
                        navController.navigate(PharmacistPortalRoute) { launchSingleTop = true }
                      }
                    }
                  },
                  scrollToTopTrigger = homeScrollToTopTrigger,
                  hapticIntensity = hapticIntensity,
                  onNavigateTreatmentPlan = { navController.navigate(TreatmentPlanRoute) { launchSingleTop = true } },
                  treatmentPlanMedCount = treatmentPlan.medications.size,
                  treatmentPlanMedNamesFa = remember(treatmentPlan.medications) {
                    treatmentPlan.medications.map { it.nameWithStrengthFa }
                  },
                  g6pdShieldEnabled = effectiveG6pdShieldEnabled,
                  onToggleG6pdShield = ::toggleG6pdShieldSynced,
                  onNavigateFaq = { navController.navigate(FaqRoute()) { launchSingleTop = true } },
                )
              }

              composable<TopicsRoute> { entry ->
                val args = entry.toRoute<TopicsRoute>()
                LaunchedEffect(args) {
                  if (args.query.isNotBlank()) viewModel.setTopicSearchQuery(args.query)
                  if (args.categoryId != null) {
                    viewModel.setTopicCategory(TopicCategory.entries.firstOrNull { it.id == args.categoryId })
                  }
                }
                TopicsScreen(
                  query = uiState.topicSearchQuery,
                  selectedCategory = uiState.topicCategory,
                  selectedAgeBand = selectedAgeBand,
                  articles = viewModel.filteredArticles(selectedAgeBand),
                  bookmarkedSlugs = effectiveBookmarks,
                  onQueryChange = viewModel::setTopicSearchQuery,
                  onCategorySelect = viewModel::setTopicCategory,
                  onAgeSelect = viewModel::selectAgeBand,
                  onToggleBookmark = ::toggleBookmarkSynced,
                  onOpenArticle = { slug -> navController.navigate(TopicDetailRoute(slug)) },
                  onNavigateSkin = { navController.navigate(SkinRoute) },
                  onNavigateDevices = { navController.navigate(DevicesRoute) },
                  onNavigate3DStudio = { navController.navigate(SupplementsHygieneRoute) { launchSingleTop = true } },
                  onShowFeedback = viewModel::showToast,
                  childAgeMonths = com.example.domain.util.LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(effectiveChildProfile, resolvedChildBirthDateEpochMs),
                  onOpenChildProfile = { navController.navigate(MyChildRoute) { launchSingleTop = true } },
                )
              }

              composable<TopicDetailRoute> { entry ->
                val args = entry.toRoute<TopicDetailRoute>()
                val article = viewModel.articleBySlug(args.slug)
                val related =
                  article?.relatedSlugs?.mapNotNull { viewModel.articleBySlug(it) } ?: emptyList()
                TopicDetailScreen(
                  article = article,
                  relatedArticles = related,
                  isBookmarked = args.slug in effectiveBookmarks,
                  onToggleBookmark = { toggleBookmarkSynced(args.slug) },
                  onBack = { navController.popBackStack() },
                  onNextStepCta = { key ->
                    when {
                      key.startsWith("symptoms:") -> {
                        val sId = key.removePrefix("symptoms:")
                        viewModel.startSymptomFlow(sId)
                        navController.navigate(SymptomsRoute(sId))
                      }
                      key.startsWith("faq:") -> {
                        val q = key.removePrefix("faq:")
                        viewModel.setFaqSearchQuery(q)
                        navController.navigate(FaqRoute(q))
                      }
                      key == "medicines" -> navController.navigate(MedicinesRoute) { launchSingleTop = true }
                      key == "skin" -> navController.navigate(SkinRoute)
                      key == "growth" -> navController.navigate(GrowthRoute)
                      else -> navController.navigate(SymptomsRoute())
                    }
                  },
                  onOpenArticle = { slug -> navController.navigate(TopicDetailRoute(slug)) },
                  onShowFeedback = viewModel::showToast,
                )
              }

              composable<SymptomsRoute>(
                enterTransition = {
                  val fromTab = topLevelTabOrder(initialState.destination)
                  ManoMotion.symptomScreenEnter(fromLeft = fromTab > 1)
                },
                exitTransition = {
                  val toTab = topLevelTabOrder(targetState.destination)
                  ManoMotion.symptomScreenExit(toRight = toTab == 0)
                },
                popEnterTransition = {
                  ManoMotion.symptomScreenEnter(fromLeft = true)
                },
                popExitTransition = {
                  ManoMotion.symptomScreenExit(toRight = true)
                },
              ) { entry ->
                val args = entry.toRoute<SymptomsRoute>()
                LaunchedEffect(args.symptomId) {
                  if (uiState.symptomWizard.step == 0 && args.symptomId.isNotBlank()) {
                    viewModel.selectWizardSymptom(args.symptomId)
                  }
                }
                val safetyTriageAiVm: ManoSafetyTriageAiViewModel = viewModel(key = "safety_$caregiverSessionKey")
                val safetyChecklistUiState by safetyTriageAiVm.checklistState.collectAsStateWithLifecycle()
                SymptomNavigatorScreen(
                  wizard = uiState.symptomWizard,
                  flows = viewModel.allSymptomFlows,
                  onSelectSymptom = viewModel::selectWizardSymptom,
                  onSelectAgeBand = viewModel::selectWizardAgeBand,
                  onUpdateTemp = viewModel::updateWizardTemperature,
                  onUpdateAgeMonths = viewModel::updateWizardAgeMonths,
                  onUpdateDuration = viewModel::updateWizardDurationHours,
                  onToggleRedFlag = viewModel::toggleWizardRedFlag,
                  onNext = viewModel::wizardNextStep,
                  onBack = viewModel::wizardPreviousStep,
                  onReset = { viewModel.resetWizard(); safetyTriageAiVm.resetChecklist() },
                  onOpenArticle = { slug -> navController.navigate(TopicDetailRoute(slug)) },
                  onNavigateAskPharmacist = {
                    viewModel.beginSymptomReferral()?.let { id ->
                      navController.navigate(AskPharmacistRoute(referralId = id))
                    }
                  },
                  onResetChecklist = safetyTriageAiVm::resetChecklist,
                  timelineSnapshot = timelineSnapshot,
                  savedVisitDraftsCount = effectiveSavedVisitDrafts.size,
                  onOpenVisitDraftStudio = { showVisitDraftSheet = true },
                  safetyChecklistState = safetyChecklistUiState,
                  onGenerateSafetyChecklist = { primaryFlow, coSymptomsFa ->
                    safetyTriageAiVm.generatePediatricianSafetyChecklist(
                      primaryFlow = primaryFlow,
                      coSelectedSymptomsFa = coSymptomsFa,
                      wizard = uiState.symptomWizard,
                    )
                  },
                  onToggleSafetyChecklistItem = safetyTriageAiVm::toggleChecklistItem,
                )
              }

              composable<ProductAtlasRoute> {
                ProductAtlasNativeScreen(
                  onAskAboutProduct = { productKey -> navController.navigate(AskPharmacistRoute(categoryId = "otc", atlasProductKey = productKey)) },
                  onBack = { navController.popBackStack() },
                  onAskPharmacist = { navController.navigate(AskPharmacistRoute()) { launchSingleTop = true } },
                  onCareCards = { navController.navigate(CareCardsRoute) { launchSingleTop = true } },
                  childAgeMonths = com.example.domain.util.LiquidDoseVisualizerEngine.initialAgeMonthsFromProfile(effectiveChildProfile, resolvedChildBirthDateEpochMs),
                  onOpenChildProfile = { navController.navigate(MyChildRoute) { launchSingleTop = true } },
                )
              }

              composable<SupplementsHygieneRoute> {
                SupplementsHygieneScreen(
                  onNavigateAskPharmacist = { categoryId ->
                    navController.navigate(AskPharmacistRoute(categoryId = categoryId)) { launchSingleTop = true }
                  },
                  onNavigateSkinCare = { navController.navigate(SkinRoute) { launchSingleTop = true } },
                  onNavigateNutrition = { navController.navigate(NutritionRoute) { launchSingleTop = true } },
                  childProfile = effectiveChildProfile,
                  childBirthDateEpochMs = resolvedChildBirthDateEpochMs,
                  onNavigateMedicationAcademy = { guideId ->
                    pendingAcademyGuideId = guideId
                    navController.navigate(DevicesRoute) { launchSingleTop = true }
                  },
                )
              }

              composable<MedicinesRoute> {
                MedicinesScreen(
                  query = uiState.medicineSearchQuery,
                  medications = viewModel.filteredMedications(),
                  allMedicationsCatalog = viewModel.allMedications,
                  onQueryChange = viewModel::setMedicineSearchQuery,
                  onOpenMedication = { slug -> navController.navigate(MedicineDetailRoute(slug)) },
                  onNavigateDevices = { navController.navigate(DevicesRoute) },
                  onNavigateAskPharmacist = { navController.navigate(AskPharmacistRoute("otc")) { launchSingleTop = true } },
                  selectedCategory = uiState.medicineCategory,
                  onCategorySelect = viewModel::setMedicineCategory,
                  childProfile = effectiveChildProfile,
                  childBirthDateEpochMs = resolvedChildBirthDateEpochMs,
                  currentUser = currentUser,
                  doseLogsState = cloudDoseLogsState,
                  timelineSnapshot = timelineSnapshot,
                  onAddDoseLog = { slug, nameFa, formFa, volumeMl, timeLabel, noteFa, label, onDone ->
                    val activeCloudVm = cloudVm
                    if (currentUser != null && activeCloudVm != null) {
                      activeCloudVm.addDoseLog(slug, nameFa, formFa, volumeMl, timeLabel, noteFa, onDone, label)
                    } else {
                      viewModel.addLocalDoseLog(slug, nameFa, formFa, volumeMl, timeLabel, noteFa, label)
                      onDone()
                    }
                  },
                  onDeleteDoseLog = { id, isCloud ->
                    if (isCloud) {
                      cloudVm?.deleteDoseLog(id)
                    } else {
                      viewModel.deleteLocalDoseLog(id)
                    }
                  },
                  onAddFeverLog = { tempCelsius, siteFa, timeLabelFa, caregiverFa, noteFa, onDone ->
                    val activeCloudVm = cloudVm
                    if (currentUser != null && activeCloudVm != null) {
                      activeCloudVm.addFeverLog(tempCelsius.toDouble(), siteFa, timeLabelFa, caregiverFa, noteFa, onDone)
                    } else {
                      viewModel.addLocalFeverLog(tempCelsius, siteFa, timeLabelFa, caregiverFa, noteFa)
                      onDone()
                    }
                  },
                  onDeleteFeverLog = { id, isCloud ->
                    if (isCloud) {
                      cloudVm?.deleteFeverLog(id)
                    } else {
                      viewModel.deleteLocalFeverLog(id)
                    }
                  },
                  onOpen3DWithDose = {
                    navController.navigate(FeverDoseCalculatorRoute()) { launchSingleTop = true }
                  },
                  onOpenUrgentDoctorGuide = { navController.navigate(TopicDetailRoute("when-to-see-doctor")) },
                  selectedSymptomFlow = activeSymptomFlow,
                  savedVisitDraftsCount = effectiveSavedVisitDrafts.size,
                  onOpenVisitDraftStudio = { showVisitDraftSheet = true },
                  startOnTimeline = openMedicinesTimelineTab,
                  onTimelineStartConsumed = { openMedicinesTimelineTab = false },
                  checkedMedSafetyIds = checkedMedSafetyIds,
                  onToggleMedSafetyCheck = viewModel::toggleMedSafetyCheckItem,
                  onResetMedSafetyChecklist = viewModel::resetMedSafetyChecklist,
                  startOnChecklist = openMedicinesChecklistTab,
                  onChecklistStartConsumed = { openMedicinesChecklistTab = false },
                  requestedSubTabKey = requestedMedicinesTabKey,
                  onSubTabKeyConsumed = { requestedMedicinesTabKey = null },
                  onCloudAuthSuccess = { viewModel.showToast("اتصال به حساب گوگل انجام شد.") },
                  onCloudAuthError = { msg -> viewModel.showToast(msg) },
                  onSignedOut = { viewModel.showToast("از حساب گوگل خارج شدید.") },
                  openTemperatureEntry = openMedicinesTimelineTab,
                )
              }

              composable<MedicineDetailRoute> { entry ->
                val args = entry.toRoute<MedicineDetailRoute>()
                MedicineDetailScreen(
                  medication = viewModel.medicationBySlug(args.slug),
                  onBack = { navController.popBackStack() },
                  onNavigateAskPharmacist = { navController.navigate(AskPharmacistRoute("otc")) { launchSingleTop = true } },
                  onShowFeedback = viewModel::showToast,
                  currentUser = currentUser,
                  staffAccess = staffAccessStatus,
                  onOpenPharmacistPortal = { navController.navigate(PharmacistPortalRoute) { launchSingleTop = true } },
                  onNavigateMedicationAcademy = { guideId ->
                    pendingAcademyGuideId = guideId
                    navController.navigate(DevicesRoute) { launchSingleTop = true }
                  },
                )
              }

              composable<GrowthRoute> { entry ->
                val uid = currentUser?.uid
                androidx.compose.runtime.key(uid) {
                  val measurements by remember(uid) { viewModel.growthHistory(uid) }
.collectAsStateWithLifecycle(initialValue = emptyList())
                  GrowthScreen(
                    openHistory = entry.savedStateHandle.get<Boolean>("open_growth_history") == true,
                    history = measurements,
                    onSaveMeasurement = { weight, height, headCirc, ageMonths, sexId ->
                      viewModel.saveGrowthMeasurement(
                        uid = uid,
                        weightKg = weight,
                        heightCm = height,
                        headCircumferenceCm = headCirc,
                        ageMonthsAtMeasurement = ageMonths,
                        sexId = sexId,
                      )
                    },
                    onDeleteMeasurement = { id -> viewModel.deleteGrowthMeasurement(uid, id) },
                    selectedAgeBand = selectedAgeBand,
                    milestones = viewModel.milestonesForAge(selectedAgeBand),
                    checkedMilestoneIds = checkedMilestoneIds,
                    onSelectAgeBand = viewModel::selectAgeBand,
                    onToggleMilestone = viewModel::toggleMilestoneChecked,
                    onOpenGrowthArticle = { navController.navigate(TopicDetailRoute("growth-and-development")) },
                    onOpen3DWeighingGuide = { navController.navigate(SupplementsHygieneRoute) { launchSingleTop = true } },
                    childProfile = effectiveChildProfile,
                    savedHeightCm = effectiveChildHeightCm,
                    savedNutritionPlansCount = savedNutritionPlans.size,
                    onOpenNutritionAdvisor = { navController.navigate(NutritionRoute) { launchSingleTop = true } },
                    vaccineProgressSummaryFa =
                      vaccineSummary.nextUpcoming?.let { next ->
                        "${next.definition.milestoneLabelFa}: ${VaccinationScheduleEngine.formatRelativeDueLabelFa(next)}"
                      } ?: "",
                    onOpenVaccinesSchedule = { navController.navigate(VaccinesRoute) { launchSingleTop = true } },
                    onOpenSafeSleepArticle = { navController.navigate(TopicDetailRoute("safe-sleep-and-routine")) },
                  )
                }
              }

              composable<VaccinesRoute> {
                VaccinesScreen(
                  summary = vaccineSummary,
                  birthDateEpochMs = resolvedChildBirthDateEpochMs,
                  reminderSettings = vaccineReminderSettings,
                  childProfile = effectiveChildProfile,
                  hasNotificationPermission = hasNotificationPermission,
                  isCloudSignedIn = currentUser != null,
                  onSaveBirthDate = viewModel::setChildBirthDateEpochMs,
                  onUpdateReminderSettings = viewModel::updateVaccineReminderSettings,
                  onRequestNotificationPermission = {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                      notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                    }
                  },
                  onSendPreviewReminder = {
                    val previewTargets =
                      vaccineSummary.dueForReminder.ifEmpty {
                        listOfNotNull(vaccineSummary.nextUpcoming ?: vaccineSummary.items.firstOrNull())
                      }
                    val posted =
                      VaccineNotificationHelper.postVaccineReminderNotification(
                        context = context,
                        dueItems = previewTargets,
                        childAliasFa = effectiveChildProfile?.aliasFa,
                        isPreview = true,
                      )
                    viewModel.showToast(
                      if (posted) "اعلان یادآور واکسن به نوار اعلان ارسال شد."
                      else "برای نمایش اعلان، مجوز اعلان سیستم را فعال کنید."
                    )
                  },
                  onSaveVaccineRecord = { record ->
                    viewModel.saveLocalVaccineRecord(record)
                    val activeCloudVm = cloudVm
                    if (currentUser != null && activeCloudVm != null) {
                      activeCloudVm.upsertVaccineRecord(record)
                    }
                  },
                  onDeleteVaccineRecord = { vaccineId ->
                    viewModel.deleteLocalVaccineRecord(vaccineId)
                    cloudVm?.deleteVaccineRecord(vaccineId)
                  },
                  onFeedback = viewModel::showToast,
                )
              }

              composable<NutritionRoute> {
                val nutritionVm: ManoNutritionViewModel = viewModel(key = "nutrition_$caregiverSessionKey")
                val nutritionUiState by nutritionVm.uiState.collectAsStateWithLifecycle()
                NutritionAdvisorScreen(
                  nutritionUiState = nutritionUiState,
                  savedPlans = savedNutritionPlans,
                  childProfile = effectiveChildProfile,
                  selectedAgeBand = selectedAgeBand,
                  savedHeightCm = effectiveChildHeightCm,
                  checkedMilestones = viewModel.checkedMilestonesList(),
                  timelineSnapshot = timelineSnapshot,
                  onSaveHeightCm = viewModel::setChildHeightCm,
                  onGeneratePlan = { ageBand, ageDetailFa, weightKgText, heightCmText, allergiesFa, appetiteStatus, availableIngredientsFa ->
                    nutritionVm.generateNutritionPlan(
                      childProfile = effectiveChildProfile,
                      ageBand = ageBand,
                      ageDetailFa = ageDetailFa,
                      weightKgText = weightKgText,
                      heightCmText = heightCmText,
                      allergiesFa = allergiesFa,
                      checkedMilestones = viewModel.checkedMilestonesList(),
                      timelineSnapshot = timelineSnapshot,
                      appetiteStatus = appetiteStatus,
                      availableIngredientsFa = availableIngredientsFa,
                      onSavePlan = viewModel::saveNutritionPlan,
                    )
                  },
                  onLoadSavedPlan = nutritionVm::loadSavedPlan,
                  onDeleteSavedPlan = { id ->
                    viewModel.deleteNutritionPlan(id)
                    val activeReady = nutritionUiState as? com.example.ui.viewmodel.NutritionUiState.Ready
                    if (activeReady?.plan?.id == id) {
                      nutritionVm.resetToIdle()
                    }
                  },
                  onOpenMyChildProfile = { navController.navigate(MyChildRoute) { launchSingleTop = true } },
                  onOpen3DWeighingGuide = { navController.navigate(SupplementsHygieneRoute) { launchSingleTop = true } },
                  onFeedback = viewModel::showToast,
                  onAskPharmacist = { navController.navigate(AskPharmacistRoute) { launchSingleTop = true } },
                )
              }

              composable<SkinRoute> {
                SkinScreen(
                  onNavigateSymptomDiaper = {
                    viewModel.startSymptomFlow("diaper_rash")
                    navController.navigate(SymptomsRoute("diaper_rash"))
                  },
                  onNavigateSymptomSkinRash = {
                    viewModel.startSymptomFlow("skin_rash")
                    navController.navigate(SymptomsRoute("skin_rash"))
                  },
                  onOpenDiaperArticle = { navController.navigate(TopicDetailRoute("diaper-rash-care")) },
                  onNavigateAskPharmacist = { navController.navigate(AskPharmacistRoute("skin")) },
                )
              }

              composable<DevicesRoute> {
                DevicesScreen(
                  guides = viewModel.allDeviceGuides,
                  onNavigateSymptoms = { navController.navigate(SymptomsRoute()) },
                  childProfile = effectiveChildProfile,
                  childBirthDateEpochMs = resolvedChildBirthDateEpochMs,
                  onNavigateAskPharmacist = { categoryId ->
                    navController.navigate(AskPharmacistRoute(categoryId = categoryId)) { launchSingleTop = true }
                  },
                  onNavigateSupplementsHygiene = {
                    navController.navigate(SupplementsHygieneRoute) { launchSingleTop = true }
                  },
                  initialAcademyGuideId = pendingAcademyGuideId,
                )
              }

              composable<FeverDoseCalculatorRoute> { entry ->
                val args = entry.toRoute<FeverDoseCalculatorRoute>()
                FeverDoseCalculatorScreen(
                  childProfile = effectiveChildProfile,
                  childBirthDateEpochMs = resolvedChildBirthDateEpochMs,
                  timelineSnapshot = timelineSnapshot,
                  prefillFormulationId = args.prefillFormulationId,
                  prefillScannedDrugFa = args.prefillScannedDrugFa,
                  onLogDose = { slug, nameFa, formFa, volumeMl, timeLabel, noteFa, onDone ->
                    val activeCloudVm = cloudVm
                    if (currentUser != null && activeCloudVm != null) {
                      activeCloudVm.addDoseLog(slug, nameFa, formFa, volumeMl, timeLabel, noteFa, onDone)
                    } else {
                      viewModel.addLocalDoseLog(slug, nameFa, formFa, volumeMl, timeLabel, noteFa)
                      onDone()
                    }
                  },
                  onOpenSyrupScanner = { navController.navigate(SyrupScannerRoute) { launchSingleTop = true } },
                  onTalkToPharmacist = { navController.navigate(AskPharmacistRoute("otc")) { launchSingleTop = true } },
                  onRequestNotificationPermission = {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                      notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                    }
                  },
                  onFeedback = viewModel::showToast,
                  onBack = { navController.popBackStack() },
                )
              }

              composable<Pediatric3DStudioRoute> { entry ->
                val args = entry.toRoute<Pediatric3DStudioRoute>()
                LaunchedEffect(entry) {
                  navController.navigate(
                    FeverDoseCalculatorRoute(
                      prefillFormulationId = args.prefillFormulationId,
                      prefillScannedDrugFa = args.prefillScannedDrugFa,
                    )
                  ) {
                    popUpTo(entry.destination.id) { inclusive = true }
                    launchSingleTop = true
                  }
                }
              }

              composable<SyrupScannerRoute> {
                val syrupScannerVm: ManoSyrupScannerViewModel = viewModel(key = "scanner_$caregiverSessionKey")
                val syrupScannerUiState by syrupScannerVm.uiState.collectAsStateWithLifecycle()
                val capturedPreview by syrupScannerVm.capturedPreview.collectAsStateWithLifecycle()
                SyrupScannerScreen(
                  scannerUiState = syrupScannerUiState,
                  capturedPreview = capturedPreview,
                  savedScans = effectiveSyrupScans,
                  childProfile = effectiveChildProfile,
                  childBirthDateEpochMs = resolvedChildBirthDateEpochMs,
                  isCloudSignedIn = currentUser != null,
                  onAnalyzeBitmap = { bmp -> syrupScannerVm.analyzeBitmap(bmp, effectiveChildProfile, resolvedChildBirthDateEpochMs) },
                  onCancelAnalysis = syrupScannerVm::cancelAnalysis,
                  onStartManualFallback = { keepPreview ->
                    syrupScannerVm.startManualFallback(
                      childProfile = effectiveChildProfile,
                      birthDateEpochMs = resolvedChildBirthDateEpochMs,
                      keepPreview = keepPreview,
                    )
                  },
                  onEditDrugName = { name -> syrupScannerVm.editExtraction(drugNameFa = name, childProfile = effectiveChildProfile, birthDateEpochMs = resolvedChildBirthDateEpochMs) },
                  onEditIngredient = { ing -> syrupScannerVm.editExtraction(ingredientKey = ing, childProfile = effectiveChildProfile, birthDateEpochMs = resolvedChildBirthDateEpochMs) },
                  onEditDosageForm = { form -> syrupScannerVm.editExtraction(dosageForm = form, childProfile = effectiveChildProfile, birthDateEpochMs = resolvedChildBirthDateEpochMs) },
                  onAdjustStrength = { mg, perMl ->
                    syrupScannerVm.updateStrength(mgAmount = mg, perMlAmount = perMl, childProfile = effectiveChildProfile, birthDateEpochMs = resolvedChildBirthDateEpochMs)
                  },
                  onSelectCalibratedPreset = { preset ->
                    syrupScannerVm.selectCalibratedPreset(preset, effectiveChildProfile, resolvedChildBirthDateEpochMs)
                  },
                  onSetParentVerified = syrupScannerVm::setParentVerified,
                  onRefreshChildContext = { syrupScannerVm.refreshChildContext(effectiveChildProfile, resolvedChildBirthDateEpochMs) },
                  onConfirmSaveAndOpen3D = { formulationId, _, _ ->
                    val confirmedScan = syrupScannerVm.buildConfirmedSavedScan()
                    if (confirmedScan != null) {
                      viewModel.saveLocalSyrupScan(confirmedScan, toastFa = "")
                      val activeCloudVm = cloudVm
                      if (currentUser != null && activeCloudVm != null) {
                        activeCloudVm.upsertSyrupScan(confirmedScan)
                      }
                      if (confirmedScan.matchedFormulationId == formulationId &&
                        com.example.domain.util.LiquidFormulationId.entries.any { it.id == formulationId }) {
                        navController.navigate(
                          FeverDoseCalculatorRoute(
                            prefillFormulationId = formulationId,
                            prefillScannedDrugFa = confirmedScan.drugNameFa,
                          )
                        ) {
                          launchSingleTop = true
                        }
                      }
                    }
                  },
                  onConfirmSaveOnly = {
                    val confirmedScan = syrupScannerVm.buildConfirmedSavedScan()
                    if (confirmedScan != null) {
                      viewModel.saveLocalSyrupScan(confirmedScan)
                      val activeCloudVm = cloudVm
                      if (currentUser != null && activeCloudVm != null) {
                        activeCloudVm.upsertSyrupScan(confirmedScan)
                      }
                    }
                  },
                  onLoadSavedScan = { scan -> syrupScannerVm.loadSavedScan(scan, effectiveChildProfile, resolvedChildBirthDateEpochMs) },
                  onDeleteSavedScan = { scan ->
                    viewModel.deleteLocalSyrupScan(scan.id)
                    cloudVm?.deleteSyrupScan(scan.id)
                  },
                  onResetScanner = syrupScannerVm::reset,
                  onOpenMyChildProfile = { navController.navigate(MyChildRoute) { launchSingleTop = true } },
                  onOpenMedicinesSyringe = {
                    navController.navigate(FeverDoseCalculatorRoute()) { launchSingleTop = true }
                  },
                  onOpenAskPharmacist = { navController.navigate(AskPharmacistRoute("otc")) { launchSingleTop = true } },
                  onFeedback = viewModel::showToast,
                )
              }

              composable<FaqRoute> { entry ->
                val args = entry.toRoute<FaqRoute>()
                val safetyTriageAiVm: ManoSafetyTriageAiViewModel = viewModel(key = "safety_$caregiverSessionKey")
                val documentedQaUiState by safetyTriageAiVm.qaState.collectAsStateWithLifecycle()
                LaunchedEffect(args.query) {
                  if (args.query.isNotBlank()) viewModel.setFaqSearchQuery(args.query)
                }
                FaqScreen(
                  query = uiState.faqSearchQuery,
                  selectedCategory = uiState.faqCategory,
                  selectedAgeBand = selectedAgeBand,
                  faqs = viewModel.filteredFaqs(selectedAgeBand),
                  expandedIds = uiState.expandedFaqIds,
                  onQueryChange = viewModel::setFaqSearchQuery,
                  onCategorySelect = viewModel::setFaqCategory,
                  onAgeSelect = viewModel::selectAgeBand,
                  onToggleExpand = viewModel::toggleFaqExpanded,
                  onNavigateSymptoms = { navController.navigate(SymptomsRoute()) },
                  documentedQaState = documentedQaUiState,
                  onAskDocumentedQuestion = { questionFa ->
                    safetyTriageAiVm.askDocumentedQuestion(
                      questionFa = questionFa,
                      ageBand = selectedAgeBand ?: effectiveChildProfile?.ageBand,
                      relatedFaqs = viewModel.filteredFaqs(selectedAgeBand).ifEmpty { viewModel.filteredFaqs(null) },
                    )
                  },
                )
              }

              composable<AskPharmacistRoute> { entry ->
                val args = entry.toRoute<AskPharmacistRoute>()
                if (args.referralId != null && args.referralId != uiState.askPharmacist.referral?.id) {
                  LaunchedEffect(entry) {
                    if (navController.currentBackStackEntry != entry) return@LaunchedEffect
                    viewModel.showToast("برای ثبت پرسش از این مسیر، غربالگری علائم را دوباره کامل کنید.")
                    navController.navigate(SymptomsRoute()) { popUpTo(entry.destination.id) { inclusive = true } }
                  }
                  return@composable
                }
                LaunchedEffect(entry, cloudVm, args.invitedPharmacyId) {
                  if (args.invitedPharmacyId != null) {
                    cloudVm?.requestPharmacyFromInvitation(args.invitedPharmacyId)
                  } else {
                    cloudVm?.clearPharmacyInvitation()
                  }
                }
                LaunchedEffect(entry) {
                  if (args.referralId == null) viewModel.clearSymptomReferral()
                  val mappedCategory =
                    when (args.categoryId?.trim()?.lowercase()) {
                      "otc", "medicines", "drug" -> ConsultationCategory.OTC
                      "skin", "diaper" -> ConsultationCategory.SKIN
                      "scalp", "hair", "scalp_hair" -> ConsultationCategory.SCALP_HAIR
                      "supplement", "vitamin", "nutrition" -> ConsultationCategory.SUPPLEMENT
                      "symptoms", "fever" -> ConsultationCategory.SYMPTOMS
                      else -> null
                    }
                  if (mappedCategory != null) {
                    viewModel.setAskCategory(mappedCategory)
                  }
                }
                AskPharmacistScreen(
                  state = effectiveConsultations,
                  onSelectCategory = viewModel::setAskCategory,
                  onSelectAgeBand = viewModel::setAskAgeBand,
                  onQuestionChange = { text ->
                    cloudVm?.clearServerConsultationError()
                    viewModel.setAskQuestion(text)
                  },
                  onUrgentFlagChange = { urgent ->
                    cloudVm?.clearServerConsultationError()
                    viewModel.setAskUrgentFlags(urgent)
                  },
                  onConsentChange = { accepted ->
                    cloudVm?.clearServerConsultationError()
                    viewModel.setAskConsent(accepted)
                  },
                  onSubmit = submit@{
                    val form = viewModel.uiState.value.askPharmacist
                    if (form.referral?.id != args.referralId) return@submit
                    fun finishReferral() {
                      if (args.referralId != null && navController.currentBackStackEntry == entry) {
                        navController.navigate(AskPharmacistRoute(initialMode = "followup")) {
                          popUpTo(entry.destination.id) { inclusive = true }
                        }
                      }
                    }
                    val activeCloudVm = cloudVm
                    if (currentUser != null && activeCloudVm != null) {
                      val validated = viewModel.validateAskPharmacistForm()
                      if (validated != null) {
                        activeCloudVm.submitTrustedConsultation(
                          category = validated.first,
                          ageBand = validated.second,
                          questionSummaryFa = validated.third,
                          hasUrgentFlag = form.hasUrgentFlags,
                          consentAccepted = form.consentAccepted,
                          referral = form.referral,
                          onSuccess = {
                            if (viewModel.uiState.value.askPharmacist == form) viewModel.clearAskPharmacistQuestion()
                            finishReferral()
                          },
                        )
                      }
                    } else {
                      if (currentUser == null) {
                        scope.launch { if (viewModel.saveOfflineQuestion()) finishReferral() }
                      } else {
                        viewModel.showToast("اتصال به داروخانه برقرار نیست. پرسش ارسال نشد.")
                      }
                    }
                  },
                  onAdvanceStatus = { _, _ -> cloudVm?.refreshServerConsultations(silent = false) },
                  confirmedIds = serverConsultations.map { it.id }.toSet(),
                  currentUser = currentUser,
                  acceptingPharmacies = acceptingPharmacies,
                  selectedPharmacyId = selectedPharmacyId,
                  invitedPharmacyId = args.invitedPharmacyId,
                  pendingInvitationPharmacyId = pendingInvitationPharmacyId,
                  onSelectPharmacy = { pharmacyId -> cloudVm?.selectPharmacy(pharmacyId) },
                  isSubmitting = isSubmittingConsultation,
                  serverErrorFa = serverConsultationErrorFa,
                  onCloudAuthSuccess = { viewModel.showToast("اتصال به حساب گوگل انجام شد.") },
                  onCloudAuthError = { msg -> viewModel.showToast(msg) },
                  onSignedOut = { viewModel.showToast("از حساب گوگل خارج شدید.") },
                  staffAccess = staffAccessStatus,
                  staffInboxCases = staffInboxCases,
                  isLoadingStaffInbox = isLoadingStaffInbox,
                  staffActionInFlightCaseId = staffActionInFlightCaseId,
                  staffErrorFa = staffErrorFa,
                  onRefreshStaffInbox = { forceRefresh, statusFilter ->
                    cloudVm?.refreshStaffStatusAndInbox(forceTokenRefresh = forceRefresh, statusFilter = statusFilter)
                  },
                  onAcknowledgeStaffCaseReceived = { pharmacyId, caseId, note ->
                    cloudVm?.acknowledgeStaffCaseReceived(pharmacyId, caseId, note)
                  },
                  onSubmitStaffCaseReview = { pharmacyId, caseId, note, reply, attestation ->
                    cloudVm?.submitStaffCaseReview(pharmacyId, caseId, note, reply, attestation)
                  },
                  initialMode = args.initialMode,
                  atlasProductKey = args.atlasProductKey,
                  pendingOfflineConsultationsCount = scopedPendingConsultations.size,
                  isSyncingOfflineQueue = isSyncingOfflineQueue,
                  onRetryOfflineSync = { cloudVm?.syncPendingOfflineQueue(silent = false) },
                  onShowFeedback = viewModel::showToast,
                  onOpenCareCards = { navController.navigate(CareCardsRoute) { launchSingleTop = true } },
                  onOpenPharmacistPortal = ::enterPharmacistWorkspace,
                  onOpenVisitSheet = { navController.navigate(ClinicalVisitSheetRoute) { launchSingleTop = true } },
                )
              }

              composable<PharmacistPortalRoute> {
                PharmacistPortalScreen(
                  currentUser = currentUser,
                  acceptingPharmacies = acceptingPharmacies,
                  staffAccess = staffAccessStatus,
                  staffInboxCases = staffInboxCases,
                  isLoadingStaffInbox = isLoadingStaffInbox,
                  staffActionInFlightCaseId = staffActionInFlightCaseId,
                  staffErrorFa = staffErrorFa,
                  onBackToFamily = ::returnToFamilyWorkspace,
                  onCloudAuthSuccess = { viewModel.showToast("اتصال به حساب گوگل داروساز انجام شد.") },
                  onCloudAuthError = { msg -> viewModel.showToast(msg) },
                  onSignedOut = { viewModel.showToast("از حساب گوگل خارج شدید.") },
                  onRefreshStaffInbox = { forceRefresh, statusFilter ->
                    cloudVm?.refreshStaffStatusAndInbox(forceTokenRefresh = forceRefresh, statusFilter = statusFilter)
                  },
                  onAcknowledgeStaffCaseReceived = { pharmacyId, caseId, note ->
                    cloudVm?.acknowledgeStaffCaseReceived(pharmacyId, caseId, note)
                  },
                  onSubmitStaffCaseReview = { pharmacyId, caseId, note, reply, attestation ->
                    cloudVm?.submitStaffCaseReview(pharmacyId, caseId, note, reply, attestation)
                  },
                  onShowFeedback = viewModel::showToast,
                  onOpenCareCards = { navController.navigate(CareCardsRoute) { launchSingleTop = true } },
                  onOpenMedicines = { navController.navigate(MedicinesRoute) { launchSingleTop = true } },
                  onOpenSyrupScanner = { navController.navigate(SyrupScannerRoute) { launchSingleTop = true } },
                )
              }

              composable<MyChildRoute> {
                val uid = currentUser?.uid
                val history = key(uid) {
                  remember(uid) { viewModel.growthHistory(uid) }.collectAsStateWithLifecycle(initialValue = emptyList()).value
                }
                val previousCare = remember(uid, localFeverLogs, activeCloudFeverLogs, history) {
                  PreviousCare.latest(uid, localFeverLogs, activeCloudFeverLogs, history)
                }
                val profileVaccineBadgeLabelFa =
                  vaccineSummary.nextUpcoming?.let { next ->
                    "${next.definition.milestoneLabelFa} • ${VaccinationScheduleEngine.formatRelativeDueLabelFa(next)}"
                  } ?: ""
                MyChildScreen(
                  profile = effectiveChildProfile,
                  exportedJson = uiState.exportedProfileJson,
                  onSaveProfile = { alias, birthOrAge, band, weightKg, weightDate, allergies, meds, consent, pastHistory ->
                    val activeCloudVm = cloudVm
                    if (currentUser != null && activeCloudVm != null) {
                      val resolved =
                        viewModel.resolveValidatedChildProfile(
                          aliasFa = alias,
                          birthDateOrAgeFa = birthOrAge,
                          ageBand = band,
                          weightKgText = weightKg,
                          weightDateFa = weightDate,
                          allergiesFa = allergies,
                          currentMedsFa = meds,
                          consentGranted = consent,
                          pastMedicalHistoryFa = pastHistory,
                        )
                      if (resolved != null) {
                        val (validatedProfile, parsedBirthEpochMs) = resolved
                        activeCloudVm.saveChildProfile(validatedProfile)
                        viewModel.syncChildMetadataFromProfile(band, parsedBirthEpochMs)
                      }
                    } else {
                      viewModel.saveChildProfileDemo(alias, birthOrAge, band, weightKg, weightDate, allergies, meds, consent, pastHistory)
                    }
                  },
                  onExportSummary = {
                    // Export only the current displayed account's child, never a residual offline profile.
                    viewModel.exportChildProfileSummary(effectiveChildProfile)
                  },
                  onEraseLocalData = {
                    localEraseEpoch++
                    showVisitDraftSheet = false
                    viewModel.eraseLocalChildHealthData()
                  },
                  onDeleteProfile = {
                    val activeCloudVm = cloudVm
                    if (currentUser != null && activeCloudVm != null) {
                      activeCloudVm.deleteChildProfile(onDeleted = { viewModel.deleteChildProfileDemo() })
                    } else {
                      viewModel.deleteChildProfileDemo()
                    }
                  },
                  currentUser = currentUser,
                  onCloudAuthSuccess = { viewModel.showToast("اتصال به حساب گوگل انجام شد.") },
                  onCloudAuthError = { msg -> viewModel.showToast(msg) },
                  onSignedOut = { viewModel.showToast("از حساب گوگل خارج شدید.") },
                  onOpenNutritionAdvisor = { navController.navigate(NutritionRoute) { launchSingleTop = true } },
                  onOpenVaccinesSchedule = { navController.navigate(VaccinesRoute) { launchSingleTop = true } },
                  onOpenTreatmentPlan = { navController.navigate(TreatmentPlanRoute) { launchSingleTop = true } },
                  onOpenGrowthTracker = { navController.navigate(GrowthRoute) { launchSingleTop = true } },
                  onOpenMedicines = { navController.navigate(MedicinesRoute) { launchSingleTop = true } },
                  treatmentPlanMedCount = treatmentPlan.medications.size,
                  pendingCloudSync = pendingProfileSync,
                  isSyncingOfflineQueue = isSyncingOfflineQueue,
                  onRetryCloudSync = { cloudVm?.retryChildProfileSync() },
                  profileSyncDiagnostic = profileSyncDiagnostic,
                  onOpenVisitSheet = { navController.navigate(ClinicalVisitSheetRoute) { launchSingleTop = true } },
                  g6pdShieldEnabled = effectiveG6pdShieldEnabled,
                  treatmentPlanMedNamesFa = remember(treatmentPlan.medications) {
                    treatmentPlan.medications.map { it.nameWithStrengthFa }
                  },
                  onToggleG6pdShield = ::toggleG6pdShieldSynced,
                  timelineSnapshot = timelineSnapshot,
                  previousCare = previousCare,
                  onContinueCare = { care ->
                    if (care is PreviousCare.Temperature) {
                      openMedicinesTimelineTab = true
                      navController.navigate(MedicinesRoute) { launchSingleTop = true }
                    } else {
                      navController.navigate(GrowthRoute) { launchSingleTop = true }
                      navController.currentBackStackEntry?.savedStateHandle?.set("open_growth_history", true)
                    }
                  },
                  onOpenFeverTimeline = {
                    openMedicinesTimelineTab = true
                    navController.navigate(MedicinesRoute) { launchSingleTop = true }
                  },
                  vaccineBadgeLabelFa = profileVaccineBadgeLabelFa,
                )
              }

              composable<ClinicalVisitSheetRoute> {
                val visitUid = currentUser?.uid
                val visitGrowthHistory = key(visitUid) {
                  remember(visitUid) { viewModel.growthHistory(visitUid) }
                    .collectAsStateWithLifecycle(initialValue = emptyList()).value
                }
                ClinicalVisitSheetScreen(
                  profile = effectiveChildProfile,
                  g6pdStatus = childG6pdStatus,
                  onSelectG6pdStatus = { status ->
                    viewModel.setChildG6pdStatus(status)
                    com.example.ui.components.G6pdActiveShieldEngine.setEnabled(
                      context,
                      status == com.example.domain.util.ChildG6pdStatus.CONFIRMED_DEFICIENT,
                    )
                  },
                  timelineSnapshot = timelineSnapshot,
                  treatmentPlan = treatmentPlan,
                  heightCmText = effectiveChildHeightCm,
                  birthDateEpochMs = resolvedChildBirthDateEpochMs,
                  growthHistory = visitGrowthHistory,
                  recentSyrupScans = effectiveSyrupScans,
                  recentLabReviews = if (currentUser == null) savedLabReviews else emptyList(),
                  recentVisitDrafts = effectiveSavedVisitDrafts,
                  onOpenMyChildProfile = { navController.navigate(MyChildRoute) { launchSingleTop = true } },
                  onShowFeedback = viewModel::showToast,
                )
              }

              composable<TreatmentPlanRoute> {
                TreatmentPlanScreen(
                  plan = treatmentPlan,
                  childProfile = effectiveChildProfile,
                  onToggleDoseSlot = viewModel::toggleTreatmentDoseSlot,
                  onSaveMedication = viewModel::upsertTreatmentMedication,
                  onDeleteMedication = viewModel::deleteTreatmentMedication,
                  onUpdateHeader = viewModel::updateTreatmentPlanHeader,
                  onResetDefault = viewModel::resetTreatmentPlanToDefault,
                  onToggleSmartReminders = { enable ->
                    if (!enable) {
                      viewModel.setTreatmentSmartRemindersEnabled(false)
                    } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !hasNotificationPermission) {
                      treatmentReminderPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                    } else {
                      viewModel.setTreatmentSmartRemindersEnabled(true)
                      if (hasNotificationPermission) {
                        runCatching {
                          TreatmentPlanNotificationHelper.postReminderNotification(
                            context = context,
                            plan = treatmentPlan.copy(smartRemindersEnabled = true),
                            childDisplayFa = TreatmentPlanFormatter.resolveChildDisplaySummary(treatmentPlan, effectiveChildProfile),
                            isActivationPreview = true,
                          )
                        }
                      }
                    }
                  },
                  onShareForCaregiver = {
                    val shareText = TreatmentPlanFormatter.buildCaregiverShareText(treatmentPlan, effectiveChildProfile)
                    val sendIntent =
                      Intent(Intent.ACTION_SEND).apply {
                        type = "text/plain"
                        putExtra(Intent.EXTRA_SUBJECT, "برنامه درمانی کودک — مانو کید")
                        putExtra(Intent.EXTRA_TEXT, shareText)
                      }
                    val chooser = Intent.createChooser(sendIntent, "ارسال برنامه درمانی برای والد یا مراقب")
                    runCatching {
                      context.startActivity(chooser)
                    }.onFailure {
                      viewModel.showToast("برنامه‌ای برای اشتراک‌گذاری متن روی این دستگاه یافت نشد.")
                    }
                  },
                  onAskPharmacist = {
                    navController.navigate(AskPharmacistRoute("otc")) { launchSingleTop = true }
                  },
                )
              }

              composable<LabsRoute> {
                LabsScreen(
                  childProfile = effectiveChildProfile,
                  savedLabReviews = savedLabReviews,
                  onSaveLabReview = viewModel::saveLabReviewRecord,
                  onDeleteLabReview = viewModel::deleteLabReviewRecord,
                  onNavigateAskPharmacist = {
                    navController.navigate(AskPharmacistRoute("symptoms")) { launchSingleTop = true }
                  },
                  onShowFeedback = viewModel::showToast,
                  onBack = { navController.popBackStack() },
                )
              }

              composable<InfoRoute> { entry ->
                val args = entry.toRoute<InfoRoute>()
                InfoScreen(
                  initialSection = args.initialSection,
                  sources = viewModel.allSources,
                  onTestDeepLink = ::handleDomainDeepLink,
                  onShowFeedback = viewModel::showToast,
                  hapticIntensity = hapticIntensity,
                  webGlQuality = webGlQuality,
                  onSelectHapticIntensity = viewModel::setHapticIntensity,
                  onSelectWebGlQuality = viewModel::setWebGlQuality,
                  onLaunchOnboarding = { manualOnboardingOpen = true },
                )
              }
            }
          }
        }
      }

      // Launch onboarding only on explicit user request (drawer/settings) or test override,
      // keeping cold-start frame 1 directly on the compact HomeScreen without blocking Dialogs.
      if (manualOnboardingOpen) {
        ManoOnboardingOverlay(
          existingProfile = effectiveChildProfile,
          existingBirthDateEpochMs = resolvedChildBirthDateEpochMs,
          existingHeightCm = effectiveChildHeightCm,
          onComplete = { alias, birthMs, band, weightKg, heightCm ->
            manualOnboardingOpen = false
            viewModel.completeOnboarding(
              aliasFa = alias,
              birthDateEpochMs = birthMs,
              ageBand = band,
              weightKgText = weightKg,
              heightCmText = heightCm,
              onProfileReady = { profile ->
                if (currentUser != null && cloudVm != null) {
                  cloudVm.saveChildProfile(profile)
                }
              },
            )
          },
          onSkip = {
            manualOnboardingOpen = false
            viewModel.skipOnboarding()
          },
        )
      }

      if (activeHighFeverDialog != null) {
        val alertToShow = activeHighFeverDialog!!
        val needsPerm = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !hasNotificationPermission
        HighFeverUrgentAlertDialog(
          alert = alertToShow,
          canRequestSystemNotifications = needsPerm,
          onRequestSystemNotifications = {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
              notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
          },
          onOpenWhenToSeeDoctor = { navController.navigate(TopicDetailRoute("when-to-see-doctor")) },
          onDismiss = { activeHighFeverDialog = null },
        )
      }

      if (showVisitDraftSheet) {
        val visitDraftVm: ManoVisitDraftViewModel = viewModel(key = "visit_$caregiverSessionKey")
        val visitDraftUiState by visitDraftVm.uiState.collectAsStateWithLifecycle()
        val visitDraftPdfState by visitDraftVm.pdfState.collectAsStateWithLifecycle()
        VisitDraftModalBottomSheet(
          onDismiss = { showVisitDraftSheet = false },
          draftUiState = visitDraftUiState,
          pdfState = visitDraftPdfState,
          savedDrafts = effectiveSavedVisitDrafts,
          snapshot = timelineSnapshot,
          childProfile = effectiveChildProfile,
          selectedSymptomFlow = activeSymptomFlow,
          symptomWizard = uiState.symptomWizard,
          isCloudSignedIn = currentUser != null,
          onGenerateAndSave = { parentNote ->
            val activeCloudVm = cloudVm
            val isSignedIn = currentUser != null && activeCloudVm != null
            visitDraftVm.generateAndSaveVisitDraft(
              snapshot = timelineSnapshot,
              childProfile = effectiveChildProfile,
              selectedSymptomFlow = activeSymptomFlow,
              symptomWizard = uiState.symptomWizard,
              parentNoteFa = parentNote,
              isCloudSignedIn = isSignedIn,
              onPersistNewDraft = { titleFa, symptomCtx, timelineSum, draftText, noteFa, modelName, onSavedId ->
                if (activeCloudVm != null && currentUser != null) {
                  activeCloudVm.addVisitDraft(titleFa, symptomCtx, timelineSum, draftText, noteFa, modelName, onSavedId)
                } else {
                  viewModel.saveLocalVisitDraft(
                    titleFa = titleFa,
                    symptomContextFa = symptomCtx,
                    timelineSummaryFa = timelineSum,
                    draftTextFa = draftText,
                    parentNoteFa = noteFa,
                    modelName = modelName,
                    onSavedId = onSavedId,
                  )
                }
              },
            )
          },
          onEditDraft = { newTitle, newBody ->
            visitDraftVm.editActiveDraft(titleFa = newTitle, draftTextFa = newBody)
          },
          onSaveEdits = { ready ->
            val activeCloudVm = cloudVm
            val id = ready.draftId
            if (ready.isCloudSynced && activeCloudVm != null && id != null) {
              activeCloudVm.updateVisitDraft(id, ready.titleFa, ready.draftTextFa, ready.parentNoteFa) {
                visitDraftVm.markActiveDraftSaved(id, isCloudSynced = true)
              }
            } else {
              viewModel.saveLocalVisitDraft(
                titleFa = ready.titleFa,
                symptomContextFa = ready.symptomContextFa,
                timelineSummaryFa = ready.timelineSummaryFa,
                draftTextFa = ready.draftTextFa,
                parentNoteFa = ready.parentNoteFa,
                modelName = com.example.ui.viewmodel.VISIT_DRAFT_GEMINI_MODEL,
                existingId = id,
              ) { savedId ->
                visitDraftVm.markActiveDraftSaved(savedId, isCloudSynced = false)
              }
            }
          },
          onSavePdfToCache = {
            visitDraftVm.exportActiveDraftToCachePdf(
              context = context,
              childProfile = effectiveChildProfile,
              snapshot = timelineSnapshot,
              forceRegenerate = true,
            ) { cached ->
              viewModel.showToast("فایل PDF در حافظه موقت ذخیره شد (${cached.fileName}).")
            }
          },
          onPrintPdf = {
            visitDraftVm.exportActiveDraftToCachePdf(
              context = context,
              childProfile = effectiveChildProfile,
              snapshot = timelineSnapshot,
            ) { cached ->
              val titleFa = (visitDraftUiState as? com.example.ui.viewmodel.VisitDraftUiState.Ready)?.titleFa ?: "گزارش ویزیت مانو کید"
              com.example.ui.util.VisitDraftPdfHelper.printCachedPdf(context, cached, titleFa)
.onFailure { err ->
                  viewModel.showToast("راه‌اندازی چاپ انجام نشد: ${err.localizedMessage ?: "خطای دستگاه"}")
                }
            }
          },
          onSharePdf = {
            visitDraftVm.exportActiveDraftToCachePdf(
              context = context,
              childProfile = effectiveChildProfile,
              snapshot = timelineSnapshot,
            ) { cached ->
              val titleFa = (visitDraftUiState as? com.example.ui.viewmodel.VisitDraftUiState.Ready)?.titleFa ?: "گزارش ویزیت مانو کید"
              com.example.ui.util.VisitDraftPdfHelper.shareCachedPdf(context, cached, titleFa)
.onFailure { err ->
                  viewModel.showToast("اشتراک‌گذاری PDF انجام نشد: ${err.localizedMessage ?: "اپلیکیشن مناسب یافت نشد"}")
                }
            }
          },
          onOpenCachedPdf = { cached ->
            com.example.ui.util.VisitDraftPdfHelper.openCachedPdf(context, cached)
.onFailure {
                viewModel.showToast("نمایشگر PDF روی این دستگاه یافت نشد؛ می‌توانید فایل را چاپ یا ارسال کنید.")
              }
          },
          onLoadDraft = { draft ->
            visitDraftVm.loadSavedDraft(draft)
          },
          onDeleteDraft = { draft ->
            if (draft.isSyncedCloud) {
              cloudVm?.deleteVisitDraft(draft.id)
            } else {
              viewModel.deleteLocalVisitDraft(draft.id)
            }
            val activeReady = visitDraftUiState as? com.example.ui.viewmodel.VisitDraftUiState.Ready
            if (activeReady?.draftId == draft.id) {
              visitDraftVm.resetToIdle()
            }
          },
          onFeedback = viewModel::showToast,
        )
      }

      if (showGlobalSearchSheet) {
        val (matchedArticles, matchedFaqs, _) = viewModel.globalSearchResults(selectedAgeBand)
        val searchSheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        val quickQueries = remember { listOf("تب کودک", "قطره آهن", "ویتامین D", "واکسن", "پوشک") }
        val resultItemColors = ListItemDefaults.colors(containerColor = Color.Transparent)
        val resultBorder = BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.45f))
        ModalBottomSheet(
          onDismissRequest = { showGlobalSearchSheet = false },
          sheetState = searchSheetState,
        ) {
          Column(
            modifier =
              Modifier
.fillMaxWidth()
.navigationBarsPadding()
.imePadding()
.padding(horizontal = 16.dp, vertical = 8.dp)
.verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(12.dp),
          ) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Text("جست‌وجوی سریع مانو", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
              ManoIconButton(
                icon = Icons.Rounded.Close,
                contentDescription = "بستن جست‌وجو",
                onClick = { showGlobalSearchSheet = false },
                testTag = "global_search_close_btn",
              )
            }

            ManoInput(
              value = uiState.globalSearchQuery,
              onValueChange = viewModel::setGlobalSearchQuery,
              label = "جست‌وجو: تب نوزاد، ویتامین D، قطره آهن، بهداشت پوشک، سرفه...",
              leadingIcon = Icons.Rounded.Search,
              trailingIcon = {
                if (uiState.globalSearchQuery.isNotEmpty()) {
                  ManoIconButton(
                    icon = Icons.Rounded.Close,
                    contentDescription = "پاک کردن عبارت جست‌وجو",
                    onClick = { viewModel.setGlobalSearchQuery("") },
                    testTag = "global_search_clear_btn",
                  )
                }
              },
              testTag = "global_search_input",
            )

            if (PersianNormalizer.isHighRiskQuery(uiState.globalSearchQuery)) {
              SeverityAlert(
                severity = AlertSeverity.DANGER,
                title = "توجه فوری در موضوعات پرخطر",
                body = "در نوزاد زیر ۳ ماه با تب ۳۸ درجه، تنگی نفس یا بی‌حالی شدید بلافاصله به اورژانس اطفال مراجعه کنید.",
                showCautionMascot = true,
              )
            }

            if (uiState.globalSearchQuery.isBlank()) {
              Text(
                text = "عبارت خود را بنویسید یا یکی از جست‌وجوهای پرتکرار را انتخاب کنید:",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
              FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
              ) {
                quickQueries.forEach { sample ->
                  SuggestionChip(
                    onClick = { viewModel.setGlobalSearchQuery(sample) },
                    label = { Text(sample, style = MaterialTheme.typography.labelMedium) },
                    modifier = Modifier.minimumInteractiveComponentSize(),
                  )
                }
              }
            } else if (matchedArticles.isEmpty() && matchedFaqs.isEmpty()) {
              EmptyState(
                title = "نتیجه‌ای یافت نشد",
                subtitle = "عبارت کوتاه‌تری بنویسید یا مستقیماً از داروساز کودک بپرسید.",
                pose = MascotPose.WAIT,
              )
            } else {
              if (matchedArticles.isNotEmpty()) {
                Text("مقالات مرتبط", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                matchedArticles.forEach { art ->
                  Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.65f),
                    border = resultBorder,
                    modifier =
                      Modifier
.fillMaxWidth()
.clip(RoundedCornerShape(14.dp))
.clickable {
                          showGlobalSearchSheet = false
                          navController.navigate(TopicDetailRoute(art.slug))
                        },
                  ) {
                    ListItem(
                      colors = resultItemColors,
                      headlineContent = { Text(art.titleFa, fontWeight = FontWeight.SemiBold) },
                      supportingContent = { Text(art.category.labelFa) },
                    )
                  }
                }
              }
              if (matchedFaqs.isNotEmpty()) {
                Text("پرسش‌های پرتکرار", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                matchedFaqs.forEach { faq ->
                  Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.65f),
                    border = resultBorder,
                    modifier =
                      Modifier
.fillMaxWidth()
.clip(RoundedCornerShape(14.dp))
.clickable {
                          showGlobalSearchSheet = false
                          viewModel.setFaqSearchQuery(uiState.globalSearchQuery)
                          navController.navigate(FaqRoute(uiState.globalSearchQuery))
                        },
                  ) {
                    ListItem(
                      colors = resultItemColors,
                      headlineContent = { Text(faq.questionFa, fontWeight = FontWeight.SemiBold) },
                      supportingContent = { Text(faq.summaryFa, maxLines = 1, overflow = TextOverflow.Ellipsis) },
                    )
                  }
                }
              }
            }

            // Direct shortcuts to Supplements & Hygiene and Ask Pharmacist from global search
            Surface(
              shape = RoundedCornerShape(14.dp),
              color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f),
              border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.35f)),
              modifier =
                Modifier
.fillMaxWidth()
.clip(RoundedCornerShape(14.dp))
.clickable {
                    showGlobalSearchSheet = false
                    navController.navigate(AskPharmacistRoute("otc")) { launchSingleTop = true }
                  }
.testTag("global_search_ask_pharmacist_cta"),
            ) {
              ListItem(
                colors = resultItemColors,
                leadingContent = {
                  Icon(Icons.Rounded.LocalPharmacy, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                },
                headlineContent = { Text("پرسش دارویی دارید؟ مستقیم از داروساز بپرسید", fontWeight = FontWeight.Bold) },
                supportingContent = { Text("مشاوره تخصصی دارو، مکمل و محصولات بهداشتی کودک") },
              )
            }
            Spacer(Modifier.height(24.dp))
          }
        }
      }
      }
    }
    }
  }
  }
}

@Composable
private fun ManoFloatingBottomNavBar(
  tabs: List<NavTab>,
  glyphs: Map<String, CatalogIconSpec>,
  isTabSelected: (NavTab) -> Boolean,
  onSelectTab: (NavTab) -> Unit,
) {
  val colors = ManoTheme.colors
  val spacing = ManoTheme.spacing
  val haptic = LocalHapticFeedback.current
  val activeIndex = tabs.indexOfFirst { isTabSelected(it) }
  val activeTab = tabs.getOrNull(activeIndex)
  val animatedIndex by
    animateFloatAsState(
      targetValue = if (activeIndex >= 0) activeIndex.toFloat() else 0f,
      animationSpec = ManoMotion.TabIndicatorSpring,
      label = "navSlidingPillIndex",
    )
  val targetPillBg =
    when (activeTab?.accentRole) {
      TopicAccentRole.CORAL -> colors.coral.container
      TopicAccentRole.SAGE -> colors.olive.container
      TopicAccentRole.PLUM -> colors.lavender.container
      else -> colors.sage.container
    }
  val targetPillBorder =
    when (activeTab?.accentRole) {
      TopicAccentRole.CORAL -> colors.coral.border
      TopicAccentRole.SAGE -> colors.olive.border
      TopicAccentRole.PLUM -> colors.lavender.border
      else -> colors.sage.border
    }
  val targetPillAccent = activeTab?.accentRole?.resolveAccentColor() ?: MaterialTheme.colorScheme.primary
  val animatedPillBg by
    animateColorAsState(
      targetValue = targetPillBg,
      animationSpec = tween(280, easing = ManoMotion.FluidTab),
      label = "navPillBg",
    )
  val animatedPillBorder by
    animateColorAsState(
      targetValue = targetPillBorder,
      animationSpec = tween(280, easing = ManoMotion.FluidTab),
      label = "navPillBorder",
    )
  val animatedPillAccent by
    animateColorAsState(
      targetValue = targetPillAccent,
      animationSpec = tween(280, easing = ManoMotion.FluidTab),
      label = "navPillAccent",
    )

  val glassRimBrush =
    Brush.verticalGradient(
      colors =
        if (colors.isDark) {
          listOf(colors.glassRim, colors.border.copy(alpha = 0.72f))
        } else {
          listOf(colors.glassRim, colors.border.copy(alpha = 0.68f))
        },
    )

  Surface(
    color = colors.glassStrong,
    shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp),
    border = BorderStroke(1.dp, glassRimBrush),
    shadowElevation = if (colors.isDark) 5.dp else 10.dp,
    modifier = Modifier.fillMaxWidth(),
  ) {
    BoxWithConstraints(
      modifier =
        Modifier
.fillMaxWidth()
.navigationBarsPadding()
.padding(horizontal = spacing.sm, vertical = 6.dp),
    ) {
      val tabCount = tabs.size.coerceAtLeast(1)
      val slotGap = spacing.xxs
      val slotWidth = ((maxWidth - slotGap * (tabCount - 1)) / tabCount).coerceAtLeast(0.dp)
      val itemShape = ManoComponentDefaults.ButtonShape

      val animatedAccentWidth by
        animateDpAsState(
          targetValue = if (activeIndex >= 0) 24.dp else 0.dp,
          animationSpec = ManoMotion.TabAccentDpSpec,
          label = "navPillAccentWidth",
        )

      if (activeIndex >= 0 && slotWidth > 0.dp) {
        val pillOffsetX = (slotWidth + slotGap) * animatedIndex
        Surface(
          color = animatedPillBg,
          border = BorderStroke(1.dp, animatedPillBorder),
          shape = itemShape,
          modifier =
            Modifier
.offset(x = pillOffsetX)
.width(slotWidth)
.height(54.dp),
        ) {
          Box(
            modifier = Modifier.fillMaxSize().padding(top = 4.dp),
            contentAlignment = Alignment.TopCenter,
          ) {
            Box(
              modifier =
                Modifier
.width(animatedAccentWidth)
.height(3.dp)
.clip(RoundedCornerShape(50))
.background(animatedPillAccent),
            )
          }
        }
      }

      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(slotGap),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        tabs.forEach { tab ->
          val selected = isTabSelected(tab)
          val tabAccent by
            animateColorAsState(
              targetValue = if (selected) tab.accentRole.resolveAccentColor() else colors.muted,
              animationSpec = tween(240, easing = ManoMotion.FluidTab),
              label = "navTabAccent_${tab.tag}",
            )
          val iconScale by
            animateFloatAsState(
              targetValue = if (selected) 1.10f else 0.98f,
              animationSpec = ManoMotion.TabIconSpring,
              label = "navTabScale_${tab.tag}",
            )

          Surface(
            onClick = {
              haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
              onSelectTab(tab)
            },
            color = Color.Transparent,
            shape = itemShape,
            modifier =
              Modifier
.weight(1f)
.height(54.dp)
.minimumInteractiveComponentSize()
.testTag(tab.tag),
          ) {
            Column(
              modifier = Modifier.fillMaxSize().padding(top = 8.dp, bottom = 5.dp, start = spacing.xxs, end = spacing.xxs),
              horizontalAlignment = Alignment.CenterHorizontally,
              verticalArrangement = Arrangement.spacedBy(2.dp, Alignment.CenterVertically),
            ) {
              val glyph = glyphs[tab.glyphKey]
              if (glyph != null) {
                CatalogCategoryIcon(glyph, Modifier.size(22.dp).scale(iconScale), tint = tabAccent)
              } else {
                Icon(Icons.Rounded.AutoAwesome, contentDescription = null, modifier = Modifier.size(22.dp).scale(iconScale), tint = tabAccent)
              }
              Text(
                text = tab.label,
                style = MaterialTheme.typography.labelSmall,
                fontWeight = if (selected) FontWeight.ExtraBold else FontWeight.Medium,
                color = tabAccent,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
              )
            }
          }
        }
      }
    }
  }
}

private fun topLevelTabOrder(destination: NavDestination?): Int {
  if (destination == null) return -1
  return when {
    destination.hasRoute<HomeRoute>() -> 0
    destination.hasRoute<SymptomsRoute>() -> 1
    destination.hasRoute<FeverDoseCalculatorRoute>() ||
      destination.hasRoute<MedicinesRoute>() ||
      destination.hasRoute<MedicineDetailRoute>() -> 2
    destination.hasRoute<MyChildRoute>() ||
      destination.hasRoute<ClinicalVisitSheetRoute>() -> 3
    else -> -1
  }
}

