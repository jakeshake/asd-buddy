"""Point the generated Android project's release build at the upload keystore (read from env vars)."""
import pathlib, re, sys

p = pathlib.Path('android/app/build.gradle')
s = p.read_text()
if 'signingConfigs.release' in s:
    sys.exit(0)
s = s.replace(
    "    signingConfigs {\n        debug {",
    "    signingConfigs {\n        release {\n            storeFile file(System.getenv('UPLOAD_KEYSTORE_PATH') ?: 'upload.keystore')\n"
    "            storePassword System.getenv('UPLOAD_STORE_PASSWORD')\n            keyAlias System.getenv('UPLOAD_KEY_ALIAS')\n"
    "            keyPassword System.getenv('UPLOAD_KEY_PASSWORD')\n        }\n        debug {",
    1,
)
s, n = re.subn(r"(release \{\n(?:\s*//.*\n)*\s*)signingConfig signingConfigs\.debug", r"\1signingConfig signingConfigs.release", s, count=1)
if n != 1:
    sys.exit('could not find the release signingConfig line')
p.write_text(s)
