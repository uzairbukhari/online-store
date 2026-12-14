package app.storeadmin.data

import android.net.Uri
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.File
import java.io.IOException
import java.util.concurrent.TimeUnit

class ApiException(message: String, val code: Int = 0) : Exception(message)

/** The newest published app: its build number and where to download it. */
data class UpdateInfo(val build: Long, val apkUrl: String)

/** Thin client for the Payload REST API behind the store admin. */
class AdminApi(private val session: SessionStore) {
    val json = Json { ignoreUnknownKeys = true; coerceInputValues = true; explicitNulls = false }

    var onUnauthorized: () -> Unit = {}

    private val client = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .writeTimeout(60, TimeUnit.SECONDS)
        .build()

    val baseUrl get() = session.baseUrl

    private fun url(path: String, params: List<Pair<String, String>> = emptyList()) =
        (session.baseUrl + path).toHttpUrl().newBuilder().apply { params.forEach { (k, v) -> addQueryParameter(k, v) } }.build()

    private suspend fun execute(request: Request): String = withContext(Dispatchers.IO) {
        try {
            client.newCall(request).execute().use { response ->
                val body = response.body?.string().orEmpty()
                if (!response.isSuccessful) {
                    // Payload answers an expired sign-in with 403 as well as 401, so a 403 is checked against the account.
                    if (response.code == 401 || (response.code == 403 && signedOut())) onUnauthorized()
                    throw ApiException(errorMessage(body) ?: "Something went wrong (${response.code}).", response.code)
                }
                body
            }
        } catch (e: IOException) {
            throw ApiException("Can't reach the store. Check your internet connection.")
        }
    }

    /** True when the server no longer knows who we are, which means the session ran out. */
    private fun signedOut(): Boolean = try {
        val request = Request.Builder().url(url("/api/users/me")).header("Authorization", "JWT ${session.token.orEmpty()}").build()
        client.newCall(request).execute().use { response ->
            response.code == 401 || (response.isSuccessful && json.parseToJsonElement(response.body?.string().orEmpty()).jsonObject["user"] is kotlinx.serialization.json.JsonNull)
        }
    } catch (e: Exception) { false }

    private fun errorMessage(body: String): String? = runCatching {
        val root = json.parseToJsonElement(body).jsonObject
        val errors = root["errors"] as? JsonArray
        val first = errors?.firstOrNull()?.jsonObject
        val data = (first?.get("data") as? JsonObject)?.get("errors") as? JsonArray
        data?.firstOrNull()?.jsonObject?.get("message")?.jsonPrimitive?.contentOrNull
            ?: first?.get("message")?.jsonPrimitive?.contentOrNull
            ?: root["error"]?.jsonPrimitive?.contentOrNull
            ?: root["message"]?.jsonPrimitive?.contentOrNull
    }.getOrNull()

    private fun authed(builder: Request.Builder) = builder.header("Authorization", "JWT ${session.token}").build()

    suspend fun get(path: String, params: List<Pair<String, String>> = emptyList()): String =
        execute(authed(Request.Builder().url(url(path, params))))

    suspend fun send(method: String, path: String, body: JsonObject? = null, params: List<Pair<String, String>> = emptyList()): String {
        val requestBody = (body ?: JsonObject(emptyMap())).toString().toRequestBody("application/json".toMediaType())
        val builder = Request.Builder().url(url(path, params))
        when (method) {
            "POST" -> builder.post(requestBody)
            "PATCH" -> builder.patch(requestBody)
            "DELETE" -> builder.delete()
            else -> error("Unsupported method $method")
        }
        return execute(authed(builder))
    }

