const SyncService = {

    running: false,
    initialized: false,
    requested: false,

    isOnline() {

        if (
            window.cordova &&
            navigator.connection &&
            typeof Connection !== 'undefined'
        ) {
            return navigator.connection.type !== Connection.NONE;
        }

        return navigator.onLine !== false;
    },

    init() {

        if (this.initialized) {
            return;
        }

        this.initialized = true;

        document.addEventListener('online', () => {
            this.syncPending();
        });

        window.addEventListener('online', () => {
            this.syncPending();
        });

        document.addEventListener('offline', () => {
            console.log('Dispositivo sem conexão.');
        });

        document.addEventListener('resume', () => {
            this.syncPending();
        });

        console.log('Serviço de sincronização inicializado.');

        this.syncPending();
    },

    async syncPending() {

        if (this.running) {
            this.requested = true;
            return;
        }

        if (!this.isOnline()) {
            console.log('Sincronização aguardando conexão.');
            return;
        }

        this.running = true;

        let synchronized = 0;

        try {

            await DatabaseService.init();

            const records = await DatabaseService
                .getPendingOccurrences();

            if (!records.length) {
                return;
            }

            await FirebaseService.init();

            for (const record of records) {

                if (!this.isOnline()) {
                    break;
                }

                try {

                    await FirebaseService.saveOccurrence(record);

                    if (record.status === 'resolvida') {
                        await FirebaseService.resolveOccurrence(
                            record.id
                        );
                    }

                    await DatabaseService.markSynced(record.id);

                    synchronized++;

                    console.log(
                        'Ocorrência sincronizada:',
                        record.id
                    );

                } catch (error) {

                    console.error(
                        'Falha ao sincronizar ocorrência:',
                        record.id,
                        error
                    );

                }
            }

        } catch (error) {

            console.error(
                'Erro na sincronização:',
                error
            );

        } finally {

            this.running = false;

            if (synchronized > 0) {
                if (App.currentScreen === 'map') OccurrenceService.renderHome();
                if (App.currentScreen === 'feed') App.renderFeed(document.querySelector('.filter-button.active')?.dataset.filter || 'all');

                if (App.currentScreen === 'history') {
                    OccurrenceService.renderHistory();
                }

                if (App.currentScreen === 'building') {
                    OccurrenceService.renderBuilding(
                        App.selectedBuilding
                    );
                }

                App.showToast(
                    'Ocorrências sincronizadas com sucesso!'
                );
            }

            if (this.requested) {
                this.requested = false;
                this.syncPending();
            }
        }
    }
};
