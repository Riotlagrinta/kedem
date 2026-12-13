package com.kedem.bible

import android.Manifest
import android.app.Application
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.WbSunny
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import com.kedem.bible.data.BibleDatabaseHelper
import com.kedem.bible.data.BibleVerseRow
import com.kedem.bible.data.HighlightColor
import com.kedem.bible.data.LectionaryBlock
import com.kedem.bible.data.UserNotesDatabaseHelper
import com.kedem.bible.data.UserVerseState
import com.kedem.bible.domain.CatholicCanon
import com.kedem.bible.domain.EmotionalCheckIn
import com.kedem.bible.domain.EmotionalPrefsStore
import com.kedem.bible.domain.LiturgicalDay
import com.kedem.bible.domain.SpiritualProfile
import com.kedem.bible.domain.LiturgicalEngine
import com.kedem.bible.domain.Testament
import com.kedem.bible.notifications.NotificationHistoryStore
import com.kedem.bible.notifications.PrayerSlot
import com.kedem.bible.notifications.ReceivedNotificationItem
import com.kedem.bible.notifications.ReminderScheduler
import com.kedem.bible.share.StatusCardSharer
import com.kedem.bible.ui.SpiritualOnboardingWizard
import com.kedem.bible.ui.theme.AmbianceMode
import com.kedem.bible.ui.theme.KedemTheme
import com.kedem.bible.update.AppUpdater
import com.kedem.bible.update.RemoteAppVersion
import com.kedem.bible.update.UpdateUiState
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    private val viewModel: MainViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val ambiance by viewModel.ambiance.collectAsStateWithLifecycle()
            KedemTheme(ambiance = ambiance) {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background,
                ) {
                    KedemAppScreen(
                        viewModel = viewModel,
                        onShareText = { text -> shareText(text) },
                    )
                }
            }
        }
    }

    private fun shareText(content: String) {
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_TEXT, content)
        }
        startActivity(Intent.createChooser(intent, "Partager un verset — Kédem"))
    }
}

class MainViewModel(application: Application) : AndroidViewModel(application) {
    private val dbHelper = BibleDatabaseHelper(application)
    private val userDb = UserNotesDatabaseHelper(application)
    private val emotionalPrefs = EmotionalPrefsStore(application)

    private val _liturgicalDay = MutableStateFlow(LiturgicalEngine.getLiturgicalDay())
    val liturgicalDay: StateFlow<LiturgicalDay> = _liturgicalDay

    private val _lectionary = MutableStateFlow<List<LectionaryBlock>>(emptyList())
    val lectionary: StateFlow<List<LectionaryBlock>> = _lectionary

    private val _spiritualProfile = MutableStateFlow(emotionalPrefs.loadProfile())
    val spiritualProfile: StateFlow<SpiritualProfile> = _spiritualProfile

    private val _heartVerse = MutableStateFlow<BibleVerseRow?>(null)
    val heartVerse: StateFlow<BibleVerseRow?> = _heartVerse

    private val _selectedBookCode = MutableStateFlow("JHN")
    val selectedBookCode: StateFlow<String> = _selectedBookCode

    private val _verses = MutableStateFlow<List<BibleVerseRow>>(emptyList())
    val verses: StateFlow<List<BibleVerseRow>> = _verses

    private val _userStates = MutableStateFlow<Map<String, UserVerseState>>(emptyMap())
    val userStates: StateFlow<Map<String, UserVerseState>> = _userStates

    private val _ambiance = MutableStateFlow(AmbianceMode.AUTO)
    val ambiance: StateFlow<AmbianceMode> = _ambiance

    private val _updateState = MutableStateFlow<UpdateUiState>(UpdateUiState.Idle)
    val updateState: StateFlow<UpdateUiState> = _updateState

    private val _received24h = MutableStateFlow<List<ReceivedNotificationItem>>(
        NotificationHistoryStore.load24h(application),
    )
    val received24h: StateFlow<List<ReceivedNotificationItem>> = _received24h

    init {
        val day = _liturgicalDay.value
        viewModelScope.launch(Dispatchers.IO) {
            _lectionary.value = dbHelper.getLectionaryForDay(day.cycleKey, day.season, day.date.toString())
            _userStates.value = userDb.getAllStates()
        }
        loadHeartVerse()
        loadBook("JHN")
        checkForUpdate(silent = true)
    }

    fun refreshDailyState() {
        val app = getApplication<Application>()
        val latest = LiturgicalEngine.getLiturgicalDay()
        if (latest.date != _liturgicalDay.value.date) {
            _liturgicalDay.value = latest
            viewModelScope.launch(Dispatchers.IO) {
                _lectionary.value = dbHelper.getLectionaryForDay(
                    latest.cycleKey,
                    latest.season,
                    latest.date.toString(),
                )
            }
            loadHeartVerse()
        }
        viewModelScope.launch(Dispatchers.IO) {
            _received24h.value = NotificationHistoryStore.load24h(app)
        }
    }