    suspend fun upload(bytes: ByteArray, mime: String, fileName: String, alt: String, tenantId: Int?): Media {
        val data = buildJsonObject {
            put("alt", alt)
            if (tenantId != null) put("tenant", tenantId)
        }.toString()
        val multipart = MultipartBody.Builder().setType(MultipartBody.FORM)
            .addFormDataPart("_payload", data)
            .addFormDataPart("file", fileName, bytes.toRequestBody(mime.toMediaType()))
            .build()
        val raw = execute(authed(Request.Builder().url(url("/api/media")).post(multipart)))
        return json.decodeFromString(Media.serializer(), json.parseToJsonElement(raw).jsonObject["doc"].toString())
    }

    /** Signs in with email and password (works when the server runs on a computer). */
    suspend fun passwordLogin(email: String, password: String): String {
        val body = buildJsonObject { put("email", email); put("password", password) }
        val request = Request.Builder().url(url("/api/users/login"))
            .post(body.toString().toRequestBody("application/json".toMediaType())).build()
        val raw = execute(request)
        return json.parseToJsonElement(raw).jsonObject["token"]?.jsonPrimitive?.contentOrNull
            ?: throw ApiException("Sign-in failed.")
    }

    /** Swaps the one-time code from Google sign-in for a session token. */
    suspend fun redeemAppCode(code: String, verifier: String): String {
        val body = buildJsonObject { put("code", code); put("verifier", verifier) }
        val request = Request.Builder().url(url("/next/auth/app/token"))
            .post(body.toString().toRequestBody("application/json".toMediaType())).build()
        val raw = execute(request)
        return json.parseToJsonElement(raw).jsonObject["token"]?.jsonPrimitive?.contentOrNull
            ?: throw ApiException("Sign-in failed.")
    }

    /** Looks up the newest app on GitHub (the repository is public). Null when it can't be read. */
    suspend fun latestRelease(): UpdateInfo? = withContext(Dispatchers.IO) {
        try {
            val request = Request.Builder().url(app.storeadmin.BuildConfig.UPDATE_URL).header("Accept", "application/vnd.github+json").build()
            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) return@use null
                val root = json.parseToJsonElement(response.body?.string().orEmpty()).jsonObject
                val name = root["name"]?.jsonPrimitive?.contentOrNull.orEmpty()
                val build = Regex("build (\\d+)").find(name)?.groupValues?.get(1)?.toLongOrNull() ?: return@use null
                val asset = (root["assets"] as? JsonArray)
                    ?.map { it.jsonObject }
                    ?.firstOrNull { it["name"]?.jsonPrimitive?.contentOrNull?.endsWith(".apk") == true }
                val url = asset?.get("browser_download_url")?.jsonPrimitive?.contentOrNull ?: return@use null
                UpdateInfo(build, url)
            }
        } catch (e: Exception) {
            null
        }
    }

    /** Saves a file from `url` to `target`, reporting progress from 0 to 1. */
    suspend fun download(url: String, target: File, onProgress: (Float) -> Unit) = withContext(Dispatchers.IO) {
        try {
            client.newCall(Request.Builder().url(url).build()).execute().use { response ->
                if (!response.isSuccessful) throw ApiException("The download failed (${response.code}).")
                val body = response.body ?: throw ApiException("The download failed.")
                val total = body.contentLength()
                body.byteStream().use { input ->
                    target.outputStream().use { output ->
                        val buffer = ByteArray(64 * 1024)
                        var done = 0L
                        while (true) {
                            val read = input.read(buffer)
                            if (read < 0) break
                            output.write(buffer, 0, read)
                            done += read
                            if (total > 0) onProgress(done.toFloat() / total)
                        }
                    }
                }
            }
        } catch (e: IOException) {
            throw ApiException("Can't download the update. Check your internet connection.")
        }
    }

    /** Where Google sign-in starts. `challenge` is the hash of the secret kept on this phone. */
    fun googleSignInUrl(challenge: String): Uri =
        Uri.parse(session.baseUrl + "/next/auth/google").buildUpon().appendQueryParameter("app", challenge).build()

    fun absolute(path: String?): String? = when {
        path.isNullOrBlank() -> null
        path.startsWith("http") -> path
        else -> session.baseUrl + path
    }
}

