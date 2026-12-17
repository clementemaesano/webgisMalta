# WebGIS Malta

WebGIS 3D per esplorare la serie storica di uso e copertura del suolo (Land Use and Land Cover, LULC) a Malta. La serie comprende 36 raster GeoTIFF trimestrali dal 2017 al 2025.

Seleziona un anno, un trimestre e una classe, quindi premi **Mostra** per aggiornare la mappa. Puoi visualizzare tutte le classi insieme oppure selezionare un codice da 0 a 5 per consultare anche il conteggio dei pixel, la superficie in ettari e la percentuale sul raster.

| Periodo | Mesi | Data inviata al WMS |
| --- | --- | --- |
| P1 | Gennaio–marzo | `AAAA-01-01` |
| P2 | Aprile–giugno | `AAAA-04-01` |
| P3 | Luglio–settembre | `AAAA-07-01` |
| P4 | Ottobre–dicembre | `AAAA-10-01` |

## Come funziona

Il browser carica CesiumJS 1.130 da CDN e usa Cesium ion per il terreno 3D. GeoServer pubblica la serie LULC via WMS con filtro temporale. Flask serve l'interfaccia e calcola le statistiche leggendo la prima banda del GeoTIFF con Rasterio e NumPy.

## Avvio in locale

Servono Python 3, GeoServer con supporto ImageMosaic, un token Cesium ion e una connessione a Internet per caricare CesiumJS e il terreno.

### 1. Configura GeoServer

1. Crea un workspace chiamato `malta`.
2. Rendi accessibile a GeoServer la cartella [data/geoserver/lulc_timeseries/](data/geoserver/lulc_timeseries/), compresi i GeoTIFF, `indexer.properties` e `timeregex.properties`.
3. Crea uno store raster **ImageMosaic** puntando a quella cartella e pubblica il layer come `malta:lulc_timeseries`.
4. Nella scheda **Dimensions** del layer, abilita **Time**. La configurazione ImageMosaic estrae la data dal nome del file e la registra nell'attributo `ingestion`.
5. Crea e associa al layer lo stile raster `lulc_all` per tutte le classi e gli stili `lulc_only_0`–`lulc_only_5` per isolare i singoli codici. Gli stili vanno configurati in GeoServer.
6. Verifica che il WMS risponda su `http://localhost:8080/geoserver/malta/wms` e che consenta le richieste dall'origine di Flask (`http://127.0.0.1:5000`). Se GeoServer usa un URL diverso, aggiorna il provider WMS in [static/app.js](static/app.js).

Per la configurazione del mosaico, consulta il [tutorial ImageMosaic per serie temporali](https://docs.geoserver.org/stable/en/user/tutorials/imagemosaic_timeseries/imagemosaic_timeseries/) e la [guida al parametro TIME del WMS](https://docs.geoserver.org/stable/en/user/services/wms/time/).

### 2. Configura e avvia Flask

In [app.py](app.py), imposta `LULC_DIR` sulla cartella dei GeoTIFF visibile al processo Flask. Il codice punta a `/usr/share/geoserver/data_dir/data/malta/lulc_timeseries`. Se avvii Flask dalla radice del progetto e usi i dati locali, puoi impostare `LULC_DIR = Path("data/geoserver/lulc_timeseries")`.

Per la prova locale, imposta il tuo token Cesium ion in `Cesium.Ion.defaultAccessToken` in [static/app.js](static/app.js). Dalla radice del progetto, esegui:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install Flask numpy rasterio
python app.py
```

Apri [WebGIS Malta in locale](http://127.0.0.1:5000). Il comando avvia il server di sviluppo Flask con il debug attivo.

## API delle statistiche

`GET /api/lulc/stats` accetta `year`, `period` (`P1`–`P4`) e `class_code` (codice intero). Esempio per la classe 2 nel secondo trimestre del 2020:

```bash
curl 'http://127.0.0.1:5000/api/lulc/stats?year=2020&period=P2&class_code=2'
```

La risposta JSON contiene `year`, `period`, `class_code`, `pixel_count`, `total_pixels`, `area_m2`, `area_ha` e `percentage`. La percentuale usa come denominatore tutti i pixel del raster, inclusi eventuali NoData. Il calcolo della superficie assume pixel di un raster senza rotazione e con unità in metri.

## Dati e struttura del progetto

| Percorso | Contenuto |
| --- | --- |
| [app.py](app.py) | Applicazione Flask e API delle statistiche |
| [templates/](templates/) e [static/](static/) | Interfaccia HTML, JavaScript e CSS |
| [data/original/LULC/](data/original/LULC/) | GeoTIFF sorgente, con anno e periodo nel nome |
| [data/geoserver/lulc_timeseries/](data/geoserver/lulc_timeseries/) | Raster rinominati come `Malta_AAAAMMGG.tif` e configurazione ImageMosaic |
| [scripts/prepare_lulc_mosaic.sh](scripts/prepare_lulc_mosaic.sh) | Copia e rinomina i 36 GeoTIFF sorgente per GeoServer |

I raster per GeoServer sono già presenti nella cartella di progetto. Per rigenerarli a partire dagli originali, usa Bash 4 o successivo dalla radice del progetto:

```bash
bash scripts/prepare_lulc_mosaic.sh
```

## Prima di pubblicare su GitHub

- Rimuovi da `static/app.js` il token Cesium ion attualmente incorporato prima del primo commit. Per una mappa pubblica usa un token destinato al browser, con i permessi necessari e limitato agli URL dell'applicazione.
- Escludi gli ambienti virtuali locali (`venv/` e `.venv/`) e le cache Python (`__pycache__/`).
- Verifica la licenza del codice e i diritti di redistribuzione dei GeoTIFF. Se puoi pubblicare i raster, documentane fonte, licenza e attribuzione nella repository.