    fun sendTestNotification() {
        val app = getApplication<Application>()
        viewModelScope.launch(Dispatchers.IO) {
            ReminderScheduler.dispatchAndRecordNotification(app, PrayerSlot.MORNING)
            _received24h.value = NotificationHistoryStore.load24h(app)
        }
    }

    private fun loadHeartVerse() {
        val day = _liturgicalDay.value
        val themes = _spiritualProfile.value.selectedThemes
        viewModelScope.launch(Dispatchers.IO) {
            val fromSqlite = dbHelper.getThemedVerseForDate(themes, day.date.toString())
            if (fromSqlite != null) {
                _heartVerse.value = fromSqlite
            } else {
                val ref = EmotionalCheckIn.pickVerseRefForThemes(themes, day.date.toString())
                _heartVerse.value = dbHelper.getVerseByRef(ref.bookCode, ref.chapter, ref.verse)
            }
        }
    }

    fun saveSpiritualProfile(profile: SpiritualProfile) {
        emotionalPrefs.saveProfile(profile)
        _spiritualProfile.value = profile
        loadHeartVerse()
    }

    fun skipSpiritualOnboarding() {
        emotionalPrefs.markSkipped()
        _spiritualProfile.value = _spiritualProfile.value.copy(onboardingCompleted = true)
    }

    fun loadBook(bookCode: String) {
        _selectedBookCode.value = bookCode
        viewModelScope.launch(Dispatchers.IO) {
            _verses.value = dbHelper.getVersesByBook(bookCode)
        }
    }

    fun search(query: String) {
        if (query.isBlank()) {
            loadBook(_selectedBookCode.value)
            return
        }
        viewModelScope.launch(Dispatchers.IO) {
            _verses.value = dbHelper.searchFts(query)
        }
    }

    fun toggleBookmark(verseRef: String) {
        viewModelScope.launch(Dispatchers.IO) {
            userDb.toggleBookmark(verseRef)
            _userStates.value = userDb.getAllStates()
        }
    }

    fun setHighlight(verseRef: String, color: HighlightColor?) {
        viewModelScope.launch(Dispatchers.IO) {
            userDb.setHighlight(verseRef, color)
            _userStates.value = userDb.getAllStates()
        }
    }

    fun saveNote(verseRef: String, noteText: String) {
        viewModelScope.launch(Dispatchers.IO) {
            userDb.saveNote(verseRef, noteText)
            _userStates.value = userDb.getAllStates()
        }
    }

    fun setAmbiance(mode: AmbianceMode) {
        _ambiance.value = mode
    }

    fun checkForUpdate(silent: Boolean = false) {
        viewModelScope.launch {
            if (!silent) {
                _updateState.value = UpdateUiState.Checking
            }
            val remote = AppUpdater.fetchRemoteVersion()
            _updateState.value = when {
                AppUpdater.isUpdateAvailable(BuildConfig.VERSION_CODE, remote) && remote != null ->
                    UpdateUiState.Available(remote)
                !silent -> UpdateUiState.UpToDate
                else -> UpdateUiState.Idle
            }
        }
    }

    fun startUpdateInstall(remote: RemoteAppVersion) {
        val appContext = getApplication<Application>()
        if (!AppUpdater.canInstallPackages(appContext)) {
            _updateState.value = UpdateUiState.NeedsPermission(remote)
            AppUpdater.openInstallPermissionSettings(appContext)
            return
        }
        viewModelScope.launch {
            _updateState.value = UpdateUiState.Downloading(0)
            val result = AppUpdater.downloadAndLaunchInstaller(appContext, remote) { percent ->
                _updateState.value = UpdateUiState.Downloading(percent)
            }
            _updateState.value = result.fold(
                onSuccess = { UpdateUiState.Available(remote) },
                onFailure = { err ->
                    UpdateUiState.Error(err.message ?: "Échec du téléchargement de la mise à jour.")
                },
            )
        }
    }

    fun dismissUpdateBanner() {
        _updateState.value = UpdateUiState.Idle
    }
}

