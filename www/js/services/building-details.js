'use strict';

const BuildingDetails = {

    find(feature) {

        const properties = feature.properties || {};
        const id = properties['@id'] || feature.id;

        const registered = BuildingSearch.catalog.find(
            building => building.id === id
        );

        return {

            id: id,

            name: registered?.name ||
                  properties.name ||
                  'Edificação sem identificação',

            abbreviation: registered?.abbreviation || '',

            description: registered?.description || '',

            photo: registered?.photo || null,

            units: registered?.units || [],

            locations: registered?.locations || [],

            verified: registered?.verified || false

        };

    },

    getUnits(building) {

        const units = building.units
            .map(unit => {

                if (typeof unit === 'string') {
                    return unit;
                }

                return unit.name || unit.abbreviation || '';

            })
            .filter(Boolean);

        if (!units.length &&
            building.name !== 'Edificação sem identificação') {

            units.push(building.name);

        }

        return [...new Set(units)];

    },

    open(feature) {

        const building = this.find(feature);

        App.selectedBuilding = building;

        this.render(building);

        App.showScreen('building');

    },

    render(building) {

        document.getElementById(
            'building-name'
        ).textContent = building.name;

        document.getElementById(
            'building-description'
        ).textContent = building.description ||
            'Consulte e registre ocorrências relacionadas à infraestrutura desta edificação.';

        this.renderPhoto(building);
        this.renderUnits(building);

        App.renderEmptyState(
            'building-reports',
            'Nenhuma ocorrência neste local.'
        );

    },

    renderPhoto(building) {

        const container = document.getElementById(
            'building-image'
        );

        container.replaceChildren();

        const placeholder = () => {

            container.replaceChildren();

            const icon = document.createElement('img');

            icon.src = 'assets/icons/building-2.svg';
            icon.alt = '';
            icon.className = 'building-placeholder-icon';

            const message = document.createElement('span');

            message.textContent =
                'Fotografia ainda não cadastrada';

            container.append(icon, message);

        };

        if (!building.photo) {

            placeholder();
            return;

        }

        const image = document.createElement('img');

        image.src = building.photo;
        image.alt = building.name;
        image.className = 'building-photo';

        image.addEventListener(
            'error',
            placeholder,
            { once: true }
        );

        container.appendChild(image);

    },

    renderUnits(building) {

        const container = document.getElementById(
            'building-units'
        );

        container.replaceChildren();

        const units = this.getUnits(building);

        if (!units.length) {

            const message = document.createElement('p');

            message.className = 'building-unit-empty';

            message.textContent =
                'Unidade ainda não identificada.';

            container.appendChild(message);

            return;

        }

        units.forEach(unit => {

            const row = document.createElement('div');

            row.className = 'building-unit-item';

            const icon = document.createElement('img');

            icon.src = 'assets/icons/university.svg';
            icon.alt = '';

            const label = document.createElement('span');

            label.textContent = unit;

            row.append(icon, label);

            container.appendChild(row);

        });

    },

    prepareReport() {

        const building = App.selectedBuilding;

        if (!building) {
            return;
        }

        const form = document.getElementById(
            'report-form'
        );

        form.reset();
        CameraService.reset();

        document.getElementById(
            'report-building'
        ).value = building.name;

        const select = document.getElementById(
            'report-unit'
        );

        select.replaceChildren();

        select.add(new Option('Selecione', ''));

        const units = this.getUnits(building);

        units.forEach(unit => {

            select.add(new Option(unit, unit));

        });

        select.add(
            new Option(
                'Área compartilhada / unidade não identificada',
                'area_compartilhada'
            )
        );

        if (units.length === 1) {

            select.value = units[0];

        } else if (!units.length) {

            select.value = 'area_compartilhada';

        }

    }

};