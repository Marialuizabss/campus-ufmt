
'use strict';

const CampusMap = {

    map: null,
    layers: {},

    async init(map) {

        this.map = map;

        const configurations = [

            {
                name: 'surroundings',
                file: 'surroundings.geojson',
                zIndex: 190,
                style: feature => {

                    const highway = feature.properties.highway;

                    const major = [
                        'primary',
                        'secondary',
                        'tertiary',
                        'trunk'
                    ].includes(highway);

                    return {
                        color: major ? '#DED3BC' : '#FFFFFF',
                        weight: major ? 5 : 2.5,
                        opacity: 0.9,
                        lineCap: 'round',
                        lineJoin: 'round'
                    };

                }
            },

            {
                name: 'campus',
                file: 'campus.geojson',
                zIndex: 200,
                style: {
                    color: '#B8C9A8',
                    weight: 1.5,
                    fillColor: '#DCE8CE',
                    fillOpacity: 1
                }
            },

            {
                name: 'vegetation',
                file: 'vegetation.geojson',
                zIndex: 210,
                style: {
                    color: '#A6C493',
                    weight: 0.5,
                    fillColor: '#B1D19A',
                    fillOpacity: 1
                }
            },

            {
                name: 'water',
                file: 'water.geojson',
                zIndex: 220,
                style: {
                    color: '#8CB9D1',
                    weight: 1,
                    fillColor: '#9CCDE0',
                    fillOpacity: 1
                }
            },

            {
                name: 'other',
                file: 'other.geojson',
                zIndex: 230,
                style: {
                    color: '#B8BDB2',
                    weight: 0.8,
                    fillColor: '#DDE2D5',
                    fillOpacity: 0.7
                }
            },

            {
                name: 'roads',
                file: 'roads.geojson',
                zIndex: 240,
                style: feature => this.getRoadStyle(feature)
            },

            {
                name: 'buildings',
                file: 'buildings.geojson',
                zIndex: 250,
                style: {
                    color: '#929E94',
                    weight: 1,
                    fillColor: '#BFC5BF',
                    fillOpacity: 1
                }
            }

        ];

        for (const config of configurations) {

            try {

                await this.loadLayer(config);

            } catch (error) {

                console.error(
                    `Erro ao carregar ${config.name}:`,
                    error
                );

                App.showToast(
                    `Erro ao carregar camada: ${config.name}`
                );

            }

        }

        const campus = this.layers.campus;

        if (campus && campus.getBounds().isValid()) {

            this.map.fitBounds(
                campus.getBounds(),
                {
                    padding: [15, 15], maxZoom: 18
                }
            );

            // Zoom inicial personalizado
            this.map.setZoom(
                this.map.getZoom() + 0.5
            );

        }

        this.map.attributionControl.addAttribution(
            '&copy; <a href="https://www.openstreetmap.org/copyright">' +
            'OpenStreetMap contributors</a>'
        );

        if (this.layers.buildings) {

            try {

                await CampusLabels.init(
                    this.map,
                    this.layers.buildings
                );

            } catch (error) {

                console.error('Erro nas etiquetas:', error);

            }

        }

        console.log('Carregamento do mapa concluído.');

    },

    async loadLayer(config) {

        const response = await fetch(
            `data/${config.file}`
        );

        if (!response.ok) {

            throw new Error(
                `HTTP ${response.status}: ${config.file}`
            );

        }

        const data = await response.json();

        const paneName = `campus-${config.name}`;

        const pane = this.map.getPane(paneName) ||
                     this.map.createPane(paneName);

        pane.style.zIndex = config.zIndex;

        const layer = L.geoJSON(data, {

            pane: paneName,

            style: config.style,

            interactive: config.name === 'buildings',

            pointToLayer: (feature, latlng) => {

                return L.circleMarker(latlng, {
                    pane: paneName,
                    radius: 3,
                    color: '#91B67F',
                    weight: 0,
                    fillColor: '#91B67F',
                    fillOpacity: 0.8
                });

            },

            onEachFeature: (feature, element) => {

                if (config.name === 'buildings') {

                    this.configureBuilding(
                        feature,
                        element
                    );

                }

            }

        }).addTo(this.map);

        this.layers[config.name] = layer;

        console.log(
            `${config.name}: ${data.features.length} elementos`
        );

    },

    getRoadStyle(feature) {

        const properties = feature.properties || {};

        const highway = properties.highway;

        const pedestrian = [

            'footway',
            'path',
            'steps',
            'pedestrian',
            'cycleway'

        ].includes(highway);

        const major = [

            'primary',
            'secondary',
            'tertiary',
            'trunk'

        ].includes(highway);

        return {

            color: pedestrian
                ? '#FAF9F2'
                : '#FFFFFF',

            weight: pedestrian
                ? 2
                : major
                    ? 7
                    : 4,

            opacity: 1,
            fillColor: '#FAF9F2',
            fillOpacity: 1,
            lineCap: 'round',
            lineJoin: 'round'

        };

    },

    configureBuilding(feature, layer) {

        const properties = feature.properties || {};

        const name = properties.name ||
                     'Edificação sem identificação';

        const shortName = properties.short_name ||
                          properties.ref ||
                          properties.abbreviation;

        if (shortName || properties.name) {

            const label = document.createElement('span');

            label.textContent = shortName || name;

            layer.bindTooltip(label, {

                permanent: false,
                direction: 'center',
                className: 'building-label'

            });

        }

        layer.on('click', () => {

            const content = document.createElement('div');

            const title = document.createElement('strong');

            title.textContent = name;

            content.appendChild(title);

            layer.bindPopup(content).openPopup();

        });

        layer.on('mouseover', () => {

            if (layer.setStyle) {

                layer.setStyle({
                    color: '#003D29',
                    weight: 2,
                    fillColor: '#A9C9B5'
                });

            }

        });

        layer.on('mouseout', () => {

            if (layer.setStyle) {

                layer.setStyle({
                    color: '#929E94',
                    weight: 1,
                    fillColor: '#BFC5BF'
                });

            }

        });

    }

};