@Composable
fun KedemAppScreen(
    viewModel: MainViewModel,
    onShareText: (String) -> Unit,
) {
    var selectedTab by remember { mutableIntStateOf(0) }
    val liturgy by viewModel.liturgicalDay.collectAsStateWithLifecycle()
    val lectionary by viewModel.lectionary.collectAsStateWithLifecycle()
    val verses by viewModel.verses.collectAsStateWithLifecycle()
    val selectedBook by viewModel.selectedBookCode.collectAsStateWithLifecycle()
    val userStates by viewModel.userStates.collectAsStateWithLifecycle()
    val ambiance by viewModel.ambiance.collectAsStateWithLifecycle()
    val updateState by viewModel.updateState.collectAsStateWithLifecycle()
    val spiritualProfile by viewModel.spiritualProfile.collectAsStateWithLifecycle()
    val heartVerse by viewModel.heartVerse.collectAsStateWithLifecycle()
    val received24h by viewModel.received24h.collectAsStateWithLifecycle()
    var checkInOpen by remember { mutableStateOf(false) }

    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                viewModel.refreshDailyState()
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    Scaffold(
        bottomBar = {
            NavigationBar {
                NavigationBarItem(
                    selected = selectedTab == 0,
                    onClick = { selectedTab = 0 },
                    icon = { Icon(Icons.Filled.WbSunny, contentDescription = null) },
                    label = { Text("Aujourd’hui") },
                )
                NavigationBarItem(
                    selected = selectedTab == 1,
                    onClick = { selectedTab = 1 },
                    icon = { Icon(Icons.Filled.Book, contentDescription = null) },
                    label = { Text("Bible") },
                )
                NavigationBarItem(
                    selected = selectedTab == 2,
                    onClick = { selectedTab = 2 },
                    icon = { Icon(Icons.Filled.Notifications, contentDescription = null) },
                    label = { Text("Rappels") },
                )
                NavigationBarItem(
                    selected = selectedTab == 3,
                    onClick = { selectedTab = 3 },
                    icon = { Icon(Icons.Filled.Person, contentDescription = null) },
                    label = { Text("Profil") },
                )
            }
        },
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .padding(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(
                text = "Kédem",
                style = MaterialTheme.typography.displayLarge,
                color = MaterialTheme.colorScheme.primary,
            )

            UpdateBanner(
                state = updateState,
                onInstall = { viewModel.startUpdateInstall(it) },
                onDismiss = { viewModel.dismissUpdateBanner() },
            )

            when (selectedTab) {
                0 -> TodayAndroidTab(
                    liturgy = liturgy,
                    lectionary = lectionary,
                    profile = spiritualProfile,
                    heartVerse = heartVerse,
                    received24h = received24h,
                    onRefresh24h = { viewModel.refreshDailyState() },
                    onOpenCheckIn = { checkInOpen = true },
                    onShareText = onShareText,
                    onShareStatus = { text, ref -> StatusCardSharer.shareStatusCard(context, text, ref) },
                )
                1 -> BibleAndroidTab(
                    selectedBook = selectedBook,
                    verses = verses,
                    userStates = userStates,
                    onSelectBook = { viewModel.loadBook(it) },
                    onSearch = { viewModel.search(it) },
                    onToggleBookmark = { viewModel.toggleBookmark(it) },
                    onHighlight = { ref, color -> viewModel.setHighlight(ref, color) },
                    onSaveNote = { ref, note -> viewModel.saveNote(ref, note) },
                    onShareText = onShareText,
                )
                2 -> RemindersAndroidTab(
                    received24h = received24h,
                    onRefresh24h = { viewModel.refreshDailyState() },
                    onSendTestNotification = { viewModel.sendTestNotification() },
                    onShareStatus = { text, ref -> StatusCardSharer.shareStatusCard(context, text, ref) },
                )
                else -> ProfileAndroidTab(
                    ambiance = ambiance,
                    onChangeAmbiance = { viewModel.setAmbiance(it) },
                    profile = spiritualProfile,
                    onOpenOnboarding = { checkInOpen = true },
                    updateState = updateState,
                    onCheckUpdate = { viewModel.checkForUpdate(silent = false) },
                    onInstallUpdate = { viewModel.startUpdateInstall(it) },
                )
            }
        }
    }

    if (!spiritualProfile.onboardingCompleted || checkInOpen) {
        SpiritualOnboardingWizard(
            initialProfile = spiritualProfile,
            onComplete = { updated ->
                checkInOpen = false
                viewModel.saveSpiritualProfile(updated)
            },
            onSkip = {
                checkInOpen = false
                viewModel.skipSpiritualOnboarding()
            },
        )
    }
}

