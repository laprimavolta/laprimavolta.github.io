let map;
let highlightLayer;
let selectedLayer = null;
let allTavoloLayers = [];
let currentActiveTab = null;

// URL della Web App di Google Apps Script
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwXCIXZZmxFYL4oiqtYJBhm_2R3MudJYMWE74_RcTEIDy2Gt6JpB_eFYqvHpgJtnHrP1w/exec";

const isMobile = window.innerWidth < 768;
const MIN_ZOOM_VISIBLE = isMobile ? 2 : 13;

function checkZoomVisibility() {
    if (!map || !Array.isArray(allTavoloLayers)) return;
    const minZoom = window.innerWidth < 768 ? 2 : MIN_ZOOM_VISIBLE;
    const shouldShow = map.getZoom() >= minZoom;
    allTavoloLayers.forEach((layer) => {
        if (shouldShow) {
            if (!map.hasLayer(layer)) map.addLayer(layer);
        } else {
            if (map.hasLayer(layer)) map.removeLayer(layer);
        }
    });
}

const customStyleTag = document.createElement('style');
customStyleTag.innerHTML = `
    /* ==================== RESET PER ELIMINARE BORDI BIANCHI ==================== */
    html, body {
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        height: 100% !important;
        overflow: hidden !important;
        background-color: #ffffff;
    }

    #map {
        position: absolute !important;
        top: 0 !important;
        left: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        margin: 0 !important;
        padding: 0 !important;
    }

    /* Stile per il logo sulla mappa */
    .leaflet-top.leaflet-right {
        z-index: 2060 !important;
        display: block !important;
        visibility: visible !important;
    }

    .map-logo-container {
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        padding: 0 !important;
        margin-top: 5px !important;
        margin-right: 5px !important;
        display: block !important;
        visibility: visible !important;
        opacity: 1 !important;
    }

    #map-custom-logo {
        width: 70px !important;
        height: auto !important;
        display: block !important;
        visibility: visible !important;
        opacity: 1 !important;
        border: none;
        object-fit: contain;
    }

    @media (max-width: 768px) {
        #map-custom-logo {
            width: 48px !important;
            height: 48px !important;
            object-fit: contain !important;
        }
        .map-logo-container {
            margin-top: 2px !important;
            margin-right: 4px !important;
        }
        #custom-draw-panel {
            top: 56px !important;
        }
    }

    /* Titolo pannello disegno: chiuso solo matita, aperto anche scritta */
    .draw-panel-title-wrap {
        display: inline-flex;
        align-items: center;
        gap: 0;
        color: #2c3e50;
        font-weight: bold;
        transition: gap 0.2s ease;
    }

    .draw-panel-label {
        max-width: 0;
        opacity: 0;
        overflow: hidden;
        white-space: nowrap;
        transition: max-width 0.25s ease, opacity 0.2s ease;
    }

    #custom-draw-panel.open .draw-panel-title-wrap {
        gap: 6px;
    }

    #custom-draw-panel.open .draw-panel-label {
        max-width: 180px;
        opacity: 1;
    }

    * {
        touch-action: manipulation;
        box-sizing: border-box;
    }
    .leaflet-pane svg path,
    .leaflet-tile-pane .leaflet-layer {
        transition: none !important;
    }
    .leaflet-control-layers-toggle { width: 44px !important; height: 44px !important; }
    .leaflet-zoom-animated {
        transition: none !important;
    }
    .leaflet-pane > svg {
        transition: none !important;
    }
    .leaflet-interactive {
        transition: none !important;
    }
    .leaflet-top.leaflet-left .leaflet-control {
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        margin: 0 !important;
    }
`;
document.head.appendChild(customStyleTag);

// ==================== INTEGRAZIONE SINGOLA SCHEDA CON SCELTA CAMPO ====================
const CAMPI_MODIFICABILI = ['Criticità', 'Proposta', 'Stato proposta', 'Allegato'];

