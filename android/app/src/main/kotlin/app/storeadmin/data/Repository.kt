package app.storeadmin.data

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonObject
import java.time.LocalDate
import java.time.OffsetDateTime
import java.time.ZoneId

/** Everything the screens need from the server. A fake one backs previews and screenshots. */
interface AdminRepository {
    val imageBase: String
    suspend fun account(): Account
    suspend fun stores(): List<Store>
    suspend fun today(storeId: Int?, period: Period): Today
    suspend fun orders(storeId: Int?, status: String?, search: String, page: Int): Page<Order>
    suspend fun order(id: Int): Order
    suspend fun setOrderStatus(id: Int, status: String): Order
    suspend fun setPaymentStatus(id: Int, paymentStatus: String): Order
    suspend fun products(storeId: Int?, status: String?, search: String, page: Int): Page<Product>
    suspend fun product(id: Int): Product
    suspend fun saveProduct(id: Int?, storeId: Int?, draft: ProductDraft): Product
    suspend fun setStock(id: Int, stock: Int): Product
    suspend fun deleteProduct(id: Int)
    suspend fun uploadImage(bytes: ByteArray, mime: String, name: String, storeId: Int?): Media
    suspend fun categories(storeId: Int?): List<Category>
    suspend fun saveCategory(id: Int?, storeId: Int?, title: String): Category
    suspend fun deleteCategory(id: Int)
    suspend fun saveSettings(storeId: Int, settings: StoreSettings): Store
}

class ApiRepository(private val api: AdminApi) : AdminRepository {
    private val json get() = api.json
    override val imageBase get() = api.baseUrl

    private fun tenantFilter(storeId: Int?) =
        if (storeId != null && storeId > 0) listOf("where[tenant][equals]" to storeId.toString()) else emptyList()

    private inline fun <reified T> parse(raw: String, serializer: kotlinx.serialization.KSerializer<T>): T =
        json.decodeFromString(serializer, raw)

    override suspend fun account(): Account {
        val raw = api.get("/api/users/me")
        val user = json.parseToJsonElement(raw).jsonObject["user"] ?: throw ApiException("Not signed in.", 401)
        if (user is JsonNull) throw ApiException("Not signed in.", 401)
        return json.decodeFromString(Account.serializer(), user.toString())
    }

    override suspend fun stores(): List<Store> =
        parse(api.get("/api/tenants", listOf("limit" to "100", "depth" to "0")), Page.serializer(Store.serializer())).docs

    private suspend fun countOf(storeId: Int?, status: String): Int = parse(
        api.get("/api/orders", tenantFilter(storeId) + listOf("where[status][equals]" to status, "limit" to "1", "depth" to "0")),
        Page.serializer(Order.serializer()),
    ).totalDocs

    override suspend fun today(storeId: Int?, period: Period): Today {
        val zone = ZoneId.systemDefault()
        val today = LocalDate.now()
        // The chart shows at least a week; the previous period is fetched too, for the comparison.
        val chartDays = maxOf(period.days, 7)
        val window = maxOf(chartDays, period.days * 2)
        val since = today.minusDays(window - 1L).atStartOfDay(zone).toInstant().toString()
        val recent = parse(
            api.get(
                "/api/orders",
                tenantFilter(storeId) + listOf(
                    "where[createdAt][greater_than_equal]" to since,
                    "limit" to "2000", "depth" to "0", "pagination" to "false",
                ),
            ),
            Page.serializer(Order.serializer()),
        ).docs.filter { it.status != "cancelled" }
        val pending = parse(
            api.get("/api/orders", tenantFilter(storeId) + listOf("where[status][equals]" to "pending", "sort" to "createdAt", "limit" to "6", "depth" to "0")),
            Page.serializer(Order.serializer()),
        )
        val low = parse(
            api.get(
                "/api/products",
                tenantFilter(storeId) + listOf("where[stock][less_than_equal]" to "3", "sort" to "stock", "limit" to "8", "depth" to "1"),
            ),
            Page.serializer(Product.serializer()),
        ).docs

        fun daysAgo(order: Order): Int? = runCatching {
            java.time.temporal.ChronoUnit.DAYS.between(OffsetDateTime.parse(order.createdAt).atZoneSameInstant(zone).toLocalDate(), today).toInt()
        }.getOrNull()
        val aged = recent.mapNotNull { order -> daysAgo(order)?.let { order to it } }
        val current = aged.filter { it.second < period.days }.map { it.first }
        val previous = aged.filter { it.second >= period.days && it.second < period.days * 2 }.map { it.first }
        val sales = current.sumOf { it.subtotal }
        val before = previous.sumOf { it.subtotal }
        val byDay = DoubleArray(chartDays)
        aged.forEach { (order, ago) -> if (ago < chartDays) byDay[chartDays - 1 - ago] += order.subtotal }
        return Today(
            pending = pending.docs,
            pendingCount = pending.totalDocs,
            orderCount = current.size,
            sales = sales,
            average = if (current.isEmpty()) 0.0 else sales / current.size,
            change = if (before > 0) (sales - before) / before else null,
            salesByDay = byDay.toList(),
            toShip = countOf(storeId, "confirmed"),
            onTheWay = countOf(storeId, "shipped"),
            delivered = countOf(storeId, "delivered"),
            currency = recent.firstOrNull()?.currency ?: pending.docs.firstOrNull()?.currency.orEmpty(),
            lowStock = low,
        )
    }

