'use strict';

const OccurrenceService = {

    saving: false,
    detailsOrigin: 'history',

    categories: {
        eletrica: 'Elétrica',
        hidraulica: 'Hidráulica',
        climatizacao: 'Climatização',
        limpeza: 'Limpeza',
        estrutura: 'Estrutura',
        acessibilidade: 'Acessibilidade',
        mobiliario: 'Mobiliário',
        outros: 'Outros'
    },

    places: {
        sala: 'Sala',
        laboratorio: 'Laboratório',
        banheiro: 'Banheiro',
        corredor: 'Corredor',
        hall: 'Hall',
        ca: 'Centro acadêmico',
        externo: 'Área externa',
        outro: 'Outro'
    },

    element(tag, className, text) {

        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined) {
            element.textContent = text;
        }

        return element;

    },

    icon(name) {

        const image = document.createElement('img');

        image.src = `assets/icons/${name}.svg`;
        image.alt = '';

        return image;

    },

    formatDate(value) {

        if (!value) {
            return '';
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return '';
        }

        return date.toLocaleDateString('pt-BR');

    },

    formatUnit(unit) {

        return unit === 'area_compartilhada'
            ? 'Área compartilhada'
            : unit;

    },

    formatPlace(record) {

        const type = this.places[record.place_type] ||
            record.place_type;

        return record.place
            ? `${type}: ${record.place}`
            : type;

    },

    generateId() {

        if (typeof crypto.randomUUID === 'function') {
            return crypto.randomUUID();
        }

        const bytes = crypto.getRandomValues(
            new Uint8Array(16)
        );

        bytes[6] = (bytes[6] & 15) | 64;
        bytes[8] = (bytes[8] & 63) | 128;

        const hex = Array.from(bytes, byte =>
            byte.toString(16).padStart(2, '0')
        ).join('');

        return [
            hex.slice(0, 8),
            hex.slice(8, 12),
            hex.slice(12, 16),
            hex.slice(16, 20),
            hex.slice(20)
        ].join('-');

    },

    async publish(event) {

        event.preventDefault();

        if (this.saving) {
            return;
        }

        const form = document.getElementById('report-form');

        if (!form.reportValidity()) {
            return;
        }

        const building = App.selectedBuilding;

        if (!building || !building.id) {

            App.showToast('Selecione uma edificação.');
            return;

        }

        const value = id =>
            document.getElementById(id).value.trim();

        const description = value('report-description');

        if (!description) {

            App.showToast('Informe a descrição da ocorrência.');
            return;

        }

        const record = {

            id: this.generateId(),

            building_id: building.id,
            building_name: building.name,

            unit: value('report-unit'),

            place_type: value('report-place-type'),
            place: value('report-place'),

            category: value('report-category'),
            description: description,

            photo: CameraService.getPhoto(),

            status: 'aberta',

            created_at: new Date().toISOString(),

            resolved_at: null,

            synced: 0

        };

        const button = form.querySelector(
            'button[type="submit"]'
        );

        const originalText = button.textContent;

        this.saving = true;

        button.disabled = true;
        button.textContent = 'Salvando ocorrência...';

        try {

            const saved = await DatabaseService
                .insertOccurrence(record);

            console.log('Ocorrência salva:', saved.id);

        } catch (error) {

            console.error('Erro ao salvar ocorrência:', error);

            App.showToast(
                'Não foi possível salvar a ocorrência.'
            );

            return;

        } finally {

            this.saving = false;

            button.disabled = false;
            button.textContent = originalText;

        }

        form.reset();

        CameraService.reset();

        App.showScreen('history');

        SyncService.syncPending();

        App.showToast(
            'Ocorrência registrada com sucesso!'
        );

    },

    createStatus(record) {

        const resolved = record.status === 'resolvida';

        return this.element(
            'span',
            resolved
                ? 'occ-status resolved'
                : 'occ-status opened',
            resolved ? 'Resolvida' : 'Aberta'
        );

    },

    createSync(record) {

        const synced = Number(record.synced) === 1;

        const container = this.element(
            'div',
            synced
                ? 'occ-sync synced'
                : 'occ-sync pending'
        );

        container.append(

            this.icon(
                synced ? 'cloud-check' : 'cloud-off'
            ),

            this.element(
                'span',
                '',
                synced
                    ? 'Sincronizada'
                    : 'Pendente de sincronização'
            )

        );

        return container;

    },

    createCard(record, origin) {

        const card = this.element(
            'button',
            'occ-card'
        );

        card.type = 'button';

        const header = this.element(
            'div',
            'occ-card-header'
        );

        header.append(

            this.createStatus(record),

            this.element(
                'span',
                'occ-date',
                this.formatDate(record.created_at)
            )

        );

        const body = this.element(
            'div',
            'occ-card-body'
        );

        if (
            record.photo &&
            record.photo.startsWith('data:image/')
        ) {

            const photo = this.element(
                'img',
                'occ-thumbnail'
            );

            photo.src = record.photo;
            photo.alt = 'Fotografia da ocorrência';
            photo.loading = 'lazy';

            body.appendChild(photo);

        }

        const content = this.element(
            'div',
            'occ-card-content'
        );

        content.append(

            this.element(
                'h3',
                'occ-category',
                this.categories[record.category] ||
                    record.category
            ),

            this.element(
                'p',
                'occ-description',
                record.description
            ),

            this.element(
                'p',
                'occ-building',
                record.building_name
            )

        );

        const location = this.element(
            'div',
            'occ-location'
        );

        location.append(

            this.icon('map-pin'),

            this.element(
                'span',
                '',
                this.formatPlace(record)
            )

        );

        content.appendChild(location);

        body.appendChild(content);

        const footer = this.element(
            'div',
            'occ-card-footer'
        );

        const arrow = this.icon('chevron-right');

        arrow.className = 'occ-arrow';

        footer.append(
            this.createSync(record),
            arrow
        );

        card.append(header, body, footer);

        card.addEventListener('click', () => {

            this.openDetails(record, origin);

        });

        return card;

    },

    renderList(containerId, records, origin, emptyMessage) {

        const container = document.getElementById(
            containerId
        );

        container.replaceChildren();

        if (!records.length) {

            App.renderEmptyState(
                containerId,
                emptyMessage
            );

            return;

        }

        records.forEach(record => {

            container.appendChild(
                this.createCard(record, origin)
            );

        });

    },

    renderStats(records) {

        const container = document.getElementById(
            'history-stats'
        );

        container.replaceChildren();

        const stats = [

            {
                label: 'Total',
                value: records.length
            },

            {
                label: 'Abertas',
                value: records.filter(
                    item => item.status === 'aberta'
                ).length
            },

            {
                label: 'Resolvidas',
                value: records.filter(
                    item => item.status === 'resolvida'
                ).length
            }

        ];

        stats.forEach(stat => {

            const card = this.element(
                'div',
                'occ-stat'
            );

            card.append(

                this.element(
                    'strong',
                    '',
                    String(stat.value)
                ),

                this.element(
                    'span',
                    '',
                    stat.label
                )

            );

            container.appendChild(card);

        });

    },

    async renderHistory() {

        try {

            const records = await DatabaseService
                .getOccurrences();

            this.renderStats(records);

            this.renderList(
                'history-list',
                records,
                'history',
                'Você ainda não registrou ocorrências.'
            );

        } catch (error) {

            console.error('Erro no histórico:', error);

            App.renderEmptyState(
                'history-list',
                'Não foi possível carregar os registros.'
            );

        }

    },

    async renderBuilding(building) {

        if (!building) {
            return;
        }

        try {

            const records = await DatabaseService
                .getByBuilding(building.id);

            if (App.selectedBuilding?.id !== building.id) {
                return;
            }

            this.renderList(
                'building-reports',
                records,
                'building',
                'Nenhuma ocorrência neste local.'
            );

        } catch (error) {

            console.error('Erro nas ocorrências:', error);

            if (App.selectedBuilding?.id === building.id) {

                App.renderEmptyState(
                    'building-reports',
                    'Não foi possível carregar as ocorrências.'
                );

            }

        }

    },

    createDetailField(label, value) {

        const field = this.element(
            'div',
            'occ-detail-field'
        );

        field.append(

            this.element('span', '', label),

            this.element(
                'strong',
                '',
                value || 'Não informado'
            )

        );

        return field;

    },

    openDetails(record, origin) {

        this.detailsOrigin = origin;

        App.selectedReport = record;

        const container = document.getElementById(
            'report-details'
        );

        container.replaceChildren();

        const panel = this.element(
            'div',
            'occ-detail-panel'
        );

        const header = this.element(
            'div',
            'occ-card-header'
        );

        header.append(

            this.createStatus(record),

            this.element(
                'span',
                'occ-date',
                this.formatDate(record.created_at)
            )

        );

        panel.append(

            header,

            this.element(
                'h2',
                'occ-detail-title',
                this.categories[record.category] ||
                    record.category
            )

        );

        if (
            record.photo &&
            record.photo.startsWith('data:image/')
        ) {

            const photo = this.element(
                'img',
                'occ-detail-photo'
            );

            photo.src = record.photo;
            photo.alt = 'Fotografia da ocorrência';

            panel.appendChild(photo);

        }

        panel.append(

            this.createDetailField(
                'Edificação',
                record.building_name
            ),

            this.createDetailField(
                'Unidade',
                this.formatUnit(record.unit)
            ),

            this.createDetailField(
                'Local',
                this.formatPlace(record)
            ),

            this.createDetailField(
                'Descrição',
                record.description
            ),

            this.createDetailField(
                'Data do registro',
                this.formatDate(record.created_at)
            )

        );

        if (record.resolved_at) {

            panel.appendChild(
                this.createDetailField(
                    'Data da resolução',
                    this.formatDate(record.resolved_at)
                )
            );

        }

        panel.appendChild(
            this.createSync(record)
        );

        container.appendChild(panel);

        document.getElementById(
            'btn-resolve'
        ).hidden = true;

        const backButton = document.querySelector(
            '#screen-details .back-button'
        );

        backButton.dataset.screen = origin;

        App.showScreen('details');

    }

};