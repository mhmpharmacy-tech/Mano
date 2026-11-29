package com.example.data

import android.util.Log
import com.google.firebase.firestore.FirebaseFirestoreException

enum class OperationType { CREATE, UPDATE, DELETE, LIST, GET, WRITE }

fun handleFirestoreError(error: Throwable, operationType: OperationType) {
  val code = generateSequence(error) { it.cause }
    .filterIsInstance<FirebaseFirestoreException>()
    .firstOrNull()?.code?.name ?: "UNKNOWN"
  Log.w("ManoFirestore", "Firestore $operationType failed ($code)")
}