@Composable
private fun TodayAndroidTab(
    liturgy: LiturgicalDay,
    lectionary: List<LectionaryBlock>,
    profile: SpiritualProfile,
    heartVerse: BibleVerseRow?,
    received24h: List<ReceivedNotificationItem>,
    onRefresh24h: () -> Unit,
    onOpenCheckIn: () -> Unit,
    onShareText: (String) -> Unit,
    onShareStatus: (String, String) -> Unit,
) {
    var fullMissal by remember { mutableStateOf(false) }
    val visibleBlocks = if (fullMissal) lectionary else lectionary.filter { it.readingType == "gospel" }
    val fallbackGospel =
        "« Je vous laisse la paix, je vous donne ma paix ; je ne vous la donne pas comme le monde la donne. »"
    val greeting = if (profile.userName.isNotBlank()) {
        "La paix soit avec toi, ${profile.userName.trim()}"
    } else {
        "La paix du Christ soit avec vous"
    }
    val liturgyFirst = profile.tradition.liturgyPrimary

    LazyColumn(
        contentPadding = PaddingValues(bottom = 16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        if (liturgyFirst) {
            item {
                LiturgyHeaderAndroidCard(
                    liturgy = liturgy,
                    fullMissal = fullMissal,
                    onToggleMissal = { fullMissal = it },
                )
            }
        }
        if (heartVerse != null) {
            item {
                val refLabel = "${heartVerse.bookName} ${heartVerse.chapter}, ${heartVerse.verse}"
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = "$greeting • ${profile.tradition.labelFr}",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.weight(1f),
                            )
                            OutlinedButton(onClick = onOpenCheckIn) {
                                Text("Mon profil")
                            }
                        }
                        Text(
                            text = "« ${heartVerse.text} »",
                            style = MaterialTheme.typography.bodyLarge,
                        )
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = "— $refLabel",
                                style = MaterialTheme.typography.bodySmall,
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedButton(
                                    onClick = { onShareStatus(heartVerse.text, refLabel) },
                                ) {
                                    Text("Statut")
                                }
                                OutlinedButton(
                                    onClick = {
                                        onShareText("« ${heartVerse.text} »\n— $refLabel (Kédem)")
                                    },
                                ) {
                                    Icon(Icons.Filled.Share, contentDescription = null)
                                    Text("Partager", modifier = Modifier.padding(start = 6.dp))
                                }
                            }
                        }
                    }
                }
            }
        }
        if (!liturgyFirst) {
            item {
                LiturgyHeaderAndroidCard(
                    liturgy = liturgy,
                    fullMissal = fullMissal,
                    onToggleMissal = { fullMissal = it },
                )
            }
        }

        if (visibleBlocks.isEmpty()) {
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Text(
                            text = "Évangile selon saint Jean (14, 27)",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.secondary,
                        )
                        Text(text = fallbackGospel, style = MaterialTheme.typography.bodyLarge)
                        Button(onClick = { onShareText("${liturgy.titleFr} — Jean 14, 27\n$fallbackGospel\n— Kédem") }) {
                            Icon(Icons.Filled.Share, contentDescription = null)
                            Text("Partager", modifier = Modifier.padding(start = 6.dp))
                        }
                    }
                }
            }
        } else {
            items(visibleBlocks, key = { "${it.readingType}-${it.refDisplayFr}" }) { block ->
                val textBody = block.verses.joinToString(" ") { "${it.verse}. ${it.text}" }.ifBlank { fallbackGospel }
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Text(
                            text = "${block.readingType.uppercase()} • ${block.refDisplayFr}",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.secondary,
                        )
                        Text(text = textBody, style = MaterialTheme.typography.bodyLarge)
                        if (block.readingType == "gospel") {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(onClick = { onShareText("${liturgy.titleFr} — ${block.refDisplayFr}\n$textBody\n— Kédem") }) {
                                    Icon(Icons.Filled.Share, contentDescription = null)
                                    Text("Partager", modifier = Modifier.padding(start = 6.dp))
                                }
                                OutlinedButton(onClick = { onShareStatus(textBody, block.refDisplayFr) }) {
                                    Text("Statut")
                                }
                            }
                        }
                    }
                }
            }
        }

        item {
            Received24hAndroidCard(
                items = received24h,
                onRefresh = onRefresh24h,
                onShareStatus = onShareStatus,
            )
        }
    }
}

