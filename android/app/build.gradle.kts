plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "mt.marvin.body"
    compileSdk = 34

    defaultConfig {
        applicationId = "mt.marvin.body"
        minSdk = 31
        targetSdk = 34
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        ndk { abiFilters += "arm64-v8a" }
        versionName = "1." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
    }

    signingConfigs {
        create("release") {
            // The keystore is created by the first GitHub build and encrypted with the KS_PASS repository secret.
            storeFile = file("release.p12")
            storeType = "pkcs12"
            storePassword = System.getenv("KS_PASS") ?: ""
            keyAlias = "body"
            keyPassword = System.getenv("KS_PASS") ?: ""
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }
}

dependencies {
    implementation("androidx.core:core:1.13.1")
    // Reads the label photo on the phone itself, no upload.
    implementation("com.google.mlkit:text-recognition:16.0.1")
    // The camera inside the app, which takes the label and pack photos by itself.
    implementation("androidx.camera:camera-camera2:1.3.4")
    implementation("androidx.camera:camera-lifecycle:1.3.4")
    implementation("androidx.camera:camera-view:1.3.4")
    // Google's own barcode screen; needs no camera permission.
    implementation("com.google.android.gms:play-services-code-scanner:16.1.0")
    // Google's own sign-in window, for the PC version.
    implementation("androidx.credentials:credentials:1.3.0")
    implementation("androidx.credentials:credentials-play-services-auth:1.3.0")
    implementation("com.google.android.libraries.identity.googleid:googleid:1.1.1")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}
