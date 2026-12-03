#!/usr/bin/env bash
# npm run service:install | service:uninstall | service:status | service:logs | service:restart
set -e
NAME=scarlett-polycheira-bot
DIR="$(cd "$(dirname "$0")/.." && pwd)"
UNITS="$HOME/.config/systemd/user"
case "$1" in
  install)
    mkdir -p "$UNITS"
    sed -e "s#__PROJECT_DIR__#$DIR#g" -e "s#__NODE__#$(command -v node)#g" "$DIR/deploy/$NAME.service" > "$UNITS/$NAME.service"
    systemctl --user daemon-reload
    systemctl --user enable --now "$NAME"
    echo "Instalado e iniciado."
    ;;
  uninstall) systemctl --user disable --now "$NAME" || true; rm -f "$UNITS/$NAME.service"; systemctl --user daemon-reload ;;
  status) systemctl --user status "$NAME" --no-pager ;;
  logs) journalctl --user -u "$NAME" -f ;;
  restart) systemctl --user restart "$NAME" ;;
  *) echo "Uso: $0 install|uninstall|status|logs|restart"; exit 1 ;;
esac
