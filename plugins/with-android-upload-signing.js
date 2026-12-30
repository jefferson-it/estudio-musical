const { withAppBuildGradle } = require('@expo/config-plugins');

module.exports = function withAndroidUploadSigning(config) {
  return withAppBuildGradle(config, (config) => {
    let contents = config.modResults.contents;

    if (!contents.includes('flavorDimensions "distribution"')) {
      const anchor = /    }\n    signingConfigs \{/;
      if (!anchor.test(contents)) throw new Error('Generated defaultConfig/signingConfigs boundary not found.');
      contents = contents.replace(anchor, `    }
    flavorDimensions "distribution"
    productFlavors {
        play {
            dimension "distribution"
        }
        qa {
            dimension "distribution"
            applicationIdSuffix ".teste"
        }
    }
    signingConfigs {`);
    }

    if (!contents.includes('def uploadSigningReady')) {
      const pattern = /    signingConfigs \{\n        debug \{[\s\S]*?\n        \}\n    \}\n    buildTypes \{/;
      const replacement = `    def uploadSigningReady = [
        'STUDIO_MUSIC_UPLOAD_STORE_FILE', 'STUDIO_MUSIC_UPLOAD_STORE_PASSWORD',
        'STUDIO_MUSIC_UPLOAD_KEY_ALIAS', 'STUDIO_MUSIC_UPLOAD_KEY_PASSWORD'
    ].every { findProperty(it) }
    if (!uploadSigningReady && gradle.startParameter.taskNames.any { it.toLowerCase().contains('playrelease') }) {
        throw new GradleException('Studio Music upload signing credentials are not configured.');
    }

    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
        upload {
            if (uploadSigningReady) {
                storeFile file(findProperty('STUDIO_MUSIC_UPLOAD_STORE_FILE'))
                storePassword findProperty('STUDIO_MUSIC_UPLOAD_STORE_PASSWORD')
                keyAlias findProperty('STUDIO_MUSIC_UPLOAD_KEY_ALIAS')
                keyPassword findProperty('STUDIO_MUSIC_UPLOAD_KEY_PASSWORD')
            }
        }
    }
    buildTypes {`;
      if (!pattern.test(contents)) throw new Error('Generated signingConfigs block not found.');
      contents = contents.replace(pattern, replacement);
    }

    const releaseStart = contents.indexOf('        release {');
    const debugSigning = '            signingConfig signingConfigs.debug';
    const signingPosition = contents.indexOf(debugSigning, releaseStart);
    if (releaseStart < 0 || signingPosition < 0) {
      if (!contents.includes('signingConfig signingConfigs.upload')) {
        throw new Error('Generated release signing block not found.');
      }
    } else {
      contents = contents.slice(0, signingPosition) +
        `            signingConfig uploadSigningReady ? signingConfigs.upload : signingConfigs.debug` +
        contents.slice(signingPosition + debugSigning.length);
    }

    if (!contents.includes('Studio Music upload signing credentials are not configured.')) {
      const buildTypesEnd = /    buildTypes \{[\s\S]*?\n    \}\n    packagingOptions \{/;
      const guard = `    android.applicationVariants.all { variant ->
        if (variant.buildType.name == 'release' && variant.flavorName == 'play' && !uploadSigningReady) {
            throw new GradleException('Studio Music upload signing credentials are not configured.');
        }
    }
    packagingOptions {`;
      if (!buildTypesEnd.test(contents)) throw new Error('Generated buildTypes/packagingOptions boundary not found.');
      contents = contents.replace(buildTypesEnd, (match) => match.replace('    packagingOptions {', guard));
    }

    config.modResults.contents = contents;
    return config;
  });
};
