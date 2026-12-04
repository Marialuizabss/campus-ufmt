import { initializeApp } from "firebase/app";

import {
    getAuth,
    signInAnonymously
} from "firebase/auth";

import {
    getFirestore,
    collection,
    doc,
    getDocsFromServer,
    query,
    orderBy,
    runTransaction
} from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyAiOmX_5ajISCK64C0Z6HrwF-oRh6SElhg",
    authDomain: "campus-ufmt.firebaseapp.com",
    projectId: "campus-ufmt",
    storageBucket: "campus-ufmt.firebasestorage.app",
    messagingSenderId: "700663985348",
    appId: "1:700663985348:web:bb6b1587aa3484279a0591"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const FirebaseService = {

    ready: false,

    initialization: null,

    async init() {

        if (this.ready && auth.currentUser) {
            return auth.currentUser;
        }

        if (!this.initialization) {

            this.initialization = (async () => {

                await auth.authStateReady();

                if (!auth.currentUser) {
                    await signInAnonymously(auth);
                }

                this.ready = true;

                console.log("Firebase conectado.");

                return auth.currentUser;

            })().finally(() => {
                this.initialization = null;
            });
        }

        return this.initialization;
    },

    async saveOccurrence(record) {

        await this.init();

        const reference = doc(
            db,
            "occurrences",
            record.id
        );

        const { synced, ...data } = record;

        return runTransaction(db, async transaction => {

            const snapshot = await transaction.get(reference);

            if (!snapshot.exists()) {

                transaction.set(reference, {
                    ...data,
                    status: "aberta",
                    resolved_at: null
                });

                if (data.status === "resolvida") {
                    throw new Error(
                        "A ocorrência precisa ser publicada antes da resolução."
                    );
                }

                return data;
            }

            return snapshot.data();
        });
    },

    async getOccurrences() {

        await this.init();

        const reference = collection(
            db,
            "occurrences"
        );

        const consultation = query(
            reference,
            orderBy("created_at", "desc")
        );

        const snapshot = await getDocsFromServer(consultation);

        return snapshot.docs.map(document => ({
            ...document.data(),
            id: document.id,
            synced: 1
        }));
    },

    async resolveOccurrence(id) {

        await this.init();

        const reference = doc(
            db,
            "occurrences",
            id
        );

        return runTransaction(db, async transaction => {

            const snapshot = await transaction.get(reference);

            if (!snapshot.exists()) {
                throw new Error("Ocorrência não encontrada.");
            }

            const record = snapshot.data();

            if (record.status === "resolvida") {
                return record;
            }

            const changes = {
                status: "resolvida",
                resolved_at: new Date().toISOString()
            };

            transaction.update(reference, changes);

            return {
                ...record,
                ...changes
            };
        });
    }
};

window.FirebaseService = FirebaseService;