@Composable
private fun Received24hAndroidCard(
    items: List<ReceivedNotificationItem>,
    onRefresh: () -> Unit,
    onShareStatus: (String, String) -> Unit,
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Reçus ces dernières 24h", style = MaterialTheme.typography.titleMedium)
                    Text(
                        "Versets reçus conservés 24h pour publication en statut",
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
                OutlinedButton(onClick = onRefresh) {
                    Text("Actualiser")
                }
            }

            if (items.isEmpty()) {
                Text(
                    "Aucun verset reçu dans les dernières 24 heures.",
                    style = MaterialTheme.typography.bodyMedium,
                )
            } else {
                items.forEach { item ->
                    val elapsedMin = ((System.currentTimeMillis() - item.sentAtMs) / 60_000L).coerceAtLeast(0L)
                    val remainingH = ((24L * 60L - elapsedMin + 59L) / 60L).coerceAtLeast(1L)
                    val timeAgo = when {
                        elapsedMin < 1L -> "À l’instant"
                        elapsedMin < 60L -> "Il y a $elapsedMin min"
                        else -> "Il y a ${elapsedMin / 60L} h"
                    }
                    val ref = item.displayReference()
                    val text = item.displayVerseText()
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    ) {
                        Column(
                            modifier = Modifier.padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text(
                                    text = ref,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.primary,
                                )
                                Text(
                                    text = "$timeAgo • ${remainingH}h rest.",
                                    style = MaterialTheme.typography.labelSmall,
                                )
                            }
                            Text("« $text »", style = MaterialTheme.typography.bodyMedium)
                            Button(onClick = { onShareStatus(text, ref) }) {
                                Icon(Icons.Filled.Share, contentDescription = null)
                                Text("Mettre en statut", modifier = Modifier.padding(start = 6.dp))
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun BibleAndroidTab(
    selectedBook: String,
    verses: List<BibleVerseRow>,
    userStates: Map<String, UserVerseState>,
    onSelectBook: (String) -> Unit,
    onSearch: (String) -> Unit,
    onToggleBookmark: (String) -> Unit,
    onHighlight: (String, HighlightColor?) -> Unit,
    onSaveNote: (String, String) -> Unit,
    onShareText: (String) -> Unit,
) {
    var testament by remember { mutableStateOf(Testament.NOUVEAU) }
    var query by remember { mutableStateOf("") }
    var selectedChapter by remember { mutableIntStateOf(1) }
    var textSizeSp by remember { mutableIntStateOf(18) }
    var pickerOpen by remember { mutableStateOf(false) }
    var pickerBooksStep by remember { mutableStateOf(true) }
    var searchOpen by remember { mutableStateOf(false) }
    var fontPanelOpen by remember { mutableStateOf(false) }
    var selectedVerseRef by remember { mutableStateOf<String?>(null) }
    var editingNoteRef by remember { mutableStateOf<String?>(null) }
    var noteDraft by remember { mutableStateOf("") }

    val listState = rememberLazyListState()
    val scope = rememberCoroutineScope()

    val currentBookMeta = remember(selectedBook) {
        CatholicCanon.byCode[selectedBook] ?: CatholicCanon.books.first()
    }
    val filteredBooks = remember(testament) {
        CatholicCanon.books.filter { it.testament == testament }
    }
    val chapters = remember(verses) {
        verses.map { it.chapter }.distinct().sorted()
    }
    val displayedVerses = remember(verses, query, selectedChapter) {
        if (query.isNotBlank()) verses else verses.filter { it.chapter == selectedChapter }
    }
    val chapterIdx = chapters.indexOf(selectedChapter)
    val prevChapter = if (chapterIdx > 0) chapters[chapterIdx - 1] else null
    val nextChapter = if (chapterIdx >= 0 && chapterIdx < chapters.lastIndex) chapters[chapterIdx + 1] else null

    fun navigateChapter(ch: Int) {
        selectedChapter = ch
        selectedVerseRef = null
        editingNoteRef = null
        scope.launch { listState.animateScrollToItem(0) }
    }

    // Barre de lecture compacte sur une ligne
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Button(
            onClick = {
                pickerBooksStep = true
                pickerOpen = true
            },
        ) {
            Text(
                text = if (query.isBlank()) "${currentBookMeta.nameFr} $selectedChapter" else currentBookMeta.nameFr,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Icon(Icons.Filled.ArrowDropDown, contentDescription = null)
        }

        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            OutlinedButton(
                onClick = {
                    searchOpen = !searchOpen
                    fontPanelOpen = false
                },
            ) {
                Icon(Icons.Filled.Search, contentDescription = "Rechercher")
            }
            OutlinedButton(
                onClick = {
                    fontPanelOpen = !fontPanelOpen
                    searchOpen = false
                },
            ) {
                Text("Aa")
            }
        }
    }

    if (searchOpen || query.isNotBlank()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            OutlinedTextField(
                value = query,
                onValueChange = {
                    query = it
                    selectedVerseRef = null
                    onSearch(it)
                },
                modifier = Modifier.weight(1f),
                singleLine = true,
                label = { Text("Ex : Jean 3, 16 ou espérance") },
            )
            if (query.isNotBlank()) {
                OutlinedButton(
                    onClick = {
                        query = ""
                        onSearch("")
                    },
                ) {
                    Icon(Icons.Filled.Close, contentDescription = "Effacer")
                }
            }
        }
    }

    if (fontPanelOpen) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text("Taille du texte ($textSizeSp sp)", style = MaterialTheme.typography.bodyMedium)
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                OutlinedButton(onClick = { textSizeSp = maxOf(14, textSizeSp - 2) }) { Text("A-") }
                OutlinedButton(onClick = { textSizeSp = minOf(24, textSizeSp + 2) }) { Text("A+") }
            }
        }
    }

    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
    ) {
        LazyColumn(
            state = listState,
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            item {
                Column(modifier = Modifier.padding(bottom = 8.dp)) {
                    Text(
                        text = if (query.isNotBlank()) {
                            "Résultats pour « ${query.trim()} »"
                        } else {
                            "${currentBookMeta.nameFr} — Chapitre $selectedChapter"
                        },
                        style = MaterialTheme.typography.titleMedium,
                    )
                    if (query.isBlank()) {
                        Text(
                            text = "Touchez un verset pour le surligner, noter ou partager.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    HorizontalDivider(modifier = Modifier.padding(top = 8.dp))
                }
            }

            items(displayedVerses, key = { it.id }) { v ->
                val ref = "${v.bookCode}:${v.chapter}:${v.verse}"
                val state = userStates[ref] ?: UserVerseState()
                val isSelected = selectedVerseRef == ref
                val bgColor = when {
                    state.highlight != null -> Color(state.highlight.hex)
                    isSelected -> MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f)
                    else -> Color.Transparent
                }

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(bgColor)
                        .clickable {
                            selectedVerseRef = if (isSelected) null else ref
                            if (editingNoteRef == ref && isSelected) editingNoteRef = null
                        }
                        .padding(horizontal = 8.dp, vertical = 6.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    val numberLabel = if (query.isNotBlank()) "${v.bookName} ${v.chapter},${v.verse} " else "${v.verse} "
                    val bookmarkMark = if (state.bookmarked) " ★" else ""
                    Text(
                        text = buildAnnotatedString {
                            withStyle(
                                SpanStyle(
                                    color = MaterialTheme.colorScheme.secondary,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = (textSizeSp - 3).sp,
                                ),
                            ) {
                                append(numberLabel)
                            }
                            append(v.text)
                            if (bookmarkMark.isNotEmpty()) {
                                withStyle(SpanStyle(color = MaterialTheme.colorScheme.primary)) {
                                    append(bookmarkMark)
                                }
                            }
                        },
                        style = MaterialTheme.typography.bodyLarge.copy(
                            fontSize = textSizeSp.sp,
                            lineHeight = (textSizeSp + 8).sp,
                        ),
                    )

                    if (!state.note.isNullOrBlank() && editingNoteRef != ref) {
                        Text(
                            text = "Note : ${state.note}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }

                    if (isSelected) {
                        HorizontalDivider()
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                HighlightColor.entries.forEach { hl ->
                                    Box(
                                        modifier = Modifier
                                            .size(22.dp)
                                            .clip(CircleShape)
                                            .background(Color(hl.hex).copy(alpha = 0.85f))
                                            .border(
                                                width = if (state.highlight == hl) 2.dp else 1.dp,
                                                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.4f),
                                                shape = CircleShape,
                                            )
                                            .clickable {
                                                onHighlight(ref, if (state.highlight == hl) null else hl)
                                            },
                                    )
                                }
                            }

                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                OutlinedButton(
                                    onClick = {
                                        if (editingNoteRef == ref) {
                                            editingNoteRef = null
                                        } else {
                                            editingNoteRef = ref
                                            noteDraft = state.note ?: ""
                                        }
                                    },
                                ) { Text("Note") }

                                OutlinedButton(onClick = { onToggleBookmark(ref) }) {
                                    Icon(
                                        Icons.Filled.Bookmark,
                                        contentDescription = "Favori",
                                        tint = if (state.bookmarked) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                }

                                OutlinedButton(
                                    onClick = { onShareText("${v.bookName} ${v.chapter},${v.verse} — ${v.text}") },
                                ) {
                                    Icon(Icons.Filled.Share, contentDescription = "Partager")
                                }
                            }
                        }

                        if (editingNoteRef == ref) {
                            OutlinedTextField(
                                value = noteDraft,
                                onValueChange = { noteDraft = it },
                                modifier = Modifier.fillMaxWidth(),
                                label = { Text("Note personnelle") },
                                shape = RoundedCornerShape(12.dp),
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(
                                    onClick = {
                                        onSaveNote(ref, noteDraft)
                                        editingNoteRef = null
                                    },
                                ) { Text("Enregistrer") }
                                OutlinedButton(onClick = { editingNoteRef = null }) { Text("Annuler") }
                            }
                        }
                    }
                }
            }

            if (query.isBlank() && chapters.size > 1) {
                item {
                    HorizontalDivider(modifier = Modifier.padding(vertical = 8.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        OutlinedButton(
                            onClick = { prevChapter?.let(::navigateChapter) },
                            enabled = prevChapter != null,
                            modifier = Modifier.weight(1f),
                        ) {
                            Text(prevChapter?.let { "← Chap. $it" } ?: "Début")
                        }
                        Button(
                            onClick = { nextChapter?.let(::navigateChapter) },
                            enabled = nextChapter != null,
                            modifier = Modifier.weight(1f),
                        ) {
                            Text(nextChapter?.let { "Chap. $it →" } ?: "Fin")
                        }
                    }
                }
            }
        }
    }

    if (pickerOpen) {
        AlertDialog(
            onDismissRequest = { pickerOpen = false },
            title = {
                Text(
                    if (pickerBooksStep) "Choisir un livre (73 livres)" else "${currentBookMeta.nameFr} — Chapitre",
                )
            },
            text = {
                Column(
                    modifier = Modifier
                        .heightIn(max = 420.dp)
                        .verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    if (pickerBooksStep) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            FilterChip(
                                selected = testament == Testament.NOUVEAU,
                                onClick = { testament = Testament.NOUVEAU },
                                label = { Text("Nouveau (27)") },
                            )
                            FilterChip(
                                selected = testament == Testament.ANCIEN,
                                onClick = { testament = Testament.ANCIEN },
                                label = { Text("Ancien (46)") },
                            )
                        }
                        filteredBooks.chunked(2).forEach { pair ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                pair.forEach { book ->
                                    FilterChip(
                                        selected = selectedBook == book.code,
                                        onClick = {
                                            query = ""
                                            selectedChapter = 1
                                            selectedVerseRef = null
                                            onSelectBook(book.code)
                                            pickerBooksStep = false
                                        },
                                        label = {
                                            Text(
                                                text = if (book.isDeuterocanonical) "${book.nameFr} •" else book.nameFr,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis,
                                            )
                                        },
                                        modifier = Modifier.weight(1f),
                                    )
                                }
                                if (pair.size == 1) {
                                    Box(modifier = Modifier.weight(1f))
                                }
                            }
                        }
                    } else {
                        OutlinedButton(onClick = { pickerBooksStep = true }) {
                            Text("← Changer de livre")
                        }
                        val chapterList = if (chapters.isNotEmpty()) chapters else listOf(1)
                        chapterList.chunked(4).forEach { rowCh ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                rowCh.forEach { ch ->
                                    FilterChip(
                                        selected = selectedChapter == ch,
                                        onClick = {
                                            navigateChapter(ch)
                                            pickerOpen = false
                                        },
                                        label = { Text("$ch") },
                                        modifier = Modifier.weight(1f),
                                    )
                                }
                                repeat(4 - rowCh.size) {
                                    Box(modifier = Modifier.weight(1f))
                                }
                            }
                        }
                    }
                }
            },
            confirmButton = {
                OutlinedButton(onClick = { pickerOpen = false }) { Text("Fermer") }
            },
        )
    }
}

