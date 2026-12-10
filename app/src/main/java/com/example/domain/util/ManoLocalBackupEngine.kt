package com.example.domain.util

import android.util.Base64
import com.example.domain.model.ChildProfileDemo
import com.example.domain.model.ConsultationRequestDemo
import com.example.domain.model.ConsultationStatus
import com.example.domain.model.DoctorVisitDraft
import com.example.domain.model.GrowthMeasurement
import com.example.domain.model.NutritionPlanResult
import com.example.domain.model.PediatricTreatmentPlan
import com.example.domain.model.SavedSyrupScan
import com.example.domain.model.VaccineRecord
import com.example.domain.model.VaccineReminderSettings
import java.nio.charset.StandardCharsets
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable
data class ManoLocalBackupSnapshot(
  val childProfile: ChildProfileDemo? = null,
  val childHeightCm: Double? = null,
  val childBirthDateEpochMs: Long? = null,
  val feverLogs: List<TimelineTempPoint> = emptyList(),
  val doseLogs: List<TimelineDosePoint> = emptyList(),
  val visitDrafts: List<DoctorVisitDraft> = emptyList(),
  val nutritionPlans: List<NutritionPlanResult> = emptyList(),
  val vaccineRecords: List<VaccineRecord> = emptyList(),
  val vaccineReminders: VaccineReminderSettings = VaccineReminderSettings(),
  val syrupScans: List<SavedSyrupScan> = emptyList(),
  val treatmentPlan: PediatricTreatmentPlan = PediatricTreatmentPlan(),
  val offlineQuestions: List<ConsultationRequestDemo> = emptyList(),
  val checkedMilestones: List<String> = emptyList(),
  val checkedMedSafetyIds: List<String> = emptyList(),
  val bookmarkedSlugs: List<String> = emptyList(),
  val growthHistory: List<GrowthMeasurement> = emptyList(),
  val developmentalPreVisit: DevelopmentalPreVisitState = DevelopmentalPreVisitState(),
)

@Serializable
data class ManoBackupEncryptionMeta(
  val algorithm: String = "AES-GCM",
  val kdf: String = "PBKDF2-SHA256",
  val iterations: Int = ManoLocalBackupEngine.DEFAULT_KDF_ITERATIONS,
  val salt: String,
  val iv: String,
)

@Serializable
data class ManoEncryptedBackupEnvelope(
  val format: String = ManoLocalBackupEngine.FORMAT_ID,
  val version: Int = ManoLocalBackupEngine.FORMAT_VERSION,
  val encryption: ManoBackupEncryptionMeta,
  val ciphertext: String,
)

data class ManoBackupSummary(
  val childAliasFa: String,
  val feverCount: Int,
  val doseCount: Int,
  val visitDraftCount: Int,
  val vaccineRecordCount: Int,
  val syrupScanCount: Int,
  val treatmentMedCount: Int,
  val questionCount: Int,
  val growthCount: Int,
) {
  fun totalRecordsCount(): Int =
    feverCount +
      doseCount +
      visitDraftCount +
      vaccineRecordCount +
      syrupScanCount +
      treatmentMedCount +
      questionCount +
      growthCount
}

object ManoLocalBackupEngine {
  const val FORMAT_ID = "mano-android-local-backup"
  const val FORMAT_VERSION = 1
  const val DEFAULT_KDF_ITERATIONS = 600_000
  const val MIN_PASSPHRASE_LENGTH = 12
  const val MAX_PASSPHRASE_LENGTH = 256
  const val MAX_BACKUP_FILE_BYTES = 4 * 1024 * 1024
  const val MAX_PLAINTEXT_BYTES = 2 * 1024 * 1024

  private val secureRandom = SecureRandom()
  private val compactJson = Json {
    ignoreUnknownKeys = false
    encodeDefaults = true
  }
  private val tolerantJson = Json {
    ignoreUnknownKeys = true
    encodeDefaults = true
  }

