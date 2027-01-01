#!/bin/bash
# Tests the built extension in a real, headless GNOME Shell with a home folder and message bus of its own, against the
# mock server of packages/integrations/app-client.
# Usage: test/shell/run.sh <new or empty folder for logs and pictures> [zip]
# Needs gnome-shell 46 or later, gjs, dbus-run-session, dconf and Node 22.18, and the ports 27184 to 27193 free of a
# running Obsidian. Not part of `pnpm test`.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
OUT=$(mkdir -p "$1" && cd "$1" && pwd)
ZIP=$(realpath "${2:-$(ls "$here"/../../dist/*.shell-extension.zip)}")
export OUT ZIP here
mkdir -p "$OUT/home" "$OUT/run"
chmod 700 "$OUT/run"
export HOME=$OUT/home XDG_RUNTIME_DIR=$OUT/run LANG=${LANG:-C.UTF-8} LIBGL_ALWAYS_SOFTWARE=1 NO_AT_BRIDGE=1
export XDG_CURRENT_DESKTOP=GNOME XDG_SESSION_TYPE=wayland GDK_BACKEND=wayland
unset DISPLAY WAYLAND_DISPLAY XDG_DATA_HOME XDG_CONFIG_HOME XDG_CACHE_HOME

exec dbus-run-session -- bash -c '
    # There is no system bus in a container; services that are missing there only cause warnings
    [ -S /run/dbus/system_bus_socket ] || export DBUS_SYSTEM_BUS_ADDRESS=$DBUS_SESSION_BUS_ADDRESS
    gnome-extensions install --force "$ZIP"
    gsettings set org.gnome.shell enabled-extensions "[\"quiet-tasks@cr7pt0gr4ph7.github.io\"]"
    gsettings set org.gnome.shell disable-extension-version-validation false
    gsettings set org.gnome.shell welcome-dialog-last-shown-version 999
    # Stands in for an installed Obsidian: starting it writes the link it was given to a file
    mkdir -p "$HOME/.local/share/applications"
    printf "#!/bin/sh\necho \"\$1\" > \"$OUT/obsidian-started\"\n" > "$HOME/obsidian"
    chmod +x "$HOME/obsidian"
    printf "[Desktop Entry]\nType=Application\nName=Obsidian\nExec=$HOME/obsidian %%u\nMimeType=x-scheme-handler/obsidian;\n" \
        > "$HOME/.local/share/applications/obsidian.desktop"
    update-desktop-database "$HOME/.local/share/applications"
    # drive.js writes commands into the pipe, such as "s" for closing Obsidian
    mkfifo "$OUT/mock"
    exec 3<> "$OUT/mock"
    node "$here/../../../app-client/src/mock/cli.ts" --ask --unfocused <&3 > "$OUT/mock.log" 2>&1 &
    mock=$!
    gnome-shell --headless --unsafe-mode --no-x11 --virtual-monitor 1280x800 > "$OUT/shell.log" 2>&1 &
    shell=$!
    code=0
    timeout 90 gjs -m "$here/drive.js" "$OUT" || code=$?
    kill $shell $mock
    wait $shell $mock || true
    exit $code
'
