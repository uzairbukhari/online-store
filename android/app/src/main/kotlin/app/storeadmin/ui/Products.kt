package app.storeadmin.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import app.storeadmin.data.AdminRepository
import app.storeadmin.data.Product
import coil.compose.AsyncImage
import kotlinx.coroutines.launch

@Composable
fun ProductsScreen(repo: AdminRepository, storeId: Int, currency: String, onOpen: (Int?) -> Unit, refreshKey: Int) {
    var filter by rememberSaveable { mutableStateOf<String?>(null) }
    var query by rememberSaveable { mutableStateOf("") }
    var searchText by rememberSaveable { mutableStateOf("") }
    val products = remember(filter, query, storeId, refreshKey) { mutableStateListOf<Product>() }
    var page by remember(filter, query, storeId, refreshKey) { mutableStateOf(0) }
    var hasMore by remember(filter, query, storeId, refreshKey) { mutableStateOf(true) }
    var loading by remember(filter, query, storeId, refreshKey) { mutableStateOf(false) }
    var error by remember(filter, query, storeId, refreshKey) { mutableStateOf<String?>(null) }
    var refreshing by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    fun loadMore(reset: Boolean = false) {
        if (loading) return
        scope.launch {
            loading = true; error = null
            try {
                val next = if (reset) 1 else page + 1
                val result = repo.products(storeId.takeIf { it > 0 }, filter, query, next)
                if (reset) products.clear()
                products.addAll(result.docs)
                page = next; hasMore = result.hasNextPage
            } catch (e: Exception) { error = e.message ?: "Couldn't load products." }
            loading = false; refreshing = false
        }
    }
    LaunchedEffect(filter, query, storeId, refreshKey) { loadMore(reset = true) }

    Box(Modifier.fillMaxSize()) {
        Column(Modifier.fillMaxSize()) {
            OutlinedTextField(
                value = searchText,
                onValueChange = { searchText = it; if (it.isEmpty()) query = "" },
                modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
                placeholder = { Text("Search name or SKU") },
                leadingIcon = { Icon(Icons.Outlined.Search, null) },
                trailingIcon = { if (searchText.isNotEmpty()) IconButton(onClick = { searchText = ""; query = "" }) { Icon(Icons.Outlined.Close, "Clear search") } },
                singleLine = true,
                keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(imeAction = androidx.compose.ui.text.input.ImeAction.Search),
                keyboardActions = androidx.compose.foundation.text.KeyboardActions(onSearch = { query = searchText.trim() }),
            )
            Row(Modifier.padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(selected = filter == null, onClick = { filter = null }, label = { Text("All") })
                FilterChip(selected = filter == "published", onClick = { filter = "published" }, label = { Text("Published") })
                FilterChip(selected = filter == "draft", onClick = { filter = "draft" }, label = { Text("Drafts") })
            }
            PullToRefreshBox(isRefreshing = refreshing, onRefresh = { refreshing = true; loadMore(reset = true) }, modifier = Modifier.fillMaxSize()) {
                when {
                    products.isEmpty() && loading -> CenterBox { CircularProgressIndicator() }
                    products.isEmpty() && error != null -> MessageState(title = "Couldn't load products", body = error!!, action = "Try again") { loadMore(reset = true) }
                    products.isEmpty() -> MessageState(title = "No products", body = if (query.isNotBlank() || filter != null) "Try another filter or search." else "Tap New product to add your first one.")
                    else -> LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 8.dp, bottom = 96.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(products, key = { it.id }) { product -> ProductRow(product, repo.imageBase, currency) { onOpen(product.id) } }
                        item {
                            when {
                                loading -> Row(Modifier.fillMaxWidth().padding(8.dp), horizontalArrangement = Arrangement.Center) { CircularProgressIndicator() }
                                error != null -> TextButton(onClick = { loadMore() }) { Text("Couldn't load more. Tap to retry") }
                                hasMore -> LaunchedEffect(products.size) { loadMore() }
                            }
                        }
                    }
                }
            }
        }
        ExtendedFloatingActionButton(
            onClick = { onOpen(null) },
            icon = { Icon(Icons.Outlined.Add, null) },
            text = { Text("New product") },
            modifier = Modifier.align(Alignment.BottomEnd).padding(16.dp),
        )
    }
}

@Composable
fun ProductRow(product: Product, imageBase: String, currency: String, onClick: () -> Unit) {
    Card(Modifier.fillMaxWidth().clickable(onClick = onClick), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow)) {
        Row(Modifier.padding(12.dp), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
            Thumb(product.images.firstOrNull()?.url, imageBase, Modifier.size(72.dp))
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(product.title, style = MaterialTheme.typography.titleSmall, maxLines = 2)
                Text(
                    listOfNotNull(product.category?.title, product.sku?.takeIf { it.isNotBlank() }).joinToString(" · "),
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1,
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(money(product.price, currency), style = MaterialTheme.typography.titleSmall)
                    val stock = product.stock
                    Text(
                        when { stock == null -> "In stock"; stock == 0 -> "Sold out"; else -> "$stock left" },
                        style = MaterialTheme.typography.bodySmall,
                        color = if (stock == 0) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            StatusChip(product.status)
        }
    }
}

@Composable
fun Thumb(path: String?, imageBase: String, modifier: Modifier) {
    val url = path?.let { if (it.startsWith("http")) it else imageBase + it }
    Box(modifier.clip(RoundedCornerShape(12.dp)).let { it }, contentAlignment = Alignment.Center) {
        if (url == null) {
            Box(Modifier.matchParentSizeCompat().clip(RoundedCornerShape(12.dp)).background(MaterialTheme.colorScheme.surfaceVariant), contentAlignment = Alignment.Center) {
                Icon(Icons.Outlined.Image, null, tint = MaterialTheme.colorScheme.outline)
            }
        } else {
            AsyncImage(model = url, contentDescription = null, contentScale = ContentScale.Crop, modifier = Modifier.matchParentSizeCompat())
        }
    }
}

private fun Modifier.matchParentSizeCompat(): Modifier = this.fillMaxSize()
