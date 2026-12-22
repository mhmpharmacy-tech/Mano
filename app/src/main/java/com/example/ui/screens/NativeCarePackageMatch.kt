package com.example.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

@Composable
internal fun NativeCarePackageMatch(medicine: String, strength: String, form: String, onAskPharmacist: () -> Unit) {
    var opened by remember(medicine, strength, form) { mutableStateOf(false) }
    var name by remember(medicine, strength, form) { mutableStateOf("") }
    var power by remember(medicine, strength, form) { mutableStateOf("") }
    var observedForm by remember(medicine, strength, form) { mutableStateOf("") }
    var checked by remember(medicine, strength, form) { mutableStateOf(false) }
    OutlinedCard(Modifier.fillMaxWidth().testTag("native_care_package_match")) {
        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(onClick = { opened = !opened }, modifier = Modifier.fillMaxWidth()) { Text(if (opened) "بستن بررسی بسته" else "MANO Match · بررسی بسته دارو") }
            if (opened) {
                Text("عبارت‌های روی بسته واقعی را وارد کنید؛ اطلاعات فقط در همین نمایش می‌ماند. این ابزار تطابق دارویی یا ایمنی مصرف را تأیید نمی‌کند.", style = MaterialTheme.typography.bodySmall)
                Text("نام ثبت‌شده: $medicine", fontWeight = FontWeight.Bold)
                OutlinedTextField(value = name, onValueChange = { name = it.take(160); checked = false }, label = { Text("نام روی بسته") }, modifier = Modifier.fillMaxWidth())
                Text("غلظت ثبت‌شده: ${strength.ifBlank { "نامشخص" }}", fontWeight = FontWeight.Bold)
                OutlinedTextField(value = power, onValueChange = { power = it.take(160); checked = false }, label = { Text("غلظت روی بسته") }, modifier = Modifier.fillMaxWidth())
                if (form.isNotBlank()) {
                    Text("شکل ثبت‌شده: $form", fontWeight = FontWeight.Bold)
                    OutlinedTextField(value = observedForm, onValueChange = { observedForm = it.take(160); checked = false }, label = { Text("شکل روی بسته") }, modifier = Modifier.fillMaxWidth())
                }
                Button(onClick = { checked = true }, modifier = Modifier.fillMaxWidth()) { Text("بررسی عبارت‌ها") }
                if (checked) {
                    val results = listOf(compareAtlasText(medicine, name), compareAtlasText(strength, power)) +
                        if (form.isNotBlank()) listOf(compareAtlasText(form, observedForm)) else emptyList()
                    val mismatch = AtlasTextDifference.DIFFERENT_TEXT in results
                    val unknown = AtlasTextDifference.UNKNOWN in results
                    Text(when {
                        mismatch -> "تفاوت در مشخصات؛ نیازمند بررسی داروساز"
                        unknown -> "اطلاعات برای بررسی کافی نیست"
                        else -> "عبارت‌ها یکسان‌اند؛ تطابق دارویی تأیید نشده است"
                    }, color = if (mismatch) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurface, fontWeight = FontWeight.Bold)
                    Text("اگر بسته مشکوک یا متفاوت است، پیش از مصرف همان فرآورده با داروساز تماس بگیرید. این بررسی دستور درمان را تغییر نمی‌دهد.", style = MaterialTheme.typography.bodySmall)
                }
                OutlinedButton(onClick = onAskPharmacist, modifier = Modifier.fillMaxWidth()) { Text("پرسش از داروساز") }
                TextButton(onClick = { name = ""; power = ""; observedForm = ""; checked = false }) { Text("پاک کردن") }
            }
        }
    }
}
