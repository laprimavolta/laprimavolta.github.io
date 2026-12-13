let map;
let highlightLayer;
let selectedLayer = null;
let allTavoloLayers = [];
let currentActiveTab = null;

// URL della Web App di Google Apps Script
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwXCIXZZmxFYL4oiqtYJBhm_2R3MudJYMWE74_RcTEIDy2Gt6JpB_eFYqvHpgJtnHrP1w/exec";

const isMobile = window.innerWidth < 768;
const MIN_ZOOM_VISIBLE = isMobile ? 2 : 13;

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
        height: 100dvh !important;
        margin: 0 !important;
        padding: 0 !important;
    }

    /* Evita fessure/linee tra le tile su mobile */
    .leaflet-tile-container img {
        outline: 1px solid transparent;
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

    /* Rimuove l'apice del popup quando il form è centrato senza puntare a una geometria */
    .leaflet-popup.no-tip-popup .leaflet-popup-tip-container {
        display: none !important;
    }
    .no-tip-popup .leaflet-popup-close-button {
        display: none !important;
    }

    /* Span di contenimento per mantenere il pannello "aggiungi info" entro la mappa */
    #info-panel-viewport-span {
        display: inline-block;
        max-width: calc(100vw - 28px);
        max-height: calc(100dvh - 84px);
        box-sizing: border-box;
        overflow: hidden;
    }
    .indirizzo-popup .leaflet-popup-content-wrapper {
    max-width: none !important;
    width: auto !important;
}

.indirizzo-popup .leaflet-popup-content {
    min-width: 240px !important;
    max-width: 350px !important;
    width: auto !important;
    font-family: sans-serif;
    font-size: 12px;
    line-height: 1.35;
}

@media (max-width: 767px) {
    .indirizzo-popup .leaflet-popup-content {
        min-width: 190px !important;
        max-width: 260px !important;
        font-size: 12px;
    }
}
/* 1. Descrizione introduttiva ("Scegli come vuoi usare la mappa...") */
.gw-desc {
    font-size: 14px !important;
}

/* 2. Titolo di ciascun bottone ("Naviga", "Mappa nuovo elemento", ecc.) */
.gw-btn-choice span {
    font-size: 16px !important;
}

