'use strict';

/* ==================================================
   CAMPUS UFMT - CONTROLE DO APLICATIVO
   ================================================== */

const App = {

    map: null,
    currentScreen: 'map',
    selectedBuilding: null,
    selectedReport: null,
    locationMarker: null,
    initialized: false,
    deviceReady: false,
    toastTimer: null,

    /* Inicialização */

    init() {

        if (this.initialized) {
            return;
        }

        this.initialized = true;

        this.bindNavigation();
        this.bindEvents();
        this.initMap();
        this.renderEmptyStates();
        WelcomeService.init();
        CameraService.init();


        DatabaseService.init()
            .then(() => { SyncService.init(); OccurrenceService.renderHome(); })
            .catch(error => {

                console.error(
                    'Erro ao inicializar banco:',
                    error
                );

                this.showToast(
                    'Não foi possível inicializar o armazenamento.'
                );

            });

        BuildingSearch.init()
            .then(() => {

                const input = document.getElementById(
                    'search-building'
                );

                if (input.value.trim()) {
                    BuildingSearch.render(input.value);
                }

            })
            .catch(error => {

                console.error(
                    'Erro ao inicializar pesquisa:',
                    error
                );

                this.showToast(
                    'Não foi possível carregar a pesquisa.'
                );

            });

        document.addEventListener('click', event => {

            if (!event.target.closest('.search-container')) {

                document.getElementById(
                    'search-results'
                ).hidden = true;

            }

        });

        document.getElementById('search-building')
            .addEventListener('focus', event => {

                if (event.target.value.trim()) {
                    BuildingSearch.render(event.target.value);
                }

            });

        console.log('Campus UFMT inicializado.');
    },

    /* ==============================================
       NAVEGAÇÃO
       ============================================== */

    bindNavigation() {

        document.querySelectorAll('[data-screen]')
            .forEach(button => {

                button.addEventListener('click', () => {

                    const screen = button.dataset.screen;

                    this.showScreen(screen);

                });

            });
    },

    showScreen(screenName) {

        const target = document.getElementById(
            `screen-${screenName}`
        );

        if (!target) {
            return;
        }

        document.querySelectorAll('.screen')
            .forEach(screen => {
                screen.classList.remove('active');
            });

        target.classList.add('active');

        this.currentScreen = screenName;

        if (screenName === 'map') OccurrenceService.renderHome();

        if (screenName === 'feed') {

            const activeFilter = document.querySelector(
                '.filter-button.active'
            );

            this.renderFeed(
                activeFilter?.dataset.filter || 'all'
            );
        }

        if (screenName === 'history') {

            OccurrenceService.renderHistory();

        }

        if (screenName === 'building') {

            OccurrenceService.renderBuilding(
                this.selectedBuilding
            );

        }

        const navigationMap = {
            map: 'map',
            building: 'map',
            report: 'map',
            feed: 'feed',
            details: OccurrenceService.detailsOrigin === 'building' ? 'map' : OccurrenceService.detailsOrigin,
            history: 'history'
        };

        document.querySelectorAll('.nav-item')
            .forEach(button => {

                const active =
                    button.dataset.screen ===
                    navigationMap[screenName];

                button.classList.toggle('active', active);

                if (active) {
                    button.setAttribute('aria-current', 'page');
                } else {
                    button.removeAttribute('aria-current');
                }

            });

        const content = target.querySelector(
            '.page-content, .home-content'
        );

        if (content) {
            content.scrollTop = 0;
        }

        if (screenName === 'map' && this.map) {

            requestAnimationFrame(() => {
                this.map.invalidateSize();
            });

        }
    },

    /* ==============================================
       MAPA
       ============================================== */

    initMap() {

        if (typeof L === 'undefined') {

            this.showToast('Não foi possível carregar o mapa.');

            return;
        }

        this.map = L.map('campus-map', {

            zoomControl: false,
            attributionControl: true,
            minZoom: 15,
            maxZoom: 22,
            zoomSnap: 0.5

        }).setView([-15.6095, -56.0640], 17);

        L.control.zoom({
            position: 'topleft'
        }).addTo(this.map);

        L.control.scale({
            position: 'bottomleft',
            imperial: false
        }).addTo(this.map);

        console.log('Leaflet inicializado.');
        
        CampusMap.init(this.map);
    },

    /* ==============================================
       EVENTOS
       ============================================== */

    bindEvents() {

        document.getElementById('btn-location')
            .addEventListener('click', () => {
                this.toggleLocation();
            });

        document.getElementById('btn-campus')
            .addEventListener('click', () => {

                if (this.locationPending) {
                    this.disableLocation(false);
                }

                this.returnToCampus();

                this.showToast('Mapa do campus.');

            });

        this.updateLocationButton();

        document.getElementById('btn-layers')
            .addEventListener('click', () => {
                this.showToast(
                    'As camadas do campus serão disponibilizadas em breve.'
                );
            });

        document.getElementById('btn-filter')
            .addEventListener('click', () => {
                this.showScreen('feed');
            });

        document.getElementById('search-building')
            .addEventListener('input', event => {
                this.searchBuildings(event.target.value);
            });

        document.getElementById('btn-new-report')
            .addEventListener('click', () => {

                if (!this.selectedBuilding) {

                    this.showToast(
                        'Selecione um prédio no mapa.'
                    );

                    return;
                }

                BuildingDetails.prepareReport();

                this.showScreen('report');

            });

        document.getElementById('btn-camera')
            .addEventListener('click', () => {

                CameraService.openMenu();

            });

        document.getElementById('report-form')
            .addEventListener('submit', event => {

                OccurrenceService.publish(event);

            });

        document.getElementById('btn-resolve')
            .addEventListener('click', () => {
                OccurrenceService.resolveSelected();
            });

        document.getElementById('building-filter').addEventListener('change', () => OccurrenceService.renderBuilding(this.selectedBuilding));

        document.querySelectorAll('.filter-button')
            .forEach(button => {

                button.addEventListener('click', () => {

                    document.querySelectorAll('.filter-button')
                        .forEach(item => {
                            item.classList.remove('active');
                        });

                    button.classList.add('active');

                    this.renderFeed(button.dataset.filter);

                });

            });
    },

    /* ==============================================
       GEOLOCALIZAÇÃO
       ============================================== */

    locationRequestId: 0,
    locationPending: false,
    locationMargin: 300,

    getCampusBounds() {

        const campus = CampusMap.layers.campus;

        if (!campus) {
            return null;
        }

        const bounds = campus.getBounds();

        return bounds.isValid() ? bounds : null;

    },

    returnToCampus() {

        if (!this.map) {
            return;
        }

        const bounds = this.getCampusBounds();

        if (bounds) {

            this.map.fitBounds(bounds, {
                padding: [15, 15],
                maxZoom: 18
            });

        } else {

            this.map.setView(
                [-15.6095, -56.0640],
                16
            );

        }

    },

    isNearCampus(coordinates) {

        const bounds = this.getCampusBounds();

        if (!bounds) {
            return false;
        }

        const point = L.latLng(coordinates);

        const closestPoint = L.latLng(

            Math.max(
                bounds.getSouth(),
                Math.min(
                    bounds.getNorth(),
                    point.lat
                )
            ),

            Math.max(
                bounds.getWest(),
                Math.min(
                    bounds.getEast(),
                    point.lng
                )
            )

        );

        return point.distanceTo(closestPoint)
            <= this.locationMargin;

    },

    updateLocationButton() {

        const button = document.getElementById(
            'btn-location'
        );

        if (!button) {
            return;
        }

        const active = Boolean(this.locationMarker);
        const enabled = active || this.locationPending;

        button.classList.toggle(
            'location-active',
            active
        );

        button.classList.toggle(
            'location-pending',
            this.locationPending
        );

        button.setAttribute(
            'aria-pressed',
            String(enabled)
        );

        const label = this.locationPending
            ? 'Cancelar busca de localização'
            : active
                ? 'Desativar localização'
                : 'Ativar localização';

        button.setAttribute('aria-label', label);
        button.setAttribute('title', label);

    },

    disableLocation(notify = true) {

        this.locationRequestId++;
        this.locationPending = false;

        if (this.locationMarker && this.map) {

            this.map.removeLayer(
                this.locationMarker
            );

        }

        this.locationMarker = null;

        this.updateLocationButton();

        if (notify) {

            this.showToast(
                'Localização desativada.'
            );

        }

    },

    toggleLocation() {

        if (this.locationMarker || this.locationPending) {

            this.disableLocation();
            this.returnToCampus();

        } else {

            this.getLocation();

        }

    },

    getLocation() {

        if (!navigator.geolocation) {

            this.showToast(
                'Geolocalização indisponível.'
            );

            return;

        }

        if (!this.map || this.locationPending) {
            return;
        }

        if (!this.getCampusBounds()) {

            this.showToast(
                'Aguarde o carregamento do mapa.'
            );

            return;

        }

        const requestId = ++this.locationRequestId;

        this.locationPending = true;

        this.updateLocationButton();

        this.showToast(
            'Buscando sua localização...'
        );

        navigator.geolocation.getCurrentPosition(

            position => {

                if (requestId !== this.locationRequestId) {
                    return;
                }

                this.locationPending = false;

                const coordinates = [
                    position.coords.latitude,
                    position.coords.longitude
                ];

                if (!this.isNearCampus(coordinates)) {

                    this.disableLocation(false);

                    this.returnToCampus();

                    this.showToast(
                        'Você está fora da região do campus. Explore o mapa normalmente.'
                    );

                    return;

                }

                if (this.locationMarker) {

                    this.map.removeLayer(
                        this.locationMarker
                    );

                }

                this.locationMarker = L.circleMarker(

                    coordinates,

                    {
                        radius: 8,
                        color: '#FFFFFF',
                        weight: 3,
                        fillColor: '#2563EB',
                        fillOpacity: 1
                    }

                ).addTo(this.map);

                this.locationMarker.bindPopup(
                    'Sua localização'
                );

                this.map.setView(coordinates, 17);

                this.updateLocationButton();

                this.showToast(
                    'Localização encontrada.'
                );

            },

            error => {

                if (requestId !== this.locationRequestId) {
                    return;
                }

                this.disableLocation(false);

                this.returnToCampus();

                console.error(
                    'Erro de geolocalização:',
                    error
                );

                this.showToast(
                    error.code === 1
                        ? 'Localização não autorizada.'
                        : 'Não foi possível obter sua localização.'
                );

            },

            {
                enableHighAccuracy: false,
                timeout: 15000,
                maximumAge: 30000
            }

        );

    },


    /* ==============================================
       PESQUISA DE PRÉDIOS
       ============================================== */

    searchBuildings(value) {

        if (!value.trim()) {
            BuildingSearch.clearHighlight();
        }

        BuildingSearch.render(value);

    },

    /* ==============================================
       MURAL E HISTÓRICO
       ============================================== */

    renderEmptyStates() {

        this.renderEmptyState('feed-list', 'Nenhuma ocorrência registrada.');

        this.renderEmptyState(
            'history-list',
            'Você ainda não registrou ocorrências.'
        );

        this.renderEmptyState(
            'building-reports',
            'Nenhuma ocorrência neste local.'
        );

        this.renderEmptyState(
            'report-details',
            'Nenhuma ocorrência selecionada.'
        );
    },

    feedRequestId: 0,

    async renderFeed(filter = 'all') {

        const requestId = ++this.feedRequestId;

        const messages = {
            all: 'Nenhuma ocorrência registrada.',
            open: 'Nenhuma ocorrência aberta.',
            resolved: 'Nenhuma ocorrência resolvida.'
        };

        this.renderEmptyState(
            'feed-list',
            'Carregando ocorrências...'
        );

        try {

            if (!SyncService.isOnline()) {

                this.renderEmptyState(
                    'feed-list',
                    'Conecte-se à internet para consultar o mural.'
                );

                return;
            }

            let records = await FirebaseService.getOccurrences();

            if (requestId !== this.feedRequestId) {
                return;
            }

            if (filter === 'open') {
                records = records.filter(
                    record => record.status === 'aberta'
                );
            }

            if (filter === 'resolved') {
                records = records.filter(
                    record => record.status === 'resolvida'
                );
            }

            OccurrenceService.renderList(
                'feed-list',
                records,
                'feed',
                messages[filter] || messages.all
            );

        } catch (error) {

            if (requestId !== this.feedRequestId) {
                return;
            }

            console.error('Erro ao carregar mural:', error);

            this.renderEmptyState(
                'feed-list',
                'Não foi possível carregar as ocorrências.'
            );
        }
    },

    renderEmptyState(containerId, message) {

        const container = document.getElementById(
            containerId
        );

        if (!container) {
            return;
        }

        const emptyState = document.createElement('div');

        emptyState.className = 'empty-state';

        const icon = document.createElement('img');

        icon.src = 'assets/icons/clipboard-list.svg';
        icon.alt = '';

        const text = document.createElement('p');

        text.textContent = message;

        emptyState.append(icon, text);

        container.replaceChildren(emptyState);
    },

    /* ==============================================
       MENSAGENS
       ============================================== */

    showToast(message) {

        const toast = document.getElementById('toast');

        if (!toast) {
            return;
        }

        clearTimeout(this.toastTimer);

        toast.textContent = message;
        toast.hidden = false;

        this.toastTimer = setTimeout(() => {
            toast.hidden = true;
        }, 3000);
    }

};

/* Inicialização no dispositivo Android */

document.addEventListener('deviceready', () => {

    App.deviceReady = true;

    App.init();

    document.addEventListener('backbutton', () => {

        const previousScreens = {

            building: 'map',
            report: 'building',
            details: OccurrenceService.detailsOrigin,
            feed: 'map',
            history: 'map'

        };

        const previous = previousScreens[App.currentScreen];

        if (previous) {
            App.showScreen(previous);
        }

    }, false);

}, false);

/* Inicialização para testes no navegador */

document.addEventListener('DOMContentLoaded', () => {

    if (!window.cordova) {
        App.init();
    }

});
