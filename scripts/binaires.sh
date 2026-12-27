#!/bin/sh
# Met l'exécutable de l'outil dans bin/ (à inclure par « . ./scripts/binaires.sh » depuis la racine).
# Avec cargo sur le poste : compilé ici, toujours à jour avec les sources.
# Sinon : téléchargé depuis GitHub (publication « binaires », compilée par la CI à chaque
# envoi sur main), une fois par version : bin/commit dit de quelle version il vient.
# TOOTH_DEPOT : un autre dépôt que celui de GitHub (essais de la CI, sur un faux serveur local).
DEPOT_BINAIRES="${TOOTH_DEPOT:-https://github.com/pilou33620/tooth_dentaire}/releases/download/binaires"

# L'archive téléchargée doit avoir l'empreinte SHA-256 publiée avec elle : tronquée ou altérée en
# route, elle est refusée. (L'empreinte vient du même dépôt : elle ne protège pas d'un compte volé.)
empreinte_juste() {
  if command -v sha256sum >/dev/null 2>&1; then recu=$(sha256sum bin/.archive); else recu=$(shasum -a 256 bin/.archive); fi
  [ -n "$recu" ] && [ "${recu%% *}" = "$(cat bin/.empreinte)" ] && return 0
  echo "  [!] Empreinte de l'archive incorrecte : archive refusée."
  return 1
}

# L'archive est décompressée à part, puis installée : l'exécutable d'abord, « commit » en dernier.
# Si l'exécutable ne peut pas être remplacé, bin/commit garde l'ancienne version et le
# téléchargement est refait au prochain lancement (avant : « commit » neuf, exécutable ancien).
installer_archive() {
  rm -rf bin/.neuf && mkdir bin/.neuf && tar -xzf bin/.archive -C bin/.neuf || return 1
  for f in bin/.neuf/*; do
    [ "$(basename "$f")" = commit ] || mv -f "$f" bin/ || return 1
  done
  mv -f bin/.neuf/commit bin/commit
}

obtenir_binaires() {
  # copie de production (archive tooth-prod, sans les sources) : l'exécutable est déjà là
  if [ ! -f Cargo.toml ] && [ -x bin/tooth ]; then return 0; fi
  mkdir -p bin
  if command -v cargo >/dev/null 2>&1; then
    cargo build --release -p tooth --bins || return 1
    for f in target/release/*; do
      if [ -f "$f" ] && [ -x "$f" ]; then
        # copie puis renommage : un exécutable en cours d'usage ne se réécrit pas
        cp "$f" "bin/.neuf" && mv -f "bin/.neuf" "bin/$(basename "$f")"
      fi
    done
    return 0
  fi
  ici=$(git rev-parse HEAD 2>/dev/null)
  if [ -x bin/tooth ] && [ -n "$ici" ] && [ "$(cat bin/commit 2>/dev/null)" = "$ici" ]; then
    return 0
  fi
  case "$(uname -s)" in Linux) os=linux ;; Darwin) os=macos ;; *) os=inconnu ;; esac
  case "$(uname -m)" in x86_64|amd64) cpu=x86_64 ;; aarch64|arm64) cpu=aarch64 ;; *) cpu=inconnu ;; esac
  echo "  Téléchargement de tooth ($os-$cpu)..."
  archive="tooth-$os-$cpu.tar.gz"
  if curl -fsSL -o bin/.archive "$DEPOT_BINAIRES/$archive" \
     && curl -fsSL -o bin/.empreinte "$DEPOT_BINAIRES/$archive.sha256" \
     && empreinte_juste && installer_archive; then
    rm -rf bin/.archive bin/.empreinte bin/.neuf
    return 0
  fi
  rm -rf bin/.archive bin/.empreinte bin/.neuf
  if [ -x bin/tooth ]; then
    echo "  [!] Téléchargement impossible : on garde l'exécutable déjà présent."
    return 0
  fi
  echo "[X] Pas d'exécutable pour ce poste ($os-$cpu) et téléchargement impossible."
  echo "    Installer Rust (https://rustup.rs) puis relancer : il sera compilé ici."
  return 1
}
