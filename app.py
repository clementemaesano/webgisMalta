from pathlib import Path

import numpy as np
import rasterio
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

LULC_DIR = Path(
    "/usr/share/geoserver/data_dir/data/malta/lulc_timeseries"
)

PERIOD_DATES = {
    "P1": "0101",
    "P2": "0401",
    "P3": "0701",
    "P4": "1001",
}


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/lulc/stats")
def lulc_stats():
    year = request.args.get("year")
    period = request.args.get("period")
    class_code_raw = request.args.get("class_code")

    if (
        not year
        or period not in PERIOD_DATES
        or class_code_raw is None
    ):
        return jsonify({
            "error": "Parametri mancanti"
        }), 400

    try:
        year_int = int(year)
        class_code = int(class_code_raw)
    except ValueError:
        return jsonify({
            "error": "Parametri non validi"
        }), 400

    raster_name = (
        f"Malta_{year_int}{PERIOD_DATES[period]}.tif"
    )

    raster_path = LULC_DIR / raster_name

    if not raster_path.exists():
        return jsonify({
            "error": f"Raster non trovato: {raster_name}"
        }), 404

    with rasterio.open(raster_path) as src:
        data = src.read(1)

        class_pixels = int(
            np.count_nonzero(data == class_code)
        )

        total_pixels = int(data.size)

        pixel_area_m2 = (
            abs(src.transform.a)
            * abs(src.transform.e)
        )

        area_m2 = class_pixels * pixel_area_m2
        area_ha = area_m2 / 10000

        percentage = (
            class_pixels / total_pixels * 100
            if total_pixels
            else 0
        )

    return jsonify({
        "year": year_int,
        "period": period,
        "class_code": class_code,
        "pixel_count": class_pixels,
        "total_pixels": total_pixels,
        "area_m2": area_m2,
        "area_ha": area_ha,
        "percentage": percentage,
    })


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True,
    )