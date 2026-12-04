'use strict';

const BuildingSearch = {

    catalog: [],
    loaded: false,
    highlighted: null,

    async init() {

        const response = await fetch('data/buildings.json');

        if (!response.ok) {
            throw new Error('Erro ao carregar catálogo.');
        }

        const raw = await response.json();

        this.catalog = Array.isArray(raw)
            ? raw
            : raw.value;

        if (!Array.isArray(this.catalog)) {
            throw new Error('Catálogo inválido.');
        }

        this.loaded = true;

        console.log(
            'Pesquisa inicializada:',
            this.catalog.length,
            'edificações'
        );

    },

    normalize(value) {

        return String(value || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();

    },

    search(value) {

        const query = this.normalize(value);

        if (!query || !this.loaded) {
            return [];
        }

        const groups = new Map();

        this.catalog.forEach(building => {

            if (!building.name && !building.abbreviation) {
                return;
            }

            const key = this.normalize(
                building.abbreviation || building.name
            );

            if (!groups.has(key)) {

                groups.set(key, {
                    name: building.name || building.abbreviation,
                    abbreviation: building.abbreviation,
                    ids: []
                });

            }

            groups.get(key).ids.push(building.id);

        });

        return Array.from(groups.values())
            .map(group => {

                const name = this.normalize(group.name);

                const abbreviation = this.normalize(
                    group.abbreviation
                );

                let score = 0;

                if (abbreviation === query) {
                    score = 100;
                } else if (name === query) {
                    score = 95;
                } else if (abbreviation.startsWith(query)) {
                    score = 80;
                } else if (name.startsWith(query)) {
                    score = 70;
                } else if (name.includes(query)) {
                    score = 50;
                }

                return {
                    ...group,
                    score
                };

            })
            .filter(group => group.score > 0)
            .sort((a, b) =>
                b.score - a.score ||
                a.name.localeCompare(b.name, 'pt-BR')
            )
            .slice(0, 8);

    },

    render(value) {

        const container = document.getElementById(
            'search-results'
        );

        container.replaceChildren();

        if (!value.trim()) {

            container.hidden = true;
            return;

        }

        container.hidden = false;

        if (!this.loaded) {

            container.textContent =
                'Carregando unidades...';

            return;

        }

        const results = this.search(value);

        if (!results.length) {

            const message = document.createElement('p');

            message.className = 'search-empty';

            message.textContent =
                'Nenhum prédio ou unidade encontrado.';

            container.appendChild(message);

            return;

        }

        results.forEach(result => {

            const button = document.createElement('button');

            button.type = 'button';
            button.className = 'building-search-result';

            const iconBox = document.createElement('span');

            iconBox.className = 'search-result-icon';

            const icon = document.createElement('img');

            icon.src = 'assets/icons/building-2.svg';
            icon.alt = '';

            iconBox.appendChild(icon);

            const text = document.createElement('span');

            text.className = 'search-result-text';

            const title = document.createElement('strong');

            title.textContent =
                result.abbreviation || result.name;

            const description = document.createElement('small');

            description.textContent = result.abbreviation
                ? result.name
                : 'Edificação do campus';

            text.append(title, description);

            const arrow = document.createElement('img');

            arrow.src = 'assets/icons/chevron-right.svg';
            arrow.alt = '';
            arrow.className = 'search-result-arrow';

            button.append(iconBox, text, arrow);

            button.addEventListener('click', () => {

                this.select(result);

            });

            container.appendChild(button);

        });

    },

    clearHighlight() {

        if (this.highlighted) {

            this.highlighted.remove();
            this.highlighted = null;

        }

    },

    select(result) {

        const buildings = CampusMap.layers.buildings;

        if (!buildings || !App.map) {

            App.showToast('Aguarde o carregamento do mapa.');

            return;

        }

        this.clearHighlight();

        const features = [];

        buildings.eachLayer(layer => {

            const feature = layer.feature;

            if (!feature) {
                return;
            }

            const properties = feature.properties || {};

            const id = properties['@id'] || feature.id;

            if (result.ids.includes(id)) {
                features.push(feature);
            }

        });

        if (!features.length) {

            App.showToast('Edificação não localizada.');

            return;

        }

        const pane = App.map.getPane('search-highlight')
            || App.map.createPane('search-highlight');

        pane.style.zIndex = 260;
        pane.style.pointerEvents = 'none';

        this.highlighted = L.geoJSON(
            {
                type: 'FeatureCollection',
                features: features
            },
            {
                pane: 'search-highlight',
                interactive: false,
                style: {
                    color: '#04166F',
                    weight: 2,
                    fillColor: '#82B89B',
                    fillOpacity: 0.65
                }
            }
        ).addTo(App.map);

        App.map.fitBounds(
            this.highlighted.getBounds(),
            {
                padding: [40, 40],
                maxZoom: 19
            }
        );

        const input = document.getElementById(
            'search-building'
        );

        input.value =
            result.abbreviation || result.name;

        input.blur();

        document.getElementById(
            'search-results'
        ).hidden = true;

        App.showToast(result.name);

    }

};