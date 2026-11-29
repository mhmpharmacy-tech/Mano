package com.example.ui.screens

import com.example.domain.util.FeverDoseCalculatorEngine
import com.example.domain.util.FeverDoseTimelineEngine
import com.example.domain.util.VaccinationScheduleEngine

fun measurementNumberFa(value: Double): String =
  FeverDoseCalculatorEngine.formatPersianDecimal(value.toFloat())

fun measurementNumberFa(value: Float): String =
  FeverDoseCalculatorEngine.formatPersianDecimal(value)

fun measurementTimeFa(epochMs: Long): String {
  if (epochMs <= 0L) return "نامشخص"
  val dateFa = VaccinationScheduleEngine.formatPersianDate(epochMs)
  val timeFa = FeverDoseTimelineEngine.formatHourMinute(epochMs)
  return "$dateFa • $timeFa"
}
