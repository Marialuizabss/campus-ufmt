'use strict';

const CampusLabels = {

    layer: null,
    entries: [],
    map: null,
    refreshHandler: null,

    async init(map, buildingsLayer) {

        if (this.layer) {
            this.layer.remove();
        }

        if (this.map && this.refreshHandler) {
            this.map.off('zoomend moveend', this.refreshHandler);
        }

        this.map = map;
        this.entries = [];

        const response = await fetch('data/buildings.json');

        if (!response.ok) {
            throw new Error('Erro ao carregar o catálogo.');
        }

        const rawCatalog = await response.json();

        const catalog = Array.isArray(rawCatalog)
            ? rawCatalog
            : rawCatalog.value;

        if (!Array.isArray(catalog)) {
            throw new Error('Formato do catálogo inválido.');
        }

        const lookup = new Map(
            catalog.map(building => [building.id, building])
        );

        buildingsLayer.eachLayer(element => {

            const feature = element.feature;

            if (!feature || !element.getBounds) {
                return;
            }

            const properties = feature.properties || {};
            const id = properties['@id'] || feature.id;
            const building = lookup.get(id);

            if (!building || !building.abbreviation) {
                return;
            }

            const bounds = element.getBounds();

            if (!bounds.isValid()) {
                return;
            }

            this.entries.push({
                id: id,
                abbreviation: building.abbreviation,
                name: building.name,
                center: bounds.getCenter(),
                bounds: bounds
            });

        });

        this.layer = L.layerGroup().addTo(map);

        this.refreshHandler = () => this.render();

        map.on('zoomend moveend', this.refreshHandler);

        this.render();

        console.log(
            'Etiquetas cadastradas:',
            this.entries.length
        );

    },

    render() {

        this.layer.clearLayers();

        const zoom = this.map.getZoom();

        const visibleBounds = this.map.getBounds();

        const mainUnits = new Set([
            'IC', 'FD', 'FAET', 'ICET',
            'IB', 'ICHS', 'RU', 'Reitoria',
            'Biblioteca', 'Teatro', 'HOVET',
            'FEF', 'INPP', 'FACC', 'CEU',
            'COT', 'IE', 'IL', 'FM'
        ]);

        let entries = this.entries.filter(entry =>
            visibleBounds.contains(entry.center)
        );

        if (zoom < 17) {

            entries = entries.filter(entry =>
                mainUnits.has(entry.abbreviation)
            );

        }

        if (zoom < 18.5) {

            const groups = new Map();

            entries.forEach(entry => {

                const key = entry.abbreviation;

                if (!groups.has(key)) {
                    groups.set(key, []);
                }

                groups.get(key).push(entry);

            });

            entries = Array.from(groups.values()).map(group => {

                const center = L.latLngBounds(
                    group.map(entry => entry.center)
                ).getCenter();

                return group.reduce((closest, entry) =>
                    center.distanceTo(entry.center) <
                    center.distanceTo(closest.center)
                        ? entry
                        : closest
                );

            });

        }

        entries.sort((a, b) =>
            Number(mainUnits.has(b.abbreviation)) -
            Number(mainUnits.has(a.abbreviation))
        );

        const occupied = [];

        entries.forEach(entry => {

            const point = this.map.latLngToContainerPoint(
                entry.center
            );

            const width = Math.max(
                28,
                entry.abbreviation.length * 7 + 8
            );

            const rect = {
                left: point.x - width / 2,
                right: point.x + width / 2,
                top: point.y - 9,
                bottom: point.y + 9
            };

            const overlaps = occupied.some(other =>
                rect.left < other.right &&
                rect.right > other.left &&
                rect.top < other.bottom &&
                rect.bottom > other.top
            );

            if (overlaps) {
                return;
            }

            occupied.push(rect);

            const label = document.createElement('span');

            label.textContent = entry.abbreviation;

            const icon = L.divIcon({
                className: 'campus-building-label',
                html: label,
                iconSize: [0, 0],
                iconAnchor: [0, 0]
            });

            L.marker(entry.center, {
                icon: icon,
                interactive: false,
                keyboard: false
            }).addTo(this.layer);

        });

    }

};