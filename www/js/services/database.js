'use strict';

const DatabaseService = {

    db: null,
    ready: false,
    initialization: null,
    mode: null,

    databaseName: 'campus_ufmt.db',
    storageKey: 'campus_ufmt_occurrences',

    init() {

        if (!this.initialization) {

            this.initialization = this.initialize()
                .catch(error => {

                    this.initialization = null;
                    this.ready = false;

                    throw error;

                });

        }

        return this.initialization;

    },

    async initialize() {

        if (window.cordova) {

            if (!window.sqlitePlugin) {
                throw new Error('Plugin SQLite indisponivel.');
            }

            this.mode = 'sqlite';

            await this.openDatabase();
            await this.createTables();

        } else {

            this.mode = 'browser';

            if (localStorage.getItem(this.storageKey) === null) {

                localStorage.setItem(
                    this.storageKey,
                    JSON.stringify([])
                );

            }

        }

        this.ready = true;

        console.log(
            'Banco de dados inicializado:',
            this.mode
        );

    },

    openDatabase() {

        return new Promise((resolve, reject) => {

            this.db = window.sqlitePlugin.openDatabase(

                {
                    name: this.databaseName,
                    location: 'default'
                },

                resolve,
                reject

            );

        });

    },

    execute(sql, params = []) {

        return new Promise((resolve, reject) => {

            if (!this.db) {

                reject(new Error('Banco nao inicializado.'));
                return;

            }

            this.db.executeSql(
                sql,
                params,
                resolve,
                reject
            );

        });

    },

    async createTables() {

        await this.execute(`
            CREATE TABLE IF NOT EXISTS occurrences (

                id TEXT PRIMARY KEY NOT NULL,

                building_id TEXT NOT NULL,
                building_name TEXT NOT NULL,

                unit TEXT NOT NULL,

                place_type TEXT NOT NULL,
                place TEXT,

                category TEXT NOT NULL,
                description TEXT NOT NULL,

                photo TEXT,

                status TEXT NOT NULL DEFAULT 'aberta'
                    CHECK (status IN ('aberta', 'resolvida')),

                created_at TEXT NOT NULL,
                resolved_at TEXT,

                synced INTEGER NOT NULL DEFAULT 0
                    CHECK (synced IN (0, 1))

            )
        `);

        await this.execute(`
            CREATE INDEX IF NOT EXISTS idx_occurrences_building
            ON occurrences (building_id)
        `);

        await this.execute(`
            CREATE INDEX IF NOT EXISTS idx_occurrences_synced
            ON occurrences (synced)
        `);

        console.log('Tabela occurrences criada.');

    },

    readBrowser() {

        const data = localStorage.getItem(this.storageKey);

        return JSON.parse(data || '[]');

    },

    writeBrowser(records) {

        localStorage.setItem(
            this.storageKey,
            JSON.stringify(records)
        );

    },

    async insertOccurrence(occurrence) {

        await this.init();

        const record = {

            id: occurrence.id || crypto.randomUUID(),

            building_id: occurrence.building_id,
            building_name: occurrence.building_name,

            unit: occurrence.unit,

            place_type: occurrence.place_type,
            place: occurrence.place || '',

            category: occurrence.category,
            description: occurrence.description,

            photo: occurrence.photo || null,

            status: occurrence.status || 'aberta',

            created_at: occurrence.created_at ||
                new Date().toISOString(),

            resolved_at: occurrence.resolved_at || null,

            synced: occurrence.synced ? 1 : 0

        };

        if (this.mode === 'browser') {

            const records = this.readBrowser();

            if (records.some(item => item.id === record.id)) {
                throw new Error('Ocorrencia ja cadastrada.');
            }

            records.push(record);

            this.writeBrowser(records);

        } else {

            await this.execute(`

                INSERT INTO occurrences (

                    id,
                    building_id,
                    building_name,
                    unit,
                    place_type,
                    place,
                    category,
                    description,
                    photo,
                    status,
                    created_at,
                    resolved_at,
                    synced

                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

            `, [

                record.id,
                record.building_id,
                record.building_name,
                record.unit,
                record.place_type,
                record.place,
                record.category,
                record.description,
                record.photo,
                record.status,
                record.created_at,
                record.resolved_at,
                record.synced

            ]);

        }

        return record;

    },

    async getOccurrences() {

        await this.init();

        if (this.mode === 'browser') {

            return this.readBrowser().sort(
                (a, b) => b.created_at.localeCompare(a.created_at)
            );

        }

        const result = await this.execute(`

            SELECT *
            FROM occurrences
            ORDER BY created_at DESC

        `);

        const records = [];

        for (let i = 0; i < result.rows.length; i++) {

            records.push(result.rows.item(i));

        }

        return records;

    },

    async getOccurrence(id) {

        await this.init();

        if (this.mode === 'browser') {

            return this.readBrowser().find(
                item => item.id === id
            ) || null;

        }

        const result = await this.execute(

            'SELECT * FROM occurrences WHERE id = ?',

            [id]

        );

        return result.rows.length
            ? result.rows.item(0)
            : null;

    },

    async getByBuilding(buildingId) {

        const records = await this.getOccurrences();

        return records.filter(
            item => item.building_id === buildingId
        );

    },

    async getPendingOccurrences() {

        const records = await this.getOccurrences();

        return records.filter(
            item => item.synced === 0
        );

    },

    async markSynced(id) {

        await this.init();

        if (this.mode === 'browser') {

            const records = this.readBrowser();

            const record = records.find(
                item => item.id === id
            );

            if (record) {

                record.synced = 1;

                this.writeBrowser(records);

            }

        } else {

            await this.execute(

                'UPDATE occurrences SET synced = 1 WHERE id = ?',

                [id]

            );

        }

    },

    async applyRemoteResolution(record) {
        await this.init();
        if (this.mode === 'browser') {
            const records = this.readBrowser();
            const local = records.find(item => item.id === record.id);
            if (local) {
                Object.assign(local, {status: 'resolvida', resolved_at: record.resolved_at, synced: 1});
                this.writeBrowser(records);
            }
        } else {
            await this.execute("UPDATE occurrences SET status = 'resolvida', resolved_at = ?, synced = 1 WHERE id = ?", [record.resolved_at, record.id]);
        }
    },

    async resolveOccurrence(id) {

        await this.init();

        const resolvedAt = new Date().toISOString();

        if (this.mode === 'browser') {

            const records = this.readBrowser();

            const record = records.find(
                item => item.id === id
            );

            if (record) {

                record.status = 'resolvida';
                record.resolved_at = resolvedAt;
                record.synced = 0;

                this.writeBrowser(records);

            }

        } else {

            await this.execute(`

                UPDATE occurrences

                SET status = 'resolvida',
                    resolved_at = ?,
                    synced = 0

                WHERE id = ?

            `, [resolvedAt, id]);

        }

    }

};
