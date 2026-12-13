package app.storeadmin.data

import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.serializer
import kotlinx.serialization.KSerializer
import kotlinx.serialization.builtins.nullable
import kotlinx.serialization.descriptors.SerialDescriptor
import kotlinx.serialization.encoding.Decoder
import kotlinx.serialization.encoding.Encoder
import kotlinx.serialization.json.JsonDecoder
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.JsonObject

/** The server sends a related record as a bare id, or as a whole object when it is expanded; either way we want the id. */
object IdOrObject : KSerializer<Int?> {
    private val inner = Int.serializer().nullable
    override val descriptor: SerialDescriptor = inner.descriptor
    override fun serialize(encoder: Encoder, value: Int?) = inner.serialize(encoder, value)
    override fun deserialize(decoder: Decoder): Int? {
        val input = decoder as? JsonDecoder ?: return inner.deserialize(decoder)
        return when (val element = input.decodeJsonElement()) {
            is JsonObject -> (element["id"] as? JsonPrimitive)?.intOrNull
            is JsonPrimitive -> element.intOrNull
            else -> null
        }
    }
}

@Serializable
data class Page<T>(
    val docs: List<T> = emptyList(),
    val totalDocs: Int = 0,
    val hasNextPage: Boolean = false,
    val page: Int = 1,
)

@Serializable
data class OrderItem(
    val title: String = "",
    val size: String? = null,
    val color: String? = null,
    val unitPrice: Double = 0.0,
    val quantity: Int = 1,
    val lineTotal: Double = 0.0,
)

@Serializable
data class Order(
    val id: Int,
    val orderNumber: String = "",
    val status: String = "pending",
    val paymentMethod: String = "cod",
    val paymentStatus: String = "not_required",
    val customerName: String = "",
    val phone: String = "",
    val email: String? = null,
    val address: String = "",
    val city: String = "",
    val country: String = "",
    val notes: String? = null,
    val items: List<OrderItem> = emptyList(),
    val subtotal: Double = 0.0,
    val shippingFee: Double = 0.0,
    val codFee: Double = 0.0,
    val total: Double = 0.0,
    val currency: String = "",
    val createdAt: String = "",
    @Serializable(with = IdOrObject::class) val tenant: Int? = null,
)

@Serializable
data class Media(
    val id: Int,
    val url: String? = null,
    val alt: String? = null,
)

@Serializable
data class Ref(val id: Int, val title: String? = null)

@Serializable
data class SizeValue(val value: String = "")

@Serializable
data class ColorValue(val name: String = "", val hex: String? = null)

@Serializable
data class Product(
    val id: Int,
    val title: String = "",
    val description: String? = null,
    val price: Double = 0.0,
    val compareAtPrice: Double? = null,
    val stock: Int? = null,
    val sku: String? = null,
    val status: String = "draft",
    val featured: Boolean = false,
    val category: Ref? = null,
    val images: List<Media> = emptyList(),
    val sizes: List<SizeValue> = emptyList(),
    val colors: List<ColorValue> = emptyList(),
    @Serializable(with = IdOrObject::class) val tenant: Int? = null,
)

/** What the editor sends; null stock means unlimited. */
data class ProductDraft(
    val title: String,
    val description: String,
    val price: Double,
    val compareAtPrice: Double?,
    val stock: Int?,
    val sku: String,
    val status: String,
    val featured: Boolean,
    val categoryId: Int?,
    val sizes: List<String>,
    val imageIds: List<Int>,
)

@Serializable
data class Category(
    val id: Int,
    val title: String = "",
    val slug: String? = null,
    @Serializable(with = IdOrObject::class) val tenant: Int? = null,
)

@Serializable
data class Store(
    val id: Int,
    val name: String = "",
    val slug: String = "",
    val currency: String = "",
    val codEnabled: Boolean = true,
    val codFee: Double = 0.0,
    val shippingFee: Double = 0.0,
    val freeShippingThreshold: Double? = null,
    val notificationEmail: String? = null,
)

data class StoreSettings(
    val codEnabled: Boolean,
    val codFee: Double,
    val shippingFee: Double,
    val freeShippingThreshold: Double?,
    val notificationEmail: String,
)

@Serializable
data class Account(
    val id: Int = 0,
    val email: String = "",
    val roles: List<String> = emptyList(),
) {
    val isSuperAdmin get() = "super-admin" in roles
}

enum class Period(val label: String, val days: Int) {
    Today("Today", 1),
    Week("7 days", 7),
    Month("30 days", 30),
}

data class Today(
    val pending: List<Order>,
    val pendingCount: Int,
    val orderCount: Int,
    /** Product prices only: cancelled orders and delivery or cash-on-delivery fees are left out. */
    val sales: Double,
    val average: Double,
    /** Change in sales against the period before, as a fraction (0.18 is up 18%); null when there is nothing to compare. */
    val change: Double?,
    val salesByDay: List<Double>,
    val toShip: Int,
    val onTheWay: Int,
    val delivered: Int,
    val currency: String,
    val lowStock: List<Product>,
)

val ORDER_STATUSES = listOf("pending", "confirmed", "shipped", "delivered", "cancelled")

/** Names the order tabs by what happens next. */
fun stageLabel(status: String) = when (status) {
    "pending" -> "To confirm"
    "confirmed" -> "To ship"
    "shipped" -> "On the way"
    else -> statusLabel(status)
}

/** The next status and a short button label, or null when there is no forward step. */
fun nextStep(status: String): Pair<String, String>? = when (status) {
    "pending" -> "confirmed" to "Confirm"
    "confirmed" -> "shipped" to "Mark shipped"
    "shipped" -> "delivered" to "Mark delivered"
    else -> null
}

fun statusLabel(status: String) = status.replaceFirstChar { it.uppercase() }

fun paymentLabel(order: Order): String = when (order.paymentStatus) {
    "paid" -> "Paid by card"
    "awaiting_payment" -> "Waiting for card payment"
    "failed" -> "Card payment failed"
    "refunded" -> "Refunded"
    else -> "Cash on delivery"
}
