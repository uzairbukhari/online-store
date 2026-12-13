package app.storeadmin.work

import android.Manifest
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.Constraints
import androidx.work.NetworkType
import app.storeadmin.MainActivity
import app.storeadmin.R
import app.storeadmin.StoreAdminApp
import java.util.concurrent.TimeUnit

/** Looks for orders that arrived since the last check and posts a notification. */
class NewOrderWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val app = applicationContext as StoreAdminApp
        if (!app.session.signedIn || !app.session.notificationsOn) return Result.success()
        return try {
            val page = app.repository.orders(app.session.selectedStoreId.takeIf { it > 0 }, "pending", "", 1)
            val newest = page.docs.maxOfOrNull { it.id } ?: return Result.success()
            val last = app.session.lastSeenOrderId
            app.session.lastSeenOrderId = maxOf(last, newest)
            // The first run only records where we are, so old orders do not flood the phone.
            if (last >= 0) {
                val fresh = page.docs.filter { it.id > last }
                if (fresh.isNotEmpty()) notify(fresh.size, fresh.first())
            }
            Result.success()
        } catch (e: Exception) {
            Result.retry()
        }
    }

    private fun notify(count: Int, first: app.storeadmin.data.Order) {
        val context = applicationContext
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED &&
            android.os.Build.VERSION.SDK_INT >= 33
        ) return
        val open = PendingIntent.getActivity(
            context, 0, Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_NEW_TASK
                if (count == 1) putExtra(MainActivity.EXTRA_ORDER_ID, first.id)
            },
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val notification = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(if (count == 1) "New order #${first.orderNumber} · ${app.storeadmin.ui.money(first.total, first.currency)}" else "$count new orders")
            .setContentText(if (count == 1) listOf(first.customerName, first.city).filter { it.isNotBlank() }.joinToString(" · ") + ". Tap to confirm." else "Tap to review and confirm them.")
            .setContentIntent(open)
            .setAutoCancel(true)
            .build()
        NotificationManagerCompat.from(context).notify(1001, notification)
    }

    companion object {
        const val CHANNEL = "orders"

        fun schedule(context: Context, enabled: Boolean) {
            val manager = WorkManager.getInstance(context)
            if (!enabled) { manager.cancelUniqueWork("new-orders"); return }
            val request = PeriodicWorkRequestBuilder<NewOrderWorker>(15, TimeUnit.MINUTES)
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .build()
            manager.enqueueUniquePeriodicWork("new-orders", ExistingPeriodicWorkPolicy.KEEP, request)
        }
    }
}
