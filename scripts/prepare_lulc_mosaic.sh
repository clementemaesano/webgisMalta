#!/usr/bin/env bash

set -euo pipefail

SOURCE_DIR="${1:-data/original/LULC}"
DESTINATION_DIR="${2:-data/geoserver/lulc_timeseries}"

mkdir -p "$DESTINATION_DIR"

declare -A PERIOD_DATES=(
    [P1]="0101"
    [P2]="0401"
    [P3]="0701"
    [P4]="1001"
)

found_files=0

for source_file in "$SOURCE_DIR"/Malta_????_P?_*.tif; do
    if [[ ! -f "$source_file" ]]; then
        continue
    fi

    filename="$(basename "$source_file")"

    if [[ "$filename" =~ ^Malta_([0-9]{4})_(P[1-4])_.*\.tif$ ]]; then
        year="${BASH_REMATCH[1]}"
        period="${BASH_REMATCH[2]}"
        month_day="${PERIOD_DATES[$period]}"

        destination_file="$DESTINATION_DIR/Malta_${year}${month_day}.tif"

        echo "$filename"
        echo "  -> $(basename "$destination_file")"

        cp -p "$source_file" "$destination_file"

        found_files=$((found_files + 1))
    else
        echo "Nome non riconosciuto: $filename" >&2
    fi
done

echo
echo "File copiati: $found_files"

if [[ "$found_files" -ne 36 ]]; then
    echo "Attenzione: erano attesi 36 file." >&2
    exit 1
fi
