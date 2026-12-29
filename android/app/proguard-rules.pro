# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Preserve metadata & readable crash stack traces under minifyEnabled true
-keepattributes SourceFile,LineNumberTable,Signature,*Annotation*,InnerClasses,EnclosingMethod

# Capacitor core, annotations & JS bridge reflection
-keep @com.getcapacitor.annotation.CapacitorPlugin public class * { *; }
-keep @com.getcapacitor.annotation.PluginMethod public class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod <methods>;
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.getcapacitor.** { *; }

# @capgo/capacitor-updater plugin reflection & native classes
-keep class ee.forgr.capacitor_updater.** { *; }
-keep class io.capgo.** { *; }

# App launcher activity
-keep class com.feanorgames.blockinjam.MainActivity { *; }

-dontwarn com.getcapacitor.**
-dontwarn ee.forgr.capacitor_updater.**
