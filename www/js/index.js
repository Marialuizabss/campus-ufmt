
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

        const navigationMap = {
            map: 'map',
            building: 'map',
            report: 'map',
            feed: 'feed',
            details: 'feed',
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
                this.getLocation();
            });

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

                this.showScreen('report');

            });

        document.getElementById('btn-camera')
            .addEventListener('click', () => {
                this.showToast(
                    'A integração com a câmera será implementada.'
                );
            });

        document.getElementById('report-form')
            .addEventListener('submit', event => {

                event.preventDefault();

                this.showToast(
                    'O armazenamento ainda não está disponível.'
                );

            });

        document.getElementById('btn-resolve')
            .addEventListener('click', () => {
                this.showToast(
                    'A atualização de ocorrências será implementada.'
                );
            });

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

    getLocation() {

        if (!navigator.geolocation) {

            this.showToast(
                'Geolocalização indisponível.'
            );

            return;
        }

        if (!this.map) {
            return;
        }

        this.showToast('Buscando sua localização...');

        navigator.geolocation.getCurrentPosition(

            position => {

                const latitude = position.coords.latitude;
                const longitude = position.coords.longitude;

                const coordinates = [
                    latitude,
                    longitude
                ];

                if (this.locationMarker) {
                    this.map.removeLayer(this.locationMarker);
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

                this.showToast('Localização encontrada.');

            },

            error => {

                console.error(
                    'Erro de geolocalização:',
                    error
                );

                this.showToast(
                    'Não foi possível obter sua localização.'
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

        const results = document.getElementById(
            'search-results'
        );

        const query = value.trim();

        results.replaceChildren();

        if (!query) {

            results.hidden = true;

            return;
        }

        const message = document.createElement('p');

        message.className = 'empty-state';

        message.textContent =
            'O catálogo de prédios ainda não está disponível.';

        results.appendChild(message);

        results.hidden = false;
    },

    /* ==============================================
       MURAL E HISTÓRICO
       ============================================== */

    renderEmptyStates() {

        this.renderFeed('all');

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

    renderFeed(filter = 'all') {

        const messages = {

            all: 'Nenhuma ocorrência registrada.',
            open: 'Nenhuma ocorrência aberta.',
            resolved: 'Nenhuma ocorrência resolvida.'

        };

        this.renderEmptyState(
            'feed-list',
            messages[filter] || messages.all
        );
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
            details: 'feed',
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