    override suspend fun orders(storeId: Int?, status: String?, search: String, page: Int): Page<Order> {
        val params = tenantFilter(storeId).toMutableList()
        params += "sort" to "-createdAt"; params += "limit" to "20"; params += "page" to page.toString(); params += "depth" to "0"
        if (status != null) params += "where[status][equals]" to status
        if (search.isNotBlank()) {
            params += "where[or][0][orderNumber][like]" to search
            params += "where[or][1][customerName][like]" to search
            params += "where[or][2][phone][like]" to search
        }
        return parse(api.get("/api/orders", params), Page.serializer(Order.serializer()))
    }

    override suspend fun order(id: Int): Order = parse(api.get("/api/orders/$id", listOf("depth" to "0")), Order.serializer())

    private suspend fun patchOrder(id: Int, body: JsonObject): Order {
        val raw = api.send("PATCH", "/api/orders/$id", body, listOf("depth" to "0"))
        return json.decodeFromString(Order.serializer(), json.parseToJsonElement(raw).jsonObject["doc"].toString())
    }

    override suspend fun setOrderStatus(id: Int, status: String) = patchOrder(id, buildJsonObject { put("status", JsonPrimitive(status)) })
    override suspend fun setPaymentStatus(id: Int, paymentStatus: String) = patchOrder(id, buildJsonObject { put("paymentStatus", JsonPrimitive(paymentStatus)) })

    override suspend fun products(storeId: Int?, status: String?, search: String, page: Int): Page<Product> {
        val params = tenantFilter(storeId).toMutableList()
        params += "sort" to "-updatedAt"; params += "limit" to "20"; params += "page" to page.toString(); params += "depth" to "1"
        if (status != null) params += "where[status][equals]" to status
        if (search.isNotBlank()) {
            params += "where[or][0][title][like]" to search
            params += "where[or][1][sku][like]" to search
        }
        return parse(api.get("/api/products", params), Page.serializer(Product.serializer()))
    }

    override suspend fun product(id: Int): Product = parse(api.get("/api/products/$id", listOf("depth" to "1")), Product.serializer())

    private fun docOf(raw: String): String = json.parseToJsonElement(raw).jsonObject["doc"].toString()

    override suspend fun saveProduct(id: Int?, storeId: Int?, draft: ProductDraft): Product {
        val body = buildJsonObject {
            put("title", JsonPrimitive(draft.title))
            put("description", JsonPrimitive(draft.description))
            put("price", JsonPrimitive(draft.price))
            put("compareAtPrice", draft.compareAtPrice?.let { JsonPrimitive(it) } ?: JsonNull)
            put("stock", draft.stock?.let { JsonPrimitive(it) } ?: JsonNull)
            put("sku", JsonPrimitive(draft.sku))
            put("status", JsonPrimitive(draft.status))
            put("featured", JsonPrimitive(draft.featured))
            put("category", draft.categoryId?.let { JsonPrimitive(it) } ?: JsonNull)
            put("sizes", JsonArray(draft.sizes.map { buildJsonObject { put("value", JsonPrimitive(it)) } }))
            put("images", JsonArray(draft.imageIds.map { JsonPrimitive(it) }))
            if (id == null && storeId != null && storeId > 0) put("tenant", JsonPrimitive(storeId))
        }
        val raw = if (id == null) api.send("POST", "/api/products", body, listOf("depth" to "1")) else api.send("PATCH", "/api/products/$id", body, listOf("depth" to "1"))
        return json.decodeFromString(Product.serializer(), docOf(raw))
    }

    override suspend fun setStock(id: Int, stock: Int): Product {
        val raw = api.send("PATCH", "/api/products/$id", buildJsonObject { put("stock", JsonPrimitive(stock)) }, listOf("depth" to "1"))
        return json.decodeFromString(Product.serializer(), docOf(raw))
    }

    override suspend fun deleteProduct(id: Int) { api.send("DELETE", "/api/products/$id") }

    override suspend fun uploadImage(bytes: ByteArray, mime: String, name: String, storeId: Int?): Media =
        api.upload(bytes, mime, name, alt = name.substringBeforeLast('.'), tenantId = storeId?.takeIf { it > 0 })

    override suspend fun categories(storeId: Int?): List<Category> =
        parse(api.get("/api/categories", tenantFilter(storeId) + listOf("limit" to "200", "sort" to "title", "depth" to "0")), Page.serializer(Category.serializer())).docs

    override suspend fun saveCategory(id: Int?, storeId: Int?, title: String): Category {
        val body = buildJsonObject {
            put("title", JsonPrimitive(title))
            if (id == null && storeId != null && storeId > 0) put("tenant", JsonPrimitive(storeId))
        }
        val raw = if (id == null) api.send("POST", "/api/categories", body) else api.send("PATCH", "/api/categories/$id", body)
        return json.decodeFromString(Category.serializer(), docOf(raw))
    }

    override suspend fun deleteCategory(id: Int) { api.send("DELETE", "/api/categories/$id") }

    override suspend fun saveSettings(storeId: Int, settings: StoreSettings): Store {
        val body = buildJsonObject {
            put("codEnabled", JsonPrimitive(settings.codEnabled))
            put("codFee", JsonPrimitive(settings.codFee))
            put("shippingFee", JsonPrimitive(settings.shippingFee))
            put("freeShippingThreshold", settings.freeShippingThreshold?.let { JsonPrimitive(it) } ?: JsonNull)
            if (settings.notificationEmail.isNotBlank()) put("notificationEmail", JsonPrimitive(settings.notificationEmail))
        }
        val raw = api.send("PATCH", "/api/tenants/$storeId", body, listOf("depth" to "0"))
        return json.decodeFromString(Store.serializer(), docOf(raw))
    }
}