@Composable
private fun RemindersAndroidTab(
    received24h: List<ReceivedNotificationItem>,
    onRefresh24h: () -> Unit,
    onSendTestNotification: () -> Unit,
    onShareStatus: (String, String) -> Unit,
) {
    val context = LocalContext.current
    var enabledSlots by remember { mutableStateOf(setOf(PrayerSlot.MORNING, PrayerSlot.ANGELUS_NOON, PrayerSlot.NIGHT)) }
    var statusText by remember { mutableStateOf("Rappels hors-ligne prêts via AlarmManager.") }

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission(),
    ) { granted ->
        if (granted) {
            enabledSlots.forEach { ReminderScheduler.scheduleSlot(context, it) }
            statusText = "${enabledSlots.size} rappel(s) quotidien(s) activé(s) hors-ligne."
        } else {
            statusText = "Permission de notification refusée."
        }
    }

    LazyColumn(
        contentPadding = PaddingValues(bottom = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Received24hAndroidCard(
                items = received24h,
                onRefresh = onRefresh24h,
                onShareStatus = onShareStatus,
            )
        }
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Text("Rappels de prière hors-ligne", style = MaterialTheme.typography.titleMedium)
                    Text(statusText, style = MaterialTheme.typography.bodyMedium)

                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        PrayerSlot.entries.forEach { slot ->
                            val active = enabledSlots.contains(slot)
                            FilterChip(
                                selected = active,
                                onClick = {
                                    enabledSlots = if (active) {
                                        ReminderScheduler.cancelSlot(context, slot)
                                        enabledSlots - slot
                                    } else {
                                        enabledSlots + slot
                                    }
                                },
                                label = { Text("${slot.labelFr} (${"%02d".format(slot.hour)}:${"%02d".format(slot.minute)})") },
                            )
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = {
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                                    ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                                ) {
                                    permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                } else {
                                    enabledSlots.forEach { ReminderScheduler.scheduleSlot(context, it) }
                                    statusText = "${enabledSlots.size} rappel(s) quotidien(s) programmé(s)."
                                }
                            },
                        ) {
                            Text("Enregistrer les rappels")
                        }

                        OutlinedButton(
                            onClick = {
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                                    ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                                ) {
                                    permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                } else {
                                    onSendTestNotification()
                                    statusText = "Notification de test envoyée et enregistrée (24h)."
                                }
                            },
                        ) {
                            Text("Tester")
                        }
                    }

                    OutlinedButton(
                        onClick = { ReminderScheduler.openBatteryOptimizationGuide(context) },
                    ) {
                        Text("Exclure de l’économiseur batterie (Tecno / Infinix / Xiaomi)")
                    }
                }
            }
        }
    }
}

