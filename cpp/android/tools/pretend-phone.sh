#!/usr/bin/env bash
# Starts a pretend phone, plays the app with taps, saves pictures, and fails when the app crashes or a picture stays empty.
set -euo pipefail
apk=$1 out=$2 app=com.bmtechstudios.pawprintkingdom.next
export ANDROID_AVD_HOME="$HOME/avd"; mkdir -p "$out" "$ANDROID_AVD_HOME"
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules > /dev/null
sudo udevadm control --reload-rules && sudo udevadm trigger --name-match=kvm
bin="$ANDROID_HOME/cmdline-tools/latest/bin" image='system-images;android-34;google_apis;x86_64'
(yes || true) | "$bin/sdkmanager" --licenses > /dev/null || true
"$bin/sdkmanager" --install "$image" emulator platform-tools > /dev/null
echo no | "$bin/avdmanager" create avd -n phone -k "$image" -d pixel_5 --force > /dev/null
"$ANDROID_HOME/emulator/emulator" -avd phone -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 3072 -cores 4 > "$out/phone.log" 2>&1 &
adb="$ANDROID_HOME/platform-tools/adb"
sleep 5; kill -0 $! || { cat "$out/phone.log"; exit 1; }
timeout 300 "$adb" wait-for-device
timeout 300 bash -c "until [ \"\$('$adb' shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')\" = 1 ]; do sleep 3; done"
"$adb" install "$apk"
trap '"$adb" logcat -d > "$out/log.txt" || true' EXIT
picture() { "$adb" exec-out screencap -p > "$out/$1.png"; echo "$1: $(stat -c %s "$out/$1.png") bytes"; test "$(stat -c %s "$out/$1.png")" -gt 60000 || { echo "$1 is an empty picture"; exit 1; }; }
alive() { "$adb" shell pidof "$app" > /dev/null || { echo "The app has stopped: $1"; exit 1; }; }
size=$("$adb" shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1); short=${size%x*} long=${size#*x}
tap() { "$adb" shell input tap $((long * $1 / 100)) $((short * $2 / 100)); }
"$adb" shell settings put secure immersive_mode_confirmations confirmed
sleep 45 # A phone that was just switched on is still busy with itself, and sometimes never shows the first app.
"$adb" shell am start -W -n "$app/com.bmtechstudios.pawprintkingdom.GameActivity"; sleep 25; alive start; picture 1-start
tap 90 92; sleep 6; alive menu; picture 2-setup
tap 54 69; sleep 12; alive play; picture 2-the-game
"$adb" root > /dev/null; sleep 4; timeout 60 "$adb" wait-for-device
"$adb" shell cat "/data/data/$app/files/settings.txt" | tee "$out/settings.txt"; grep -qE '^1( [01]){5} 1(\s|$)' "$out/settings.txt" || { echo "The Play buttons did not work"; exit 1; }
"$adb" shell input keyevent KEYCODE_HOME; sleep 3; "$adb" shell am start -n "$app/com.bmtechstudios.pawprintkingdom.GameActivity"; sleep 8; alive 'coming back'; picture 3-back
"$adb" shell am force-stop "$app"; sleep 2
"$adb" shell am start -W -n "$app/com.bmtechstudios.pawprintkingdom.FinalBattle"; sleep 25; alive battle; picture 4-battle
"$adb" shell input swipe $((long * 12 / 100)) $((short * 78 / 100)) $((long * 12 / 100)) $((short * 55 / 100)) 6000; alive joystick; picture 5-joystick
tap 92 75; sleep 1; tap 92 75; sleep 8; alive attack; picture 6-attack
"$adb" shell input keyevent KEYCODE_BACK; sleep 4; alive 'back button'; picture 7-pause
"$adb" logcat -d > "$out/log.txt"
if grep -E 'raylib.*(ERROR|Failed to compile|Failed to link|No room for shadows|not complete)' "$out/log.txt"; then echo 'The graphics chip refused something'; exit 1; fi
echo 'Played without a crash'
