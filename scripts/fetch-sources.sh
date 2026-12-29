#!/usr/bin/env bash
# Downloads the source texts into data/raw/ (not committed). Versions are pinned
# so a rebuild gives the same web; bump the two commits to take upstream fixes.
set -euo pipefail
STEP_COMMIT=5de0a47f35f0fc13dfe1430d104e5db8a4285f9c
SCROLLMAPPER_COMMIT=59b18c5af5845728c275d5b7178ad0d024172b1f
OPEN_BIBLES_COMMIT=3c3298f0e12b14f279c3080851e07745d8403d0a

cd "$(dirname "$0")/.."
mkdir -p data/raw
STEP="https://raw.githubusercontent.com/STEPBible/STEPBible-Data/$STEP_COMMIT"
TEXTS="https://raw.githubusercontent.com/scrollmapper/bible_databases/$SCROLLMAPPER_COMMIT/formats/json"
OPEN_BIBLES="https://raw.githubusercontent.com/seven1m/open-bibles/$OPEN_BIBLES_COMMIT"
TAGGED="Translators%20Amalgamated%20OT%2BNT"

fetch() { # <file> <url>
  [ -s "data/raw/$1" ] && return
  curl -sfL --retry 3 "$2" -o "data/raw/$1.part"
  mv "data/raw/$1.part" "data/raw/$1"
  echo "fetched $1"
}

for part in Gen-Deu Jos-Est Job-Sng Isa-Mal; do
  fetch "tahot-$part.txt" "$STEP/$TAGGED/TAHOT%20$part%20-%20Translators%20Amalgamated%20Hebrew%20OT%20-%20STEPBible.org%20CC%20BY.txt"
done
for part in Mat-Jhn Act-Rev; do
  fetch "tagnt-$part.txt" "$STEP/$TAGGED/TAGNT%20$part%20-%20Translators%20Amalgamated%20Greek%20NT%20-%20STEPBible.org%20CC-BY.txt"
done
fetch tbesh.txt "$STEP/Lexicons/TBESH%20-%20Translators%20Brief%20lexicon%20of%20Extended%20Strongs%20for%20Hebrew%20-%20STEPBible.org%20CC%20BY.txt"
fetch tbesg.txt "$STEP/Lexicons/TBESG%20-%20Translators%20Brief%20lexicon%20of%20Extended%20Strongs%20for%20Greek%20-%20STEPBible.org%20CC%20BY.txt"
for version in BSB JapBungo; do
  fetch "$version.json" "$TEXTS/$version.json"
done
# These two keep what the study needs: furigana in the Kougo-yaku, "LORD" in the KJV.
fetch kougo.osis.xml "$OPEN_BIBLES/jpn-kougo.osis.xml"
fetch kjv.osis.xml "$OPEN_BIBLES/eng-kjv.osis.xml"
