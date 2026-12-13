package app.storeadmin.data

/** Sample data for screenshots and previews. Never used against a real store. */
class FakeRepository(private val empty: Boolean = false) : AdminRepository {
    override val imageBase = "https://example.invalid"

    private val items = listOf(
        OrderItem("Linen wrap dress", "M", "Sage", 189.0, 1, 189.0),
        OrderItem("Cotton scarf", null, "Ivory", 45.0, 2, 90.0),
    )
    private val orders = if (empty) emptyList() else listOf(
        Order(41, "LB-1041", "pending", "cod", "not_required", "Aisha Khan", "+971 50 123 4567", "aisha@example.com", "Villa 12, Al Wasl Road", "Dubai", "UAE", "Call before arriving", items, 279.0, 15.0, 10.0, 304.0, "AED", "2026-12-08T05:50:00Z"),
        Order(40, "LB-1040", "confirmed", "ziina", "paid", "Mariam Ali", "+971 55 987 6543", null, "Apt 804, Marina Tower", "Dubai", "UAE", null, items.take(1), 189.0, 15.0, 0.0, 204.0, "AED", "2026-12-07T21:10:00Z"),
        Order(39, "LB-1039", "shipped", "cod", "not_required", "Sara Ahmed", "+971 52 555 0100", null, "Street 4, Al Nahda", "Sharjah", "UAE", null, items, 279.0, 15.0, 10.0, 304.0, "AED", "2026-12-06T10:00:00Z"),
        Order(38, "LB-1038", "cancelled", "cod", "not_required", "Hina Raza", "+971 50 000 1111", null, "Block C", "Ajman", "UAE", null, items.takeLast(1), 90.0, 15.0, 10.0, 115.0, "AED", "2026-12-04T10:00:00Z"),
    )
    private val products = if (empty) emptyList() else listOf(
        Product(1, "Linen wrap dress", "Soft linen wrap dress with a tie waist.", 189.0, 249.0, 2, "LWD-01", "published", true, Ref(1, "Dresses"), emptyList(), listOf(SizeValue("S"), SizeValue("M"), SizeValue("L")), listOf(ColorValue("Sage", "#9CAF88"))),
        Product(2, "Cotton scarf", "Lightweight cotton scarf.", 45.0, null, 0, "CS-02", "published", false, Ref(2, "Accessories")),
        Product(3, "Embroidered kurta set", null, 320.0, null, null, "", "draft", false, null),
    )
    private val store = Store(1, "Libaas by Emaan", "libaas", "AED", true, 10.0, 15.0, 300.0, "orders@example.com")

    override suspend fun account() = Account(1, "emaan@example.com", listOf("super-admin"))
    override suspend fun stores() = listOf(store, Store(2, "Bags by Emaan", "bags", "AED", true, 10.0, 15.0, null, null))
    override suspend fun today(storeId: Int?, period: Period): Today {
        val live = orders.filter { it.status != "cancelled" }
        return Today(
            pending = orders.filter { it.status == "pending" }, pendingCount = orders.count { it.status == "pending" },
            orderCount = live.size, sales = live.sumOf { it.subtotal }, average = if (live.isEmpty()) 0.0 else live.sumOf { it.subtotal } / live.size,
            change = if (empty) null else 0.18,
            salesByDay = if (empty) List(7) { 0.0 } else listOf(0.0, 204.0, 0.0, 520.0, 304.0, 204.0, 304.0),
            toShip = orders.count { it.status == "confirmed" }, onTheWay = orders.count { it.status == "shipped" }, delivered = orders.count { it.status == "delivered" },
            currency = "AED", lowStock = products.filter { it.stock != null && it.stock <= 3 },
        )
    }
    override suspend fun orders(storeId: Int?, status: String?, search: String, page: Int) =
        Page(orders.filter { (status == null || it.status == status) && (search.isBlank() || it.customerName.contains(search, true)) }, orders.size, false, 1)
    override suspend fun order(id: Int) = orders.first { it.id == id }
    override suspend fun setOrderStatus(id: Int, status: String) = orders.first { it.id == id }.copy(status = status)
    override suspend fun setPaymentStatus(id: Int, paymentStatus: String) = orders.first { it.id == id }.copy(paymentStatus = paymentStatus)
    override suspend fun products(storeId: Int?, status: String?, search: String, page: Int) =
        Page(products.filter { status == null || it.status == status }, products.size, false, 1)
    override suspend fun product(id: Int) = products.first { it.id == id }
    override suspend fun saveProduct(id: Int?, storeId: Int?, draft: ProductDraft) = products.first()
    override suspend fun setStock(id: Int, stock: Int) = products.first { it.id == id }.copy(stock = stock)
    override suspend fun deleteProduct(id: Int) {}
    override suspend fun uploadImage(bytes: ByteArray, mime: String, name: String, storeId: Int?) = Media(1, null, name)
    override suspend fun categories(storeId: Int?) = if (empty) emptyList() else listOf(Category(1, "Dresses"), Category(2, "Accessories"), Category(3, "Kurtas"))
    override suspend fun saveCategory(id: Int?, storeId: Int?, title: String) = Category(id ?: 9, title)
    override suspend fun deleteCategory(id: Int) {}
    override suspend fun saveSettings(storeId: Int, settings: StoreSettings) = store
}
