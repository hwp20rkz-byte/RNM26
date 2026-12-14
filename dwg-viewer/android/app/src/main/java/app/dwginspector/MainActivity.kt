package app.dwginspector

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.OpenableColumns
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.FileProvider
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import org.json.JSONObject
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors

/**
 * Оболочка: WebView с локальным веб-приложением (просмотр DWG, проверка, экспорт PDF).
 * Страница грузится с https://appassets.androidplatform.net/assets/ — у неё обычный origin,
 * поэтому работают модули, Worker, WebAssembly и IndexedDB без ослабления настроек безопасности.
 */
class MainActivity : ComponentActivity() {

    private lateinit var web: WebView
    private val io = Executors.newSingleThreadExecutor()

    /** Входящие файлы, отданные странице по адресу /incoming/<id>. */
    private val incoming = ConcurrentHashMap<String, File>()

    /** Исходящие файлы, которые страница передаёт кусками base64. */
    private class Outgoing(val file: File, val name: String, val mime: String)
    private val outgoing = ConcurrentHashMap<String, Outgoing>()
    private var pendingSave: Outgoing? = null

    private var pageReady = false
    private var pendingUri: Uri? = null
    private var chooserCallback: ValueCallback<Array<Uri>>? = null

    private val openDocument = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) deliver(uri)
    }

    private val fileChooser = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        chooserCallback?.onReceiveValue(if (uri != null) arrayOf(uri) else null)
        chooserCallback = null
    }

    private val createDocument = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { res ->
        val out = pendingSave
        pendingSave = null
        val uri = res.data?.data
        if (out == null || uri == null) return@registerForActivityResult
        io.execute {
            val ok = runCatching {
                contentResolver.openOutputStream(uri, "w")!!.use { os -> FileInputStream(out.file).use { it.copyTo(os) } }
            }.isSuccess
            runOnUiThread { toast(getString(if (ok) R.string.saved else R.string.save_failed)) }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        web = WebView(this)
        setContentView(web)

        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .addPathHandler("/incoming/") { path ->
                val f = incoming[path.substringBefore('?')]
                if (f == null || !f.exists()) null
                else WebResourceResponse("application/octet-stream", null, FileInputStream(f))
            }
            .build()

        with(web.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            mediaPlaybackRequiresUserGesture = true
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            textZoom = 100
        }
        web.webViewClient = object : WebViewClientCompat() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                val r = loader.shouldInterceptRequest(request.url) ?: return null
                // WebAssembly.instantiateStreaming требует правильный тип
                if (request.url.path?.endsWith(".wasm") == true) r.mimeType = "application/wasm"
                if (request.url.path?.endsWith(".mjs") == true || request.url.path?.endsWith(".js") == true) r.mimeType = "text/javascript"
                return r
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                // внешние ссылки — в браузер, приложение не уходит со своей страницы
                if (request.url.host == "appassets.androidplatform.net") return false
                runCatching { startActivity(Intent(Intent.ACTION_VIEW, request.url)) }
                return true
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView, cb: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                chooserCallback?.onReceiveValue(null)
                chooserCallback = cb
                return try { fileChooser.launch(arrayOf("*/*")); true } catch (e: ActivityNotFoundException) { chooserCallback = null; false }
            }
        }
        web.addJavascriptInterface(Bridge(), "AndroidHost")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                // сначала закрываем панели/инструменты на странице
                web.evaluateJavascript("window.app && window.app.handleBack ? window.app.handleBack() : false") { handled ->
                    if (handled != "true") { isEnabled = false; onBackPressedDispatcher.onBackPressed(); isEnabled = true }
                }
            }
        })

        if (savedInstanceState == null) web.loadUrl("https://appassets.androidplatform.net/assets/index.html")
        else web.restoreState(savedInstanceState)
        handleIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleIntent(intent)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onDestroy() {
        web.destroy()
        io.shutdown()
        super.onDestroy()
    }

    private fun handleIntent(intent: Intent?) {
        val uri = when (intent?.action) {
            Intent.ACTION_VIEW -> intent.data
            else -> null
        } ?: return
        if (pageReady) deliver(uri) else pendingUri = uri
    }

    /** Копирует выбранный документ во временный файл и сообщает странице его адрес. */
    private fun deliver(uri: Uri) {
        io.execute {
            try {
                val name = displayName(uri)
                val dir = File(cacheDir, "incoming").apply { mkdirs() }
                dir.listFiles()?.forEach { it.delete() } // держим только текущий файл
                val id = UUID.randomUUID().toString()
                val f = File(dir, id)
                contentResolver.openInputStream(uri)!!.use { input -> FileOutputStream(f).use { input.copyTo(it) } }
                incoming.clear()
                incoming[id] = f
                val js = "window.onHostFile && window.onHostFile(${JSONObject.quote(name)}, ${JSONObject.quote("https://appassets.androidplatform.net/incoming/$id")})"
                runOnUiThread { web.evaluateJavascript(js, null) }
            } catch (e: Exception) {
                runOnUiThread { toast("${getString(R.string.open_failed)}: ${e.message}") }
            }
        }
    }

    private fun displayName(uri: Uri): String {
        if (uri.scheme == "content") {
            contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
                if (c.moveToFirst()) c.getString(0)?.let { return it }
            }
        }
        return uri.lastPathSegment?.substringAfterLast('/') ?: "drawing.dwg"
    }

    private fun toast(msg: String) = Toast.makeText(this, msg, Toast.LENGTH_SHORT).show()

    private fun finishOutgoing(out: Outgoing, action: String) {
        if (action == "share") {
            val uri = FileProvider.getUriForFile(this, "$packageName.files", out.file)
            val send = Intent(Intent.ACTION_SEND).apply {
                type = out.mime
                putExtra(Intent.EXTRA_STREAM, uri)
                putExtra(Intent.EXTRA_SUBJECT, out.name)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            startActivity(Intent.createChooser(send, getString(R.string.share_title)))
        } else {
            pendingSave = out
            val create = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = out.mime
                putExtra(Intent.EXTRA_TITLE, out.name)
            }
            createDocument.launch(create)
        }
    }

    /** Методы, доступные странице как window.AndroidHost. Вызываются из потока JavaBridge. */
    inner class Bridge {
        @JavascriptInterface
        fun ready() {
            runOnUiThread {
                pageReady = true
                pendingUri?.let { deliver(it) }
                pendingUri = null
            }
        }

        @JavascriptInterface
        fun openDocument() {
            runOnUiThread { openDocument.launch(arrayOf("*/*")) }
        }

        @JavascriptInterface
        fun beginFile(name: String, mime: String): String {
            val dir = File(cacheDir, "export").apply { mkdirs() }
            val safe = name.replace(Regex("[\\\\/:*?\"<>|]"), "_").take(120)
            val id = UUID.randomUUID().toString()
            val f = File(dir, safe)
            f.delete()
            outgoing[id] = Outgoing(f, safe, mime)
            return id
        }

        @JavascriptInterface
        fun appendFile(id: String, base64: String) {
            val out = outgoing[id] ?: return
            FileOutputStream(out.file, true).use { it.write(Base64.decode(base64, Base64.DEFAULT)) }
        }

        @JavascriptInterface
        fun finishFile(id: String, action: String) {
            val out = outgoing.remove(id) ?: return
            runOnUiThread { finishOutgoing(out, action) }
        }

        @JavascriptInterface
        fun toast(msg: String) {
            runOnUiThread { this@MainActivity.toast(msg) }
        }
    }
}