@Composable
private fun UpdateBanner(
    state: UpdateUiState,
    onInstall: (RemoteAppVersion) -> Unit,
    onDismiss: () -> Unit,
) {
    when (state) {
        is UpdateUiState.Available -> {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
            ) {
                Column(
                    modifier = Modifier.padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(
                        "Nouvelle version Kédem v${state.remote.versionName} disponible",
                        style = MaterialTheme.typography.titleSmall,
                    )
                    if (state.remote.notes.isNotBlank()) {
                        Text(state.remote.notes, style = MaterialTheme.typography.bodySmall)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = { onInstall(state.remote) }) { Text("Mettre à jour") }
                        OutlinedButton(onClick = onDismiss) { Text("Plus tard") }
                    }
                }
            }
        }
        is UpdateUiState.Downloading -> {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
            ) {
                Text(
                    text = "Téléchargement de la mise à jour… ${state.percent} %",
                    style = MaterialTheme.typography.bodyMedium,
                    modifier = Modifier.padding(12.dp),
                )
            }
        }
        is UpdateUiState.NeedsPermission -> {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
            ) {
                Column(
                    modifier = Modifier.padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(
                        "Autorisez Kédem à installer des mises à jour dans les paramètres Android, puis appuyez sur Réessayer.",
                        style = MaterialTheme.typography.bodySmall,
                    )
                    Button(onClick = { onInstall(state.remote) }) { Text("Réessayer l’installation") }
                }
            }
        }
        is UpdateUiState.Error -> {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(state.message, style = MaterialTheme.typography.bodySmall, modifier = Modifier.weight(1f))
                    OutlinedButton(onClick = onDismiss) { Text("OK") }
                }
            }
        }
        else -> Unit
    }
}