/* 3. Sottotitolo descrittivo dentro i bottoni (<small>...</small>) */
.gw-btn-choice small {
    font-size: 14px !important;
}
    /* Popup form con scorrimento interno fermo, senza rimbalzo e senza spazi extra */
    .leaflet-popup-content-wrapper {
        padding: 6px 8px !important;
        max-width: calc(100vw - 24px) !important;
        max-height: calc(100dvh - 76px) !important;
        border-radius: 10px !important;
        background: #ffffff !important;
        box-shadow: 0 8px 24px rgba(15, 23, 42, 0.22) !important;
        border: 1px solid #e2e8f0 !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
    }

    .leaflet-popup-content {
        margin: 0 !important;
        width: auto !important;
        max-width: 100% !important;
        max-height: 100% !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
    }

    .popup-form-scroll-wrap {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: stretch;
        margin: 0 !important;
        padding: 0 !important;
        max-width: 100% !important;
        max-height: 100% !important;
        overflow: hidden !important;
        overscroll-behavior: none !important;
        box-sizing: border-box !important;
    }

    #popup-form {
        width: 296px !important;
        max-width: 100% !important;
        max-height: min(64vh, calc(100dvh - 105px)) !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        overscroll-behavior: none !important;
        scroll-behavior: auto !important;
        touch-action: pan-y !important;
        -webkit-overflow-scrolling: auto !important;
        margin: 0 !important;
        padding: 0px 6px 4px 0px !important;
        box-sizing: border-box !important;
        font-family: sans-serif !important;
        font-size: 13px !important;
        color: #1e293b !important;
        scrollbar-width: thin !important;
        scrollbar-color: #94a3b8 #f1f5f9 !important;
    }

    #popup-form .form-header-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        margin: 0 0 6px 0;
        padding-bottom: 4px;
        border-bottom: 1px solid #e2e8f0;
    }

    #popup-form .form-title {
        margin: 0 !important;
        padding: 0 !important;
        border-bottom: none !important;
        text-align: left !important;
        font-size: 14px !important;
        font-weight: 700 !important;
        line-height: 1.2 !important;
    }

    #btn-chiudi-form-popup {
        background: none;
        border: none;
        color: #64748b;
        font-size: 16px;
        font-weight: 700;
        line-height: 1;
        padding: 0 2px;
        cursor: pointer;
        flex-shrink: 0;
    }

    #btn-chiudi-form-popup:hover {
        color: #dc2626;
    }

    #popup-form .form-field {
        margin-bottom: 8px !important;
    }

    #popup-form label {
        display: block !important;
        margin-bottom: 3px !important;
        font-size: 12px !important;
        font-weight: 600 !important;
        color: #334155 !important;
    }

    #popup-form input[type="text"],
    #popup-form input[type="email"],
    #popup-form textarea,
    #popup-form select {
        width: 100% !important;
        background-color: #f8fafc !important;
        color: #0f172a !important;
        border: 1px solid #cbd5e1 !important;
        border-radius: 6px !important;
        padding: 6px 8px !important;
        font-family: sans-serif !important;
        font-size: 13px !important;
        line-height: 1.35 !important;
        box-sizing: border-box !important;
        outline: none !important;
        transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease !important;
    }

    #popup-form input[type="text"]:hover,
    #popup-form input[type="email"]:hover,
    #popup-form textarea:hover,
    #popup-form select:hover {
        border-color: #94a3b8 !important;
        background-color: #ffffff !important;
    }

    #popup-form input[type="text"]:focus,
    #popup-form input[type="email"]:focus,
    #popup-form textarea:focus,
    #popup-form select:focus {
        border-color: #2563eb !important;
        background-color: #ffffff !important;
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15) !important;
    }

    #popup-form textarea {
        resize: vertical !important;
        min-height: 44px !important;
    }

    #btn-invia-segnalazione {
        margin-top: 4px !important;
        background: #16a34a !important;
        color: #ffffff !important;
        border: none !important;
        padding: 8px 12px !important;
        cursor: pointer !important;
        width: 100% !important;
        font-weight: 700 !important;
        font-size: 13px !important;
        border-radius: 6px !important;
        box-shadow: 0 2px 6px rgba(22, 163, 74, 0.25) !important;
    }

    #btn-invia-segnalazione:hover {
        background: #15803d !important;
    }

    #popup-form::-webkit-scrollbar {
        width: 8px !important;
    }

    #popup-form::-webkit-scrollbar-track {
        background: #f1f5f9 !important;
        border-radius: 6px !important;
    }

    #popup-form::-webkit-scrollbar-thumb {
        background: #94a3b8 !important;
        border-radius: 6px !important;
    }

    /* Tooltip Leaflet.Draw */
    .leaflet-draw-tooltip,
    #map .leaflet-draw-tooltip {
        background: rgba(30, 41, 59, 0.96) !important;
        color: #ffffff !important;
        border: 1px solid rgba(255, 255, 255, 0.28) !important;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35) !important;
        font-size: 13px !important;
        line-height: 1.35 !important;
        padding: 6px 10px !important;
        border-radius: 6px !important;
        z-index: 4000 !important;
        display: block !important;
        visibility: visible !important;
        opacity: 0.96 !important;
        pointer-events: none !important;
    }

    .leaflet-draw-tooltip.tooltip-awaiting-move,
    #map .leaflet-draw-tooltip.tooltip-awaiting-move {
        opacity: 0 !important;
    }

    .leaflet-draw-tooltip:before,
    .leaflet-error-draw-tooltip,
    .leaflet-draw-tooltip-single {
        display: none !important;
    }

    /* Pulsante PARTECIPA sopra i tre pulsanti in alto a sinistra */
    .partecipa-top-btn {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        top: 5px !important;
        width: 105px !important;
        height: 38px !important;
        padding: 0 12px !important;
        margin-bottom: 2px !important;
        background-color: #ffffff !important;
        color: #0f172a !important;
        border: 1px solid #b0b0b0 !important;
        border-radius: 4px !important;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15) !important;
        font-family: sans-serif !important;
        font-size: 13px !important;
        font-weight: 700 !important;
        letter-spacing: 0.6px !important;
        text-transform: uppercase !important;
        text-decoration: none !important;
        cursor: pointer !important;
        align-self: flex-start !important;
    }

    .partecipa-top-btn:hover {
        background-color: #f8fafc !important;
    }

    .top-left-controls-wrapper {
        display: flex !important;
        flex-direction: column !important;
        align-items: flex-start !important;
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
    }

    .top-left-action-row {
        display: flex !important;
        flex-direction: row !important;
        align-items: center !important;
        gap: 0px !important;
    }

    @media (max-width: 768px) {
        .leaflet-top.leaflet-left {
            position: fixed !important;
            width: 110px !important;
            top: 6px !important;
            left: 6px !important;
            z-index: 2060 !important;
            display: flex !important;
            visibility: visible !important;
            opacity: 1 !important;
            transform: none !important;
        }
        .leaflet-top.leaflet-right {
            position: fixed !important;
            top: 4px !important;
            right: 6px !important;
            z-index: 2060 !important;
            display: flex !important;
            visibility: visible !important;
            opacity: 1 !important;
            transform: none !important;
        }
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
        /* Posizionamento fisso tooltip su mobile */
        .leaflet-draw-tooltip,
        #map .leaflet-draw-tooltip {
            position: fixed !important;
            left: 16px !important;
            top: 108px !important;
            right: auto !important;
            bottom: auto !important;
            transform: none !important;
            pointer-events: none !important;
            width: auto !important;
            min-width: 180px !important;
            max-width: calc(100vw - 32px) !important;
            white-space: normal !important;
            text-align: center !important;
            z-index: 4000 !important;
            margin: 0 !important;
            font-size: 13px !important;
            line-height: 1.35 !important;
            padding: 8px 12px !important;
            border-radius: 8px !important;
            opacity: 1 !important;
        }
        /* Grandezza vertici su mobile */
        .leaflet-editing-icon {
            width: 16px !important;
            height: 16px !important;
            margin-left: -8px !important;
            margin-top: -8px !important;
            border-radius: 50% !important;
        }
        #info-panel-viewport-span {
            max-width: calc(100vw - 24px);
            max-height: calc(100dvh - 110px);
        }
        .leaflet-popup-content-wrapper {
            padding: 8px !important;
            max-width: calc(100vw - 20px) !important;
            max-height: calc(100dvh - 96px) !important;
            transition: none !important;
        }
        .leaflet-popup-content {
            margin: 0 !important;
            width: auto !important;
            max-width: 100% !important;
        }
        .leaflet-popup {
            transition: none !important;
        }
        .leaflet-popup-close-button {
            top: 6px !important;
            right: 8px !important;
            z-index: 25 !important;
        }
        #popup-form {
            width: min(248px, calc(100vw - 56px)) !important;
            max-width: 100% !important;
            max-height: min(46vh, calc(100dvh - 150px)) !important;
            overflow-y: auto !important;
            overflow-x: hidden !important;
            overscroll-behavior: none !important;
            scroll-behavior: auto !important;
            touch-action: pan-y !important;
            -webkit-overflow-scrolling: auto !important;
            margin-top: 2px !important;
            padding: 2px 6px 6px 2px !important;
        }
    }

    * {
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

    /* ==================== PANNELLO A SCOMPARSA DISEGNO / MODIFICA (DESTRA, SOTTO LOGO) ==================== */
    #custom-draw-panel {
        position: fixed;
        top: 62px;
        right: 6px;
        width: 205px;
        background: rgba(255, 255, 255, 0.98);
        backdrop-filter: blur(10px);
        box-shadow: 0 3px 12px rgba(0, 0, 0, 0.22);
        border-radius: 8px;
        border: 1px solid rgba(0, 0, 0, 0.12);
        z-index: 2050;
        padding: 6px 10px;
        font-family: sans-serif;
        font-size: 12px;
        color: #333;
        transition: width 0.25s ease, padding 0.25s ease;
    }

    #custom-draw-panel:not(.open) {
        width: auto !important;
        padding: 6px 8px;
    }

    #custom-draw-panel:not(.open) .draw-panel-body {
        display: none !important;
    }

    .draw-panel-title-wrap {
        display: inline-flex;
        align-items: center;
        gap: 0;
        color: #2c3e50;
        font-weight: bold;
        transition: gap 0.2s ease;
    }

    .draw-panel-pencil {
        font-size: 18px !important;
        line-height: 1 !important;
        display: inline-flex;
        align-items: center;
        justify-content: center;
    }

    .draw-panel-label {
        max-width: 0;
        opacity: 0;
        overflow: hidden;
        white-space: nowrap;
        font-size: 12px !important;
        line-height: 1.2 !important;
        transition: max-width 0.25s ease, opacity 0.2s ease;
    }

    #custom-draw-panel.open .draw-panel-title-wrap {
        gap: 6px;
    }

    #custom-draw-panel.open .draw-panel-label {
        max-width: 180px;
        opacity: 1;
    }

    .draw-panel-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        cursor: pointer;
        user-select: none;
        gap: 6px;
    }

    #custom-draw-panel.open .draw-panel-header {
        padding-bottom: 5px;
        margin-bottom: 6px;
        border-bottom: 1px solid #e1e1e1;
    }

    .draw-panel-body {
        display: flex;
        flex-direction: column;
        gap: 5px;
    }

    .draw-tool-btn {
        display: flex;
        align-items: center;
        gap: 6px;
        width: 100%;
        padding: 6px 8px;
        background: #f8f9fa;
        color: #2c3e50;
        border: 1px solid #ced4da;
        border-radius: 5px;
        font-size: 12px;
        font-weight: bold;
        cursor: pointer;
        text-align: left;
    }

    .draw-tool-btn:hover {
        background: #eef2f7;
    }

    .draw-tool-btn.active-tool {
        background: #2c3e50;
        color: #ffffff;
        border-color: #2c3e50;
    }

    @media (min-width: 768px) {
        #custom-draw-panel {
            top: 86px;
            right: 8px;
            width: 240px;
            font-size: 14px;
        }
        #custom-draw-panel:not(.open) {
            width: auto !important;
        }
        .draw-tool-btn {
            font-size: 14px;
        }
    }

    /* ==================== STILE MOBILE ==================== */
    #custom-bottom-panel {
        position: fixed; bottom: 0; left: 50%; transform: translateX(-50%);
        width: 100%; max-width: 1000px; max-height: 225px;
        background: rgba(255, 255, 255, 0.98); backdrop-filter: blur(10px);
        box-shadow: 0 -5px 25px rgba(0,0,0,0.3); transition: max-height 0.3s ease-in-out, padding 0.3s ease-in-out;
        z-index: 2000; padding: 10px 12px; box-sizing: border-box; text-align: left;
        font-family: sans-serif; font-size: 12px; color: #333;
        border-top-left-radius: 14px; border-top-right-radius: 14px;
        border: 1px solid rgba(0,0,0,0.1); display: flex; flex-direction: column;
    }

    #custom-bottom-panel:not(.open) {
        max-height: 44px !important;
        overflow: hidden !important;
        padding: 10px 12px !important;
    }

    #custom-bottom-panel:not(.open) .mobile-content-container {
        display: none !important;
    }

    .comune-label {
        background: #ffffff;
        border: 1px solid #333333;
        padding: 3px 7px;
        font-weight: bold;
        font-size: 10px;
        text-transform: uppercase;
        color: #000000;
        white-space: nowrap;
        box-shadow: 0 1px 3px rgba(0,0,0,0.3);
        text-align: center;
        display: inline-block;
        box-sizing: border-box;
        pointer-events: none;
        transform: translate(-50%, -50%);
    }

    /* ==================== DESKTOP STYLES ==================== */
    @media (min-width: 768px) {
        #custom-bottom-panel {
            position: fixed;
            top: 80px;
            left: 0px;
            bottom: auto;
            transform: none;
            width: 600px !important;
            height: 260px !important;
            max-height: 260px !important;
            padding: 10px 12px;
            display: flex;
            flex-direction: column;
            z-index: 2000;
            background: rgba(255, 255, 255, 0.98);
            backdrop-filter: blur(10px);
            box-shadow: 0 5px 20px rgba(0,0,0,0.25);
            border-radius: 12px;
            border: 1px solid rgba(0,0,0,0.1);
            box-sizing: border-box;
            transition: max-height 0.3s ease-in-out, width 0.3s ease-in-out, padding 0.3s ease-in-out;
        }

        #custom-bottom-panel:not(.open) {
            position: fixed !important;
            top: 80px !important;
            left: 0px !important;
            bottom: auto !important;
            transform: none !important;
            width: 200px !important;
            height: 36px !important;
            max-height: 36px !important;
            border-radius: 8px !important;
            padding: 4px 12px !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            background: #ffffff !important;
            box-shadow: 0 3px 10px rgba(0,0,0,0.15) !important;
            cursor: pointer !important;
            overflow: hidden !important;
        }

        #custom-bottom-panel:not(.open) .panel-main-header {
            writing-mode: horizontal-tb !important;
            display: flex !important;
            align-items: center !important;
            justify-content: space-between !important;
            height: 100% !important;
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            position: relative !important;
        }

        #custom-bottom-panel:not(.open) .panel-main-header b {
            font-size: 14px !important;
            color: #2c3e50 !important;
            padding: 0 !important;
            white-space: nowrap;
        }

        #custom-bottom-panel.open .panel-main-header b {
            font-size: 14px !important;
            padding: 0 !important;
        }
        #custom-bottom-panel:not(.open) .panel-main-header div {
            display: flex !important;
        }

        #custom-bottom-panel .desktop-main-container {
            display: flex;
            flex-direction: column;
            gap: 6px;
            flex-grow: 1;
            height: calc(100% - 30px);
            overflow: hidden;
            box-sizing: border-box;
        }

        #custom-bottom-panel .sub-section-title {
            font-size: 14px !important;
        }

        #custom-bottom-panel .sidebar-tab-btn {
            font-size: 14px !important;
        }

        #feature-detail-panel {
            position: fixed !important;
            top: 341px !important;
            left: 0px !important;
            width: 500px !important;
            min-height: 230px !important;
            max-height: 230px !important;
            border-radius: 12px;
            overflow-y: auto;
            background: rgba(255, 255, 255, 0.98);
            backdrop-filter: blur(10px);
            box-shadow: none !important;
            z-index: 2100;
            padding: 10px 12px;
            box-sizing: border-box;
            font-family: sans-serif;
            font-size: 14px;
            color: #333;
            display: none;
            flex-direction: column;
            border: 1px solid rgba(0,0,0,0.1);
        }
    }

    @media (max-width: 767px) {
        #feature-detail-panel {
            position: fixed; bottom: 0; left: 50%; transform: translateX(-50%);
            width: 100%; max-width: 1000px; height: 225px !important;
            background: rgba(255, 255, 255, 0.99); backdrop-filter: blur(10px);
            box-shadow: 0 -5px 25px rgba(0,0,0,0.4); z-index: 2100;
            padding: 10px 14px; box-sizing: border-box; font-family: sans-serif;
            font-size: 12px; color: #333; display: none; flex-direction: column;
            border-top-left-radius: 14px; border-top-right-radius: 14px;
            border: 1px solid rgba(0,0,0,0.1);
            overflow-y: auto;
            overscroll-behavior: none;
        }
    }

    #feature-detail-panel.in-integrazione #detail-nav-controls,
    #feature-detail-panel.in-integrazione #detail-body-content {
        display: none !important;
    }

    #feature-detail-panel.in-integrazione {
        overflow-y: hidden !important;
    }

    #integrazione-form-box {
        flex: 1 1 auto;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        overflow: hidden;
    }

    .int-campo-row {
        display: flex;
        align-items: stretch;
        gap: 8px;
        margin-bottom: 5px;
    }

    .int-campo-col {
        width: 50%;
        flex: 0 0 50%;
        display: flex;
        flex-direction: column;
        justify-content: center;
    }

    .int-campo-col #int-campo {
        width: 100%;
        padding: 4px 5px;
        border: 1px solid #bbb;
        border-radius: 4px;
        font-size: 12px;
        background: #fff;
        box-sizing: border-box;
    }

    .int-attuale-col {
        flex: 1 1 auto;
        min-width: 0;
        font-size: 13px;
        color: #555;
        background: #fff;
        padding: 4px 6px;
        border-radius: 4px;
        border: 1px dashed #dcdde1;
        max-height: 44px;
        overflow-y: auto;
        box-sizing: border-box;
        line-height: 1.25;
    }

    .int-email-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 0px;
    }

    .int-email-row #int-email {
        width: 50% !important;
        flex: 0 0 50% !important;
        margin-bottom: 0 !important;
        box-sizing: border-box;
    }

    .int-email-row #int-invia {
        flex: 1 1 auto !important;
        white-space: nowrap;
        box-sizing: border-box;
    }

    #custom-bottom-panel:not(.open) .desktop-main-container { display: none !important; }

    .panel-main-header { flex-shrink: 0; display: flex; justify-content: space-between; align-items: center; padding-bottom: 4px; border-bottom: 1px solid #e1e1e1; margin-bottom: 4px; cursor: pointer; user-select: none; width: 100%; position: relative; z-index: 2005; }
    #custom-bottom-panel:not(.open) .panel-main-header { border-bottom: none; margin-bottom: 0; padding-bottom: 0; }

    .sub-section-title { font-weight: bold; color: #555; margin-bottom: 3px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
    .sidebar-tab-btn { background: #f1f2f6; border: 1px solid #dcdde1; border-radius: 4px; padding: 4px 6px; font-size: 11px; cursor: pointer; font-weight: bold; color: #57606f; text-align: left; transition: all 0.2s ease; touch-action: manipulation; }
    .sidebar-tab-content { display: none; flex-direction: column; flex-grow: 1; overflow: hidden; height: 100%; }
    .sidebar-tab-content.active { display: flex; }

    .panel-scrollable-grid { flex-grow: 1; overflow-x: auto; overflow-y: hidden; display: flex; gap: 8px; padding-bottom: 4px; align-items: flex-start; overscroll-behavior-x: none; -webkit-overflow-scrolling: touch; }
    .feature-vertical-column { display: flex; flex-direction: column; gap: 3px; min-width: 140px; flex-shrink: 0; }

    .feature-detail-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid #e1e1e1;
        padding-bottom: 4px;
        margin-bottom: 4px;
        flex-shrink: 0;
    }

    .close-feature-btn {
        background: #e74c3c;
        color: white;
        border: none;
        border-radius: 50%;
        width: 22px;
        height: 22px;
        font-weight: bold;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
    }

    .detail-table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 2px;
    }

    .detail-table tr {
        border-bottom: 1px solid #e1e1e1;
    }

    .detail-table tr:last-child {
        border-bottom: 1px solid #e1e1e1;
    }

    .detail-table th, .detail-table td {
        padding: 5px 4px;
        text-align: left;
        vertical-align: top;
    }

    .detail-table th {
        width: 30%;
        color: #555;
        font-weight: 600;
        background-color: #f8f9fa;
        border-right: 1px solid #e1e1e1;
    }

    .detail-table td {
        width: 70%;
        color: #2c3e50;
    }

    /* Stile per il box di ricerca indirizzi */
    #search-box-container {
        position: fixed;
        top: 42px;
        left: 110px;
        height: 36px;
        box-sizing: border-box;
        background: white;
        padding: 4px 8px;
        border-radius: 6px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.18);
        z-index: 3000;
        display: none;
        align-items: center;
        gap: 5px;
        font-family: sans-serif;
    }

    #search-input {
        border: 1px solid #ccc;
        border-radius: 4px;
        padding: 5px 8px;
        font-size: 12px;
        width: 220px;
        outline: none;
    }

    #search-btn-submit {
        background: #3498db;
        color: white;
        border: none;
        border-radius: 4px;
        padding: 5px 8px;
        font-size: 12px;
        cursor: pointer;
        font-weight: bold;
    }

    #search-close {
        cursor: pointer;
        font-size: 14px;
        font-weight: bold;
        color: #e74c3c;
        margin-left: 2px;
    }

    @media (max-width: 767px) {
        #search-box-container {
            top: 46px;
            left: 120px;
            right: 62px;
            width: auto;
            max-width: calc(100vw - 1244 px - 68px);
            height: 36px;
            justify-content: space-between;
            box-shadow: 0 2px 8px rgba(0,0,0,0.18);
        }
        #search-input {
            flex: 1 1 auto;
            min-width: 0;
            width: auto;
        }
    }

    /* ==================== PERCORSO GUIDATO A POP-UP ==================== */
    #guided-wizard-overlay {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.52);
        z-index: 4500;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        font-family: sans-serif;
    }

    #guided-wizard-overlay.floating-mode {
        inset: auto;
        bottom: 14px;
        left: 50%;
        transform: translateX(-50%);
        width: min(440px, calc(100vw - 24px));
        background: transparent;
        padding: 0;
        pointer-events: none;
    }

    @media (max-width: 767px) {
        #guided-wizard-overlay.floating-mode {
            bottom: 58px !important;
        }
    }

    #guided-wizard-card {
        width: 100%;
        max-width: 420px;
        max-height: calc(100dvh - 32px);
        overflow-y: auto;
        background: #ffffff;
        color: #0f172a;
        border-radius: 14px;
        padding: 18px 16px;
        box-shadow: 0 14px 36px rgba(15, 23, 42, 0.32);
        border: 1px solid #e2e8f0;
        box-sizing: border-box;
        pointer-events: auto;
    }

    #guided-wizard-overlay.floating-mode #guided-wizard-card {
        max-width: 100%;
        max-height: calc(100dvh - 110px);
        padding: 12px 14px;
        border: 2px solid #2563eb;
        box-shadow: 0 10px 28px rgba(15, 23, 42, 0.38);
    }

    .gw-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 8px;
        margin-bottom: 8px;
    }

    .gw-title {
        margin: 0;
        font-size: 17px;
        font-weight: 700;
        color: #0f172a;
        line-height: 1.25;
    }

    .gw-step-badge {
        display: inline-block;
        background: #eff6ff;
        color: #1d4ed8;
        font-size: 11px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 999px;
        margin-bottom: 6px;
    }

    .gw-close-x {
        background: none;
        border: none;
        color: #64748b;
        font-size: 18px;
        font-weight: 700;
        line-height: 1;
        cursor: pointer;
        padding: 0 2px;
        flex-shrink: 0;
    }

    .gw-close-x:hover {
        color: #dc2626;
    }

    .gw-desc {
        margin: 0 0 12px 0;
        font-size: 13px;
        line-height: 1.45;
        color: #334155;
    }

    .gw-desc-justified {
        text-align: justify;
        text-justify: inter-word;
    }

    .gw-example {
        margin: -6px 0 10px 0;
        font-size: 12px;
        color: #64748b;
        font-style: italic;
    }

    .gw-btn-stack {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 8px;
    }

    .gw-btn-row {
        display: flex;
        gap: 8px;
        margin-top: 12px;
    }

    .gw-btn {
        flex: 1 1 auto;
        padding: 9px 12px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: #f8fafc;
        color: #0f172a;
        font-size: 14px !important;
        font-weight: 700;
        cursor: pointer;
        text-align: center;
        line-height: 1.25;
    }

    .gw-btn:hover {
        background: #eef2f7;
    }

    .gw-btn-primary {
        background: #2563eb;
        color: #ffffff;
        border-color: #2563eb;
    }

    .gw-btn-primary:hover {
        background: #1d4ed8;
    }

    .gw-btn-success {
        background: #16a34a;
        color: #ffffff;
        border-color: #16a34a;
    }

    .gw-btn-success:hover {
        background: #15803d;
    }

    .gw-btn-danger-outline {
        background: #ffffff;
        color: #dc2626;
        border-color: #fecaca;
    }

    .gw-btn-choice {
        text-align: left;
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding: 10px 12px;
    }

    .gw-btn-choice small {
        font-weight: 400;
        font-size: 12px;
        color: #475569;
    }

    .gw-input,
    .gw-textarea,
    .gw-select {
        width: 100%;
        padding: 8px 10px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        font-family: sans-serif;
        font-size: 14px;
        color: #0f172a;
        background-color: #ffffff !important;
        box-sizing: border-box;
        outline: none;
    }

    .gw-input:focus,
    .gw-textarea:focus,
    .gw-select:focus {
        border-color: #2563eb;
        background-color: #ffffff !important;
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.14);
    }

    .gw-textarea {
        min-height: 76px;
        resize: vertical;
    }

    .gw-search-inline {
        display: flex;
        gap: 6px;
        margin-bottom: 6px;
    }

    .gw-search-inline .gw-input {
        flex: 1 1 auto;
    }

    .gw-search-inline button {
        background: #3498db;
        color: #ffffff;
        border: none;
        border-radius: 8px;
        padding: 0 12px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        flex-shrink: 0;
    }

    .gw-suggestions-list {
        max-height: 135px;
        overflow-y: auto;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        background: #ffffff;
        margin-bottom: 8px;
        display: flex;
        flex-direction: column;
    }

    .gw-suggestion-btn {
        width: 100%;
        text-align: left;
        padding: 7px 9px;
        border: none;
        border-bottom: 1px solid #e2e8f0;
        background: #ffffff;
        color: #0f172a;
        font-size: 12px;
        line-height: 1.3;
        cursor: pointer;
    }

    .gw-suggestion-btn:last-child {
        border-bottom: none;
    }

    .gw-suggestion-btn:hover {
        background: #eff6ff;
    }

    /* Selezione ad albero per tematica: tematiche sempre ben visibili + lista elementi a scorrimento */
   .gw-tree-shell {
    height: 300px;
    max-height: 300px;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    -webkit-overflow-scrolling: touch;
}

    .gw-tree-group {
        border: 1px solid #cbd5e1;
        border-radius: 7px;
        background: #ffffff;
        overflow: hidden;
        flex-shrink: 0;
    }

    .gw-tree-cat-btn {
        width: 100%;
        min-height: 34px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 8px 10px;
        border: none;
        background: #ffffff;
        font-size: 14px;
        font-weight: 700;
        color: #1e293b;
        cursor: pointer;
        text-align: left;
        flex-shrink: 0;
    }

 .gw-tree-items {
    max-height: none;
    overflow-y: visible;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
    padding: 6px 8px 8px 8px;
}

