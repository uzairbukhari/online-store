package app.storeadmin.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.storeadmin.data.AdminRepository
import app.storeadmin.data.Category
import kotlinx.coroutines.launch

@Composable
fun CategoriesScreen(repo: AdminRepository, storeId: Int, canCreate: Boolean = true, onNeedStore: () -> Unit = {}) {
    val loader = rememberLoader(storeId) { repo.categories(storeId.takeIf { it > 0 }) }
    val scope = rememberCoroutineScope()
    var editing by remember { mutableStateOf<Category?>(null) }
    var adding by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf<Category?>(null) }
    var error by remember { mutableStateOf<String?>(null) }

    Box(Modifier.fillMaxSize()) {
        PullToRefreshBox(isRefreshing = loader.refreshing, onRefresh = { loader.reload() }, modifier = Modifier.fillMaxSize()) {
            LoadView(loader) { categories ->
                if (categories.isEmpty()) MessageState(title = "No categories yet", body = "Add one to group your products.")
                else LazyColumn(contentPadding = PaddingValues(bottom = 88.dp), verticalArrangement = Arrangement.spacedBy(0.dp)) {
                    items(categories, key = { it.id }) { category ->
                        ListItem(
                            headlineContent = { Text(category.title) },
                            trailingContent = { IconButton(onClick = { deleting = category }) { Icon(Icons.Outlined.Delete, "Delete ${category.title}") } },
                            modifier = Modifier.clickable { editing = category },
                        )
                    }
                }
            }
        }
        FloatingActionButton(onClick = { if (canCreate) adding = true else onNeedStore() }, modifier = Modifier.align(Alignment.BottomEnd).padding(16.dp)) { Icon(Icons.Outlined.Add, "Add category") }
        if (error != null) Text(error!!, Modifier.align(Alignment.BottomStart).padding(16.dp), color = androidx.compose.material3.MaterialTheme.colorScheme.error)
    }

    if (adding || editing != null) {
        var title by remember(editing) { mutableStateOf(editing?.title.orEmpty()) }
        AlertDialog(
            onDismissRequest = { adding = false; editing = null },
            title = { Text(if (editing == null) "New category" else "Rename category") },
            text = { OutlinedTextField(title, { title = it }, label = { Text("Name") }, singleLine = true) },
            confirmButton = {
                TextButton(enabled = title.isNotBlank(), onClick = {
                    val target = editing
                    adding = false; editing = null
                    scope.launch {
                        try { repo.saveCategory(target?.id, storeId.takeIf { it > 0 }, title.trim()); error = null; loader.reload() } catch (e: Exception) { error = e.message }
                    }
                }) { Text("Save") }
            },
            dismissButton = { TextButton(onClick = { adding = false; editing = null }) { Text("Cancel") } },
        )
    }
    deleting?.let { category ->
        AlertDialog(
            onDismissRequest = { deleting = null },
            title = { Text("Delete ${category.title}?") },
            text = { Text("Products in this category keep existing but lose their category.") },
            confirmButton = {
                TextButton(onClick = {
                    deleting = null
                    scope.launch { try { repo.deleteCategory(category.id); error = null; loader.reload() } catch (e: Exception) { error = e.message } }
                }) { Text("Delete") }
            },
            dismissButton = { TextButton(onClick = { deleting = null }) { Text("Keep") } },
        )
    }
}
