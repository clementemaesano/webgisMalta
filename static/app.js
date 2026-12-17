console.log("app.js caricato correttamente");

Cesium.Ion.defaultAccessToken =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJmYWUxOGMyYS03ODRkLTQwNDQtODFiNC1mZGI1OWI0YTQwYzUiLCJpZCI6MjA2MzAxLCJpYXQiOjE3NTgxOTE2NTB9.txMIc-nIANJWDGSX35LfHKV0PvW7AK84nKyd-l0SsjU";

const viewer = new Cesium.Viewer("cesiumContainer", {
  animation: false,
  timeline: false,
  geocoder: true,
  homeButton: true,
  sceneModePicker: true,
  baseLayerPicker: true,
  fullscreenButton: true,
  navigationHelpButton: true,
  infoBox: true,
  selectionIndicator: false,
  terrain: Cesium.Terrain.fromWorldTerrain(),
});

let currentLayer = null;

function periodToDate(year, period) {
  const periodDates = {
    P1: `${year}-01-01`,
    P2: `${year}-04-01`,
    P3: `${year}-07-01`,
    P4: `${year}-10-01`,
  };

  return periodDates[period];
}

function classToStyle(lulcClass) {
  if (lulcClass === "all") {
    return "lulc_all";
  }

  return `lulc_only_${lulcClass}`;
}

async function updateStats(year, period, lulcClass) {
  const statsPanel = document.getElementById("statsPanel");

  if (lulcClass === "all") {
    statsPanel.innerHTML = `
      <strong>${year} - ${period}</strong><br>
      Tutte le classi visualizzate.
    `;

    return;
  }

  statsPanel.textContent = "Calcolo statistiche...";

  const url =
    `/api/lulc/stats?year=${encodeURIComponent(year)}` +
    `&period=${encodeURIComponent(period)}` +
    `&class_code=${encodeURIComponent(lulcClass)}`;

  console.log("Richiesta statistiche:", url);

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Errore nella risposta del backend"
      );
    }

    statsPanel.innerHTML = `
      <strong>LULC ${data.class_code}</strong><br>
      Anno: ${data.year}<br>
      Periodo: ${data.period}<br>
      Pixel: ${data.pixel_count}<br>
      Area: ${Number(data.area_ha).toFixed(2)} ha<br>
      Percentuale: ${Number(data.percentage).toFixed(2)}%
    `;
  } catch (error) {
    console.error("Errore statistiche:", error);

    statsPanel.textContent =
      "Errore durante il calcolo delle statistiche.";
  }
}

async function showLulc() {
  const year =
    document.getElementById("yearSelect").value;

  const period =
    document.getElementById("periodSelect").value;

  const lulcClass =
    document.getElementById("lulcSelect").value;

  const timeValue = periodToDate(year, period);
  const styleName = classToStyle(lulcClass);

  console.log("Selezione:", {
    year,
    period,
    lulcClass,
    timeValue,
    styleName,
  });

  if (currentLayer) {
    viewer.imageryLayers.remove(currentLayer, true);
    currentLayer = null;
  }

  const provider =
    new Cesium.WebMapServiceImageryProvider({
      url: "http://localhost:8080/geoserver/malta/wms",

      layers: "malta:lulc_timeseries",

      parameters: {
        service: "WMS",
        version: "1.1.1",
        format: "image/png",
        transparent: true,
        time: timeValue,
        styles: styleName,
      },
    });

  currentLayer =
    viewer.imageryLayers.addImageryProvider(provider);

  currentLayer.alpha = 1.0;
  currentLayer.show = true;

  await updateStats(year, period, lulcClass);
}

const showButton =
  document.getElementById("showButton");

console.log("Pulsante trovato:", showButton);

showButton.addEventListener("click", () => {
  console.log("Pulsante Mostra premuto");
  showLulc();
});

viewer.camera.flyTo({
  destination: Cesium.Rectangle.fromDegrees(
    14.545,
    35.837,
    14.553,
    35.843
  ),
  duration: 1.5,
});

showLulc();