@Composable
private fun LiturgyHeaderAndroidCard(
    liturgy: LiturgicalDay,
    fullMissal: Boolean,
    onToggleMissal: (Boolean) -> Unit,
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = "Temps ${liturgy.season.labelFr} • Couleur ${liturgy.color.labelFr} • Année ${liturgy.sundayCycle}/${liturgy.weekdayCycle}",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.secondary,
            )
            Text(text = liturgy.titleFr, style = MaterialTheme.typography.titleMedium)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(
                    selected = !fullMissal,
                    onClick = { onToggleMissal(false) },
                    label = { Text("Évangile seul") },
                )
                FilterChip(
                    selected = fullMissal,
                    onClick = { onToggleMissal(true) },
                    label = { Text("Missel complet") },
                )
            }
        }
    }
}

@Composable
private fun ProfileAndroidTab(
    ambiance: AmbianceMode,
    onChangeAmbiance: (AmbianceMode) -> Unit,
    profile: SpiritualProfile,
    onOpenOnboarding: () -> Unit,
    updateState: UpdateUiState,
    onCheckUpdate: () -> Unit,
    onInstallUpdate: (RemoteAppVersion) -> Unit,
) {
    Column(
        modifier = Modifier.verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text("Mon parcours spirituel", style = MaterialTheme.typography.titleMedium)
                val namePart = if (profile.userName.isNotBlank()) "Prénom : ${profile.userName} • " else ""
                Text(
                    "${namePart}Tradition : ${profile.tradition.labelFr} • ${profile.selectedThemes.size} thème(s)",
                    style = MaterialTheme.typography.bodyMedium,
                )
                OutlinedButton(onClick = onOpenOnboarding) {
                    Text("Refaire le questionnaire spirituel")
                }
            }
        }
        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text("Ambiance lumineuse", style = MaterialTheme.typography.titleMedium)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = ambiance == AmbianceMode.AUTO,
                        onClick = { onChangeAmbiance(AmbianceMode.AUTO) },
                        label = { Text("Auto") },
                    )
                    FilterChip(
                        selected = ambiance == AmbianceMode.SOLEIL,
                        onClick = { onChangeAmbiance(AmbianceMode.SOLEIL) },
                        label = { Text("Soleil") },
                    )
                    FilterChip(
                        selected = ambiance == AmbianceMode.ETOILES,
                        onClick = { onChangeAmbiance(AmbianceMode.ETOILES) },
                        label = { Text("Étoiles") },
                    )
                }
            }
        }

        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text("Mises à jour Android", style = MaterialTheme.typography.titleMedium)
                Text(
                    "Version installée : v${BuildConfig.VERSION_NAME} (code ${BuildConfig.VERSION_CODE})",
                    style = MaterialTheme.typography.bodyMedium,
                )
                val statusLabel = when (updateState) {
                    UpdateUiState.Checking -> "Vérification en cours…"
                    UpdateUiState.UpToDate -> "Votre application est déjà à jour."
                    is UpdateUiState.Available -> "Mise à jour v${updateState.remote.versionName} prête."
                    is UpdateUiState.Downloading -> "Téléchargement… ${updateState.percent} %"
                    is UpdateUiState.NeedsPermission -> "Autorisation d’installation requise."
                    is UpdateUiState.Error -> updateState.message
                    UpdateUiState.Idle -> "Vérification automatique au démarrage (lorsque le réseau est disponible)."
                }
                Text(statusLabel, style = MaterialTheme.typography.bodySmall)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = onCheckUpdate) {
                        Text("Vérifier les mises à jour")
                    }
                    if (updateState is UpdateUiState.Available) {
                        Button(onClick = { onInstallUpdate(updateState.remote) }) {
                            Text("Télécharger & Installer")
                        }
                    } else if (updateState is UpdateUiState.NeedsPermission) {
                        Button(onClick = { onInstallUpdate(updateState.remote) }) {
                            Text("Autoriser")
                        }
                    }
                }
            }
        }

        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text("Sources & Licence", style = MaterialTheme.typography.titleMedium)
                Text(
                    "Sainte Bible néo-Crampon Libre (© 2022 Fraternité de Tibériade, CC BY-SA 4.0) — 73 livres embarqués hors-ligne.",
                    style = MaterialTheme.typography.bodyMedium,
                )
            }
        }
    }
}
