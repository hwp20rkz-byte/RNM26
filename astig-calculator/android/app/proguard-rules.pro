# Методы моста вызываются из JavaScript по имени — не переименовывать.
-keepclassmembers class app.opticalc.MainActivity$Bridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
