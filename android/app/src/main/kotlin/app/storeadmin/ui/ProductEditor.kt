package app.storeadmin.ui

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.AddAPhoto
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.PhotoCamera
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import app.storeadmin.data.AdminRepository
import app.storeadmin.data.Category
import app.storeadmin.data.Media
import app.storeadmin.data.Product
import app.storeadmin.data.ProductDraft
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream
import java.io.File

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProductEditorScreen(repo: AdminRepository, productId: Int?, storeId: Int, onBack: () -> Unit, onSaved: () -> Unit) {
    val productLoader = rememberLoader(productId) { productId?.let { repo.product(it) } }
    val categories = rememberLoader(storeId) { repo.categories(storeId.takeIf { it > 0 }) }
    val snackbar = remember { SnackbarHostState() }
    var message by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(message) { message?.let { snackbar.showSnackbar(it); message = null } }

    Scaffold(
        snackbarHost = { SnackbarHost(snackbar) },
        topBar = {
            TopAppBar(
                title = { Text(if (productId == null) "New product" else "Edit product") },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, "Back") } },
            )
        },
    ) { padding ->
        Box(Modifier.padding(padding).fillMaxSize()) {
            LoadView(productLoader) { existing ->
                val cats = (categories.state as? Load.Ready)?.value.orEmpty()
                ProductForm(repo, existing, cats, storeId, onSaved, onDeleted = onSaved, report = { message = it })
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ProductForm(
    repo: AdminRepository,
    existing: Product?,
    categories: List<Category>,
    storeId: Int,
    onSaved: () -> Unit,
    onDeleted: () -> Unit,
    report: (String) -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var title by remember { mutableStateOf(existing?.title.orEmpty()) }
    var description by remember { mutableStateOf(existing?.description.orEmpty()) }
    var price by remember { mutableStateOf(existing?.price?.let { trim(it) }.orEmpty()) }
    var was by remember { mutableStateOf(existing?.compareAtPrice?.let { trim(it) }.orEmpty()) }
    var stock by remember { mutableStateOf(existing?.stock?.toString().orEmpty()) }
    var sku by remember { mutableStateOf(existing?.sku.orEmpty()) }
    var published by remember { mutableStateOf(existing?.status == "published") }
    var featured by remember { mutableStateOf(existing?.featured ?: false) }
    var categoryId by remember { mutableStateOf(existing?.category?.id) }
    var sizes by remember { mutableStateOf(existing?.sizes?.joinToString(", ") { it.value }.orEmpty()) }
    val images = remember { mutableStateListOf<Media>().apply { addAll(existing?.images.orEmpty()) } }
    var uploading by remember { mutableStateOf(0) }
    var saving by remember { mutableStateOf(false) }
    var askDelete by remember { mutableStateOf(false) }
    var triedSave by remember { mutableStateOf(false) }
    var menu by remember { mutableStateOf(false) }

    fun upload(uris: List<Uri>) {
        scope.launch {
            uploading += uris.size
            for (uri in uris) {
                try {
                    val (bytes, name) = withContext(Dispatchers.IO) { compress(context, uri) }
                    images.add(repo.uploadImage(bytes, "image/jpeg", name, storeId.takeIf { it > 0 }))
                } catch (e: Exception) { report(e.message ?: "Couldn't upload the photo.") }
                uploading -= 1
            }
        }
    }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.PickMultipleVisualMedia(8)) { upload(it) }
    var cameraUri by remember { mutableStateOf<Uri?>(null) }
    val camera = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { ok -> if (ok) cameraUri?.let { upload(listOf(it)) } }

    val priceValue = price.toDoubleOrNull()
    val wasValue = was.toDoubleOrNull()
    val titleError = triedSave && title.isBlank()
    val priceError = triedSave && priceValue == null
    val wasError = was.isNotBlank() && (wasValue == null || (priceValue != null && wasValue <= priceValue))

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Text("Photos", style = MaterialTheme.typography.titleSmall)
        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            itemsIndexed(images) { index, media ->
                Box {
                    Thumb(media.url, repo.imageBase, Modifier.size(96.dp))
                    IconButton(onClick = { images.removeAt(index) }, modifier = Modifier.align(Alignment.TopEnd).size(32.dp)) {
                        Surface(shape = androidx.compose.foundation.shape.CircleShape, color = MaterialTheme.colorScheme.surface.copy(alpha = 0.85f)) {
                            Icon(Icons.Outlined.Close, "Remove photo", Modifier.padding(4.dp))
                        }
                    }
                    if (index == 0) Text("Main", Modifier.align(Alignment.BottomStart).padding(4.dp), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                }
            }
            if (images.isEmpty() && uploading == 0) item { Text("No photos yet. Add the main photo first.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(vertical = 8.dp)) }
            if (uploading > 0) item { Box(Modifier.size(96.dp), contentAlignment = Alignment.Center) { CircularProgressIndicator() } }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(onClick = { picker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }) {
                Icon(Icons.Outlined.AddAPhoto, null); Text("  Choose photos")
            }
            OutlinedButton(onClick = {
                val file = File(File(context.cacheDir, "photos").apply { mkdirs() }, "shot-${System.currentTimeMillis()}.jpg")
                val uri = FileProvider.getUriForFile(context, "${context.packageName}.files", file)
                cameraUri = uri
                camera.launch(uri)
            }) { Icon(Icons.Outlined.PhotoCamera, null); Text("  Camera") }
        }

        OutlinedTextField(title, { title = it }, label = { Text("Name") }, isError = titleError, supportingText = { if (titleError) Text("Give the product a name") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
        OutlinedTextField(description, { description = it }, label = { Text("Description") }, modifier = Modifier.fillMaxWidth(), minLines = 3)
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            OutlinedTextField(price, { price = it }, label = { Text("Price") }, isError = priceError, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.weight(1f), singleLine = true)
            OutlinedTextField(was, { was = it }, label = { Text("Was price") }, isError = wasError, supportingText = { if (wasError) Text("Must be higher than the price") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.weight(1f), singleLine = true)
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            OutlinedTextField(stock, { stock = it.filter(Char::isDigit) }, label = { Text("Stock") }, supportingText = { Text("Empty = unlimited") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.weight(1f), singleLine = true)
            OutlinedTextField(sku, { sku = it }, label = { Text("SKU") }, modifier = Modifier.weight(1f), singleLine = true)
        }
        ExposedDropdownMenuBox(expanded = menu, onExpandedChange = { menu = it }) {
            OutlinedTextField(
                value = categories.firstOrNull { it.id == categoryId }?.title ?: existing?.category?.title.takeIf { categoryId == existing?.category?.id }.orEmpty(),
                onValueChange = {}, readOnly = true, label = { Text("Category") },
                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(menu) },
                modifier = Modifier.menuAnchor(androidx.compose.material3.MenuAnchorType.PrimaryNotEditable).fillMaxWidth(),
            )
            ExposedDropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                DropdownMenuItem(text = { Text("No category") }, onClick = { categoryId = null; menu = false })
                categories.forEach { c -> DropdownMenuItem(text = { Text(c.title) }, onClick = { categoryId = c.id; menu = false }) }
            }
        }
        OutlinedTextField(sizes, { sizes = it }, label = { Text("Sizes") }, supportingText = { Text("Separate with commas, e.g. S, M, L") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
        if (!existing?.colors.isNullOrEmpty()) {
            Text("Colors: ${existing!!.colors.joinToString { it.name }} (edit these in the web admin)", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) { Text("Published"); Text("Only published products show in the store", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
            Switch(published, { published = it })
        }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) { Text("Featured"); Text("Show on the home page", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
            Switch(featured, { featured = it })
        }

        Button(
            enabled = !saving && uploading == 0,
            modifier = Modifier.fillMaxWidth(),
            onClick = {
                triedSave = true
                if (title.isBlank() || priceValue == null || wasError) return@Button
                scope.launch {
                    saving = true
                    try {
                        repo.saveProduct(
                            existing?.id, storeId.takeIf { it > 0 },
                            ProductDraft(
                                title.trim(), description.trim(), priceValue, wasValue.takeIf { it != null && !wasError },
                                stock.toIntOrNull(), sku.trim(), if (published) "published" else "draft", featured, categoryId,
                                sizes.split(',').map { it.trim() }.filter { it.isNotEmpty() }, images.map { it.id },
                            ),
                        )
                        onSaved()
                    } catch (e: Exception) { report(e.message ?: "Couldn't save the product.") }
                    saving = false
                }
            },
        ) { Text(if (saving) "Saving…" else "Save product") }
        if (existing != null) TextButton(onClick = { askDelete = true }, modifier = Modifier.fillMaxWidth()) { Text("Delete product", color = MaterialTheme.colorScheme.error) }
    }

    if (askDelete && existing != null) {
        AlertDialog(
            onDismissRequest = { askDelete = false },
            title = { Text("Delete ${existing.title}?") },
            text = { Text("This removes the product from your store for good. To hide it instead, turn off Published.") },
            confirmButton = { TextButton(onClick = { askDelete = false; scope.launch { try { repo.deleteProduct(existing.id); onDeleted() } catch (e: Exception) { report(e.message ?: "Couldn't delete.") } } }) { Text("Delete") } },
            dismissButton = { TextButton(onClick = { askDelete = false }) { Text("Keep") } },
        )
    }
}

private fun trim(value: Double) = if (value % 1.0 == 0.0) value.toLong().toString() else value.toString()

/** Shrinks a photo to at most 1600 px on the long side and turns it upright, so uploads stay quick on mobile data. */
private fun compress(context: Context, uri: Uri): Pair<ByteArray, String> {
    val resolver = context.contentResolver
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
    var sample = 1
    while (maxOf(bounds.outWidth, bounds.outHeight) / sample > 3200) sample *= 2
    val bitmap = resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = sample }) }
        ?: error("Couldn't read that photo.")
    val orientation = resolver.openInputStream(uri)?.use {
        runCatching { android.media.ExifInterface(it).getAttributeInt(android.media.ExifInterface.TAG_ORIENTATION, android.media.ExifInterface.ORIENTATION_NORMAL) }.getOrNull()
    } ?: android.media.ExifInterface.ORIENTATION_NORMAL
    val matrix = android.graphics.Matrix()
    when (orientation) {
        android.media.ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
        android.media.ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
        android.media.ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
    }
    val scale = 1600f / maxOf(bitmap.width, bitmap.height)
    if (scale < 1f) matrix.postScale(scale, scale)
    val scaled = if (matrix.isIdentity) bitmap else Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
    val out = ByteArrayOutputStream()
    scaled.compress(Bitmap.CompressFormat.JPEG, 85, out)
    return out.toByteArray() to "product-${System.currentTimeMillis()}.jpg"
}