.gw-tree-item-btn {
    width: 100%;
    min-width: 0;
    text-align: left;
    padding: 6px 8px;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: #ffffff;
    color: #0f172a;
    font-size: 14px;
    line-height: 1.3;
    cursor: pointer;
    white-space: normal;
    overflow-wrap: anywhere;
}

    .gw-tree-item-btn:hover {
        border-color: #2563eb;
        background: #eff6ff;
    }

    .gw-int-grid {
        max-height: 290px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding-right: 2px;
    }

    .gw-int-card {
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        padding: 8px;
        background: #ffffff;
    }

    .gw-int-card label {
        display: block;
        font-size: 15px !important;
        font-weight: 700;
        color: #1e293b;
        margin-bottom: 3px;
    }

    .gw-int-current {
        font-size: 14px;
        color: #475569;
        background: #f8fafc;
        border: 1px dashed #cbd5e1;
        border-radius: 5px;
        padding: 4px 6px;
        margin-bottom: 5px;
        line-height: 1.3;
    }

    .gw-summary-box {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 8px 10px;
        font-size: 12px;
        line-height: 1.4;
        color: #1e293b;
        max-height: 210px;
        overflow-y: auto;
    }
`;
document.head.appendChild(customStyleTag);

const tavoloColors = {
    'ambiente': '#2ecc71',
    'cultura': '#e67e22',
    'spazi pubblici': '#8e44ad',
    'salute': '#d63031',
    'servizi urbani': '#0984e3',
};

function getTavoloColor(tavoloName) {
    if (!tavoloName) return '#3b71e6';
    const key = tavoloName.toLowerCase().trim();
    for (const [k, color] of Object.entries(tavoloColors)) {
        if (key.includes(k)) return color;
    }
    let hash = 0;
    for (let i = 0; i < tavoloName.length; i++) {
        hash = tavoloName.charCodeAt(i) + ((hash << 5) - hash);
    }
    const palette = ['#3b71e6', '#2ecc71', '#e74c3c', '#f39c12', '#9b59b6', '#1abc9c', '#e67e22', '#34495e'];
    return palette[Math.abs(hash) % palette.length];
}

function highlightFeature(e) {
    var layer = e.target;
    if (layer.setStyle) {
        layer.setStyle({ color: '#ff0000', weight: 2 });
    }
    if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge && layer.bringToFront) {
        layer.bringToFront();
    }
}

function resetFeatureStyle(e) {
    var layer = e.target;
    if (!layer.feature) return;
    const prop = layer.feature.properties;
    const tematica = prop['Tematica'] || 'Altro';
    const catColor = getTavoloColor(tematica);
    if (layer.feature.geometry.type === 'Point') {
        layer.setStyle({ radius: 8.0, opacity: 1, color: 'rgba(35,35,35,1.0)', weight: 1, fill: true, fillOpacity: 1, fillColor: catColor });
    } else {
        layer.setStyle({ opacity: 1, color: 'rgba(35,35,35,1.0)', weight: 1.0, fill: true, fillOpacity: 0.6, fillColor: catColor });
    }
}

function checkZoomVisibility() {
    if (!map) return;
    const currentZoom = map.getZoom();

    if (currentZoom >= MIN_ZOOM_VISIBLE) {
        allTavoloLayers.forEach(l => {
            if (!map.hasLayer(l)) map.addLayer(l);
        });
    } else {
        allTavoloLayers.forEach(l => {
            if (map.hasLayer(l)) map.removeLayer(l);
        });
        map.closePopup();
        if (selectedLayer) {
            resetFeatureStyle({ target: selectedLayer });
            selectedLayer = null;
        }
    }
}

function showFeatureDetailsOnly(layer, tavoloName) {
    if (selectedLayer && selectedLayer !== layer) {
        resetFeatureStyle({ target: selectedLayer });
    }
    selectedLayer = layer;
    map.closePopup();

    highlightFeature({ target: layer });

    const props = layer.feature.properties;
    const standardKeys = ['Nome', 'Criticità', 'Proposta', 'Stato proposta', 'Tematica'];

    const extraFields = [];
    for (const [key, value] of Object.entries(props)) {
        if (!standardKeys.includes(key) && value !== null && value !== '') {
            extraFields.push({ key, value });
        }
    }

    window.currentDetailSlide = 1;
    window.currentDetailExtraFields = extraFields;
    window.currentDetailTableData = { props, tavoloName };

    window.renderDetailSlide();
}

window.renderDetailSlide = function() {
    const detailPanel = document.getElementById('feature-detail-panel');
    if (!detailPanel || !window.currentDetailTableData) return;

    detailPanel.classList.remove('in-integrazione');

    const { props, tavoloName } = window.currentDetailTableData;

    const allFields = [];
    const mainKeys = ['Nome', 'Tematica', 'Criticità', 'Proposta'];

    mainKeys.forEach(k => {
        const val = (k === 'Tematica') ? (props['Tematica'] || tavoloName) : props[k];
        allFields.push({
            key: k,
            value: (val !== null && val !== undefined && val !== '') ? val : 'N/D'
        });
    });

    const azioniVal = props['Azioni/Referente'];
    allFields.push({
        key: 'Azioni/Referente',
        value: (azioniVal !== null && azioniVal !== undefined && azioniVal !== '') ? azioniVal : 'N/D'
    });

    const excludedKeys = [...mainKeys, 'Azioni/Referente'];
    for (const [key, value] of Object.entries(props)) {
        if (!excludedKeys.includes(key)) {
            allFields.push({
                key: key,
                value: (value !== null && value !== undefined && value !== '') ? value : 'N/D'
            });
        }
    }

    if (allFields.length === 0) return;

    const slides = [];
    const testFieldsHeight = (fields) => {
        let testHtml = `<table class="detail-table" style="width:100%;">`;
        fields.forEach(item => {
            testHtml += `<tr><th style="width:30%;">${item.key}</th><td style="width:70%; word-break:break-word;">${item.value}</td></tr>`;
        });
        testHtml += `</table>`;

        const measureDiv = document.createElement('div');
        measureDiv.style.cssText = 'position:absolute; visibility:hidden; width:296px; font-family:sans-serif; font-size:13px; box-sizing:border-box;';
        measureDiv.innerHTML = testHtml;
        document.body.appendChild(measureDiv);
        const height = measureDiv.offsetHeight;
        document.body.removeChild(measureDiv);

        return height;
    };

    let tempFields = [];
    for (let i = 0; i < allFields.length; i++) {
        tempFields.push(allFields[i]);
        if (testFieldsHeight(tempFields) > 175) {
            if (tempFields.length > 1) {
                const lastItem = tempFields.pop();
                slides.push([...tempFields]);
                tempFields = [lastItem];
            } else {
                slides.push([...tempFields]);
                tempFields = [];
            }
        }
    }
    if (tempFields.length > 0) {
        slides.push(tempFields);
    }

    const totalPages = slides.length;
    if (!window.currentDetailSlide || window.currentDetailSlide > totalPages) {
        window.currentDetailSlide = 1;
    }
    const slide = window.currentDetailSlide;
    const activeSlideFields = slides[slide - 1] || slides[0];

    let contentHtml = `<table class="detail-table">`;
    activeSlideFields.forEach(item => {
        contentHtml += `<tr><th>${item.key}</th><td>${item.value}</td></tr>`;
    });
    contentHtml += `</table>`;

    let leftArrowStyle = (slide > 1) ? "cursor:pointer; opacity:1;" : "cursor:default; opacity:0.3;";
    let rightArrowStyle = (slide < totalPages) ? "cursor:pointer; opacity:1;" : "cursor:default; opacity:0.3;";

    let leftAction = (slide > 1) ? `onclick="window.changeDetailSlide(${slide - 1})"` : "";
    let rightAction = (slide < totalPages) ? `onclick="window.changeDetailSlide(${slide + 1})"` : "";

    let navControls = '';
    if (totalPages > 1) {
        navControls = `
            <div id="detail-nav-controls" style="display:flex; justify-content:center; align-items:center; gap:8px; margin-top:auto; padding-top:2px;">
                <span ${leftAction} title="Pagina precedente" style="${leftArrowStyle} font-size:12px;">⬅️</span>
                <span style="font-size:11px; color:#666; font-weight:normal;">${slide}/${totalPages}</span>
                <span ${rightAction} title="Pagina successiva" style="${rightArrowStyle} font-size:12px;">➡️</span>
            </div>
        `;
    }

    const elementoId = props.ID || (selectedLayer && selectedLayer.feature && selectedLayer.feature.id) || '';
    const integraBtnHtml = elementoId
        ? `<button type="button" onclick="window.apriFormIntegrazioneScheda()" style="background:#ffffff; color:#000000; border:1px solid #e74c3c; border-radius:6px; padding:2px 4px; font-size:14px; font-weight:bold; cursor:pointer;">✏️</button>`
        : '';

    detailPanel.innerHTML = `
        <div class="feature-detail-header">
            <b style="font-size:14px; color:#2c3e50;">📋 Dettaglio Elemento</b>
            <div style="display:flex; align-items:center; gap:6px;">
                ${integraBtnHtml}
                <button class="close-feature-btn" onclick="closeFeaturePanel()">✕</button>
            </div>
        </div>
        <div id="detail-body-content" style="flex-grow:1; overflow:auto;">
            ${contentHtml}
        </div>
        ${navControls}
    `;
    detailPanel.style.display = 'flex';
};

window.changeDetailSlide = function(targetSlide) {
    window.currentDetailSlide = targetSlide;
    window.renderDetailSlide();
};

// ==================== INTEGRAZIONE SINGOLA SCHEDA CON SCELTA CAMPO ====================
const CAMPI_MODIFICABILI = ['Criticità', 'Proposta', 'Stato proposta', 'Azioni/Referente', 'Allegato'];
const STATI_PROPOSTA_OPZIONI = [
    'Da valutare',
    'In discussione',
    'Approvata',
    'In attuazione',
    'Realizzata'
];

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
        .replace(/'/g, '&#39;')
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

    const statiOptionsHtml = STATI_PROPOSTA_OPZIONI
        .map(stato => `<option value="${escapeHtmlAttr(stato)}">${escapeHtmlText(stato)}</option>`)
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
        <select id="int-contenuto-select" style="display:none; width:100%; height:34px; padding:4px 6px; border:1px solid #bbb; border-radius:4px; margin-bottom:5px; font-size:12px; box-sizing:border-box;">
            <option value="" selected disabled>Seleziona uno stato...</option>
            ${statiOptionsHtml}
        </select>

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
    const contenutoSelectEl = document.getElementById('int-contenuto-select');

    function aggiornaCampoIntegrazione() {
        const campoScelto = selectCampo.value;
        const val = props[campoScelto];
        const testoVal = (val !== undefined && val !== null && val !== '') ? val : 'Nessun valore attuale';
        anteprimaEl.innerHTML = `<b>Attuale (${escapeHtmlText(campoScelto)}):</b> ${escapeHtmlText(testoVal)}`;

        const isStatoProposta = campoScelto === 'Stato proposta';
        if (isStatoProposta) {
            contenutoEl.style.display = 'none';
            contenutoSelectEl.style.display = '';
            contenutoSelectEl.value = STATI_PROPOSTA_OPZIONI.includes(String(val ?? '')) ? String(val) : '';
        } else {
            contenutoSelectEl.style.display = 'none';
            contenutoEl.style.display = '';
            contenutoEl.placeholder = campoScelto.toLowerCase() === 'allegato'
                ? "Incolla URL o link da aggiungere..."
                : `Scrivi qui l'integrazione per '${campoScelto}'...`;
        }
    }

    aggiornaCampoIntegrazione();
    selectCampo.onchange = aggiornaCampoIntegrazione;

    document.getElementById('int-annulla').onclick = chiudiFormIntegrazione;

    document.getElementById('int-invia').onclick = () => {
        const campoScelto = selectCampo.value;
        const contenuto = (campoScelto === 'Stato proposta')
            ? contenutoSelectEl.value.trim()
            : contenutoEl.value.trim();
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
    const mapEl = document.getElementById('map');
    if (mapEl) {
        mapEl.style.width = window.innerWidth + 'px';
        mapEl.style.height = window.innerHeight + 'px';
    }

    map = L.map('map', {
        zoomControl: false,
        maxZoom: 19,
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

    function resetMapToInitialView(animate = false) {
        const bottomPanelEl = document.getElementById('custom-bottom-panel');
        if (bottomPanelEl) bottomPanelEl.classList.remove('open');

        const detailPanelEl = document.getElementById('feature-detail-panel');
        if (detailPanelEl) {
            detailPanelEl.classList.remove('in-integrazione');
            detailPanelEl.style.display = 'none';
        }

        if (selectedLayer) {
            resetFeatureStyle({ target: selectedLayer });
            selectedLayer = null;
        }
        if (map) map.closePopup();

        if (window.innerWidth < 768) {
            map.setView([40.645, 14.805], 11.75, { animate: animate });
        } else {
            map.fitBounds(initialBounds, { animate: animate });
            if (map.getZoom() < 13) {
                map.setZoom(13, { animate: animate });
            }
        }

        if (typeof renderPanelContent === 'function') {
            renderPanelContent();
        }
    }

    resetMapToInitialView(false);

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
        pane: 'pane_GoogleSatellite_3', minZoom: 1, maxZoom: 19, noWrap: true, keepBuffer: 6, updateWhenIdle: false, updateInterval: 100
    });

    map.createPane('pane_OpenStreetMap_4'); map.getPane('pane_OpenStreetMap_4').style.zIndex = 403;
    var layer_OpenStreetMap_4 = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        pane: 'pane_OpenStreetMap_4', minZoom: 1, maxZoom: 19, noWrap: true, keepBuffer: 6, updateWhenIdle: false, updateInterval: 100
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

    // ==================== TRADUZIONE ITALIANA LEAFLET.DRAW (SOLO POLIGONO E PUNTO) ====================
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
            polygon: 'Disegna un poligono',
            marker: 'Inserisci un punto'
        };

        L.drawLocal.draw.handlers.marker = {
            tooltip: {
                start: 'Fai clic o tocca la mappa per posizionare il punto.'
            }
        };
        L.drawLocal.draw.handlers.polygon = {
            error: '',
            tooltip: {
                start: 'Fai clic o tocca la mappa per iniziare l’area.',
                cont: 'Continua a cliccare o toccare per aggiungere vertici.',
                end: 'Fai clic o tocca il primo punto per chiudere l’area.'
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
                    text: 'Trascina i vertici per modificare.',
                    subtext: ''
                }
            };
            L.drawLocal.edit.handlers.remove = {
                tooltip: {
                    text: 'Fai clic o tocca una geometria per rimuoverla.'
                }
            };
        }
    }

    if (window.L && L.Draw && L.Draw.Polygon) {
        L.Draw.Polygon.prototype._hasAncestor = function () {
            return false;
        };
        L.Draw.Polygon.prototype._showErrorTooltip = function () {};
        if (L.Draw.Polygon.prototype.options) {
            L.Draw.Polygon.prototype.options.showLength = false;
        }
    }

    if (window.L && L.Draw && L.Draw.Feature && L.Draw.Feature.prototype) {
        L.Draw.Feature.prototype._showErrorTooltip = function () {};
    }

    let activeDrawHandler = null;
    let activeEditHandler = null;
    let activeDeleteHandler = null;
    let mobileTooltipPinTimer = null;

    function isMobileNow() {
        return window.innerWidth < 768;
    }

    function hasAnyActiveDrawMode() {
        return !!(activeDrawHandler || activeEditHandler || activeDeleteHandler);
    }

    function hasPolygonInDrawnItems() {
        if (!drawnItems || typeof drawnItems.getLayers !== 'function') return false;
        let found = false;
        drawnItems.eachLayer(layer => {
            if (layer instanceof L.Polygon && !(layer instanceof L.Rectangle)) {
                found = true;
            }
        });
        return found;
    }

    function setPolygonMapLock(locked) {
        if (!map) return;
        const container = map.getContainer();
        if (container) {
            container.style.removeProperty('touch-action');
        }

        if (locked) {
            if (map.dragging && map.dragging.enabled()) map.dragging.disable();
            if (map.touchZoom && map.touchZoom.enabled()) map.touchZoom.disable();
            if (map.doubleClickZoom && map.doubleClickZoom.enabled()) map.doubleClickZoom.disable();
        } else {
            if (map.dragging && !map.dragging.enabled()) map.dragging.enable();
            if (map.touchZoom && !map.touchZoom.enabled()) map.touchZoom.enable();
            if (map.doubleClickZoom && !map.doubleClickZoom.enabled()) map.doubleClickZoom.enable();
        }
    }

    function syncPolygonMapLock() {
        const drawingPolygon = activeDrawHandler instanceof L.Draw.Polygon;
        const editingPolygon = !!activeEditHandler && hasPolygonInDrawnItems();
        setPolygonMapLock(drawingPolygon || editingPolygon);
    }

    function applyMobileTooltipLock(el) {
        if (!el || !isMobileNow()) return;
        el.style.setProperty('position', 'fixed', 'important');
        el.style.setProperty('left', '16px', 'important');
        el.style.setProperty('top', '108px', 'important');
        el.style.setProperty('right', 'auto', 'important');
        el.style.setProperty('bottom', 'auto', 'important');
        el.style.setProperty('transform', 'none', 'important');
        el.style.setProperty('max-width', 'calc(100vw - 32px)', 'important');
        el.style.setProperty('opacity', '1', 'important');
    }

    function stopMobileTooltipPinLoop() {
        if (mobileTooltipPinTimer) {
            clearInterval(mobileTooltipPinTimer);
            mobileTooltipPinTimer = null;
        }
    }

    function startMobileTooltipPinLoop() {
        stopMobileTooltipPinLoop();
        if (!isMobileNow()) return;
        mobileTooltipPinTimer = setInterval(() => {
            if (!isMobileNow() || !hasAnyActiveDrawMode()) {
                stopMobileTooltipPinLoop();
                return;
            }
            document.querySelectorAll('.leaflet-error-draw-tooltip').forEach(errEl => errEl.remove());
            document.querySelectorAll('.leaflet-draw-tooltip').forEach(el => {
                if (el.style.display !== 'none') {
                    applyMobileTooltipLock(el);
                }
            });
        }, 80);
    }

    function armDesktopTooltipNoFlash() {
        document.querySelectorAll('.leaflet-draw-tooltip').forEach(el => {
            el.classList.add('tooltip-awaiting-move');
            applyMobileTooltipLock(el);
        });
    }

    function revealDesktopTooltipOnMove() {
        document.querySelectorAll('.leaflet-draw-tooltip.tooltip-awaiting-move').forEach(el => {
            el.classList.remove('tooltip-awaiting-move');
        });
        ensureTooltipVisible();
    }

    function ensureTooltipVisible() {
        document.querySelectorAll('.leaflet-error-draw-tooltip').forEach(errEl => errEl.remove());
        document.querySelectorAll('.leaflet-draw-tooltip').forEach(el => {
            el.style.setProperty('display', 'block', 'important');
            el.style.setProperty('visibility', 'visible', 'important');
            el.style.setProperty('z-index', '4000', 'important');
            el.style.setProperty('pointer-events', 'none', 'important');

            if (!isMobileNow()) {
                el.style.setProperty('opacity', el.classList.contains('tooltip-awaiting-move') ? '0' : '0.96', 'important');
            } else {
                applyMobileTooltipLock(el);
            }
        });
    }

    const tooltipObserver = new MutationObserver(() => {
        if (isMobileNow()) {
            document.querySelectorAll('.leaflet-draw-tooltip').forEach(el => {
                if (el.style.display !== 'none') {
                    applyMobileTooltipLock(el);
                }
            });
        }
    });
    tooltipObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class']
    });

    function clearDrawTooltips() {
        stopMobileTooltipPinLoop();
        document.querySelectorAll('.leaflet-error-draw-tooltip').forEach(errEl => errEl.remove());
        document.querySelectorAll('.leaflet-draw-tooltip').forEach(el => {
            el.classList.remove('tooltip-awaiting-move');
            el.style.display = 'none';
        });
    }

    function startTooltipSync() {
        armDesktopTooltipNoFlash();
        ensureTooltipVisible();
        startMobileTooltipPinLoop();
        requestAnimationFrame(() => {
            armDesktopTooltipNoFlash();
            ensureTooltipVisible();
        });
        setTimeout(() => {
            armDesktopTooltipNoFlash();
            ensureTooltipVisible();
        }, 60);
    }

    map.on('mousemove', revealDesktopTooltipOnMove);

    map.on('draw:drawstart draw:editstart draw:deletestart', () => {
        syncPolygonMapLock();
        startTooltipSync();
    });

    map.on('draw:drawvertex draw:editvertex moveend zoomend', () => {
        syncPolygonMapLock();
        revealDesktopTooltipOnMove();
    });

    // ==================== PANNELLO A SCOMPARSA LEAFLET.DRAW (SOLO POLIGONO E PUNTO) ====================
    var drawnItems = new L.FeatureGroup();
    map.addLayer(drawnItems);

    let lastDrawnLayer = null;

    const drawPanel = document.createElement('div');
    drawPanel.id = 'custom-draw-panel';
    drawPanel.innerHTML = `
        <div class="draw-panel-header" id="draw-panel-toggle">
            <span class="draw-panel-title-wrap">
                <span class="draw-panel-pencil">✏️</span>
                <span class="draw-panel-label">Aggiungi alla mappa</span>
            </span>
            <span id="draw-panel-arrow" style="font-size:11px; font-weight:bold; color:#3498db;">▼</span>
        </div>
        <div class="draw-panel-body">
            <button type="button" class="draw-tool-btn" id="btn-draw-polygon">⬟ Nuova area/edificio</button>
            <button type="button" class="draw-tool-btn" id="btn-draw-marker">📍 Nuovo punto</button>
            <button type="button" class="draw-tool-btn" id="btn-edit-drawn">🛠️ Modifica area o punto</button>
            <button type="button" class="draw-tool-btn" id="btn-delete-drawn">🗑️ Elimina disegno</button>
            <button type="button" class="draw-tool-btn" id="btn-insert-info">📝 Inserisci info</button>
        </div>
    `;
    document.body.appendChild(drawPanel);

    L.DomEvent.disableClickPropagation(drawPanel);
    L.DomEvent.disableScrollPropagation(drawPanel);

    function openDrawPanel() {
        drawPanel.classList.add('open');
        const arrow = document.getElementById('draw-panel-arrow');
        if (arrow) arrow.textContent = '▲';
    }

    function closeDrawPanel() {
        drawPanel.classList.remove('open');
        const arrow = document.getElementById('draw-panel-arrow');
        if (arrow) arrow.textContent = '▼';
    }

    function resetDrawToolButtons() {
        drawPanel.querySelectorAll('.draw-tool-btn').forEach(b => b.classList.remove('active-tool'));
        const editBtn = document.getElementById('btn-edit-drawn');
        if (editBtn) editBtn.textContent = '🛠️ Modifica area';
    }

    function stopActiveDrawModes(shouldSaveEdit = true) {
        if (activeEditHandler) {
            if (shouldSaveEdit && typeof activeEditHandler.save === 'function') {
                activeEditHandler.save();
            }
            const h = activeEditHandler;
            activeEditHandler = null;
            if (h._enabled && typeof h.disable === 'function') {
                h.disable();
            }
        }
        if (activeDrawHandler) {
            const h = activeDrawHandler;
            activeDrawHandler = null;
            if (h._enabled && typeof h.disable === 'function') {
                h.disable();
            }
        }
        if (activeDeleteHandler) {
            const h = activeDeleteHandler;
            activeDeleteHandler = null;
            if (h._enabled && typeof h.disable === 'function') {
                h.disable();
            }
        }
        setPolygonMapLock(false);
        clearDrawTooltips();
        resetDrawToolButtons();
    }

    function startPolygonDrawMode() {
        const wasActive = activeDrawHandler instanceof L.Draw.Polygon;
        stopActiveDrawModes(true);
        closeDrawPanel();
        if (!wasActive) {
            activeDrawHandler = new L.Draw.Polygon(map, {
                allowIntersection: true,
                showArea: false
            });
            activeDrawHandler.enable();
            syncPolygonMapLock();
            document.getElementById('btn-draw-polygon').classList.add('active-tool');
            startTooltipSync();
        }
    }

    function startMarkerDrawMode() {
        const wasActive = activeDrawHandler instanceof L.Draw.Marker;
        stopActiveDrawModes(true);
        closeDrawPanel();
        if (!wasActive) {
            activeDrawHandler = new L.Draw.Marker(map);
            activeDrawHandler.enable();
            syncPolygonMapLock();
            document.getElementById('btn-draw-marker').classList.add('active-tool');
            startTooltipSync();
        }
    }

    function startEditDrawnMode() {
        const wasActive = !!activeEditHandler;
        stopActiveDrawModes(true);
        closeDrawPanel();
        if (!wasActive && drawnItems.getLayers().length > 0 && L.EditToolbar && L.EditToolbar.Edit) {
            const editOptions = {
                featureGroup: drawnItems,
                selectedPathOptions: { maintainColor: true }
            };

            activeEditHandler = new L.EditToolbar.Edit(map, editOptions);
            activeEditHandler.enable();
            syncPolygonMapLock();
            const editBtn = document.getElementById('btn-edit-drawn');
            editBtn.classList.add('active-tool');
            editBtn.textContent = '🛠️ Modifica attiva (clicca per salvare)';
            startTooltipSync();
        } else if (!wasActive && drawnItems.getLayers().length === 0) {
            alert("Disegna prima un punto o un poligono da modificare.");
        }
    }

    function startDeleteDrawnMode() {
        const wasActive = !!activeDeleteHandler;
        stopActiveDrawModes(true);
        closeDrawPanel();
        if (!wasActive && drawnItems.getLayers().length > 0) {
            if (L.EditToolbar && L.EditToolbar.Delete) {
                activeDeleteHandler = new L.EditToolbar.Delete(map, {
                    featureGroup: drawnItems
                });
                activeDeleteHandler.enable();
            }
            syncPolygonMapLock();
            document.getElementById('btn-delete-drawn').classList.add('active-tool');
            startTooltipSync();
        } else if (!wasActive && drawnItems.getLayers().length === 0) {
            alert("Non ci sono geometrie disegnate da eliminare.");
        }
    }

    function ensureInfoPanelFitsInMap(formPopup) {
        if (!formPopup || !map) return;
        const mapEl = document.getElementById('map');
        const popupEl = formPopup.getElement ? formPopup.getElement() : null;
        if (!mapEl || !popupEl) return;

        const mapRect = mapEl.getBoundingClientRect();
        const popRect = popupEl.getBoundingClientRect();
        const isSmallScreen = isMobileNow();

        const padTop = isSmallScreen ? 62 : 44;
        const padBottom = isSmallScreen ? 64 : 24;
        const padLeft = isSmallScreen ? 10 : 14;
        const padRight = isSmallScreen ? 42 : 65;

        let panX = 0;
        let panY = 0;

        if (popRect.left < mapRect.left + padLeft) {
            panX += (popRect.left - (mapRect.left + padLeft));
        }
        if (popRect.right > mapRect.right - padRight) {
            panX += (popRect.right - (mapRect.right - padRight));
        }
        if (popRect.top < mapRect.top + padTop) {
            panY += (popRect.top - (mapRect.top + padTop));
        }
        if (popRect.bottom > mapRect.bottom - padBottom) {
            panY += (popRect.bottom - (mapRect.bottom - padBottom));
        }

        if (Math.abs(panX) > 1 || Math.abs(panY) > 1) {
            const currentAnchor = formPopup.getLatLng();
            map.panBy([panX, panY], { animate: false });
            if (currentAnchor) {
                formPopup.setLatLng(currentAnchor);
                if (formPopup.update) formPopup.update();
            }
        }
    }

    function openInfoFormForLayer(layer) {
        if (!layer || !map) return;
        var geojson = layer.toGeoJSON();
        const isSmallScreen = isMobileNow();
        const mapSize = map.getSize();
        const maxFormWidth = Math.max(200, Math.min(isSmallScreen ? 248 : 296, mapSize.x - 56));
        const maxFormHeight = Math.max(150, Math.min(isSmallScreen ? Math.round(mapSize.y * 0.46) : Math.round(mapSize.y * 0.64), mapSize.y - 150));

        closeDrawPanel();
        map.closePopup();

        var formHtml = `
            <span id="info-panel-viewport-span">
                <div class="popup-form-scroll-wrap">
                    <div id="popup-form" style="width: ${maxFormWidth}px; max-height: ${maxFormHeight}px;">
                        <div class="form-header-row">
                            <h4 class="form-title">Nuova Segnalazione</h4>
                            <button type="button" id="btn-chiudi-form-popup" title="Chiudi">✕</button>
                        </div>
                        <div class="form-field">
                            <label for="f-nome">Nome:*</label>
                            <input type="text" id="f-nome" required>
                        </div>
                        <div class="form-field">
                            <label for="f-quartiere">Quartiere:*</label>
                            <select id="f-quartiere">
                                <option value="Centro Storico">Centro Storico</option>
                                <option value="Carmine">Carmine</option>
                                <option value="Torrione">Torrione</option>
                                <option value="Pastena">Pastena</option>
                                <option value="Fratte / Irno">Fratte / Irno</option>
                                <option value="Altro">Altro</option>
                            </select>
                        </div>
                        <div class="form-field">
                            <label for="f-tematica">Tematica:*</label>
                            <select id="f-tematica">
                                <option value="Spazi pubblici">Spazi pubblici</option>
                                <option value="Ambiente">Ambiente</option>
                                <option value="Cultura">Cultura</option>
                                <option value="Salute">Salute</option>
                                <option value="Servizi urbani">Servizi urbani</option>
                                <option value="Altro">Altro</option>
                            </select>
                        </div>
                        <div class="form-field">
                            <label for="f-criticita">Criticità:*</label>
                            <textarea id="f-criticita" style="height:44px;" required></textarea>
                        </div>
                        <div class="form-field">
                            <label for="f-proposta">Proposta:</label>
                            <textarea id="f-proposta" style="height:36px;"></textarea>
                        </div>
                        <div class="form-field">
                            <label for="f-statoprop">Stato proposta:</label>
                            <select id="f-statoprop">
                                <option value="" selected disabled>Seleziona uno stato...</option>
                                <option value="Da valutare">Da valutare</option>
                                <option value="In discussione">In discussione</option>
                                <option value="Approvata">Approvata</option>
                                <option value="In attuazione">In attuazione</option>
                                <option value="Realizzata">Realizzata</option>
                            </select>
                        </div>
                        <div class="form-field">
                            <label for="f-azioniref">Azioni/Referente:</label>
                            <input type="text" id="f-azioniref" placeholder="Azioni o referente...">
                        </div>
                        <div class="form-field">
                            <label for="f-email">Tua Email:*</label>
                            <input type="email" id="f-email" required>
                        </div>
                        <div class="form-field">
                            <label for="f-allegato">Allegato (Link):</label>
                            <input type="text" id="f-allegato" placeholder="URL o link opzionale">
                        </div>
                        <button type="button" id="btn-invia-segnalazione">Invia Segnalazione</button>
                    </div>
                </div>
            </span>
        `;

        let anchorLatLng = map.getCenter();
        if (isSmallScreen && map.containerPointToLatLng) {
            const shiftedPoint = L.point(
                Math.max(115, Math.round(mapSize.x * 0.42)),
                Math.round(mapSize.y * 0.46)
            );
            anchorLatLng = map.containerPointToLatLng(shiftedPoint);
        }

        const formPopup = L.popup({
            autoPan: false,
            keepInView: false,
            closeOnClick: false,
            className: 'no-tip-popup',
            maxWidth: Math.max(220, mapSize.x - 24)
        })
            .setLatLng(anchorLatLng)
            .setContent(formHtml)
            .openOn(map);

        setTimeout(function() {
            const popupEl = formPopup.getElement ? formPopup.getElement() : null;
            if (popupEl) {
                L.DomEvent.disableClickPropagation(popupEl);
                L.DomEvent.disableScrollPropagation(popupEl);
                popupEl.addEventListener('touchstart', (ev) => ev.stopPropagation(), { passive: true });
                popupEl.addEventListener('touchmove', (ev) => ev.stopPropagation(), { passive: true });
            }

            const formEl = document.getElementById('popup-form');
            if (formEl) formEl.scrollTop = 0;
            ensureInfoPanelFitsInMap(formPopup);
            requestAnimationFrame(() => ensureInfoPanelFitsInMap(formPopup));

            const btnChiudiPopup = document.getElementById('btn-chiudi-form-popup');
            if (btnChiudiPopup) {
                btnChiudiPopup.onclick = function() {
                    map.closePopup(formPopup);
                };
            }
            var btnInvia = document.getElementById('btn-invia-segnalazione');
            if (btnInvia) {
                btnInvia.onclick = function() {
                    var currentGeojson = layer.toGeoJSON();
                    var payload = {
                        nome: document.getElementById('f-nome').value,
                        criticita: document.getElementById('f-criticita').value,
                        proposta: document.getElementById('f-proposta').value,
                        stato_proposta: document.getElementById('f-statoprop').value,
                        "Azioni/Referente": document.getElementById('f-azioniref').value.trim(),
                        tematica: document.getElementById('f-tematica').value,
                        quartiere: document.getElementById('f-quartiere').value,
                        email: document.getElementById('f-email').value,
                        allegato: document.getElementById('f-allegato').value,
                        geometry: (currentGeojson && currentGeojson.geometry) ? currentGeojson.geometry : geojson.geometry
                    };

                    if (!payload.nome || !payload.criticita || !payload.email) {
                        alert("Compila i campi obbligatori (Nome Elemento, Quartiere, Tematica, Criticità, Email).");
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
                        map.closePopup(formPopup);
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
        }, 120);
    }

    document.getElementById('draw-panel-toggle').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = drawPanel.classList.toggle('open');
        const arrow = document.getElementById('draw-panel-arrow');
        if (arrow) arrow.textContent = isOpen ? '▲' : '▼';
    });

    document.getElementById('btn-draw-polygon').addEventListener('click', startPolygonDrawMode);
    document.getElementById('btn-draw-marker').addEventListener('click', startMarkerDrawMode);
    document.getElementById('btn-edit-drawn').addEventListener('click', startEditDrawnMode);
    document.getElementById('btn-delete-drawn').addEventListener('click', startDeleteDrawnMode);

    document.getElementById('btn-insert-info').addEventListener('click', () => {
        stopActiveDrawModes(true);
        closeDrawPanel();

        const layers = drawnItems.getLayers();
        if (layers.length === 0) {
            alert("Disegna prima un punto o un poligono sulla mappa.");
            return;
        }
        const targetLayer = (lastDrawnLayer && drawnItems.hasLayer(lastDrawnLayer))
            ? lastDrawnLayer
            : layers[layers.length - 1];

        openInfoFormForLayer(targetLayer);
    });

    map.on('draw:drawstop', () => {
        activeDrawHandler = null;
        syncPolygonMapLock();
        clearDrawTooltips();
        resetDrawToolButtons();
    });

    map.on('draw:editstop', () => {
        activeEditHandler = null;
        syncPolygonMapLock();
        clearDrawTooltips();
        resetDrawToolButtons();
    });

    map.on('draw:deletestop', () => {
        activeDeleteHandler = null;
        syncPolygonMapLock();
        clearDrawTooltips();
        resetDrawToolButtons();
    });

    map.on('draw:edited', (e) => {
        if (e && e.layers) {
            e.layers.eachLayer((l) => {
                lastDrawnLayer = l;
            });
        }
        syncPolygonMapLock();
        if (typeof window.refreshGuidedWizardIfDrawStep === 'function') {
            window.refreshGuidedWizardIfDrawStep();
        }
    });

    map.on('draw:deleted', (e) => {
        if (e && e.layers) {
            e.layers.eachLayer((l) => {
                drawnItems.removeLayer(l);
            });
        }
        if (!drawnItems.hasLayer(lastDrawnLayer)) {
            const remaining = drawnItems.getLayers();
            lastDrawnLayer = remaining.length > 0 ? remaining[remaining.length - 1] : null;
        }
        if (drawnItems.getLayers().length === 0) {
            stopActiveDrawModes(false);
        } else {
            syncPolygonMapLock();
        }
        if (typeof window.refreshGuidedWizardIfDrawStep === 'function') {
            window.refreshGuidedWizardIfDrawStep();
        }
    });

    map.on(L.Draw.Event.CREATED, function (e) {
        var layer = e.layer;
        drawnItems.addLayer(layer);
        lastDrawnLayer = layer;
        activeDrawHandler = null;
        syncPolygonMapLock();
        clearDrawTooltips();
        resetDrawToolButtons();

        if (layer.unbindPopup) {
            layer.unbindPopup();
        }
        if (layer.off) {
            layer.off('click');
        }

        if (typeof window.refreshGuidedWizardIfDrawStep === 'function') {
            window.refreshGuidedWizardIfDrawStep();
        }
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
        <input type="text" id="search-input" placeholder="Es: Via/piazza..." />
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

    function focusOnFoundAddress(item) {
        const lat = parseFloat(item.lat);
        const lon = parseFloat(item.lon);
        const displayName = item.display_name;

        map.setView([lat, lon], 18, { animate: false });
        if (window.innerWidth < 768) {
            map.panBy([0, 110], { animate: false });
        } else {
            map.panBy([-240, 0], { animate: false });
        }

        if (searchMarker) {
            map.removeLayer(searchMarker);
        }
searchMarker = L.marker([lat, lon]).addTo(map)
    .bindPopup(`<b>Indirizzo trovato:</b><br>${displayName}`, {
        className: 'indirizzo-popup',
        maxWidth: window.innerWidth < 768 ? 260 : 350,
        minWidth: window.innerWidth < 768 ? 190 : 240
    })
    .openPopup();
    }

    function searchSalernoSuggestions(rawQuery, onResults, onError) {
        const query = (rawQuery || '').trim();
        if (!query) return;

        const fullQuery = query.toLowerCase().includes('salerno') ? query : `${query}, Salerno`;
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(fullQuery)}&limit=5`;

        fetch(url)
            .then(res => res.json())
            .then(data => {
                if (typeof onResults === 'function') {
                    onResults(Array.isArray(data) ? data : []);
                }
            })
            .catch(err => {
                console.error(err);
                if (typeof onError === 'function') {
                    onError(err);
                } else {
                    alert("Errore durante la ricerca dell'indirizzo.");
                }
            });
    }

    function executeSearch() {
        const query = document.getElementById('search-input').value.trim();
        if (!query) return;
        searchSalernoSuggestions(query, (results) => {
            if (results.length > 0) {
                focusOnFoundAddress(results[0]);
            } else {
                alert("Indirizzo non trovato nel comune di Salerno.");
            }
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
                if (e.target.value === 'osm') {
                    map.addLayer(layer_OpenStreetMap_4);
                    map.removeLayer(layer_GoogleSatellite_3);
                } else {
                    map.addLayer(layer_GoogleSatellite_3);
                    map.removeLayer(layer_OpenStreetMap_4);
                }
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

    // --- PULSANTI IN ALTO A SINISTRA ---
    const btnControl = L.control({ position: 'topleft' });
    btnControl.onAdd = function(map) {
        const wrapper = L.DomUtil.create('div', 'top-left-controls-wrapper');
        wrapper.style.marginTop = '0px';
        wrapper.style.marginRight = '0px';

        L.DomEvent.disableClickPropagation(wrapper);
        L.DomEvent.on(wrapper, 'mousewheel', L.DomEvent.stopPropagation);
        L.DomEvent.on(wrapper, 'touchstart', L.DomEvent.stopPropagation);
        L.DomEvent.on(wrapper, 'pointerdown', L.DomEvent.stopPropagation);

        // Pulsante PARTECIPA al di sopra dei tre pulsanti in alto a sinistra
        const partecipaBtn = L.DomUtil.create('a', 'partecipa-top-btn', wrapper);
        partecipaBtn.innerHTML = 'PARTECIPA';
        partecipaBtn.title = "Apri guida interattiva";
        partecipaBtn.href = '#';
        L.DomEvent.on(partecipaBtn, 'click', e => {
            L.DomEvent.stopPropagation(e);
            L.DomEvent.preventDefault(e);
            if (typeof window.openGuidedWizard === 'function') {
                window.openGuidedWizard('welcome');
            }
        });

        const actionRow = L.DomUtil.create('div', 'top-left-action-row', wrapper);
        actionRow.style.display = 'flex';
        actionRow.style.flexDirection = 'row';
        actionRow.style.background = 'transparent';
        actionRow.style.border = 'none';

        const createBtn = (html, title, onClick, className) => {
            const btn = L.DomUtil.create('a', className || '', actionRow);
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
            btn.style.textDecoration = 'none';
            btn.style.border = '1px solid #b0b0b0';
            btn.style.borderRadius = '4px';
            btn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.15)';

            L.DomEvent.on(btn, 'click', e => { L.DomEvent.stopPropagation(e); L.DomEvent.preventDefault(e); onClick(); });
            return btn;
        };

        // Pulsante Home 🌍
        createBtn('🌍', "Torna alla vista iniziale", () => {
            resetMapToInitialView(true);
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

        return wrapper;
    };
    btnControl.addTo(map);

    L.DomEvent.disableClickPropagation(bottomPanel);
    L.DomEvent.disableScrollPropagation(bottomPanel);
    L.DomEvent.on(bottomPanel, 'mousewheel touchstart pointerdown', (e) => {
        L.DomEvent.stopPropagation(e);
    });

    // ==================== MOTORE PERCORSO GUIDATO A POP-UP ====================
    const NEW_ITEM_FIELDS = [
        {
            key: 'nome',
            title: 'Nome dell’elemento *',
            question: 'Qual è il nome che vuoi dare a questo elemento?',
            example: 'Es. Trincerone, Villa Comunale, Piazzetta...',
            type: 'text',
            required: true
        },
        {
            key: 'quartiere',
            title: 'Quartiere *',
            question: 'In quale quartiere di Salerno si trova questo elemento?',
            example: 'Seleziona il quartiere dall’elenco.',
            type: 'select',
            required: true,
            options: ['Centro Storico', 'Carmine', 'Torrione', 'Pastena', 'Fratte / Irno', 'Altro']
        },
        {
            key: 'tematica',
            title: 'Tematica *',
            question: 'A quale tavolo o ambito tematico appartiene?',
            example: 'Es. Spazi pubblici, Ambiente, Cultura...',
            type: 'select',
            required: true,
            options: ['Spazi pubblici', 'Ambiente', 'Cultura', 'Salute', 'Servizi urbani', 'Altro']
        },
        {
            key: 'criticita',
            title: 'Criticità *',
            question: 'Qual è la criticità che caratterizza questo punto o quest’area?',
            example: 'Es. Assenza di illuminazione, marciapiede dissestato, spazio abbandonato...',
            type: 'textarea',
            required: true
        },
        {
            key: 'proposta',
            title: 'Proposta (opzionale)',
            question: 'Hai una proposta di intervento o rigenerazione per questo luogo?',
            example: 'Es. Creare un’area verde attrezzata o uno spazio culturale condiviso.',
            type: 'textarea',
            required: false
        },
        {
            key: 'stato_proposta',
            title: 'Stato proposta (opzionale)',
            question: 'Qual è lo stato attuale della proposta?',
            example: 'Lascia vuoto oppure scegli uno stato.',
            type: 'select',
            required: false,
            includeEmptyOption: true,
            options: ['Da valutare', 'In discussione', 'Approvata', 'In attuazione', 'Realizzata']
        },
        {
            key: 'azioni_referente',
            title: 'Azioni / Referente (opzionale)',
            question: 'Ci sono azioni già avviate, comitati o referenti da segnalare?',
            example: 'Es. Comitato di quartiere, assemblea pubblica, gruppo di lavoro...',
            type: 'text',
            required: false
        },
        {
            key: 'email',
            title: 'La tua email *',
            question: 'Inserisci la tua email per ricevere conferma quando la segnalazione sarà pubblicata.',
            example: 'Es. nome@esempio.it',
            type: 'email',
            required: true
        },
        {
            key: 'allegato',
            title: 'Allegato / Link (opzionale)',
            question: 'Vuoi aggiungere un link a foto, documenti o articoli utili?',
            example: 'Es. https://...',
            type: 'text',
            required: false
        }
    ];

    const guidedState = {
        step: 'welcome',
        fieldIndex: 0,
        lastSearchQuery: '',
        addressSuggestions: [],
        addressStatusMsg: '',
        formData: {
            nome: '',
            quartiere: 'Centro Storico',
            tematica: 'Spazi pubblici',
            criticita: '',
            proposta: '',
            stato_proposta: '',
            azioni_referente: '',
            email: '',
            allegato: ''
        },
        expandedCat: null,
        selectedTarget: null
    };

    const wizardOverlay = document.createElement('div');
    wizardOverlay.id = 'guided-wizard-overlay';
    wizardOverlay.style.display = 'none';
    wizardOverlay.innerHTML = `<div id="guided-wizard-card"></div>`;
    document.body.appendChild(wizardOverlay);

    L.DomEvent.disableClickPropagation(wizardOverlay);
    L.DomEvent.disableScrollPropagation(wizardOverlay);

    function exitGuidedWizardToMap(resetView = true) {
        stopActiveDrawModes(true);
        closeDrawPanel();
        wizardOverlay.style.display = 'none';
        wizardOverlay.classList.remove('floating-mode');
        if (searchMarker) {
            map.removeLayer(searchMarker);
            searchMarker = null;
        }
        if (resetView) {
            resetMapToInitialView(true);
        }
    }

    function getTargetDrawLayer() {
        const layers = drawnItems.getLayers();
        if (layers.length === 0) return null;
        return (lastDrawnLayer && drawnItems.hasLayer(lastDrawnLayer))
            ? lastDrawnLayer
            : layers[layers.length - 1];
    }
    function deleteDrawnGeometryDirectly() {
    stopActiveDrawModes(false);
    closeDrawPanel();

    const targetLayer = getTargetDrawLayer();
    if (targetLayer && drawnItems.hasLayer(targetLayer)) {
        drawnItems.removeLayer(targetLayer);
    } else {
        drawnItems.clearLayers();
    }

    const remaining = drawnItems.getLayers();
    lastDrawnLayer = remaining.length > 0 ? remaining[remaining.length - 1] : null;

    guidedState.step = 'new-draw';
    renderGuidedWizard();
}
function resetLocationSearchState() {
    guidedState.lastSearchQuery = '';
    guidedState.addressSuggestions = [];
    guidedState.addressStatusMsg = '';
    if (searchMarker) {
        map.removeLayer(searchMarker);
        searchMarker = null;
    }
}
    function renderGuidedWizard() {
        const card = document.getElementById('guided-wizard-card');
        if (!card) return;

        wizardOverlay.style.display = 'flex';
        const floatingSteps = ['new-locate', 'new-confirm-place', 'new-draw'];
        if (floatingSteps.includes(guidedState.step)) {
            wizardOverlay.classList.add('floating-mode');
        } else {
            wizardOverlay.classList.remove('floating-mode');
        }

        // 1. BENVENUTO
        if (guidedState.step === 'welcome') {
            card.innerHTML = `
                <div class="gw-header">
                    <h3 class="gw-title">Mappiamo insieme la città</h3>
                    <button type="button" class="gw-close-x" id="gw-exit-top" title="Esci dal tutorial">✕</button>
                </div>
                <p class="gw-desc gw-desc-justified">
                    Questo spazio interattivo è il primo <b>"arnese per la partecipazione"</b>: serve a raccogliere criticità, idee e proposte sui luoghi di Salerno per costruire insieme una mappa condivisa della città.
                </p>
                <div class="gw-btn-row">
                    <button type="button" class="gw-btn" id="gw-btn-exit">Esci dal tutorial</button>
                    <button type="button" class="gw-btn gw-btn-primary" id="gw-btn-next">Avanti →</button>
                </div>
            `;
            document.getElementById('gw-exit-top').onclick = () => exitGuidedWizardToMap(true);
            document.getElementById('gw-btn-exit').onclick = () => exitGuidedWizardToMap(true);
            document.getElementById('gw-btn-next').onclick = () => {
                guidedState.step = 'choice';
                renderGuidedWizard();
            };
            return;
        }

        // 2. COSA PUOI FARE
        if (guidedState.step === 'choice') {
            card.innerHTML = `
                <div class="gw-header">
                    <h3 class="gw-title">Cosa puoi fare</h3>
                    <button type="button" class="gw-close-x" id="gw-exit-top" title="Chiudi">✕</button>
                </div>
                <p class="gw-desc">
                    Scegli come vuoi usare la mappa: puoi esplorare liberamente i punti già inseriti, segnalare un nuovo luogo oppure arricchire una scheda esistente.
                </p>
                <div class="gw-btn-stack">
                    <button type="button" class="gw-btn gw-btn-choice" id="gw-opt-nav">
                        <span>🗺️ Naviga</span>
                        <small>Vai alla vista iniziale ed esplora liberamente la mappa e le tematiche.</small>
                    </button>
                    <button type="button" class="gw-btn gw-btn-choice" id="gw-opt-new">
                        <span>🚩 Mappa nuovo elemento</span>
                        <small>Individua un luogo, disegna un punto o un’area e compila la segnalazione.</small>
                    </button>
                    <button type="button" class="gw-btn gw-btn-choice" id="gw-opt-integrate">
                        <span>✏️ Integra elemento mappato</span>
                        <small>Scegli un elemento già presente e aggiungi informazioni o aggiornamenti.</small>
                    </button>
                </div>
                <div class="gw-btn-row">
                    <button type="button" class="gw-btn" id="gw-btn-back">← Indietro</button>
                </div>
            `;
            document.getElementById('gw-exit-top').onclick = () => exitGuidedWizardToMap(true);
            document.getElementById('gw-btn-back').onclick = () => {
                guidedState.step = 'welcome';
                renderGuidedWizard();
            };
            document.getElementById('gw-opt-nav').onclick = () => exitGuidedWizardToMap(true);
            document.getElementById('gw-opt-new').onclick = () => {
                stopActiveDrawModes(true);
                guidedState.step = 'new-locate';
                renderGuidedWizard();
            };
          document.getElementById('gw-opt-integrate').onclick = () => {
        stopActiveDrawModes(true);
        guidedState.expandedCat = null;
        guidedState.step = 'int-select';
        renderGuidedWizard();
};
            return;
        }

        // 3A. NUOVO ELEMENTO - STEP 1: SCEGLI LUOGO (CERCA INDIRIZZO CON SUGGERIMENTI O NAVIGA MAPPA)
        if (guidedState.step === 'new-locate') {
            const suggestionsHtml = (guidedState.addressSuggestions && guidedState.addressSuggestions.length > 0)
                ? `<div class="gw-suggestions-list">
                    ${guidedState.addressSuggestions.map((s, idx) => `
                        <button type="button" class="gw-suggestion-btn" data-sugg-idx="${idx}">
                            📍 ${escapeHtmlText(s.display_name)}
                        </button>
                    `).join('')}
                   </div>`
                : '';

            const statusHtml = guidedState.addressStatusMsg
                ? `<div style="font-size:11px; color:#475569; margin-bottom:6px;">${escapeHtmlText(guidedState.addressStatusMsg)}</div>`
                : '';

            card.innerHTML = `
                <div class="gw-header">
                    <div>
                        <span class="gw-step-badge">Nuovo elemento · 1. Luogo</span>
                        <h3 class="gw-title">Dove si trova l’elemento?</h3>
                    </div>
                    <button type="button" class="gw-close-x" id="gw-exit-top" title="Esci">✕</button>
                </div>
                <p class="gw-desc" style="margin-bottom:8px;">
                    Cerca una via, piazza o zona a Salerno per vedere i suggerimenti, oppure sposta e ingrandisci direttamente la mappa.
                </p>
                <div class="gw-search-inline">
                    <input type="text" id="gw-address-input" class="gw-input" placeholder="Es: Via/piazza o zona..." value="${escapeHtmlAttr(guidedState.lastSearchQuery)}" />
                    <button type="button" id="gw-address-btn">Cerca</button>
                </div>
                ${statusHtml}
                ${suggestionsHtml}
                <div class="gw-btn-row" style="margin-top:8px;">
                    <button type="button" class="gw-btn" id="gw-btn-back">← Indietro</button>
                    <button type="button" class="gw-btn gw-btn-primary" id="gw-btn-confirm-view">Ho trovato il luogo →</button>
                </div>
            `;

            const addrInput = document.getElementById('gw-address-input');
            const doInlineSearch = () => {
                const q = addrInput.value.trim();
                if (!q) return;
                guidedState.lastSearchQuery = q;
                guidedState.addressStatusMsg = 'Ricerca suggerimenti a Salerno...';
                renderGuidedWizard();

                searchSalernoSuggestions(q, (results) => {
                    guidedState.addressSuggestions = results;
                    if (results.length > 0) {
                        guidedState.addressStatusMsg = `Trovati ${results.length} suggerimenti a Salerno (tocca per centrare):`;
                        focusOnFoundAddress(results[0]);
                    } else {
                        guidedState.addressStatusMsg = 'Nessun suggerimento preciso trovato: puoi muoverti direttamente sulla mappa.';
                    }
                    renderGuidedWizard();
                }, () => {
                    guidedState.addressStatusMsg = 'Errore durante la ricerca: puoi muoverti direttamente sulla mappa.';
                    renderGuidedWizard();
                });
            };

            document.getElementById('gw-exit-top').onclick = () => exitGuidedWizardToMap(true);
            document.getElementById('gw-btn-back').onclick = () => {
                guidedState.step = 'choice';
                renderGuidedWizard();
            };
            document.getElementById('gw-address-btn').onclick = doInlineSearch;
            addrInput.onkeypress = (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    doInlineSearch();
                }
            };

            card.querySelectorAll('.gw-suggestion-btn').forEach(btn => {
                btn.onclick = () => {
                    const sIdx = parseInt(btn.getAttribute('data-sugg-idx'), 10);
                    const chosen = guidedState.addressSuggestions[sIdx];
                    if (chosen) {
                        focusOnFoundAddress(chosen);
                        guidedState.step = 'new-confirm-place';
                        renderGuidedWizard();
                    }
                };
            });

            document.getElementById('gw-btn-confirm-view').onclick = () => {
                guidedState.step = 'new-confirm-place';
                renderGuidedWizard();
            };
            return;
        }

        // 3B. NUOVO ELEMENTO - STEP 2: CONFERMA POSIZIONE
        if (guidedState.step === 'new-confirm-place') {
            card.innerHTML = `
                <div class="gw-header">
                    <div>
                        <span class="gw-step-badge">Nuovo elemento · 2. Conferma luogo</span>
                        <h3 class="gw-title">È questo il punto o l’area giusta?</h3>
                    </div>
                    <button type="button" class="gw-close-x" id="gw-exit-top" title="Esci">✕</button>
                </div>
                <p class="gw-desc" style="margin-bottom:8px;">
                    Conferma se l’inquadratura sulla mappa corrisponde al luogo in cui vuoi inserire il nuovo elemento, oppure riposizionati.
                </p>
                <div class="gw-btn-row" style="margin-top:8px;">
                    <button type="button" class="gw-btn" id="gw-btn-reposition">Riposiziona</button>
                    <button type="button" class="gw-btn gw-btn-success" id="gw-btn-yes-place">Sì, procedi →</button>
                </div>
            `;
            document.getElementById('gw-exit-top').onclick = () => exitGuidedWizardToMap(true);
            document.getElementById('gw-btn-reposition').onclick = () => {
    resetLocationSearchState();
    guidedState.step = 'new-locate';
    renderGuidedWizard();
};
            document.getElementById('gw-btn-yes-place').onclick = () => {
                if (searchMarker) {
                    map.removeLayer(searchMarker);
                    searchMarker = null;
                }
                guidedState.step = 'new-draw';
                renderGuidedWizard();
            };
            return;
        }

      // 3C. NUOVO ELEMENTO - STEP 3: DISEGNA / MODIFICA / ELIMINA PUNTO O AREA
        if (guidedState.step === 'new-draw') {
            const hasGeometry = drawnItems.getLayers().length > 0;
            card.innerHTML = `
                <div class="gw-header">
                    <div>
                        <span class="gw-step-badge">Nuovo elemento · 3. Disegno</span>
                        <h3 class="gw-title">${hasGeometry ? 'Geometria pronta!' : 'Disegna punto o area'}</h3>
                    </div>
                    <button type="button" class="gw-close-x" id="gw-exit-top" title="Esci">✕</button>
                </div>
                <p class="gw-desc" style="margin-bottom:8px;">
                    ${hasGeometry
                        ? 'Puoi modificare o eliminare il disegno appena fatto, oppure proseguire con la compilazione dei campi.'
                        : 'Scegli se tracciare un punto o un’area sulla mappa, oppure torna a riposizionarti.'}
                </p>
                ${!hasGeometry ? `
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                        <button type="button" class="gw-btn gw-btn-primary" id="gw-draw-point">📍 Punto</button>
                        <button type="button" class="gw-btn gw-btn-primary" id="gw-draw-poly">⬟ Area</button>
                    </div>
                ` : `
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                        <button type="button" class="gw-btn" id="gw-draw-edit">🛠️ Modifica area</button>
                        <button type="button" class="gw-btn gw-btn-danger-outline" id="gw-draw-del">🗑️ Elimina disegno</button>
                    </div>
                `}
                <div class="gw-btn-row" style="margin-top:8px;">
                    <button type="button" class="gw-btn" id="gw-btn-back">← Riposiziona</button>
                    ${hasGeometry ? `<button type="button" class="gw-btn gw-btn-primary" id="gw-btn-start-fields">Aggiungi dettagli →</button>` : ''}
                </div>
            `;

            document.getElementById('gw-exit-top').onclick = () => exitGuidedWizardToMap(true);

            const drawPointBtn = document.getElementById('gw-draw-point');
            if (drawPointBtn) drawPointBtn.onclick = () => startMarkerDrawMode();

            const drawPolyBtn = document.getElementById('gw-draw-poly');
            if (drawPolyBtn) drawPolyBtn.onclick = () => startPolygonDrawMode();

            const editBtn = document.getElementById('gw-draw-edit');
            if (editBtn) editBtn.onclick = () => startEditDrawnMode();

          const delBtn = document.getElementById('gw-draw-del');
            if (delBtn) delBtn.onclick = () => deleteDrawnGeometryDirectly();

           document.getElementById('gw-btn-back').onclick = () => {
    stopActiveDrawModes(false);
    drawnItems.clearLayers();
    lastDrawnLayer = null;
    resetLocationSearchState();
    guidedState.step = 'new-locate';
    renderGuidedWizard();
};
            const nextFieldsBtn = document.getElementById('gw-btn-start-fields');
            if (nextFieldsBtn) {
                nextFieldsBtn.onclick = () => {
                    stopActiveDrawModes(true);
                    if (drawnItems.getLayers().length === 0) {
                        alert("Disegna prima un punto o un'area sulla mappa.");
                        renderGuidedWizard();
                        return;
                    }
                    guidedState.fieldIndex = 0;
                    guidedState.step = 'new-fields';
                    renderGuidedWizard();
                };
            }
            return;
        }

        // 3D. NUOVO ELEMENTO - STEP 4: COMPILAZIONE CAMPI IN SEQUENZA
        if (guidedState.step === 'new-fields') {
            const idx = guidedState.fieldIndex;
            const field = NEW_ITEM_FIELDS[idx];
            const currentVal = guidedState.formData[field.key] ?? '';
            const totalFields = NEW_ITEM_FIELDS.length;

            let inputHtml = '';
            if (field.type === 'textarea') {
                inputHtml = `<textarea id="gw-field-input" class="gw-textarea" placeholder="${escapeHtmlAttr(field.example)}">${escapeHtmlText(currentVal)}</textarea>`;
            } else if (field.type === 'select') {
                const emptyOpt = field.includeEmptyOption
                    ? `<option value="" ${currentVal === '' ? 'selected' : ''}>Seleziona uno stato...</option>`
                    : '';
                const opts = field.options.map(opt =>
                    `<option value="${escapeHtmlAttr(opt)}" ${currentVal === opt ? 'selected' : ''}>${escapeHtmlText(opt)}</option>`
                ).join('');
                inputHtml = `<select id="gw-field-input" class="gw-select">${emptyOpt}${opts}</select>`;
            } else {
                inputHtml = `<input type="${field.type}" id="gw-field-input" class="gw-input" value="${escapeHtmlAttr(currentVal)}" placeholder="${escapeHtmlAttr(field.example)}" />`;
            }

            card.innerHTML = `
                <div class="gw-header">
                    <div>
                        <span class="gw-step-badge">Campo ${idx + 1} di ${totalFields} ${field.required ? '· Obbligatorio' : '· Opzionale'}</span>
                        <h3 class="gw-title">${escapeHtmlText(field.title)}</h3>
                    </div>
                    <button type="button" class="gw-close-x" id="gw-exit-top" title="Esci">✕</button>
                </div>
                <p class="gw-desc">${escapeHtmlText(field.question)}</p>
                <div class="gw-example">${escapeHtmlText(field.example)}</div>
                ${inputHtml}
                <div class="gw-btn-row">
                    <button type="button" class="gw-btn" id="gw-btn-prev">← Indietro</button>
                    <button type="button" class="gw-btn gw-btn-primary" id="gw-btn-next">
                        ${idx < totalFields - 1 ? 'Avanti →' : 'Riepilogo →'}
                    </button>
                </div>
            `;

            const fieldInputEl = document.getElementById('gw-field-input');
            const saveCurrentValue = () => {
                guidedState.formData[field.key] = fieldInputEl.value;
            };

            document.getElementById('gw-exit-top').onclick = () => exitGuidedWizardToMap(true);

            document.getElementById('gw-btn-prev').onclick = () => {
                saveCurrentValue();
                if (idx > 0) {
                    guidedState.fieldIndex = idx - 1;
                    renderGuidedWizard();
                } else {
                    guidedState.step = 'new-draw';
                    renderGuidedWizard();
                }
            };

            const goNextField = () => {
                saveCurrentValue();
                const valTrimmed = String(guidedState.formData[field.key] || '').trim();
                if (field.required && !valTrimmed) {
                    alert("Questo campo è obbligatorio per proseguire.");
                    fieldInputEl.focus();
                    return;
                }
                if (field.type === 'email' && valTrimmed && !valTrimmed.includes('@')) {
                    alert("Inserisci un indirizzo email valido.");
                    fieldInputEl.focus();
                    return;
                }

                if (idx < totalFields - 1) {
                    guidedState.fieldIndex = idx + 1;
                    renderGuidedWizard();
                } else {
                    guidedState.step = 'new-submit';
                    renderGuidedWizard();
                }
            };

            document.getElementById('gw-btn-next').onclick = goNextField;
            if (field.type !== 'textarea') {
                fieldInputEl.onkeypress = (e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        goNextField();
                    }
                };
            }
            setTimeout(() => fieldInputEl.focus(), 40);
            return;
        }

        // 3E. NUOVO ELEMENTO - STEP 5: RIEPILOGO E INVIO FINALE
        if (guidedState.step === 'new-submit') {
            const d = guidedState.formData;
            card.innerHTML = `
                <div class="gw-header">
                    <div>
                        <span class="gw-step-badge">Ultimo passaggio · Invio</span>
                        <h3 class="gw-title">Conferma e invia segnalazione</h3>
                    </div>
                    <button type="button" class="gw-close-x" id="gw-exit-top" title="Esci">✕</button>
                </div>
                <p class="gw-desc">
                    Controlla i dati inseriti. Se vuoi correggere qualcosa puoi tornare indietro, altrimenti invia la segnalazione.
                </p>
                <div class="gw-summary-box">
                    <div><b>Nome:</b> ${escapeHtmlText(d.nome)}</div>
                    <div><b>Quartiere:</b> ${escapeHtmlText(d.quartiere)}</div>
                    <div><b>Tematica:</b> ${escapeHtmlText(d.tematica)}</div>
                    <div><b>Criticità:</b> ${escapeHtmlText(d.criticita)}</div>
                    <div><b>Proposta:</b> ${escapeHtmlText(d.proposta || '—')}</div>
                    <div><b>Stato proposta:</b> ${escapeHtmlText(d.stato_proposta || '—')}</div>
                    <div><b>Azioni/Referente:</b> ${escapeHtmlText(d.azioni_referente || '—')}</div>
                    <div><b>Email:</b> ${escapeHtmlText(d.email)}</div>
                    <div><b>Allegato:</b> ${escapeHtmlText(d.allegato || '—')}</div>
                </div>
                <div class="gw-btn-row">
                    <button type="button" class="gw-btn" id="gw-btn-prev">← Indietro</button>
                    <button type="button" class="gw-btn gw-btn-success" id="gw-btn-send-new">Invia segnalazione</button>
                </div>
            `;

            document.getElementById('gw-exit-top').onclick = () => exitGuidedWizardToMap(true);
            document.getElementById('gw-btn-prev').onclick = () => {
                guidedState.fieldIndex = NEW_ITEM_FIELDS.length - 1;
                guidedState.step = 'new-fields';
                renderGuidedWizard();
            };

            const btnSend = document.getElementById('gw-btn-send-new');
            btnSend.onclick = () => {
                const targetLayer = getTargetDrawLayer();
                if (!targetLayer) {
                    alert("Nessuna geometria trovata. Torna al disegno per inserire un punto o un'area.");
                    return;
                }

                const currentGeojson = targetLayer.toGeoJSON();
                const payload = {
                    nome: d.nome.trim(),
                    criticita: d.criticita.trim(),
                    proposta: d.proposta.trim(),
                    stato_proposta: d.stato_proposta,
                    "Azioni/Referente": d.azioni_referente.trim(),
                    tematica: d.tematica,
                    quartiere: d.quartiere,
                    email: d.email.trim(),
                    allegato: d.allegato.trim(),
                    geometry: currentGeojson ? currentGeojson.geometry : null
                };

                if (!payload.nome || !payload.criticita || !payload.email) {
                    alert("Compila i campi obbligatori (Nome, Criticità, Email).");
                    return;
                }

                btnSend.disabled = true;
                btnSend.textContent = "Invio in corso...";

                fetch(GOOGLE_SCRIPT_URL, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                }).then(() => {
                    alert("Segnalazione inviata con successo! Ti invieremo una mail quando sarà visibile sulla mappa.");
                    drawnItems.removeLayer(targetLayer);
                    if (lastDrawnLayer === targetLayer) lastDrawnLayer = null;
                    guidedState.formData = {
                        nome: '',
                        quartiere: 'Centro Storico',
                        tematica: 'Spazi pubblici',
                        criticita: '',
                        proposta: '',
                        stato_proposta: '',
                        azioni_referente: '',
                        email: '',
                        allegato: ''
                    };
                    exitGuidedWizardToMap(true);
                }).catch((err) => {
                    console.error("Errore:", err);
                    alert("Errore durante l'invio.");
                    btnSend.disabled = false;
                    btnSend.textContent = "Invia segnalazione";
                });
            };
            return;
        }

        // 4A. INTEGRA ELEMENTO MAPPATO - SELEZIONE AD ALBERO PER TEMATICA
        if (guidedState.step === 'int-select') {
            const cats = Object.keys(atlasCategories || {});
            let treeHtml = '';

            if (cats.length === 0) {
                treeHtml = `<p class="gw-desc">Nessun elemento caricato al momento.</p>`;
            } else {
                treeHtml = `<div class="gw-tree-shell">`;
                cats.forEach((cat, catIdx) => {
                    const items = atlasCategories[cat] || [];
                    const isOpen = guidedState.expandedCat === cat;
                    const catColor = getTavoloColor(cat);
                    treeHtml += `
                        <div class="gw-tree-group">
                            <button type="button" class="gw-tree-cat-btn" data-cat-idx="${catIdx}" style="border-left: 5px solid ${catColor};">
                                <span>${escapeHtmlText(cat.toUpperCase())} (${items.length})</span>
                                <span>${isOpen ? '▲' : '▼'}</span>
                            </button>
                            ${isOpen ? `
                                <div class="gw-tree-items">
                                    ${items.map((it, itemIdx) => `
                                        <button type="button" class="gw-tree-item-btn" data-cat-idx="${catIdx}" data-item-idx="${itemIdx}">
                                            📍 ${escapeHtmlText(it.name)}
                                        </button>
                                    `).join('')}
                                </div>
                            ` : ''}
                        </div>
                    `;
                });
                treeHtml += `</div>`;
            }

            card.innerHTML = `
                <div class="gw-header">
                    <div>
                        <span class="gw-step-badge">Integra elemento · 1. Scelta</span>
                        <h3 class="gw-title">Seleziona l’elemento da integrare</h3>
                    </div>
                    <button type="button" class="gw-close-x" id="gw-exit-top" title="Esci">✕</button>
                </div>
                <p class="gw-desc">
                    Apri una tematica per scorrere gli elementi già mappati e seleziona quello che vuoi integrare.
                </p>
                ${treeHtml}
                <div class="gw-btn-row">
                    <button type="button" class="gw-btn" id="gw-btn-back">← Indietro</button>
                </div>
            `;

            document.getElementById('gw-exit-top').onclick = () => exitGuidedWizardToMap(true);
            document.getElementById('gw-btn-back').onclick = () => {
                guidedState.step = 'choice';
                renderGuidedWizard();
            };

            card.querySelectorAll('.gw-tree-cat-btn').forEach(btn => {
                btn.onclick = () => {
                    const cIdx = parseInt(btn.getAttribute('data-cat-idx'), 10);
                    const catName = cats[cIdx];
                    guidedState.expandedCat = (guidedState.expandedCat === catName) ? null : catName;
                    renderGuidedWizard();
                };
            });

            card.querySelectorAll('.gw-tree-item-btn').forEach(btn => {
                btn.onclick = () => {
                    const cIdx = parseInt(btn.getAttribute('data-cat-idx'), 10);
                    const iIdx = parseInt(btn.getAttribute('data-item-idx'), 10);
                    const catName = cats[cIdx];
                    const item = (atlasCategories[catName] || [])[iIdx];
                    if (!item || !item.layer) return;

                    guidedState.selectedTarget = {
                        tavoloName: catName,
                        layer: item.layer,
                        props: item.layer.feature ? item.layer.feature.properties : {}
                    };
                    guidedState.step = 'int-form';
                    renderGuidedWizard();
                };
            });
            return;
        }

        // 4B. INTEGRA ELEMENTO MAPPATO - FORM CON TUTTI I CAMPI INTEGRABILI INSIEME
        if (guidedState.step === 'int-form' && guidedState.selectedTarget) {
            const { props, tavoloName, layer } = guidedState.selectedTarget;
            const elementoId = props.ID || (layer && layer.feature && layer.feature.id) || '';
            const nomeElemento = props.Nome || 'Elemento';
            const tematicaElemento = props.Tematica || tavoloName || '';

            const campiHtml = CAMPI_MODIFICABILI.map((campo, i) => {
                const valAttuale = props[campo];
                const testoAttuale = (valAttuale !== undefined && valAttuale !== null && valAttuale !== '')
                    ? valAttuale
                    : 'Nessun valore attuale';

                let controlHtml = '';
                if (campo === 'Stato proposta') {
                    const opts = STATI_PROPOSTA_OPZIONI.map(stato =>
                        `<option value="${escapeHtmlAttr(stato)}">${escapeHtmlText(stato)}</option>`
                    ).join('');
                    controlHtml = `
                        <select class="gw-select gw-int-field" data-campo="${escapeHtmlAttr(campo)}" id="gw-int-field-${i}">
                            <option value="" selected>— Nessuna modifica —</option>
                            ${opts}
                        </select>
                    `;
                } else {
                    const ph = campo.toLowerCase() === 'allegato'
                        ? "Incolla URL o link da aggiungere (lascia vuoto se non vuoi integrare)..."
                        : `Scrivi qui l'integrazione per '${campo}' (lascia vuoto se non vuoi integrare)...`;
                    controlHtml = `
                        <textarea class="gw-textarea gw-int-field" data-campo="${escapeHtmlAttr(campo)}" id="gw-int-field-${i}" style="min-height:48px;" placeholder="${escapeHtmlAttr(ph)}"></textarea>
                    `;
                }

                return `
                    <div class="gw-int-card">
                        <label for="gw-int-field-${i}">${escapeHtmlText(campo)}</label>
                        <div class="gw-int-current"><b>Attuale:</b> ${escapeHtmlText(testoAttuale)}</div>
                        ${controlHtml}
                    </div>
                `;
            }).join('');

            card.innerHTML = `
                <div class="gw-header">
                    <div>
                        <span class="gw-step-badge">Integra elemento · 2. Campi</span>
                        <h3 class="gw-title">✏️ ${escapeHtmlText(nomeElemento)}</h3>
                    </div>
                    <button type="button" class="gw-close-x" id="gw-exit-top" title="Esci">✕</button>
                </div>
                <p class="gw-desc" style="margin-bottom:8px;">
                    Compila uno o più campi che vuoi integrare, inserisci la tua email e invia la segnalazione.
                </p>
                <div class="gw-int-grid">
                    ${campiHtml}
                    <div class="gw-int-card">
                        <label for="gw-int-email">La tua email *</label>
                        <input type="email" id="gw-int-email" class="gw-input" placeholder="nome@esempio.it" required />
                    </div>
                </div>
                <div class="gw-btn-row">
                    <button type="button" class="gw-btn" id="gw-btn-back">← Cambia elemento</button>
                    <button type="button" class="gw-btn gw-btn-success" id="gw-btn-send-int">Invia integrazione</button>
                </div>
            `;

            document.getElementById('gw-exit-top').onclick = () => exitGuidedWizardToMap(true);
            document.getElementById('gw-btn-back').onclick = () => {
                guidedState.step = 'int-select';
                renderGuidedWizard();
            };

            const btnSendInt = document.getElementById('gw-btn-send-int');
            btnSendInt.onclick = () => {
                const email = document.getElementById('gw-int-email').value.trim();
                const modifiche = [];

                card.querySelectorAll('.gw-int-field').forEach(el => {
                    const campo = el.getAttribute('data-campo');
                    const val = (el.value || '').trim();
                    if (val) {
                        modifiche.push({ campo, contenuto: val });
                    }
                });

                if (modifiche.length === 0) {
                    alert("Compila almeno un campo da integrare prima di inviare.");
                    return;
                }
                if (!email || !email.includes('@')) {
                    alert("Inserisci una email valida per inviare l'integrazione.");
                    document.getElementById('gw-int-email').focus();
                    return;
                }

                btnSendInt.disabled = true;
                btnSendInt.textContent = "Invio in corso...";

                const requests = modifiche.map(m => {
                    const payload = {
                        azione: "integrazione",
                        id: elementoId,
                        id_riferimento: elementoId,
                        nome: nomeElemento,
                        tematica: tematicaElemento,
                        campo_modifica: m.campo,
                        contenuto: m.contenuto,
                        email: email
                    };
                    return fetch(GOOGLE_SCRIPT_URL, {
                        method: 'POST',
                        mode: 'no-cors',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload)
                    });
                });

                Promise.all(requests)
                    .then(() => {
                        alert("Integrazione inviata con successo! Ti invieremo una mail quando sarà visibile sulla mappa!");
                        exitGuidedWizardToMap(true);
                    })
                    .catch((err) => {
                        console.error("Errore invio integrazione:", err);
                        alert("Errore durante l'invio dell'integrazione.");
                        btnSendInt.disabled = false;
                        btnSendInt.textContent = "Invia integrazione";
                    });
            };
        }
    }

    window.refreshGuidedWizardIfDrawStep = function() {
        if (wizardOverlay.style.display !== 'none' && guidedState.step === 'new-draw') {
            renderGuidedWizard();
        }
    };

    window.openGuidedWizard = function(startStep = 'welcome') {
        guidedState.step = startStep;
        renderGuidedWizard();
    };

    // Avvio automatico all'apertura (desktop e mobile)
    setTimeout(() => {
        window.openGuidedWizard('welcome');
    }, 150);
});