function escapeHtmlAttr(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function escapeHtmlText(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

window.apriFormIntegrazioneScheda = function() {
    const detailPanel = document.getElementById('feature-detail-panel');
    if (!detailPanel || !window.currentDetailTableData) return;

    const { props, tavoloName } = window.currentDetailTableData;
    const elementoId = props.ID || (selectedLayer && selectedLayer.feature && selectedLayer.feature.id) || '';
    const nomeElemento = props.Nome || 'Elemento';
    const tematicaElemento = props.Tematica || tavoloName || '';

    const formBoxId = 'integrazione-form-box';
    const existingBox = document.getElementById(formBoxId);

    function chiudiFormIntegrazione() {
        const boxAttuale = document.getElementById(formBoxId);
        if (boxAttuale) boxAttuale.remove();
        detailPanel.classList.remove('in-integrazione');
        const bodyEl = document.getElementById('detail-body-content');
        if (bodyEl) bodyEl.style.display = '';
        const navEl = document.getElementById('detail-nav-controls');
        if (navEl) navEl.style.display = 'flex';
    }

    if (existingBox) {
        chiudiFormIntegrazione();
        return;
    }

    detailPanel.classList.add('in-integrazione');
    const bodyEl = document.getElementById('detail-body-content');
    if (bodyEl) bodyEl.style.display = 'none';
    const navEl = document.getElementById('detail-nav-controls');
    if (navEl) navEl.style.display = 'none';

    const optionsHtml = CAMPI_MODIFICABILI
        .map(campo => `<option value="${escapeHtmlAttr(campo)}">${escapeHtmlText(campo)}</option>`)
        .join('');

    const box = document.createElement('div');
    box.id = formBoxId;
    box.style.cssText = `
        margin-top: 2px;
        padding: 6px 8px;
        background: #f4f6f9;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        font-family: sans-serif;
        font-size: 12px;
        box-sizing: border-box;
    `;

    box.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
            <b style="color:#2c3e50; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; padding-right:6px;">✏️ Integra — ${escapeHtmlText(nomeElemento)}</b>
            <button type="button" id="int-annulla" title="Chiudi integrazione" style="background:none; border:none; color:#e74c3c; font-weight:bold; cursor:pointer; font-size:18px; line-height:1; width:22px; height:22px; display:inline-flex; align-items:center; justify-content:center; padding:0; flex-shrink:0;">✕</button>
        </div>

        <div class="int-campo-row">
            <div class="int-campo-col">
                <label for="int-campo" style="display:block; font-size:12px; font-weight:bold; color:#444; margin-bottom:2px;">Campo da integrare:</label>
                <select id="int-campo">
                    ${optionsHtml}
                </select>
            </div>
            <div id="int-valore-attuale" class="int-attuale-col"></div>
        </div>

        <textarea id="int-contenuto" placeholder="Scrivi qui l'integrazione o il link da aggiungere..." style="width:100%; height:44px; padding:4px 6px; border:1px solid #bbb; border-radius:4px; margin-bottom:5px; font-size:12px; resize:none; box-sizing:border-box;"></textarea>

        <div class="int-email-row">
            <input type="email" id="int-email" placeholder="La tua email*" required style="padding:5px; border:1px solid #bbb; border-radius:4px; font-size:12px;">
            <button type="button" id="int-invia" style="background:#2ecc71; color:#fff; border:none; padding:5px 8px; border-radius:4px; font-weight:bold; cursor:pointer; font-size:12px;">Invia segnalazione</button>
        </div>
    `;

    detailPanel.appendChild(box);
    detailPanel.scrollTop = 0;

    const selectCampo = document.getElementById('int-campo');
    const anteprimaEl = document.getElementById('int-valore-attuale');
    const contenutoEl = document.getElementById('int-contenuto');

    function aggiornaAnteprimaCampo() {
        const campoScelto = selectCampo.value;
        const val = props[campoScelto];
        const testoVal = (val !== undefined && val !== null && val !== '') ? val : 'Nessun valore attuale';
        anteprimaEl.innerHTML = `<b>Attuale (${escapeHtmlText(campoScelto)}):</b> ${escapeHtmlText(testoVal)}`;
        contenutoEl.placeholder = campoScelto.toLowerCase() === 'allegato'
            ? "Incolla URL o link da aggiungere..."
            : `Scrivi qui l'integrazione per '${campoScelto}'...`;
    }

    aggiornaAnteprimaCampo();
    selectCampo.onchange = aggiornaAnteprimaCampo;

    document.getElementById('int-annulla').onclick = chiudiFormIntegrazione;

    document.getElementById('int-invia').onclick = () => {
        const campoScelto = selectCampo.value;
        const contenuto = contenutoEl.value.trim();
        const email = document.getElementById('int-email').value.trim();

        if (!contenuto || !email) {
            alert("Compila sia il contenuto dell'integrazione che la tua email.");
            return;
        }

        const btnInvia = document.getElementById('int-invia');
        const testoOriginaleBtn = btnInvia.innerText;
        btnInvia.disabled = true;
        btnInvia.innerText = "Invio in corso...";

        const payload = {
            azione: "integrazione",
            id: elementoId,
            id_riferimento: elementoId,
            nome: nomeElemento,
            tematica: tematicaElemento,
            campo_modifica: campoScelto,
            contenuto: contenuto,
            email: email
        };

        fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
        .then(() => {
            alert("Integrazione inviata con successo! Ti invieremo una mail quando sarà visibile sulla mappa!");
            chiudiFormIntegrazione();
        })
        .catch((err) => {
            console.error("Errore invio integrazione:", err);
            alert("Errore durante l'invio dell'integrazione.");
            btnInvia.disabled = false;
            btnInvia.innerText = testoOriginaleBtn;
        });
    };
};

const initialBounds = [
    [40.6269, 14.755],
    [40.7269, 14.857]
];

document.addEventListener('DOMContentLoaded', () => {
    const isMobileDevice = window.innerWidth < 768;

    const mapEl = document.getElementById('map');
    if (mapEl) {
        mapEl.style.width = window.innerWidth + 'px';
        mapEl.style.height = window.innerHeight + 'px';
    }

    map = L.map('map', {
        zoomControl: false,
        maxZoom: 28,
        minZoom: 4,
        zoomSnap: 0.20,
        zoomDelta: 0.50,
        wheelDebounceTime: 80,
        wheelPxPerZoomLevel: 120,
        worldCopyJump: false,
        maxBounds: L.latLngBounds(L.latLng(-85, -180), L.latLng(85, 180)),
        maxBoundsViscosity: 1.0,
        bounceAtZoomLimits: false,
        attributionControl: false
    });

    if (isMobileDevice) {
        map.setView([40.645, 14.805], 11.75, { animate: false });
    } else {
        map.fitBounds(initialBounds, { animate: false });
        if (map.getZoom() < 13) {
            map.setZoom(13, { animate: false });
        }
    }

    map.on('zoomend', checkZoomVisibility);

    const LogoControl = L.Control.extend({
        options: {
            position: 'topright'
        },
        onAdd: function (map) {
            const container = L.DomUtil.create('div', 'map-logo-container');
            container.innerHTML = `
                <img src="data/Laprimavolta.png" alt="Logo La Prima Volta" id="map-custom-logo" />
            `;
            L.DomEvent.disableClickPropagation(container);
            return container;
        }
    });

    map.addControl(new LogoControl());
    map.createPane('pane_confini_amministrativi');
    map.getPane('pane_confini_amministrativi').style.zIndex = 404;

    var layer_confini_amministrativi = L.geoJson(null, {
        interactive: false,
        pane: 'pane_confini_amministrativi',
        style: function(feature) {
            return {
                color: '#000000',
                weight: 1,
                fill: true,
                fillColor: '#b2bec3',
                fillOpacity: 0.0
            };
        }
    });

    fetch('data/confiniamministrativi.geojson')
        .then(response => response.json())
        .then(data => {
            layer_confini_amministrativi.addData(data);
            map.addLayer(layer_confini_amministrativi);
        })
        .catch(err => console.error("Errore caricamento confiniamministrativi.geojson:", err));

    map.createPane('pane_comuniprovincia');
    map.getPane('pane_comuniprovincia').style.zIndex = 407;

    var layer_comuniprovincia = L.layerGroup();

    if (!map.getPane('pane_comuniprovincia_labels')) {
        map.createPane('pane_comuniprovincia_labels');
        map.getPane('pane_comuniprovincia_labels').style.zIndex = 650;
        map.getPane('pane_comuniprovincia_labels').style.pointerEvents = 'none';
    }

    let selectedComuneLayer = null;
    let currentLabelMarker = null;

    fetch('data/comuniprovincia.geojson')
        .then(response => response.json())
        .then(data => {
            L.geoJson(data, {
                interactive: true,
                pane: 'pane_comuniprovincia',
                style: function(feature) {
                    return {
                        color: '#000000',
                        weight: 1,
                        fill: true,
                        fillColor: '#e74c3c',
                        fillOpacity: 0.0
                    };
                },
                onEachFeature: function(feature, layer) {
                    layer_comuniprovincia.addLayer(layer);

                    const nomeComune = feature.properties['name'] || feature.properties['NAME'] || '';

                    if (nomeComune) {
                        layer.on('click', function(e) {
                            if (selectedComuneLayer) {
                                selectedComuneLayer.setStyle({
                                    color: '#000000',
                                    weight: 1,
                                    fillOpacity: 0.0
                                });
                            }

                            if (currentLabelMarker) {
                                layer_comuniprovincia.removeLayer(currentLabelMarker);
                            }

                            layer.setStyle({
                                color: '#e74c3c',
                                weight: 2.5,
                                fillOpacity: 0.15
                            });

                            const center = layer.getBounds().getCenter();
                            const labelIcon = L.divIcon({
                                className: 'comune-label-container',
                                html: `<div class="comune-label">${nomeComune}</div>`,
                                iconSize: [0, 0],
                                iconAnchor: [0, 0]
                            });

                            currentLabelMarker = L.marker(center, {
                                icon: labelIcon,
                                interactive: false,
                                pane: 'pane_comuniprovincia_labels'
                            });

                            layer_comuniprovincia.addLayer(currentLabelMarker);
                            selectedComuneLayer = layer;

                            L.DomEvent.stopPropagation(e);
                        });
                    }
                }
            });
        })
        .catch(err => console.error("Errore caricamento comuniprovincia.geojson:", err));

    const contextLayers = [
        { name: 'Confine Comune', layer: layer_confini_amministrativi },
        { name: 'Comuni Provincia', layer: layer_comuniprovincia }
    ];

    map.createPane('pane_GoogleSatellite_3'); map.getPane('pane_GoogleSatellite_3').style.zIndex = 402;
    var layer_GoogleSatellite_3 = L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
        pane: 'pane_GoogleSatellite_3', minZoom: 1, maxZoom: 28, noWrap: true, keepBuffer: 6, updateWhenIdle: false, updateInterval: 100
    });

    map.createPane('pane_OpenStreetMap_4'); map.getPane('pane_OpenStreetMap_4').style.zIndex = 403;
    var layer_OpenStreetMap_4 = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        pane: 'pane_OpenStreetMap_4', minZoom: 1, maxZoom: 28, noWrap: true, keepBuffer: 6, updateWhenIdle: false, updateInterval: 100
    });
    map.addLayer(layer_OpenStreetMap_4);

    window.atlasCategories = {};
    function registerItem(feature, layer) {
        const tematica = feature.properties['Tematica'] || 'Altro';
        const name = feature.properties['Nome'] || 'Elemento';
        if (!atlasCategories[tematica]) { atlasCategories[tematica] = []; }
        atlasCategories[tematica].push({ name, layer });
    }

    const puntiPerTavolo = {};
    if (typeof json_puntiprimavolta_5 !== 'undefined' && Array.isArray(json_puntiprimavolta_5.features)) {
        json_puntiprimavolta_5.features.forEach(f => {
            const t = f.properties['Tematica'] || 'Altro';
            if (!puntiPerTavolo[t]) puntiPerTavolo[t] = [];
            puntiPerTavolo[t].push(f);
        });
    }

    map.createPane('pane_puntiprimavolta_5'); map.getPane('pane_puntiprimavolta_5').style.zIndex = 405;
    for (const [tavolo, features] of Object.entries(puntiPerTavolo)) {
        const catColor = getTavoloColor(tavolo);
        const layerPuntiTavolo = new L.geoJson({ type: "FeatureCollection", features: features }, {
            interactive: true, pane: 'pane_puntiprimavolta_5',
            onEachFeature: function(feature, layer) {
                registerItem(feature, layer);
                layer.on({
                    mouseout: function(e) {
                        if (selectedLayer !== layer) {
                            resetFeatureStyle(e);
                        }
                    },
                    mouseover: highlightFeature,
                    click: function(e) {
                        L.DomEvent.stopPropagation(e);
                        showFeatureDetailsOnly(layer, tavolo);
                    }
                });
            },
            pointToLayer: function (feature, latlng) {
                return L.circleMarker(latlng, { radius: 8.0, opacity: 1, color: 'rgba(35,35,35,1.0)', weight: 1, fill: true, fillOpacity: 1, fillColor: catColor });
            }
        });
        allTavoloLayers.push(layerPuntiTavolo);
    }

    const poligoniPerTavolo = {};
    if (typeof json_poligoniprimavolta_6 !== 'undefined' && Array.isArray(json_poligoniprimavolta_6.features)) {
        json_poligoniprimavolta_6.features.forEach(f => {
            const t = f.properties['Tematica'] || 'Altro';
            if (!poligoniPerTavolo[t]) poligoniPerTavolo[t] = [];
            poligoniPerTavolo[t].push(f);
        });
    }

    map.createPane('pane_poligoniprimavolta_6'); map.getPane('pane_poligoniprimavolta_6').style.zIndex = 406;
    for (const [tavolo, features] of Object.entries(poligoniPerTavolo)) {
        const catColor = getTavoloColor(tavolo);
        const layerPoligoniTavolo = new L.geoJson({ type: "FeatureCollection", features: features }, {
            interactive: true, pane: 'pane_poligoniprimavolta_6',
            style: function(feature) { return { opacity: 1, color: 'rgba(35,35,35,1.0)', weight: 1.0, fill: true, fillOpacity: 0.6, fillColor: catColor }; },
            onEachFeature: function(feature, layer) {
                registerItem(feature, layer);
                layer.on({
                    mouseout: function(e) {
                        if (selectedLayer !== layer) {
                            resetFeatureStyle(e);
                        }
                    },
                    mouseover: highlightFeature,
                    click: function(e) {
                        L.DomEvent.stopPropagation(e);
                        showFeatureDetailsOnly(layer, tavolo);
                    }
                });
            }
        });
        allTavoloLayers.push(layerPoligoniTavolo);
    }

    checkZoomVisibility();

    // ==================== TRADUZIONE ITALIANA LEAFLET.DRAW ====================
    if (window.L && L.drawLocal) {
        L.drawLocal.draw.toolbar.actions = {
            title: 'Annulla disegno',
            text: 'Annulla'
        };
        L.drawLocal.draw.toolbar.finish = {
            title: 'Termina disegno',
            text: 'Termina'
        };
        L.drawLocal.draw.toolbar.undo = {
            title: 'Elimina ultimo punto',
            text: 'Elimina ultimo punto'
        };
        L.drawLocal.draw.toolbar.buttons = {
            polyline: 'Disegna una linea',
            polygon: 'Disegna un poligono',
            rectangle: 'Disegna un rettangolo',
            circle: 'Disegna un cerchio',
            marker: 'Inserisci un punto',
            circlemarker: 'Inserisci un marcatore circolare'
        };

        L.drawLocal.draw.handlers.circle = {
            tooltip: {
                start: 'Clicca e trascina per disegnare un cerchio.'
            },
            radius: 'Raggio'
        };
        L.drawLocal.draw.handlers.circlemarker = {
            tooltip: {
                start: 'Clicca sulla mappa per posizionare il punto.'
            }
        };
        L.drawLocal.draw.handlers.marker = {
            tooltip: {
                start: 'Clicca sulla mappa per posizionare il punto.'
            }
        };
        L.drawLocal.draw.handlers.polygon = {
            tooltip: {
                start: 'Clicca sul primo punto per iniziare a disegnare l’area.',
                cont: 'Continua a cliccare per aggiungere vertici all’area.',
                end: 'Clicca sul primo punto (oppure tocca "Termina") per chiudere l’area.'
            }
        };
        L.drawLocal.draw.handlers.polyline = {
            error: '<strong>Errore:</strong> i bordi non possono intersecarsi.',
            tooltip: {
                start: 'Clicca per iniziare a tracciare la linea.',
                cont: 'Clicca per continuare a tracciare la linea.',
                end: 'Clicca sull’ultimo punto per terminare la linea.'
            }
        };
        L.drawLocal.draw.handlers.rectangle = {
            tooltip: {
                start: 'Clicca e trascina per disegnare un rettangolo.'
            }
        };
        L.drawLocal.draw.handlers.simpleshape = {
            tooltip: {
                end: 'Rilascia il pulsante per completare il disegno.'
            }
        };

        if (L.drawLocal.edit) {
            L.drawLocal.edit.toolbar.actions = {
                save: {
                    title: 'Salva modifiche',
                    text: 'Salva'
                },
                cancel: {
                    title: 'Annulla modifiche e ripristina',
                    text: 'Annulla'
                },
                clearAll: {
                    title: 'Elimina tutte le geometrie',
                    text: 'Elimina tutto'
                }
            };
            L.drawLocal.edit.toolbar.buttons = {
                edit: 'Modifica geometrie',
                editDisabled: 'Nessuna geometria da modificare',
                remove: 'Elimina geometrie',
                removeDisabled: 'Nessuna geometria da eliminare'
            };
            L.drawLocal.edit.handlers.edit = {
                tooltip: {
                    text: 'Trascina i vertici o i punti per modificare.',
                    subtext: 'Clicca su Annulla per tornare indietro.'
                }
            };
            L.drawLocal.edit.handlers.remove = {
                tooltip: {
                    text: 'Clicca su una geometria per rimuoverla.'
                }
            };
        }
    }

    // ==================== PANNELLO A SCOMPARSA LEAFLET.DRAW ====================
    var drawnItems = new L.FeatureGroup();
    map.addLayer(drawnItems);

    let lastDrawnLayer = null;

    const drawPanel = document.createElement('div');
    drawPanel.id = 'custom-draw-panel';
    drawPanel.innerHTML = `
        <div class="draw-panel-header" id="draw-panel-toggle" aria-expanded="false">
            <span class="draw-panel-title-wrap">
                <span class="draw-panel-icon" aria-hidden="true">✏️</span>
                <span class="draw-panel-label">Aggiungi alla mappa</span>
            </span>
            <span id="draw-panel-arrow" style="font-size:11px; font-weight:bold; color:#3498db;">▼</span>
        </div>
        <div class="draw-panel-body">
            <button type="button" class="draw-tool-btn" id="btn-draw-polygon">⬟ Nuova area/edificio</button>
            <button type="button" class="draw-tool-btn" id="btn-draw-marker">📍 Nuovo punto</button>
            <button type="button" class="draw-tool-btn" id="btn-edit-drawn">🛠️ Modifica area</button>
            <button type="button" class="draw-tool-btn" id="btn-delete-drawn">🗑️ Elimina disegno</button>
            <button type="button" class="draw-tool-btn" id="btn-insert-info">📝 Inserisci info</button>
        </div>
    `;
    document.body.appendChild(drawPanel);

    L.DomEvent.disableClickPropagation(drawPanel);
    L.DomEvent.disableScrollPropagation(drawPanel);
    L.DomEvent.on(drawPanel, 'mousewheel touchstart pointerdown', (e) => {
        L.DomEvent.stopPropagation(e);
    });

    let activeDrawHandler = null;
    let activeEditHandler = null;
    let activeDeleteHandler = null;

    function resetDrawToolButtons() {
        drawPanel.querySelectorAll('.draw-tool-btn').forEach(b => b.classList.remove('active-tool'));
    }

    function stopActiveDrawModes() {
        if (activeDrawHandler) {
            activeDrawHandler.disable();
            activeDrawHandler = null;
        }
        if (activeEditHandler) {
            activeEditHandler.disable();
            activeEditHandler = null;
        }
        if (activeDeleteHandler) {
            activeDeleteHandler.disable();
            activeDeleteHandler = null;
        }
        resetDrawToolButtons();
    }

    function getTargetLayerForInfo() {
        const layers = drawnItems.getLayers();
        if (layers.length === 0) return null;
        if (lastDrawnLayer && drawnItems.hasLayer(lastDrawnLayer)) {
            return lastDrawnLayer;
        }
        return layers[layers.length - 1];
    }

    function openInfoFormForLayer(layer) {
        if (!layer) return;

        const formHtml = `
            <div id="popup-form" style="width: 240px; font-family: sans-serif;">
                <h4 style="margin: 0 0 8px 0; color: #2c3e50;">Nuova Segnalazione</h4>
                <label style="font-size:11px; font-weight:bold;">Nome:*</label><br><input type="text" id="f-nome" style="width:100%; margin-bottom:5px;" required><br>
                <label style="font-size:11px; font-weight:bold;">Criticità:*</label><br><textarea id="f-criticita" style="width:100%; height:50px; margin-bottom:5px;" required></textarea><br>
                <label style="font-size:11px; font-weight:bold;">Proposta:</label><br><textarea id="f-proposta" style="width:100%; height:40px; margin-bottom:5px;"></textarea><br>
                <label style="font-size:11px; font-weight:bold;">Stato proposta:</label><br><input type="text" id="f-statoprop" style="width:100%; margin-bottom:5px;"><br>
                <label style="font-size:11px; font-weight:bold;">Tematica:*</label><br>
                <select id="f-tematica" style="width:100%; margin-bottom:5px;">
                    <option value="Spazi pubblici">Spazi pubblici</option>
                    <option value="Ambiente">Ambiente</option>
                    <option value="Cultura">Cultura</option>
                    <option value="Salute">Salute</option>
                    <option value="Servizi urbani">Servizi urbani</option>
                </select><br>
                <label style="font-size:11px; font-weight:bold;">Quartiere:*</label><br>
                <select id="f-quartiere" style="width:100%; margin-bottom:8px;">
                    <option value="Centro Storico">Centro Storico</option>
                    <option value="Carmine">Carmine</option>
                    <option value="Torrione">Torrione</option>
                    <option value="Pastena">Pastena</option>
                    <option value="Fratte / Irno">Fratte / Irno</option>
                    <option value="Altro">Altro</option>
                </select><br>
                <label style="font-size:11px; font-weight:bold;">Tua Email:*</label><br><input type="email" id="f-email" style="width:100%; margin-bottom:10px;" required><br>
                <label style="font-size:11px; font-weight:bold;">Allegato (Link):</label><br><input type="text" id="f-allegato" placeholder="URL o link opzionale" style="width:100%; margin-bottom:10px;"><br>
                <button id="btn-invia-segnalazione" type="button" style="background:#28a745; color:white; border:none; padding:8px 12px; cursor:pointer; width:100%; font-weight:bold; border-radius:4px;">Invia Segnalazione</button>
            </div>
        `;

        layer.bindPopup(formHtml).openPopup();

        setTimeout(function() {
            var btnInvia = document.getElementById('btn-invia-segnalazione');
            if (btnInvia) {
                btnInvia.onclick = function() {
                    var currentGeojson = layer.toGeoJSON();
                    var payload = {
                        nome: document.getElementById('f-nome').value,
                        criticita: document.getElementById('f-criticita').value,
                        proposta: document.getElementById('f-proposta').value,
                        stato_proposta: document.getElementById('f-statoprop').value,
                        tematica: document.getElementById('f-tematica').value,
                        quartiere: document.getElementById('f-quartiere').value,
                        email: document.getElementById('f-email').value,
                        allegato: document.getElementById('f-allegato').value,
                        geometry: currentGeojson.geometry
                    };

                    if (!payload.nome || !payload.criticita || !payload.email) {
                        alert("Compila i campi obbligatori (Nome, Criticità, Email).");
                        return;
                    }

                    btnInvia.innerText = "Invio in corso...";
                    btnInvia.disabled = true;

                    fetch(GOOGLE_SCRIPT_URL, {
                        method: 'POST',
                        mode: 'no-cors',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload)
                    }).then(function() {
                        layer.closePopup();
                        alert("Segnalazione inviata con successo! Ti invieremo una mail quando sarà visibile sulla mappa.");
                        drawnItems.removeLayer(layer);
                        if (lastDrawnLayer === layer) lastDrawnLayer = null;
                    }).catch(function(error) {
                        console.error("Errore:", error);
                        alert("Errore durante l'invio.");
                        btnInvia.innerText = "Invia Segnalazione";
                        btnInvia.disabled = false;
                    });
                };
            }
        }, 300);
    }

    const drawPanelToggle = document.getElementById('draw-panel-toggle');
    drawPanelToggle.addEventListener('click', () => {
        const isOpen = drawPanel.classList.toggle('open');
        drawPanelToggle.setAttribute('aria-expanded', String(isOpen));
        const arrow = document.getElementById('draw-panel-arrow');
        if (arrow) arrow.textContent = isOpen ? '▲' : '▼';
        if (!isOpen) stopActiveDrawModes();
    });

    document.getElementById('btn-draw-polygon').addEventListener('click', () => {
        const wasActive = activeDrawHandler instanceof L.Draw.Polygon;
        stopActiveDrawModes();
        if (!wasActive) {
            activeDrawHandler = new L.Draw.Polygon(map, {
                allowIntersection: false,
                showArea: true
            });
            activeDrawHandler.enable();
            document.getElementById('btn-draw-polygon').classList.add('active-tool');
        }
    });

    document.getElementById('btn-draw-marker').addEventListener('click', () => {
        const wasActive = activeDrawHandler instanceof L.Draw.Marker;
        stopActiveDrawModes();
        if (!wasActive) {
            activeDrawHandler = new L.Draw.Marker(map);
            activeDrawHandler.enable();
            document.getElementById('btn-draw-marker').classList.add('active-tool');
        }
    });

    document.getElementById('btn-edit-drawn').addEventListener('click', () => {
        const wasActive = !!activeEditHandler;
        stopActiveDrawModes();
        if (!wasActive && drawnItems.getLayers().length > 0 && L.EditToolbar && L.EditToolbar.Edit) {
            activeEditHandler = new L.EditToolbar.Edit(map, {
                featureGroup: drawnItems
            });
            activeEditHandler.enable();
            document.getElementById('btn-edit-drawn').classList.add('active-tool');
        } else if (!wasActive && drawnItems.getLayers().length === 0) {
            alert("Disegna prima un punto o un poligono da modificare.");
        }
    });

    document.getElementById('btn-delete-drawn').addEventListener('click', () => {
        const wasActive = !!activeDeleteHandler;
        stopActiveDrawModes();
        if (!wasActive && drawnItems.getLayers().length > 0 && L.EditToolbar && L.EditToolbar.Delete) {
            activeDeleteHandler = new L.EditToolbar.Delete(map, {
                featureGroup: drawnItems
            });
            activeDeleteHandler.enable();
            document.getElementById('btn-delete-drawn').classList.add('active-tool');
        } else if (!wasActive && drawnItems.getLayers().length === 0) {
            alert("Non ci sono geometrie disegnate da eliminare.");
        }
    });

    document.getElementById('btn-insert-info').addEventListener('click', () => {
        stopActiveDrawModes();
        const targetLayer = getTargetLayerForInfo();
        if (!targetLayer) {
            alert("Disegna prima un'area o un punto sulla mappa.");
            return;
        }
        openInfoFormForLayer(targetLayer);
    });

    map.on('draw:drawstop draw:editstop draw:deletestop', () => {
        activeDrawHandler = null;
        activeEditHandler = null;
        activeDeleteHandler = null;
        resetDrawToolButtons();
    });

    map.on('draw:deleted', () => {
        if (!drawnItems.hasLayer(lastDrawnLayer)) {
            const remaining = drawnItems.getLayers();
            lastDrawnLayer = remaining.length > 0 ? remaining[remaining.length - 1] : null;
        }
    });

    map.on(L.Draw.Event.CREATED, function (e) {
        stopActiveDrawModes();
        var layer = e.layer;
        drawnItems.addLayer(layer);
        lastDrawnLayer = layer;
    });
    // =========================================================================================

    let searchMarker = null;

    map.on('click', () => {
        if (selectedLayer) {
            resetFeatureStyle({ target: selectedLayer });
            selectedLayer = null;
        }
        map.closePopup();
        const detailPanel = document.getElementById('feature-detail-panel');
        if (detailPanel) {
            detailPanel.classList.remove('in-integrazione');
            detailPanel.style.display = 'none';
        }

        if (searchMarker) {
            map.removeLayer(searchMarker);
            searchMarker = null;
        }

        const searchInput = document.getElementById('search-input');
        if (searchInput) searchInput.value = '';
    });

    const bottomPanel = document.createElement('div');
    bottomPanel.id = 'custom-bottom-panel';
    document.body.appendChild(bottomPanel);

    const featureDetailPanel = document.createElement('div');
    featureDetailPanel.id = 'feature-detail-panel';
    document.body.appendChild(featureDetailPanel);

    const searchBoxContainer = document.createElement('div');
    searchBoxContainer.id = 'search-box-container';
    searchBoxContainer.innerHTML = `
        <input type="text" id="search-input" placeholder="Cerca indirizzo a Salerno..." />
        <button id="search-btn-submit">Cerca</button>
        <span id="search-close" title="Chiudi">✕</span>
    `;
    document.body.appendChild(searchBoxContainer);

    document.getElementById('search-close').addEventListener('click', () => {
        searchBoxContainer.style.display = 'none';
        document.getElementById('search-input').value = '';
        if (searchMarker) {
            map.removeLayer(searchMarker);
            searchMarker = null;
        }
    });

    function executeSearch() {
        const query = document.getElementById('search-input').value.trim();
        if (!query) return;

        const fullQuery = query.toLowerCase().includes('salerno') ? query : `${query}, Salerno`;
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(fullQuery)}&limit=1`;

        fetch(url)
            .then(res => res.json())
            .then(data => {
                if (data && data.length > 0) {
                    const lat = parseFloat(data[0].lat);
                    const lon = parseFloat(data[0].lon);
                    const displayName = data[0].display_name;

                    map.setView([lat, lon], 18, { animate: false });
                    if (window.innerWidth < 768) {
                        map.panBy([0, 150], { animate: false });
                    } else {
                        map.panBy([-300, 0], { animate: false });
                    }

                    if (searchMarker) {
                        map.removeLayer(searchMarker);
                    }
                    searchMarker = L.marker([lat, lon]).addTo(map)
                        .bindPopup(`<b>Indirizzo trovato:</b><br>${displayName}`)
                        .openPopup();
                } else {
                    alert("Indirizzo non trovato nel comune di Salerno.");
                }
            })
            .catch(err => {
                console.error(err);
                alert("Errore durante la ricerca dell'indirizzo.");
            });
    }

    document.getElementById('search-btn-submit').onclick = executeSearch;
    document.getElementById('search-input').onkeypress = (e) => {
        if (e.key === 'Enter') executeSearch();
    };

    window.closeFeaturePanel = function() {
        featureDetailPanel.classList.remove('in-integrazione');
        featureDetailPanel.style.display = 'none';
        if (selectedLayer) {
            resetFeatureStyle({ target: selectedLayer });
            selectedLayer = null;
        }
    };

    window.renderPanelContent = function() {
        const isOpen = bottomPanel.classList.contains('open');
        const checkMobile = window.innerWidth < 768;

        let arrowSymbol;
        if (checkMobile) {
            arrowSymbol = isOpen ? '▼' : '▲';
        } else {
            arrowSymbol = isOpen ? '▲' : '▼';
        }

        let html = `
            <div class="panel-main-header" onclick="
                const panel = document.getElementById('custom-bottom-panel');
                const willBeOpen = !panel.classList.contains('open');
                panel.classList.toggle('open');
                renderPanelContent();
                if(window.innerWidth >= 768) {
                    setTimeout(() => {
                        map.invalidateSize({animate: true});
                        if (willBeOpen) {
                            map.panBy([-350, 0], {animate: true});
                        } else {
                            map.panBy([350, 0], {animate: true});
                        }
                    }, 50);
                }
            ">
                <b style="font-size:12px; color:#2c3e50;">🗂️ Pannello di controllo</b>
                <div style="display:flex; align-items:center; gap:8px;">
                    <span style="font-size:12px; font-weight:bold; color:#3498db; padding:0 4px;">${arrowSymbol}</span>
                </div>
            </div>
        `;

        const tavoloKeys = Object.keys(atlasCategories);
        if (!currentActiveTab || !atlasCategories[currentActiveTab]) {
            currentActiveTab = tavoloKeys[0];
        }

        html += `<div class="mobile-content-container" style="display: flex; flex-direction: column; gap: 6px; flex-grow: 1; overflow: hidden; height: 210px;">`;

        if (checkMobile) {
            html += `
                <div style="display: flex; align-items: center; gap: 10px; border-bottom: 1px solid #e1e1e1; padding-bottom: 5px; margin-bottom: 2px; flex-shrink: 0; width: 100%; box-sizing: border-box;">

                    <div style="display: flex; align-items: center; gap: 5px; flex-shrink: 0; white-space: nowrap;">
                        <span class="sub-section-title" style="margin:0; font-size:11px;">Base Map:</span>
                        <label style="display:inline-flex; align-items:center; gap:2px; cursor:pointer; font-size:11px;">
                            <input type="radio" name="baseMapChoice" value="osm" ${map.hasLayer(layer_OpenStreetMap_4) ? 'checked' : ''}> OSM
                        </label>
                        <label style="display:inline-flex; align-items:center; gap:2px; cursor:pointer; font-size:11px;">
                            <input type="radio" name="baseMapChoice" value="Satellite" ${map.hasLayer(layer_GoogleSatellite_3) ? 'checked' : ''}> Sat
                        </label>
                    </div>

                    <div style="width: 1px; height: 14px; background: #dcdde1; flex-shrink: 0;"></div>

                    <div style="display: flex; align-items: center; gap: 6px; flex-grow: 1; min-width: 0;">
                        <span class="sub-section-title" style="margin:0; flex-shrink:0; font-size:11px;">Altro:</span>
                        <div style="display: flex; align-items: center; gap: 8px; overflow-x: auto; white-space: nowrap; flex-grow: 1; min-width: 0; padding-bottom: 2px; -webkit-overflow-scrolling: touch; overscroll-behavior-x: none;">
            `;

            contextLayers.forEach((ctx, idx) => {
                const isChecked = map.hasLayer(ctx.layer);
                html += `<label style="display:inline-flex; align-items:center; gap:3px; cursor:pointer; font-size:11px; flex-shrink:0;"><input type="checkbox" class="custom-context-chk" data-index="${idx}" ${isChecked ? 'checked' : ''}> ${ctx.name}</label>`;
            });
            html += `</div></div></div>`;

            html += `
                <div style="display: flex; gap: 6px; flex-grow: 1; min-height: 0; height: 0; overflow: hidden;">
                    <div style="display: flex; flex-direction: column; gap: 3px; width: 110px; flex-shrink: 0; overflow-y: auto; border-right: 1px solid #e1e1e1; padding-right: 4px; overscroll-behavior-y: none; -webkit-overflow-scrolling: touch;">
                        <div class="sub-section-title" style="font-size:11px; margin-bottom:2px;">Tematiche</div>
            `;

            tavoloKeys.forEach(tavolo => {
                const catColor = getTavoloColor(tavolo);
                const isActive = (tavolo === currentActiveTab);
                const activeStyle = isActive ? `background:${catColor}; color:${['#f1c40f'].includes(catColor) ? '#333' : 'white'}; border-color:${catColor};` : 'background:#f1f2f6; color:#57606f;';
                html += `<button class="sidebar-tab-btn" data-tavolo-name="${tavolo}" style="font-size:10px; padding:3px 4px; border-radius:4px; border:1px solid #dcdde1; text-align:left; cursor:pointer; font-weight:bold; ${activeStyle}">${tavolo.toUpperCase()}</button>`;
            });

            html += `</div><div style="display: flex; flex-direction: column; flex-grow: 1; min-width: 0; height: 100%; overflow: hidden;">`;

            if (currentActiveTab && atlasCategories[currentActiveTab]) {
                const items = atlasCategories[currentActiveTab];
                html += `
                    <div class="sub-section-title" style="font-size:11px; margin-bottom:4px; flex-shrink:0;">Elementi mappati: ${items.length}</div>
                    <div style="flex-grow: 1; min-height: 0; height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 3px; padding-right: 2px; overscroll-behavior-y: none; -webkit-overflow-scrolling: touch;">
                `;
                items.forEach((item, globalIdx) => {
                    html += `
                        <div style="display:flex; justify-content:space-between; align-items:center; padding:2px 4px; background:#f8f9fa; border:1px solid #e9ecef; border-radius:4px; flex-shrink:0;">
                            <span style="font-size:11px; color:#333; flex-grow:1; margin-right:4px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${item.name}</span>
                            <button class="vola-btn" data-tavolo="${currentActiveTab}" data-index="${globalIdx}" style="font-size:10px; padding:2px 5px; cursor:pointer; background:white; border:1px solid #333; border-radius:3px; flex-shrink:0;">🔍</button>
                        </div>
                    `;
                });
                html += `</div>`;
            }

            html += `</div></div>`;

        } else {
            html = `
                <div class="panel-main-header" onclick="
                    const panel = document.getElementById('custom-bottom-panel');
                    const willBeOpen = !panel.classList.contains('open');
                    panel.classList.toggle('open');
                    renderPanelContent();
                    if(window.innerWidth >= 768) {
                        setTimeout(() => {
                            map.invalidateSize({animate: true});
                            if (willBeOpen) {
                                map.panBy([-350, 0], {animate: true});
                            } else {
                                map.panBy([350, 0], {animate: true});
                            }
                        }, 50);
                    }
                ">
                    <b style="font-size:12px; color:#2c3e50;">🗂️ Pannello di controllo</b>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <span style="font-size:14px; font-weight:bold; color:#3498db; padding:0 4px;">${arrowSymbol}</span>
                    </div>
                </div>
                <div class="desktop-main-container">
            `;

            html += `
                <div style="display: flex; align-items: center; gap: 15px; border-bottom: 1px solid #e1e1e1; padding-bottom: 6px; flex-shrink: 0; width: 100%; box-sizing: border-box;">
                    <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                        <span class="sub-section-title" style="margin:0;">Base Map:</span>
                        <label style="display:inline-flex; align-items:center; gap:3px; cursor:pointer;">
                            <input type="radio" name="baseMapChoice" value="osm" ${map.hasLayer(layer_OpenStreetMap_4) ? 'checked' : ''}> OSM
                        </label>
                        <label style="display:inline-flex; align-items:center; gap:3px; cursor:pointer;">
                            <input type="radio" name="baseMapChoice" value="Satellite" ${map.hasLayer(layer_GoogleSatellite_3) ? 'checked' : ''}> Satellite
                        </label>
                    </div>

                    <div style="width: 1px; height: 16px; background: #dcdde1; flex-shrink: 0;"></div>

                    <div style="display: flex; align-items: center; gap: 8px; flex-grow: 1; min-width: 0;">
                        <span class="sub-section-title" style="margin:0; flex-shrink:0;">Altro:</span>
                        <div style="display: flex; align-items: center; gap: 12px; overflow-x: auto; white-space: nowrap; flex-grow: 1; min-width: 0; padding-bottom: 2px; overscroll-behavior-x: none;">
            `;
            contextLayers.forEach((ctx, idx) => {
                const isChecked = map.hasLayer(ctx.layer);
                html += `<label style="display:inline-flex; align-items:center; gap:4px; cursor:pointer; flex-shrink:0;"><input type="checkbox" class="custom-context-chk" data-index="${idx}" ${isChecked ? 'checked' : ''}> ${ctx.name}</label>`;
            });
            html += `</div></div></div>`;

            html += `
                <div style="display: flex; gap: 10px; flex-grow: 1; min-height: 0; height: 0; overflow: hidden;">
                    <div style="display: flex; flex-direction: column; gap: 3px; width: 160px; flex-shrink: 0; overflow-y: auto; border-right: 1px solid #e1e1e1; padding-right: 8px; overscroll-behavior-y: none;">
                        <div class="sub-section-title">Tematiche</div>
            `;

            tavoloKeys.forEach(tavolo => {
                const cleanKey = tavolo.replace(/\s+/g, '');
                const catColor = getTavoloColor(tavolo);
                const isActive = (tavolo === currentActiveTab);
                const activeStyle = isActive ? `background:${catColor}; color:${['#f1c40f'].includes(catColor) ? '#333' : 'white'}; border-color:${catColor};` : '';
                html += `<button class="sidebar-tab-btn ${isActive ? 'active' : ''}" data-tab="tab-${cleanKey}" data-tavolo-name="${tavolo}" data-color="${catColor}" style="${activeStyle}">${tavolo.toUpperCase()}</button>`;
            });

            html += `</div><div style="display: flex; flex-direction: column; flex-grow: 1; min-width: 0; height: 100%; overflow: hidden;">`;

            tavoloKeys.forEach(tavolo => {
                const cleanKey = tavolo.replace(/\s+/g, '');
                const items = atlasCategories[tavolo];
                const isActive = (tavolo === currentActiveTab);

                const itemsPerColumn = 5;
                const columns = [];
                for (let i = 0; i < items.length; i += itemsPerColumn) {
                    columns.push(items.slice(i, i + itemsPerColumn));
                }

                html += `
                    <div id="tab-${cleanKey}" class="sidebar-tab-content ${isActive ? 'active' : ''}">
                        <div class="sub-section-title" style="margin-bottom: 4px; flex-shrink:0;">Elementi mappati: ${items.length}</div>
                        <div class="panel-scrollable-grid">
                `;

                columns.forEach(colItems => {
                    html += `<div class="feature-vertical-column">`;
                    colItems.forEach((item) => {
                        const globalIdx = items.indexOf(item);
                        html += `
                            <div style="display:flex; justify-content:space-between; align-items:center; padding:2px 5px; background:#f8f9fa; border:1px solid #e9ecef; border-radius:4px;">
                                <span style="font-size:13px; color:#333; flex-grow:1; margin-right:4px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${item.name}">${item.name}</span>
                                <button class="vola-btn" data-tavolo="${tavolo}" data-index="${globalIdx}" style="font-size:10px; padding:2px 4px; cursor:pointer; background:white; border:1px solid #333; border-radius:3px; flex-shrink:0;">🔍</button>
                            </div>
                        `;
                    });
                    html += `</div>`;
                });

                html += `</div></div>`;
            });

            html += `</div></div></div>`;
        }

        if (checkMobile) {
            html += `</div>`;
        }

        bottomPanel.innerHTML = html;

        const tabBtns = bottomPanel.querySelectorAll('.sidebar-tab-btn');
        const tabContents = bottomPanel.querySelectorAll('.sidebar-tab-content');
        tabBtns.forEach(btn => {
            btn.onclick = () => {
                if (checkMobile) {
                    currentActiveTab = btn.getAttribute('data-tavolo-name');
                    renderPanelContent();
                } else {
                    tabBtns.forEach(b => { b.classList.remove('active'); b.style.background = '#f1f2f6'; b.style.color = '#57606f'; b.style.borderColor = '#dcdde1'; });
                    tabContents.forEach(c => c.classList.remove('active'));
                    btn.classList.add('active');

                    currentActiveTab = btn.getAttribute('data-tavolo-name');

                    const catColor = btn.getAttribute('data-color');
                    const textColor = ['#f1c40f'].includes(catColor) ? '#333' : 'white';
                    btn.style.background = catColor; btn.style.color = textColor; btn.style.borderColor = catColor;
                    bottomPanel.querySelector(`#${btn.getAttribute('data-tab')}`).classList.add('active');
                }
            };
        });

        bottomPanel.querySelectorAll('.vola-btn').forEach(btn => {
            btn.onclick = (e) => {
                e.stopPropagation();
                const targetBtn = e.currentTarget;
                const tavolo = targetBtn.getAttribute('data-tavolo');
                const idx = parseInt(targetBtn.getAttribute('data-index'));
                const targetItem = atlasCategories[tavolo] ? atlasCategories[tavolo][idx] : null;

                if (!targetItem || !targetItem.layer) return;

                if (selectedLayer && selectedLayer !== targetItem.layer) {
                    resetFeatureStyle({ target: selectedLayer });
                }
                selectedLayer = targetItem.layer;
                map.closePopup();

                const layer = targetItem.layer;
                const geom = layer.feature.geometry;

                if (geom.type === 'Point') {
                    const latlng = [geom.coordinates[1], geom.coordinates[0]];
                    map.setView(latlng, 18, { animate: false });

                    if (checkMobile) {
                        map.panBy([0, 150], { animate: false });
                    } else {
                        map.panBy([-300, 0], { animate: false });
                    }
                } else {
                    const bounds = layer.getBounds();

                    if (checkMobile) {
                        map.fitBounds(bounds, {
                            paddingTopLeft: [20, 20],
                            paddingBottomRight: [20, 280],
                            maxZoom: 19,
                            animate: false
                        });
                    } else {
                        map.fitBounds(bounds, {
                            paddingTopLeft: [50, 50],
                            paddingBottomRight: [50, 180],
                            maxZoom: 19,
                            animate: false
                        });
                        map.panBy([-250, 0], { animate: false });
                    }
                }

                highlightFeature({ target: layer });
                showFeatureDetailsOnly(layer, tavolo);
            };
        });

        bottomPanel.querySelectorAll('input[name="baseMapChoice"]').forEach(radio => {
            radio.onchange = (e) => {
                if (e.target.value === 'osm') { map.addLayer(layer_OpenStreetMap_4); map.removeLayer(layer_GoogleSatellite_3); }
                else { map.addLayer(layer_GoogleSatellite_3); map.removeLayer(layer_OpenStreetMap_4); }
            };
        });

        bottomPanel.querySelectorAll('.custom-context-chk').forEach(chk => {
            chk.onchange = (e) => {
                const index = parseInt(e.target.getAttribute('data-index'));
                const targetLayer = contextLayers[index].layer;
                if (e.target.checked) { map.addLayer(targetLayer); } else { map.removeLayer(targetLayer); }
            };
        });
    };

    renderPanelContent();

    function setVh() {
        const currentMapEl = document.getElementById('map');
        if (!currentMapEl || !map) return;
        const runResize = () => {
            currentMapEl.style.width = window.innerWidth + 'px';
            currentMapEl.style.height = window.innerHeight + 'px';
            map.invalidateSize({ animate: false });
        };
        runResize();
        setTimeout(runResize, 100);
        setTimeout(runResize, 500);
    }
    setVh();
    window.addEventListener('resize', setVh);

    map.on('locationfound', function(e) {
        var radius = e.accuracy / 2;

        if (e.accuracy > 30000) {
            L.marker(e.latlng).addTo(map)
                .bindPopup("Posizione approssimativa stimata da rete").openPopup();

            map.setView(e.latlng, 16, { animate: false });
            if (window.innerWidth < 768) {
                map.panBy([0, 150], { animate: false });
            } else {
                map.panBy([-300, 0], { animate: false });
            }
        } else {
            L.circle(e.latlng, radius, {
                color: '#1a73e8',
                fillColor: '#1a73e8',
                fillOpacity: 0.15,
                weight: 1,
                interactive: false
            }).addTo(map);

            L.circleMarker(e.latlng, {
                radius: 8,
                color: '#ffffff',
                fillColor: '#1a73e8',
                fillOpacity: 1,
                weight: 3
            }).addTo(map)
              .bindPopup("Ti trovi qui (entro " + Math.round(radius) + " metri)");

            map.setView(e.latlng, 18, { animate: false });
            if (window.innerWidth < 768) {
                map.panBy([0, 150], { animate: false });
            } else {
                map.panBy([-300, 0], { animate: false });
            }
        }
    });

    map.on('locationerror', function(e) {
        alert("Impossibile determinare la posizione: " + e.message);
    });

    // --- I TUOI TRE PULSANTI ESISTENTI IN ALTO A SINISTRA ---
    const btnControl = L.control({ position: 'topleft' });
    btnControl.onAdd = function(map) {
        const container = L.DomUtil.create('div', 'leaflet-bar');
        container.style.marginTop = '0px';
        container.style.marginRight = '0px';
        container.style.display = 'flex';
        container.style.flexDirection = 'row';
        container.style.background = 'transparent';
        container.style.border = 'none';

        L.DomEvent.disableClickPropagation(container);
        L.DomEvent.on(container, 'mousewheel', L.DomEvent.stopPropagation);
        L.DomEvent.on(container, 'touchstart', L.DomEvent.stopPropagation);
        L.DomEvent.on(container, 'pointerdown', L.DomEvent.stopPropagation);

        const createBtn = (html, title, onClick, className) => {
            const btn = L.DomUtil.create('a', className || '', container);
            btn.innerHTML = html;
            btn.title = title;
            btn.href = '#';
            btn.style.width = '36px';
            btn.style.height = '36px';
            btn.style.lineHeight = '36px';
            btn.style.textAlign = 'center';
            btn.style.display = 'flex';
            btn.style.alignItems = 'center';
            btn.style.justifyContent = 'center';
            btn.style.fontSize = '18px';
            btn.style.backgroundColor = 'white';
            btn.style.color = '#333';
            btn.style.borderBottom = '1px solid #ccc';
            btn.style.textDecoration = 'none';
            btn.style.border = '1px solid #b0b0b0';
            btn.style.borderRadius = '4px';
            btn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.15)';

            L.DomEvent.on(btn, 'click', e => { L.DomEvent.stopPropagation(e); L.DomEvent.preventDefault(e); onClick(); });
            return btn;
        };

        // Pulsante Home 🌍
        createBtn('🌍', "Torna alla vista iniziale", () => {
            const bottomPanel = document.getElementById('custom-bottom-panel');
            if (bottomPanel) bottomPanel.classList.remove('open');

            const detailPanel = document.getElementById('feature-detail-panel');
            if (detailPanel) {
                detailPanel.classList.remove('in-integrazione');
                detailPanel.style.display = 'none';
            }

            if (selectedLayer) {
                resetFeatureStyle({ target: selectedLayer });
                selectedLayer = null;
            }
            if (map) map.closePopup();

            const isMobileDevice = window.innerWidth < 768;
            if (isMobileDevice) {
                map.setView([40.645, 14.805], 11.75, { animate: true });
            } else {
                map.fitBounds(initialBounds, { animate: true });
            }

            if (typeof renderPanelContent === 'function') {
                renderPanelContent();
            }
        }, 'btn-tutorial-home');

        // Pulsante Posizione 📍
        createBtn('📍', "Posizione", () => { map.locate(); }, 'btn-tutorial-locate');

        // Pulsante Cerca 🔍
        createBtn('🔍', "Cerca indirizzo a Salerno", () => {
            const box = document.getElementById('search-box-container');
            if (box.style.display === 'flex') {
                box.style.display = 'none';
            } else {
                box.style.display = 'flex';
                document.getElementById('search-input').focus();
            }
        }, 'btn-tutorial-search');

        return container;
    };
    btnControl.addTo(map);

    L.DomEvent.disableClickPropagation(bottomPanel);
    L.DomEvent.disableScrollPropagation(bottomPanel);
    L.DomEvent.on(bottomPanel, 'mousewheel touchstart pointerdown', (e) => {
        L.DomEvent.stopPropagation(e);
    });
});
```[cite: 1]
