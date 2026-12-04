'use strict';

const CameraService = {

    photo: null,
    stream: null,
    requestId: 0,

    init() {

        const bind = (id, action) => {

            document.getElementById(id)
                .addEventListener('click', action);

        };

        bind('photo-take', () => this.takePhoto());
        bind('photo-gallery', () => this.openGallery());
        bind('photo-cancel', () => this.closeMenu());
        bind('photo-replace', () => this.openMenu());
        bind('photo-remove', () => this.removePhoto());
        bind('webcam-capture', () => this.captureWebcam());
        bind('webcam-cancel', () => this.closeWebcam());

        document.getElementById('photo-file')
            .addEventListener('change', event => {

                const file = event.target.files[0];

                if (file) {
                    this.readFile(file);
                }

                event.target.value = '';

            });

        document.getElementById('photo-menu')
            .addEventListener('click', event => {

                if (event.target.id === 'photo-menu') {
                    this.closeMenu();
                }

            });

        document.addEventListener('keydown', event => {

            if (event.key === 'Escape') {
                this.closeMenu();
                this.closeWebcam();
            }

        });

        document.addEventListener('visibilitychange', () => {

            if (document.hidden) {
                this.closeWebcam();
            }

        });

        console.log('Servico de fotografia inicializado.');

    },

    isNative() {

        return Boolean(
            window.cordova &&
            navigator.camera &&
            typeof navigator.camera.getPicture === 'function'
        );

    },

    openMenu() {

        document.getElementById('photo-menu').hidden = false;

    },

    closeMenu() {

        document.getElementById('photo-menu').hidden = true;

    },

    takePhoto() {

        this.closeMenu();

        if (this.isNative()) {

            this.nativePhoto(Camera.PictureSourceType.CAMERA);

        } else if (window.cordova) {

            App.showToast('Câmera nativa indisponível.');

        } else {

            this.openWebcam();

        }

    },

    openGallery() {

        this.closeMenu();

        if (this.isNative()) {

            this.nativePhoto(
                Camera.PictureSourceType.PHOTOLIBRARY
            );

        } else if (window.cordova) {

            App.showToast('Galeria nativa indisponível.');

        } else {

            document.getElementById('photo-file').click();

        }

    },

    nativePhoto(source) {

        const requestId = ++this.requestId;

        navigator.camera.getPicture(

            data => {

                if (requestId !== this.requestId) {
                    return;
                }

                const image = data.startsWith('data:')
                    ? data
                    : 'data:image/jpeg;base64,' + data;

                this.compressImage(image, requestId);

            },

            error => {

                if (requestId !== this.requestId) {
                    return;
                }

                const message = String(error || '');

                if (/cancel|no image selected/i.test(message)) {
                    return;
                }

                console.error('Erro na câmera:', error);

                App.showToast(
                    'Não foi possível obter a fotografia.'
                );

            },

            {
                quality: 70,
                destinationType: Camera.DestinationType.DATA_URL,
                sourceType: source,
                encodingType: Camera.EncodingType.JPEG,
                mediaType: Camera.MediaType.PICTURE,
                targetWidth: 1024,
                targetHeight: 1024,
                correctOrientation: true,
                saveToPhotoAlbum: false,
                allowEdit: false
            }

        );

    },

    async openWebcam() {

        this.closeWebcam();

        if (!navigator.mediaDevices?.getUserMedia) {

            App.showToast(
                'Webcam indisponível neste navegador.'
            );

            return;

        }

        const requestId = ++this.requestId;

        const modal = document.getElementById('webcam-modal');
        const video = document.getElementById('webcam-video');
        const capture = document.getElementById('webcam-capture');

        capture.disabled = true;
        modal.hidden = false;

        try {

            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: { ideal: 'environment' },
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                },
                audio: false
            });

            if (requestId !== this.requestId || modal.hidden) {

                stream.getTracks().forEach(track => track.stop());
                return;

            }

            this.stream = stream;

            video.srcObject = stream;

            await video.play();

            if (requestId === this.requestId) {
                capture.disabled = false;
            }

        } catch (error) {

            if (requestId !== this.requestId) {
                return;
            }

            console.error('Erro na webcam:', error);

            this.closeWebcam();

            App.showToast(
                'Não foi possível acessar a webcam. Verifique a permissão.'
            );

        }

    },

    closeWebcam() {

        const modal = document.getElementById('webcam-modal');
        const video = document.getElementById('webcam-video');

        if (!modal.hidden || this.stream) {
            this.requestId++;
        }

        if (this.stream) {

            this.stream.getTracks()
                .forEach(track => track.stop());

            this.stream = null;

        }

        video.srcObject = null;
        modal.hidden = true;

        document.getElementById('webcam-capture').disabled = true;

    },

    captureWebcam() {

        const video = document.getElementById('webcam-video');

        if (!video.videoWidth || !video.videoHeight) {

            App.showToast('Aguarde a inicialização da câmera.');
            return;

        }

        const canvas = document.createElement('canvas');

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const context = canvas.getContext('2d');

        context.drawImage(video, 0, 0);

        const image = canvas.toDataURL('image/jpeg', 0.85);

        this.closeWebcam();

        this.compressImage(image, ++this.requestId);

    },

    readFile(file) {

        if (!file.type.startsWith('image/')) {

            App.showToast('Selecione um arquivo de imagem.');
            return;

        }

        if (file.size > 20 * 1024 * 1024) {

            App.showToast('Selecione uma imagem de até 20 MB.');
            return;

        }

        const requestId = ++this.requestId;
        const reader = new FileReader();

        reader.onload = () => {

            if (requestId === this.requestId) {

                this.compressImage(reader.result, requestId);

            }

        };

        reader.onerror = () => {

            if (requestId === this.requestId) {
                App.showToast('Não foi possível ler a imagem.');
            }

        };

        reader.readAsDataURL(file);

    },

    compressImage(source, requestId) {

        const image = new Image();

        image.onload = () => {

            if (requestId !== this.requestId) {
                return;
            }

            try {

                const maxSize = 1024;

                const scale = Math.min(
                    1,
                    maxSize / Math.max(image.width, image.height)
                );

                const canvas = document.createElement('canvas');

                canvas.width = Math.max(
                    1, Math.round(image.width * scale)
                );

                canvas.height = Math.max(
                    1, Math.round(image.height * scale)
                );

                const context = canvas.getContext('2d');

                context.fillStyle = '#FFFFFF';

                context.fillRect(
                    0, 0, canvas.width, canvas.height
                );

                context.drawImage(
                    image,
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );

                let quality = 0.7;
                let data = canvas.toDataURL('image/jpeg', quality);

                while (data.length > 500000 && quality > 0.3) {

                    quality -= 0.1;

                    data = canvas.toDataURL(
                        'image/jpeg', quality
                    );

                }

                if (data.length > 500000) {

                    App.showToast('Imagem muito grande. Escolha outra.');
                    return;

                }

                this.photo = data;

                this.render();

                App.showToast('Fotografia adicionada.');

            } catch (error) {

                console.error('Erro ao comprimir imagem:', error);

                App.showToast('Não foi possível processar a imagem.');

            }

        };

        image.onerror = () => {

            if (requestId === this.requestId) {
                App.showToast('Formato de imagem não suportado.');
            }

        };

        image.src = source;

    },

    render() {

        const preview = document.getElementById('photo-preview');
        const button = document.getElementById('btn-camera');
        const actions = document.getElementById('photo-actions');

        if (this.photo) {

            preview.src = this.photo;
            preview.hidden = false;

            button.hidden = true;
            actions.hidden = false;

        } else {

            preview.removeAttribute('src');
            preview.hidden = true;

            button.hidden = false;
            actions.hidden = true;

        }

    },

    removePhoto() {

        this.reset();

        App.showToast('Fotografia removida.');

    },

    reset() {

        this.requestId++;

        this.closeMenu();
        this.closeWebcam();

        this.photo = null;

        document.getElementById('photo-file').value = '';

        this.render();

    },

    getPhoto() {

        return this.photo;

    }

};