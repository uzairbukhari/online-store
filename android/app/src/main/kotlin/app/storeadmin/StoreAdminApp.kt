package app.storeadmin

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import app.storeadmin.data.AdminApi
import app.storeadmin.data.AdminRepository
import app.storeadmin.data.ApiRepository
import app.storeadmin.data.SessionStore
import app.storeadmin.work.NewOrderWorker

class StoreAdminApp : Application() {
    lateinit var session: SessionStore
        private set
    lateinit var api: AdminApi
        private set
    lateinit var repository: AdminRepository
        private set

    override fun onCreate() {
        super.onCreate()
        session = SessionStore(this)
        api = AdminApi(session)
        repository = ApiRepository(api)
        getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel(NewOrderWorker.CHANNEL, "New orders", NotificationManager.IMPORTANCE_HIGH),
        )
        NewOrderWorker.schedule(this, session.notificationsOn && session.signedIn)
    }
}
