# kotlinx.serialization
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.**
-keepclassmembers class **$$serializer { *; }
-keepclasseswithmembers class com.snailsploit.claudered.data.model.** {
    *** Companion;
}
-keep,includedescriptorclasses class com.snailsploit.claudered.data.model.**$$serializer { *; }
-keepclassmembers class com.snailsploit.claudered.data.model.** {
    kotlinx.serialization.KSerializer serializer(...);
}
-keepclasseswithmembers class com.snailsploit.claudered.data.backup.** {
    *** Companion;
}
-keep,includedescriptorclasses class com.snailsploit.claudered.data.backup.**$$serializer { *; }
-keepclassmembers class com.snailsploit.claudered.data.backup.** {
    kotlinx.serialization.KSerializer serializer(...);
}

# Room
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-dontwarn androidx.room.paging.**