  fun validatePassphrase(passphrase: String): Result<Unit> =
    runCatching {
      val len = passphrase.length
      require(passphrase.isNotBlank() && len in MIN_PASSPHRASE_LENGTH..MAX_PASSPHRASE_LENGTH) {
        "رمز پشتیبان باید بین ۱۲ تا ۲۵۶ نویسه باشد و فقط فاصله نباشد."
      }
      val hasInvalidSurrogate =
        (0 until passphrase.length).any { idx ->
          val ch = passphrase[idx]
          Character.isSurrogate(ch) &&
            !(Character.isHighSurrogate(ch) && idx + 1 < passphrase.length && Character.isLowSurrogate(passphrase[idx + 1])) &&
            !(Character.isLowSurrogate(ch) && idx - 1 >= 0 && Character.isHighSurrogate(passphrase[idx - 1]))
        }
      require(!hasInvalidSurrogate) { "نویسه‌های رمز عبور معتبر نیست." }
    }

  fun validateSnapshot(snapshot: ManoLocalBackupSnapshot): ManoLocalBackupSnapshot {
    require(snapshot.feverLogs.size <= 1_000) { "تعداد ثبت‌های تب از حد مجاز پشتیبان بیشتر است." }
    require(snapshot.doseLogs.size <= 1_000) { "تعداد ثبت‌های دارو از حد مجاز پشتیبان بیشتر است." }
    require(snapshot.visitDrafts.size <= 500) { "تعداد پیش‌نویس‌های ویزیت از حد مجاز پشتیبان بیشتر است." }
    require(snapshot.nutritionPlans.size <= 500) { "تعداد برنامه‌های تغذیه از حد مجاز پشتیبان بیشتر است." }
    require(snapshot.vaccineRecords.size <= 500) { "تعداد سوابق واکسن از حد مجاز پشتیبان بیشتر است." }
    require(snapshot.syrupScans.size <= 500) { "تعداد اسکن‌های بطری از حد مجاز پشتیبان بیشتر است." }
    require(snapshot.treatmentPlan.medications.size <= 250) { "تعداد داروهای برنامه درمانی از حد مجاز بیشتر است." }
    require(snapshot.offlineQuestions.size <= 500) { "تعداد پرسش‌های ذخیره‌شده از حد مجاز بیشتر است." }
    require(snapshot.growthHistory.size <= 1_000) { "تعداد اندازه‌گیری‌های رشد از حد مجاز بیشتر است." }
    require(
      snapshot.checkedMilestones.size <= 1_000 &&
        snapshot.checkedMedSafetyIds.size <= 1_000 &&
        snapshot.bookmarkedSlugs.size <= 1_000 &&
        snapshot.developmentalPreVisit.statuses.size <= 500,
    ) {
      "تعداد نشان‌ها یا موارد انتخابی از حد مجاز پشتیبان بیشتر است."
    }
    require(snapshot.developmentalPreVisit.parentNotesFa.length <= 2_000) {
      "یادداشت تکامل در فایل پشتیبان طولانی‌تر از حد مجاز است."
    }

    snapshot.feverLogs.forEach { tp ->
      require(tp.tempCelsius in 34.0f..43.0f) { "مقدار دمای ثبت‌شده در فایل پشتیبان نامعتبر است." }
      require(tp.id.isNotBlank()) { "شناسه یکی از ثبت‌های تب خالی است." }
    }
    snapshot.childHeightCm?.let { height ->
      require(height in 25.0..200.0) { "مقدار قد کودک در فایل پشتیبان معتبر نیست." }
    }
    snapshot.vaccineReminders.let { rem ->
      require(rem.leadDaysBefore in 0..30) { "بازه یادآور واکسن در فایل پشتیبان معتبر نیست." }
    }
    return snapshot
  }

  /**
   * Confidentiality & integrity of the encrypted file do not preserve live clinical authority.
   * Restoring from backup MUST strip pharmacist attestations, queue sync states, and re-arm any
   * automated reminder flags while preserving parent-entered history.
   */
  fun prepareForRestore(snapshot: ManoLocalBackupSnapshot): ManoLocalBackupSnapshot {
    val validated = validateSnapshot(snapshot)
    return validated.copy(
      feverLogs = validated.feverLogs.map { it.copy(isSyncedCloud = false) },
      doseLogs = validated.doseLogs.map { it.copy(isSyncedCloud = false) },
      visitDrafts = validated.visitDrafts.map { it.copy(isSyncedCloud = false) },
      vaccineRecords = validated.vaccineRecords.map { it.copy(isSyncedCloud = false) },
      vaccineReminders = validated.vaccineReminders.copy(enabled = false),
      syrupScans = validated.syrupScans.map { it.copy(confirmedByParent = false, isSyncedCloud = false) },
      treatmentPlan =
        validated.treatmentPlan.copy(
          smartRemindersEnabled = false,
          pharmacistBadgeFa = "سابقهٔ بازیابی‌شده روی دستگاه (نیازمند تطبیق با برچسب داروخانه)",
        ),
      offlineQuestions =
        validated.offlineQuestions.map { q ->
          q.copy(
            status = ConsultationStatus.PENDING,
            pharmacyId = null,
            careCard = null,
          )
        },
    )
  }

