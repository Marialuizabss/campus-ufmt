'use strict';

const WelcomeService = {

    answered: false,

    init() {

        document.getElementById('welcome-yes')
            .addEventListener('click', () => {
                this.enter(true);
            });

        document.getElementById('welcome-no')
            .addEventListener('click', () => {
                this.enter(false);
            });

    },

    enter(useLocation) {

        if (this.answered) {
            return;
        }

        this.answered = true;

        document.getElementById('welcome-screen').hidden = true;

        document.getElementById('app')
            .removeAttribute('inert');

        App.showScreen('map');

        requestAnimationFrame(() => {

            if (App.map) {
                App.map.invalidateSize();
            }

            if (useLocation) {
                App.getLocation();
            }

        });

    }

};