package app.storeadmin

import android.graphics.Bitmap
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.unit.Density
import app.storeadmin.data.FakeRepository
import app.storeadmin.ui.AdminShell
import app.storeadmin.ui.LoginScreen
import app.storeadmin.ui.OrderDetailScreen
import app.storeadmin.ui.ProductEditorScreen
import app.storeadmin.ui.StoreAdminTheme
import app.storeadmin.ui.StoreSettingsScreen
import app.storeadmin.ui.Tab
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

/** Renders every screen with sample data and saves pictures to build/screenshots for review. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w411dp-h891dp-420dpi", application = android.app.Application::class)
class ScreenshotTest {
    @get:Rule val rule = createComposeRule()

    private fun shot(name: String, dark: Boolean = false, fontScale: Float = 1f, content: @Composable () -> Unit) {
        rule.setContent {
            val density = LocalDensity.current
            CompositionLocalProvider(LocalDensity provides Density(density.density, fontScale)) {
                StoreAdminTheme(dark = dark, dynamic = false) {
                    androidx.compose.material3.Surface { content() }
                }
            }
        }
        repeat(3) { rule.waitForIdle() }
        val bitmap = rule.onRoot().captureToImage().asAndroidBitmap()
        val dir = File("build/screenshots").apply { mkdirs() }
        File(dir, "$name.png").outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    private fun shell(tab: Tab, empty: Boolean = false) = @Composable {
        AdminShell(
            repo = FakeRepository(empty), initialStoreId = 0, serverUrl = "https://admin.example.com",
            biometricAvailable = true, biometricOn = false, notificationsOn = true, initialTab = tab,
            onStoreChange = {}, onBiometric = {}, onNotifications = {}, onSignOut = {},
        )
    }

    @Test fun login() = shot("01-login") { LoginScreen("https://admin.example.com", false, null, {}, { _, _, _ -> }) }
    @Test fun loginError() = shot("02-login-error") { LoginScreen("https://admin.example.com", false, "This Google account isn't set up as an admin.", {}, { _, _, _ -> }) }
    @Test fun today() = shot("10-today", content = shell(Tab.Today))
    @Test fun todayEmpty() = shot("11-today-empty", content = shell(Tab.Today, empty = true))
    @Test fun todayDark() = shot("12-today-dark", dark = true, content = shell(Tab.Today))
    @Test fun todayLargeFont() = shot("13-today-large-font", fontScale = 1.6f, content = shell(Tab.Today))
    @Test fun orders() = shot("20-orders", content = shell(Tab.Orders))
    @Test fun ordersEmpty() = shot("21-orders-empty", content = shell(Tab.Orders, empty = true))
    @Test fun ordersDark() = shot("22-orders-dark", dark = true, content = shell(Tab.Orders))
    @Test fun orderPending() = shot("23-order-pending") { OrderDetailScreen(FakeRepository(), 41, {}, {}) }
    @Test fun orderPaid() = shot("24-order-paid") { OrderDetailScreen(FakeRepository(), 40, {}, {}) }
    @Test fun orderCancelled() = shot("25-order-cancelled") { OrderDetailScreen(FakeRepository(), 38, {}, {}) }
    @Test fun orderLargeFont() = shot("26-order-large-font", fontScale = 1.6f) { OrderDetailScreen(FakeRepository(), 41, {}, {}) }
    @Test fun products() = shot("30-products", content = shell(Tab.Products))
    @Test fun productsEmpty() = shot("31-products-empty", content = shell(Tab.Products, empty = true))
    @Test fun productEdit() = shot("32-product-edit") { ProductEditorScreen(FakeRepository(), 1, 0, {}, {}) }
    @Test fun productNew() = shot("33-product-new") { ProductEditorScreen(FakeRepository(), null, 0, {}, {}) }
    @Test fun categories() = shot("40-categories", content = shell(Tab.Categories))
    @Test fun categoriesEmpty() = shot("41-categories-empty", content = shell(Tab.Categories, empty = true))
    @Test fun more() = shot("50-more", content = shell(Tab.More))
    @Test fun moreDark() = shot("51-more-dark", dark = true, content = shell(Tab.More))
    @Test fun settings() = shot("52-settings") {
        StoreSettingsScreen(FakeRepository(), kotlinx.coroutines.runBlocking { FakeRepository().stores().first() }, {}, {})
    }
}