  fun summarize(snapshot: ManoLocalBackupSnapshot): ManoBackupSummary =
    ManoBackupSummary(
      childAliasFa = snapshot.childProfile?.aliasFa?.takeIf { it.isNotBlank() } ?: "ثبت‌نشده",
      feverCount = snapshot.feverLogs.size,
      doseCount = snapshot.doseLogs.size,
      visitDraftCount = snapshot.visitDrafts.size,
      vaccineRecordCount = snapshot.vaccineRecords.size,
      syrupScanCount = snapshot.syrupScans.size,
      treatmentMedCount = snapshot.treatmentPlan.medications.size,
      questionCount = snapshot.offlineQuestions.size,
      growthCount = snapshot.growthHistory.size,
    )

  fun createEncryptedBackup(
    snapshot: ManoLocalBackupSnapshot,
    passphrase: String,
  ): Result<String> =
    runCatching {
      validatePassphrase(passphrase).getOrThrow()
      val validated = validateSnapshot(snapshot)
      val plaintext = compactJson.encodeToString(ManoLocalBackupSnapshot.serializer(), validated)
        .toByteArray(StandardCharsets.UTF_8)
      try {
        require(plaintext.size <= MAX_PLAINTEXT_BYTES) {
          "حجم اطلاعات از حد مجاز پشتیبان بیشتر است؛ هیچ اطلاعاتی حذف یا کوتاه نشد."
        }
        val salt = ByteArray(16).also { secureRandom.nextBytes(it) }
        val iv = ByteArray(12).also { secureRandom.nextBytes(it) }
        val meta =
          ManoBackupEncryptionMeta(
            algorithm = "AES-GCM",
            kdf = "PBKDF2-SHA256",
            iterations = DEFAULT_KDF_ITERATIONS,
            salt = encodeBase64(salt),
            iv = encodeBase64(iv),
          )
        val aad = buildAuthenticatedHeader(meta)
        val key = deriveAesKey(passphrase, salt, meta.iterations)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, key, GCMParameterSpec(128, iv))
        cipher.updateAAD(aad)
        val ciphertextBytes = cipher.doFinal(plaintext)
        val envelope =
          ManoEncryptedBackupEnvelope(
            format = FORMAT_ID,
            version = FORMAT_VERSION,
            encryption = meta,
            ciphertext = encodeBase64(ciphertextBytes),
          )
        compactJson.encodeToString(ManoEncryptedBackupEnvelope.serializer(), envelope)
      } finally {
        plaintext.fill(0)
      }
    }

  fun openEncryptedBackup(
    rawEnvelopeJson: String,
    passphrase: String,
  ): Result<ManoLocalBackupSnapshot> =
    runCatching {
      val rawBytes = rawEnvelopeJson.toByteArray(StandardCharsets.UTF_8)
      require(rawBytes.size <= MAX_BACKUP_FILE_BYTES) {
        "حجم فایل پشتیبان از حد مجاز بیشتر است؛ هیچ اطلاعاتی جایگزین نشد."
      }
      validatePassphrase(passphrase).getOrThrow()

      val envelope =
        runCatching {
          tolerantJson.decodeFromString(ManoEncryptedBackupEnvelope.serializer(), rawEnvelopeJson)
        }.getOrElse {
          throw IllegalArgumentException("فایل انتخاب‌شده پشتیبان معتبر مانو نیست؛ هیچ اطلاعاتی جایگزین نشد.")
        }

      require(envelope.format == FORMAT_ID) {
        "فایل انتخاب‌شده پشتیبان معتبر مانو نیست؛ هیچ اطلاعاتی جایگزین نشد."
      }
      require(
        envelope.version == FORMAT_VERSION &&
          envelope.encryption.algorithm == "AES-GCM" &&
          envelope.encryption.kdf == "PBKDF2-SHA256" &&
          envelope.encryption.iterations == DEFAULT_KDF_ITERATIONS,
      ) {
        "نسخه یا روش رمزگذاری این فایل پشتیبانی نمی‌شود؛ هیچ اطلاعاتی جایگزین نشد."
      }

      val salt = decodeBase64Exact(envelope.encryption.salt, expectedMin = 16, expectedMax = 16)
      val iv = decodeBase64Exact(envelope.encryption.iv, expectedMin = 12, expectedMax = 12)
      val ciphertextBytes = decodeBase64Exact(envelope.ciphertext, expectedMin = 16, expectedMax = MAX_PLAINTEXT_BYTES + 16)

      val aad = buildAuthenticatedHeader(envelope.encryption)
      val key = deriveAesKey(passphrase, salt, envelope.encryption.iterations)
      val decrypted =
        runCatching {
          val cipher = Cipher.getInstance("AES/GCM/NoPadding")
          cipher.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(128, iv))
          cipher.updateAAD(aad)
          cipher.doFinal(ciphertextBytes)
        }.getOrElse {
          throw IllegalArgumentException("رمز درست نیست یا فایل آسیب دیده است؛ هیچ اطلاعاتی جایگزین نشد.")
        }

      try {
        require(decrypted.size <= MAX_PLAINTEXT_BYTES) {
          "حجم داده‌های رمزگشایی‌شده از حد مجاز بیشتر است."
        }
        val decodedJson = String(decrypted, StandardCharsets.UTF_8)
        val snapshot =
          runCatching {
            compactJson.decodeFromString(ManoLocalBackupSnapshot.serializer(), decodedJson)
          }.getOrElse {
            throw IllegalArgumentException("ساختار یا مقادیر اطلاعات پشتیبان معتبر نیست؛ هیچ اطلاعاتی جایگزین نشد.")
          }
        prepareForRestore(snapshot)
      } finally {
        decrypted.fill(0)
      }
    }

  private fun deriveAesKey(passphrase: String, salt: ByteArray, iterations: Int): SecretKeySpec {
    val chars = passphrase.toCharArray()
    val spec = PBEKeySpec(chars, salt, iterations, 256)
    return try {
      val factory = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
      val keyBytes = factory.generateSecret(spec).encoded
      try {
        SecretKeySpec(keyBytes, "AES")
      } finally {
        keyBytes.fill(0)
      }
    } finally {
      spec.clearPassword()
      chars.fill('\u0000')
    }
  }

  private fun buildAuthenticatedHeader(meta: ManoBackupEncryptionMeta): ByteArray {
    // Canonical compact string guarantees algorithm/kdf/iterations/salt/iv cannot be altered without failing GCM auth.
    val header =
      "{\"format\":\"$FORMAT_ID\",\"version\":$FORMAT_VERSION," +
        "\"encryption\":{\"algorithm\":\"${meta.algorithm}\",\"kdf\":\"${meta.kdf}\"," +
        "\"iterations\":${meta.iterations},\"salt\":\"${meta.salt}\",\"iv\":\"${meta.iv}\"}}"
    return header.toByteArray(StandardCharsets.UTF_8)
  }

  private fun encodeBase64(bytes: ByteArray): String =
    Base64.encodeToString(bytes, Base64.NO_WRAP)

  private fun decodeBase64Exact(value: String, expectedMin: Int, expectedMax: Int): ByteArray {
    if (value.isBlank()) throw IllegalArgumentException("فایل پشتیبان معتبر نیست.")
    val decoded =
      runCatching { Base64.decode(value, Base64.NO_WRAP) }.getOrElse {
        throw IllegalArgumentException("ساختار رمزنگاری فایل پشتیبان نامعتبر است.")
      }
    if (decoded.size !in expectedMin..expectedMax) {
      throw IllegalArgumentException("طول داده‌های رمزنگاری فایل پشتیبان نامعتبر است.")
    }
    return decoded
  }
}