(function initExternalBrowserPrompt() {
    const ua = navigator.userAgent || navigator.vendor || window.opera || '';
    const isInAppBrowser = /Instagram|FBAN|FBAV|FB_IAB|Line|TikTok|Snapchat|Pinterest/i.test(ua);
    const isMobileViewport = window.innerWidth < 768 || /Android|iPhone|iPad|iPod/i.test(ua);

    if (!isInAppBrowser || !isMobileViewport) return;
    if (sessionStorage.getItem('dismissedExternalBrowserPrompt') === '1') return;

    const overlay = document.createElement('div');
    overlay.id = 'ig-external-browser-prompt';
    overlay.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        z-index: 5000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        font-family: sans-serif;
    `;

    overlay.innerHTML = `
        <div style="
            width: 100%;
            max-width: 320px;
            background: #ffffff;
            color: #0f172a;
            border-radius: 12px;
            padding: 18px 16px;
            box-shadow: 0 12px 32px rgba(0, 0, 0, 0.3);
            border: 1px solid #e2e8f0;
            box-sizing: border-box;
            text-align: center;
        ">
            <div style="font-size: 16px; font-weight: 700; margin-bottom: 8px; color: #0f172a;">
                Apri la mappa nel browser esterno
            </div>
            <p style="margin: 0 0 14px 0; font-size: 13px; line-height: 1.45; color: #334155;">
                Per usare al meglio la mappa, tocca i tre puntini <b>•••</b> e scegli <b>"Apri nel browser esterno"</b>.
            </p>
            <button type="button" id="btn-ok-inapp" style="
                width: 100%;
                padding: 9px 14px;
                border-radius: 8px;
                border: none;
                background: #2563eb;
                color: #ffffff;
                font-size: 14px;
                font-weight: 700;
                cursor: pointer;
            ">OK</button>
        </div>
    `;

    document.body.appendChild(overlay);

    document.getElementById('btn-ok-inapp').addEventListener('click', () => {
        sessionStorage.setItem('dismissedExternalBrowserPrompt', '1');
        overlay.remove();
    });
})();
