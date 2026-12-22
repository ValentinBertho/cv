#!/usr/bin/env bash
# Compile la classe VdotEngine d'origine, sans la modifier, et écrit ses résultats
# dans tests/vdot-reference.json. À relancer si le moteur change dans DARI Lab.
#
#   scripts/vdot/generer-reference.sh ../coach-app
set -euo pipefail
depot=${1:?"chemin du dépôt coach-app"}
ici=$(cd "$(dirname "$0")" && pwd)
source="$depot/back/src/main/java/com/coachrun/engine"
travail=$(mktemp -d)
trap 'rm -rf "$travail"' EXIT

# Seule dépendance de la classe : l'annotation @Component de Spring, sans effet ici.
mkdir -p "$travail/src/org/springframework/stereotype"
echo 'package org.springframework.stereotype; public @interface Component { String value() default ""; }' \
  > "$travail/src/org/springframework/stereotype/Component.java"

javac -d "$travail/classes" "$travail"/src/org/springframework/stereotype/Component.java \
  "$source/VdotEngine.java" "$source/PaceUtil.java" "$ici/Reference.java"
java -cp "$travail/classes" Reference > "$ici/../../tests/vdot-reference.json"
echo "Référence écrite depuis $(git -C "$depot" log -1 --format='%h du %cs')."
