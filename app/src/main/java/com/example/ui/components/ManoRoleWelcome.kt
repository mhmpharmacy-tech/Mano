package com.example.ui.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.example.R

@Composable
fun ManoRoleWelcome(onEnter: (Boolean) -> Unit) {
  var role by rememberSaveable { mutableStateOf("") }
  var step by rememberSaveable { mutableIntStateOf(0) }
  val family = listOf("پرونده کودک" to "رشد، واکسیناسیون و سوابق مراقبت را در کنار هم مرور کنید.", "ایمنی دارو" to "راهنمای داروها و تطبیق برچسب و غلظت؛ بدون جایگزینی نسخه پزشک.", "مراقبت پیوسته" to "کارت مراقبت و پیگیری غیرفوری با داروساز، در حساب مستقل آزمایشی.")
  val pharmacist = listOf("مرجع تخصصی کودک" to "بانک داروها، مکمل‌ها و ابزارهای تطبیق شکل و غلظت.", "مراقبت داروسازمحور" to "بررسی درخواست‌های غیرفوری و صدور کارت در مسیر دارای احراز هویت.", "تداوم و ایمنی" to "پیگیری ساختاریافته و تفکیک دسترسی حساب‌ها؛ امکانات آنلاین در پایلوت آزمایشی.")
  Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
    Column(
      modifier = Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().verticalScroll(rememberScrollState()).padding(24.dp).testTag("role_welcome"),
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
      Image(painter = painterResource(R.drawable.img_mano_orbit_hero), contentDescription = "کاراکتر مانو", modifier = Modifier.size(112.dp))
      Text("به مانو کید خوش آمدید", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
      Text("همراه خانواده، دستیار داروساز", textAlign = TextAlign.Center)
      if (role.isEmpty()) {
        Button(onClick = { role = "family"; step = 0 }, modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp).testTag("welcome_family")) { Text("ورود خانواده") }
        OutlinedButton(onClick = { role = "pharmacist"; step = 0 }, modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp).testTag("welcome_pharmacist")) { Text("ورود داروساز") }
      } else {
        val cards = if (role == "family") family else pharmacist
        TextButton(onClick = { role = ""; step = 0 }) { Text("تغییر مسیر ورود") }
        Card(modifier = Modifier.fillMaxWidth().testTag("welcome_flashcard"), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)) {
          Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text("${step + 1} از ۳", style = MaterialTheme.typography.labelMedium)
            Text(cards[step].first, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Text(cards[step].second, style = MaterialTheme.typography.bodyMedium)
          }
        }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          OutlinedButton(onClick = { step-- }, enabled = step > 0, modifier = Modifier.weight(1f)) { Text("قبلی") }
          if (step < 2) Button(onClick = { step++ }, modifier = Modifier.weight(1f).testTag("welcome_next")) { Text("ادامه") }
        }
        Button(onClick = { onEnter(role == "pharmacist") }, modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp).testTag("welcome_enter")) { Text(if (role == "family") "ورود خانواده" else "ورود داروساز") }
      }
      Text("انتخاب مسیر، احراز هویت نیست. امکانات مستقل آنلاین آزمایشی‌اند. مانو جایگزین پزشک یا اورژانس ۱۱۵ نیست.", style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center)
    }
  }
}
